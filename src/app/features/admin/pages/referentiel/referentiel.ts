import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';

import { CodeListService } from '../../../../core/services/codelist.service';
import { CodeListValeur, TypeCodeList } from '../../../../core/models/codelist.model';

/** Libellés lisibles des types de liste (dictionnaire de données). */
const LIBELLES_TYPES: Record<string, string> = {
  RoleUser: 'Rôles des utilisateurs',
  StatutCompte: 'Statuts de compte',
  NiveauApprenant: 'Niveaux',
  StatutCours: 'Statuts des cours',
  StatutParcours: 'Statuts des parcours',
  StatutInscription: 'Statuts d’inscription',
  Periodicite: 'Périodicités',
  StatutAbonnement: 'Statuts d’abonnement',
  ModeQuiz: 'Modes de quiz',
  TypeQuestion: 'Types de question',
  StatutTentative: 'Statuts de tentative',
  MethodePaiement: 'Moyens de paiement',
  StatutPaiement: 'Statuts de paiement',
  StatutRendu: 'Statuts de rendu',
  Langue: 'Langues',
};

type ModeFormulaire = 'ajout' | 'modification';

/** Référentiel CodeList : listes de valeurs administrables sans redéploiement. */
@Component({
  selector: 'app-referentiel',
  standalone: true,
  imports: [FormsModule, MatIconModule],
  templateUrl: './referentiel.html',
  styleUrl: './referentiel.css',
})
export class ReferentielComponent implements OnInit {
  private service = inject(CodeListService);

  readonly types = signal<TypeCodeList[]>([]);
  readonly typeChoisi = signal<string | null>(null);
  readonly valeurs = signal<CodeListValeur[]>([]);
  readonly recherche = signal('');

  readonly chargementTypes = signal(true);
  readonly chargement = signal(false);
  readonly erreur = signal<string | null>(null);
  readonly message = signal<{ texte: string; erreur: boolean } | null>(null);
  readonly enCours = signal<number | null>(null); // id de la valeur en cours d'action

  // Fenêtre d'ajout / modification
  readonly mode = signal<ModeFormulaire | null>(null);
  readonly edition = signal<CodeListValeur | null>(null);
  readonly enregistrement = signal(false);
  readonly erreurFormulaire = signal<string | null>(null);
  formulaire = { value: '', description: '', ordre: null as number | null };

  /** Les valeurs triées par ordre, en recherche sur toutes les listes ou sur le type choisi. */
  readonly valeursAffichees = computed(() =>
    [...this.valeurs()].sort((a, b) => a.type.localeCompare(b.type) || a.ordre - b.ordre || a.id - b.id),
  );

  readonly enRecherche = computed(() => this.recherche().trim().length > 0);

