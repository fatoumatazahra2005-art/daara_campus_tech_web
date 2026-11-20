import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  output,
  viewChild,
  signal,
  computed,
} from '@angular/core';

import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { Compartment, EditorState } from '@codemirror/state';
import { StreamLanguage } from '@codemirror/language';

import { autocompletion, completionKeymap, CompletionContext } from '@codemirror/autocomplete';

import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { java } from '@codemirror/lang-java';
import { php } from '@codemirror/lang-php';
import { sql } from '@codemirror/lang-sql';
import { dart } from '@codemirror/legacy-modes/mode/clike';
import { shell } from '@codemirror/legacy-modes/mode/shell';

import { oneDark } from '@codemirror/theme-one-dark';
import { MatIcon } from '@angular/material/icon';

/** Mots proposés par l'autocomplétion, par langage. */
const SUGGESTIONS: Record<string, string[]> = {
  html: [
    'html', 'head', 'body', 'title', 'meta',
    'h1', 'h2', 'h3', 'h4', 'header', 'footer',
    'nav', 'main', 'section', 'article',
    'div', 'span', 'p', 'a', 'img',
    'ul', 'ol', 'li', 'table', 'tr', 'td',
    'form', 'input', 'button', 'label',
    'textarea', 'select', 'option',
    'script', 'style',
  ],

  css: [
    'color', 'background', 'background-color',
    'font-size', 'font-family', 'font-weight',
    'margin', 'padding', 'border',
    'border-radius', 'width', 'height',
    'display', 'flex', 'grid',
    'justify-content', 'align-items',
    'position', 'top', 'left',
    'text-align', 'text-decoration',
    'box-shadow', 'overflow',
    'transition', 'transform',
  ],

  javascript: [
    'console', 'console.log', 'console.error',
    'alert', 'prompt', 'confirm',
    'let', 'const', 'var',
    'function', 'return',
    'if', 'else', 'switch', 'case',
    'for', 'while', 'do',
    'class', 'constructor',
    'try', 'catch', 'finally',
    'async', 'await', 'Promise',
    'Array', 'String', 'Number',
    'Math', 'Date', 'JSON',
    'document', 'window',
    'addEventListener', 'querySelector',
  ],

  java: [
    'public', 'private', 'protected',
    'class', 'static', 'void',
    'main', 'String', 'int', 'double',
    'float', 'boolean', 'char',
    'if', 'else', 'switch', 'case',
    'for', 'while', 'do',
    'return', 'new', 'this',
    'extends', 'implements',
    'interface', 'abstract',
    'try', 'catch', 'finally',
    'System.out.println',
    'ArrayList', 'Scanner',
  ],

  php: [
    '<?php', 'echo', 'print',
    '$variable', 'function', 'return',
    'if', 'else', 'elseif',
    'switch', 'case',
    'for', 'foreach', 'while',
    'class', 'public', 'private',
    'protected', 'static',
    'new', '$this',
    'extends', 'implements',
    'try', 'catch', 'finally',
    'isset', 'empty', 'count',
    'array', 'var_dump',
  ],

  sql: [
    'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT',
    'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM',
    'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE', 'CREATE INDEX',
    'PRIMARY KEY', 'FOREIGN KEY', 'REFERENCES', 'UNIQUE', 'NOT NULL', 'DEFAULT',
    'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'ON',
    'GROUP BY', 'HAVING', 'ORDER BY', 'ASC', 'DESC', 'LIMIT', 'OFFSET',
    'DISTINCT', 'AS', 'IN', 'BETWEEN', 'LIKE', 'IS NULL',
    'COUNT', 'SUM', 'AVG', 'MIN', 'MAX',
    'INT', 'VARCHAR', 'TEXT', 'DATE', 'DATETIME', 'BOOLEAN', 'DECIMAL',
    'BEGIN', 'COMMIT', 'ROLLBACK',
  ],

  dart: [
    'import', 'package:flutter/material.dart',
    'void', 'main', 'runApp', 'return',
    'class', 'extends', 'implements', 'with', 'super', 'this',
    'final', 'const', 'var', 'late', 'required',
    'int', 'double', 'String', 'bool', 'List', 'Map', 'dynamic',
    'if', 'else', 'for', 'while', 'switch', 'case',
    'async', 'await', 'Future', 'Stream',
    'try', 'catch', 'finally', 'print',
    '@override', 'Widget', 'build', 'BuildContext', 'context',
    'StatelessWidget', 'StatefulWidget', 'State', 'setState', 'initState', 'dispose',
    'MaterialApp', 'Scaffold', 'AppBar', 'Text', 'Center', 'Container', 'Padding',
    'Column', 'Row', 'Expanded', 'SizedBox', 'Stack', 'ListView', 'ListView.builder', 'ListTile',
    'ElevatedButton', 'TextButton', 'IconButton', 'Icon', 'Icons',
    'TextField', 'TextEditingController', 'InputDecoration',
    'Navigator.push', 'Navigator.pop', 'MaterialPageRoute',
    'EdgeInsets.all', 'BorderRadius.circular', 'BoxDecoration', 'Colors', 'TextStyle',
    'MainAxisAlignment', 'CrossAxisAlignment',
  ],

  bash: [
    'flutter doctor', 'flutter create', 'flutter run', 'flutter pub get', 'flutter pub add',
    'flutter build apk', 'flutter clean', 'flutter analyze', 'flutter test',
    'cd', 'ls', 'mkdir', 'rm', 'cp', 'mv', 'cat', 'echo', 'pwd',
    'git init', 'git clone', 'git add', 'git commit -m', 'git push', 'git pull', 'git status',
    'npm install', 'npm run', 'composer install', 'php artisan',
  ],
};

