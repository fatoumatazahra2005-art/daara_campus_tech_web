
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';

import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';

import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';

@Component({
  selector: 'app-editeur-riche',
  standalone: true,
  template: `
    <div class="rounded-lg border border-slate-300 bg-white">

      <!-- Barre d'outils -->
      <div class="flex flex-wrap items-center gap-1 border-b border-slate-200 p-2">

        <!-- Style du texte -->
        <select
          class="rounded border border-slate-300 px-2 py-1 text-sm"
          (change)="style($any($event.target).value)"
        >
          <option value="p">Paragraphe</option>
          <option value="1">Titre 1</option>
          <option value="2">Titre 2</option>
          <option value="3">Titre 3</option>
        </select>

        <!-- Gras -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm font-bold"
          [class.bg-indigo-100]="actif('bold')"
          (click)="activerGras()"
          aria-label="Gras"
          title="Gras"
        >
          G
        </button>

        <!-- Italique -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm italic"
          [class.bg-indigo-100]="actif('italic')"
          (click)="activerItalique()"
          aria-label="Italique"
          title="Italique"
        >
          I
        </button>

        <!-- Souligné -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm underline"
          [class.bg-indigo-100]="actif('underline')"
          (click)="activerSouligne()"
          title="Souligner"
        >
          U
        </button>

        <!-- Barré -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm line-through"
          [class.bg-indigo-100]="actif('strike')"
          (click)="activerBarre()"
          title="Texte barré"
        >
          S
        </button>

        <!-- Surlignage -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          [class.bg-indigo-100]="actif('highlight')"
          (click)="activerSurlignage()"
          title="Surligner"
        >
          🖍️
        </button>

        <span class="mx-1 h-6 border-l border-slate-300"></span>

        <!-- Liste à puces -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          [class.bg-indigo-100]="actif('bulletList')"
          (click)="activerListe()"
          title="Liste à puces"
        >
          • Liste
        </button>

        <!-- Liste numérotée -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          [class.bg-indigo-100]="actif('orderedList')"
          (click)="activerListeNumerotee()"
          title="Liste numérotée"
        >
          1. Liste
        </button>

        <!-- Code -->
        <button
          type="button"
          class="rounded px-2 py-1 font-mono text-sm"
          [class.bg-indigo-100]="actif('code')"
          (click)="activerCode()"
          title="Code"
        >
          &lt;/&gt;
        </button>

        <!-- Citation -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          [class.bg-indigo-100]="actif('blockquote')"
          (click)="activerCitation()"
          title="Citation"
        >
          ❝ Citation
        </button>

        <!-- Séparateur -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          (click)="ajouterSeparateur()"
          title="Ajouter un séparateur"
        >
          ―
        </button>

        <span class="mx-1 h-6 border-l border-slate-300"></span>

        <!-- Alignement -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          [class.bg-indigo-100]="actif('paragraph', { textAlign: 'left' })"
          (click)="alignerGauche()"
          title="Aligner à gauche"
        >
          ⇤
        </button>

        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          (click)="alignerCentre()"
          title="Centrer"
        >
          ☰
        </button>

        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          (click)="alignerDroite()"
          title="Aligner à droite"
        >
          ⇥
        </button>

        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          (click)="justifierTexte()"
          title="Justifier"
        >
          ☷
        </button>

        <span class="mx-1 h-6 border-l border-slate-300"></span>

        <!-- Annuler -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          (click)="annuler()"
          title="Annuler"
        >
          ↶
        </button>

        <!-- Rétablir -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm"
          (click)="retablir()"
          title="Rétablir"
        >
          ↷
        </button>

        <!-- Effacer le formatage -->
        <button
          type="button"
          class="rounded px-2 py-1 text-sm text-red-600"
          (click)="effacerFormatage()"
          title="Effacer le formatage"
        >
          Effacer
        </button>

      </div>

      <!-- Zone de rédaction -->
      <div #zone></div>

    </div>
  `
})
export class EditeurRicheComponent implements AfterViewInit, OnDestroy {