  private minuterieRecherche?: ReturnType<typeof setTimeout>;
  private minuterieMessage?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.chargerTypes(true);
  }

  libelleType(type: string): string {
    return LIBELLES_TYPES[type] ?? type;
  }

  // ============== Chargement ==============

  chargerTypes(choisirPremier = false): void {
    this.service.types().subscribe({
      next: (types) => {
        this.types.set(types);
        this.chargementTypes.set(false);
        if (choisirPremier && types.length > 0 && !this.typeChoisi()) {
          this.choisirType(types[0].type);
        }
      },
      error: (e) => {
        this.chargementTypes.set(false);
        this.erreur.set(this.messageErreur(e));
      },
    });
  }

  chargerValeurs(): void {
    this.chargement.set(true);
    this.erreur.set(null);

    const type = this.enRecherche() ? null : this.typeChoisi();

    this.service.valeurs(type, this.recherche()).subscribe({
      next: (v) => {
        this.valeurs.set(v);
        this.chargement.set(false);
      },
      error: (e) => {
        this.chargement.set(false);
        this.erreur.set(this.messageErreur(e));
      },
    });
  }

  choisirType(type: string): void {
    this.recherche.set('');
    this.typeChoisi.set(type);
    this.chargerValeurs();
  }

  surRecherche(texte: string): void {
    this.recherche.set(texte);
    clearTimeout(this.minuterieRecherche);
    this.minuterieRecherche = setTimeout(() => this.chargerValeurs(), 300);
  }

  // ============== Actions ==============

  basculerActive(v: CodeListValeur): void {
    if (v.est_systeme || this.enCours()) return;

    this.enCours.set(v.id);
    const action = v.active ? this.service.desactiver(v.id) : this.service.activer(v.id);

    action.subscribe({
      next: (maj) => {
        this.remplacer(maj);
        this.enCours.set(null);
        this.afficher(maj.active ? `${maj.value} est de nouveau proposée.` : `${maj.value} n’est plus proposée dans les formulaires.`);
        this.chargerTypes();
      },
      error: (e) => {
        this.enCours.set(null);
        this.afficher(this.messageErreur(e), true);
      },
    });
  }

  supprimer(v: CodeListValeur): void {
    if (!v.supprimable || this.enCours()) return;
    if (!confirm(`Supprimer définitivement la valeur ${v.value} ?`)) return;

    this.enCours.set(v.id);
    this.service.supprimer(v.id).subscribe({
      next: () => {
        this.valeurs.update((liste) => liste.filter((x) => x.id !== v.id));
        this.enCours.set(null);
        this.afficher(`${v.value} a été supprimée.`);
        this.chargerTypes();
      },
      error: (e) => {
        this.enCours.set(null);
        this.afficher(this.messageErreur(e), true);
      },
    });
  }

  // ============== Fenêtre ajout / modification ==============

  ouvrirAjout(): void {
    if (!this.typeChoisi()) return;
    this.formulaire = { value: '', description: '', ordre: null };
    this.edition.set(null);
    this.erreurFormulaire.set(null);
    this.mode.set('ajout');
  }

  ouvrirModification(v: CodeListValeur): void {
    if (v.est_systeme) return;
    this.formulaire = { value: v.value, description: v.description ?? '', ordre: v.ordre };
    this.edition.set(v);
    this.erreurFormulaire.set(null);
    this.mode.set('modification');
  }

  fermer(): void {
    if (this.enregistrement()) return;
    this.mode.set(null);
  }

  /** La value est mise en majuscules au fil de la saisie (ex. orange money → ORANGE_MONEY). */
  surSaisieValue(texte: string): void {
    this.formulaire.value = texte.toUpperCase().replace(/\s+/g, '_');
  }

  enregistrer(): void {
    const description = this.formulaire.description.trim() || null;
    const ordre = this.formulaire.ordre || null;

    if (this.mode() === 'ajout') {
      const value = this.formulaire.value.trim();
      if (!/^[A-Z][A-Z0-9_]*$/.test(value)) {
        this.erreurFormulaire.set('La valeur commence par une lettre et ne contient que des lettres, chiffres et « _ ».');
        return;
      }

      this.enregistrement.set(true);
      this.service.ajouter({ type: this.typeChoisi()!, value, description, ordre }).subscribe({
        next: (v) => {
          this.enregistrement.set(false);
          this.mode.set(null);
          this.valeurs.update((liste) => [...liste, v]);
          this.afficher(`${v.value} a été ajoutée.`);
          this.chargerTypes();
        },
        error: (e) => {
          this.enregistrement.set(false);
          this.erreurFormulaire.set(this.messageErreur(e));
        },
      });
      return;
    }

    const cible = this.edition();
    if (!cible) return;

    this.enregistrement.set(true);
    this.service.modifier(cible.id, { description, ordre }).subscribe({
      next: (v) => {
        this.enregistrement.set(false);
        this.mode.set(null);
        this.remplacer(v);
        this.afficher(`${v.value} a été modifiée.`);
      },
      error: (e) => {
        this.enregistrement.set(false);
        this.erreurFormulaire.set(this.messageErreur(e));
      },
    });
  }

  // ============== Outils ==============

  private remplacer(v: CodeListValeur): void {
    this.valeurs.update((liste) => liste.map((x) => (x.id === v.id ? v : x)));
  }

  private afficher(texte: string, erreur = false): void {
    this.message.set({ texte, erreur });
    clearTimeout(this.minuterieMessage);
    this.minuterieMessage = setTimeout(() => this.message.set(null), 4000);
  }

  private messageErreur(e: unknown): string {
    if (e instanceof HttpErrorResponse) {
      const erreurs = e.error?.errors as Record<string, string[]> | undefined;
      if (erreurs) return Object.values(erreurs).flat()[0] ?? 'Données invalides.';
      if (e.error?.message) return e.error.message;
      if (e.status === 0) return 'Serveur injoignable.';
    }
    return 'Une erreur est survenue.';
  }
}