/** Noms affichés dans la barre de l'éditeur. */
const NOMS_LANGAGES: Record<string, string> = {
  html: 'HTML',
  css: 'CSS',
  javascript: 'JavaScript',
  java: 'Java',
  php: 'PHP',
  sql: 'SQL',
  dart: 'Dart',
  bash: 'Terminal',
};

@Component({
  selector: 'app-editeur-code',
  standalone: true,
  imports: [MatIcon],
  templateUrl: './editeur-code.html',
  styleUrl: './editeur-code.css',
})
export class EditeurCodeComponent implements AfterViewInit, OnDestroy {
  code = input<string>('');
  langage = input<string>('javascript');
  lectureSeule = input<boolean>(false);

  codeChange = output<string>();

  /** « Copié ! » affiché pendant 2 secondes après une copie. */
  readonly copie = signal(false);

  /** Nom du langage affiché dans la barre. */
  readonly libelleLangage = computed(() => {
    const langage = (this.langage() ?? '').toLowerCase();
    return NOMS_LANGAGES[langage] ?? langage.toUpperCase();
  });

  zoneEditeur = viewChild.required<ElementRef<HTMLDivElement>>('zoneEditeur');

  private editeur?: EditorView;

  /** Parties de la configuration remplaçables sans recréer l'éditeur. */
  private readonly compartimentLangage = new Compartment();
  private readonly compartimentSuggestions = new Compartment();
  private readonly compartimentLecture = new Compartment();

  constructor() {
    // Changement de langage : nouvelle coloration et nouvelles suggestions.
    effect(() => {
      const langage = this.langage();
      this.editeur?.dispatch({
        effects: [
          this.compartimentLangage.reconfigure(this.obtenirLangage(langage)),
          this.compartimentSuggestions.reconfigure(this.obtenirAutocompletion(langage)),
        ],
      });
    });

    // Passage en lecture seule ou en édition.
    effect(() => {
      const lectureSeule = this.lectureSeule();
      this.editeur?.dispatch({
        effects: this.compartimentLecture.reconfigure(EditorView.editable.of(!lectureSeule)),
      });
    });

    // Code modifié par le parent (ex. ouverture d'un autre bloc) : on remplace le contenu.
    effect(() => {
      const code = this.code() ?? '';
      const actuel = this.editeur?.state.doc.toString();
      if (this.editeur && actuel !== code) {
        this.editeur.dispatch({ changes: { from: 0, to: actuel!.length, insert: code } });
      }
    });
  }

  ngAfterViewInit(): void {
    this.creerEditeur();
  }

  private creerEditeur(): void {
    const etat = EditorState.create({
      doc: this.code() ?? '',
      extensions: [
        basicSetup,
        oneDark,
        this.compartimentLangage.of(this.obtenirLangage(this.langage())),
        this.compartimentSuggestions.of(this.obtenirAutocompletion(this.langage())),
        keymap.of(completionKeymap),
        this.compartimentLecture.of(EditorView.editable.of(!this.lectureSeule())),
        EditorView.updateListener.of((miseAJour) => {
          if (miseAJour.docChanged) {
            this.codeChange.emit(miseAJour.state.doc.toString());
          }
        }),
      ],
    });

    this.editeur = new EditorView({
      state: etat,
      parent: this.zoneEditeur().nativeElement,
    });
  }

  /** Extension de coloration syntaxique du langage choisi. */
  private obtenirLangage(langage: string) {
    switch ((langage ?? '').toLowerCase()) {
      case 'html':
        return html();
      case 'css':
        return css();
      case 'java':
        return java();
      case 'php':
        return php();
      case 'sql':
        return sql();
      case 'dart':
        return StreamLanguage.define(dart);
      case 'bash':
        return StreamLanguage.define(shell);
      case 'javascript':
      default:
        return javascript();
    }
  }

  /** Autocomplétion avec les mots du langage choisi. */
  private obtenirAutocompletion(langage: string) {
    const liste = SUGGESTIONS[(langage ?? '').toLowerCase()] ?? [];

    const source = (context: CompletionContext) => {
      // Lettres, chiffres, $, ?, <, >, -, @, . et : (pour '@override', 'Navigator.push', 'package:')
      const mot = context.matchBefore(/[\w$?<>\-@.:]*/);

      if (!mot || (mot.from === mot.to && !context.explicit)) {
        return null;
      }

      const recherche = mot.text.toLowerCase();
      const options = liste
        .filter((element) => element.toLowerCase().startsWith(recherche))
        .map((element) => ({ label: element, type: 'keyword' }));

      return options.length ? { from: mot.from, options } : null;
    };

    return autocompletion({ override: [source] });
  }

  /** Copie le code dans le presse-papiers. */
  copierCode(): void {
    if (!this.editeur) return;

    navigator.clipboard
      .writeText(this.editeur.state.doc.toString())
      .then(() => {
        this.copie.set(true);
        setTimeout(() => this.copie.set(false), 2000);
      })
      .catch((erreur) => console.error('Erreur lors de la copie du code :', erreur));
  }

  ngOnDestroy(): void {
    this.editeur?.destroy();
  }
}