  // Contenu reçu du composant parent
  contenu = input<string>('');

  // Événement envoyé au composant parent
  contenuChange = output<string>();

  // Zone HTML de l'éditeur
  private zone = viewChild.required<ElementRef<HTMLElement>>('zone');

  // Rafraîchir l'état des boutons
  private tick = signal(0);

  // Instance de Tiptap
  editor?: Editor;

  // Initialisation de l'éditeur
  ngAfterViewInit(): void {

    this.editor = new Editor({

      element: this.zone().nativeElement,

      extensions: [
        StarterKit.configure({
          heading: {
            levels: [1, 2, 3]
          }
        }),

        Underline,

        Highlight,

        TextAlign.configure({
          types: ['heading', 'paragraph']
        })
      ],

      content: this.contenu(),

      editorProps: {
        attributes: {
          class: 'contenu-riche min-h-[120px] p-3 focus:outline-none'
        }
      },

      // Envoyer le contenu HTML au parent
      onUpdate: ({ editor }) => {
        this.contenuChange.emit(editor.getHTML());
      },

      // Actualiser les boutons actifs
      onTransaction: () => {
        this.tick.update(n => n + 1);
      }
    });
  }

  // Détruire l'éditeur
  ngOnDestroy(): void {
    this.editor?.destroy();
  }

  // Vérifier si un format est actif
  actif(
    nom: string,
    attrs?: Record<string, unknown>
  ): boolean {

    this.tick();

    return this.editor?.isActive(nom, attrs) ?? false;
  }

  // Mettre le texte en gras
  activerGras(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleBold().run();
  }

  // Mettre le texte en italique
  activerItalique(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleItalic().run();
  }

  // Souligner le texte
  activerSouligne(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleUnderline().run();
  }

  // Barrer le texte
  activerBarre(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleStrike().run();
  }

  // Surligner le texte
  activerSurlignage(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleHighlight().run();
  }

  // Ajouter une liste à puces
  activerListe(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleBulletList().run();
  }

  // Ajouter une liste numérotée
  activerListeNumerotee(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleOrderedList().run();
  }

  // Mettre le texte sous forme de code
  activerCode(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleCode().run();
  }

  // Ajouter une citation
  activerCitation(): void {
    if (!this.editor) return;

    this.editor.chain().focus().toggleBlockquote().run();
  }

  // Ajouter une ligne horizontale
  ajouterSeparateur(): void {
    if (!this.editor) return;

    this.editor.chain().focus().setHorizontalRule().run();
  }

  // Aligner à gauche
  alignerGauche(): void {
    if (!this.editor) return;

    this.editor.chain().focus().setTextAlign('left').run();
  }

  // Centrer le texte
  alignerCentre(): void {
    if (!this.editor) return;

    this.editor.chain().focus().setTextAlign('center').run();
  }

  // Aligner à droite
  alignerDroite(): void {
    if (!this.editor) return;

    this.editor.chain().focus().setTextAlign('right').run();
  }

  // Justifier le texte
  justifierTexte(): void {
    if (!this.editor) return;

    this.editor.chain().focus().setTextAlign('justify').run();
  }

  // Annuler la dernière action
  annuler(): void {
    if (!this.editor) return;

    this.editor.chain().focus().undo().run();
  }

  // Rétablir la dernière action annulée
  retablir(): void {
    if (!this.editor) return;

    this.editor.chain().focus().redo().run();
  }

  // Effacer le formatage
  effacerFormatage(): void {
    if (!this.editor) return;

    this.editor.chain().focus().unsetAllMarks().clearNodes().run();
  }

  // Changer le style du texte
  style(valeur: string): void {

    if (!this.editor) return;

    const chaine = this.editor.chain().focus();

    if (valeur === 'p') {

      chaine.setParagraph().run();

    } else {

      const niveau = Number(valeur);

      if (niveau >= 1 && niveau <= 3) {

        chaine.setHeading({
          level: niveau as 1 | 2 | 3
        }).run();

      }
    }
  }
}
