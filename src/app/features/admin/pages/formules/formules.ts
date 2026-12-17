
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIcon } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../core/interceptors/error.interceptor';
import { FormuleAdminService } from '../../../../core/services/formule-admin.service';
import {
  DonneesFormule,
  Formule,
  PERIODICITES,
  Periodicite,
} from '../../../../core/models/formule.model';
import { Confirmation } from '../../../../shared/confirmation/confirmation';

type FiltreEtat = 'TOUTES' | 'ACTIVES' | 'INACTIVES';

@Component({
  selector: 'app-formules',
  standalone: true,
  imports: [DecimalPipe, FormsModule, MatIcon, MatMenuModule, Confirmation],
  templateUrl: './formules.html',
  styleUrl: './formules.css',
})
export class FormulesComponent implements OnInit {
  private service = inject(FormuleAdminService);
  private snack = inject(MatSnackBar);

  readonly periodicites = PERIODICITES;
  readonly listePeriodicites = Object.keys(PERIODICITES) as Periodicite[];

  formules = signal<Formule[]>([]);
  chargement = signal(true);
  erreur = signal('');

  filtreEtat = signal<FiltreEtat>('TOUTES');
  filtrePeriodicite = signal<Periodicite | null>(null);

  // Fenêtre : null = fermée, 'nouvelle' = création, sinon la formule modifiée.
  edition = signal<Formule | 'nouvelle' | null>(null);
  f: DonneesFormule = this.vide();
  erreurs = signal<Record<string, string>>({});
  erreurForm = signal('');
  enregistrement = signal(false);

  aSupprimer = signal<Formule | null>(null);
  suppressionEnCours = signal(false);
  basculeEnCours = signal<number | null>(null);

  compteurs = computed(() => ({
    TOUTES: this.formules().length,
    ACTIVES: this.formules().filter((x) => x.active).length,
    INACTIVES: this.formules().filter((x) => !x.active).length,
  }));

  filtrees = computed(() =>
    this.formules().filter((x) => {
      if (this.filtreEtat() === 'ACTIVES' && !x.active) return false;
      if (this.filtreEtat() === 'INACTIVES' && x.active) return false;

      if (
        this.filtrePeriodicite() &&
        x.periodicite !== this.filtrePeriodicite()
      ) {
        return false;
      }

      return true;
    }),
  );

  readonly onglets: { valeur: FiltreEtat; libelle: string }[] = [
    { valeur: 'TOUTES', libelle: 'Toutes' },
    { valeur: 'ACTIVES', libelle: 'En vente' },
    { valeur: 'INACTIVES', libelle: 'Retirées' },
  ];

  /**
   * Une formule déjà utilisée ne peut plus modifier ses conditions commerciales.
   * Elle est considérée comme utilisée si elle possède des abonnements
   * ou des périodes d'abonnement.
   */
  conditionsFigees = computed(() => {
    const cible = this.edition();

    return (
      cible !== null &&
      cible !== 'nouvelle' &&
      (
        (cible.abonnements_count ?? 0) > 0 ||
        (cible.periodes_count ?? 0) > 0
      )
    );
  });

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');

    this.service
      .lister()
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (liste) => this.formules.set(liste),
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  // ============== Affichage ==============

  suffixe(x: { periodicite: Periodicite | null }): string {
    return x.periodicite
      ? PERIODICITES[x.periodicite].suffixe
      : '';
  }

  /** Prix ramené au mois, pour comparer les formules. */
  prixMensuel(x: {
    prix: number;
    periodicite: Periodicite | null;
  }): number | null {
    if (!x.periodicite || x.periodicite === 'MENSUEL') {
      return null;
    }

    return Math.round(+x.prix / PERIODICITES[x.periodicite].mois);
  }

  // ============== Formulaire ==============

  private vide(): DonneesFormule {
    return {
      libelle: '',
      description: '',
      periodicite: 'MENSUEL',
      prix: 0,
      nb_echeances_max: 1,
      quota_hors_ligne: 0,
      jours_essai: 0,
      limite_chapitres_essai: null,
      active: true,
    };
  }

  ouvrirCreation(): void {
    this.f = this.vide();
    this.preparer('nouvelle');
  }

  ouvrirModification(x: Formule): void {
    this.f = {
      libelle: x.libelle,
      description: x.description ?? '',
      periodicite: x.periodicite ?? 'MENSUEL',
      prix: +x.prix,
      nb_echeances_max: x.nb_echeances_max ?? 1,
      quota_hors_ligne: x.quota_hors_ligne ?? 0,
      jours_essai: x.jours_essai ?? 0,
      limite_chapitres_essai: x.limite_chapitres_essai,
      active: x.active,
    };

    this.preparer(x);
  }

  private preparer(cible: Formule | 'nouvelle'): void {
    this.erreurs.set({});
    this.erreurForm.set('');
    this.edition.set(cible);
  }

  fermer(): void {
    if (!this.enregistrement()) {
      this.edition.set(null);
    }
  }

  effacer(champ: string): void {
    if (!this.erreurs()[champ]) return;

    const copie = { ...this.erreurs() };
    delete copie[champ];
    this.erreurs.set(copie);
  }

  private nombreOuNull(v: unknown): number | null {
    return v === null || v === undefined || v === ''
      ? null
      : +v;
  }

  enregistrer(): void {
    const e: Record<string, string> = {};

    const libelle = this.f.libelle.trim().replace(/\s+/g, ' ');

    // Validation du libellé.
    if (!libelle) {
      e['libelle'] = 'Le libellé est obligatoire.';
    }

    // Validation du prix.
    if (!Number.isFinite(+this.f.prix) || +this.f.prix <= 0) {
      e['prix'] = 'Le prix doit être supérieur à zéro.';
    }

    // Validation du nombre d'échéances.
    if (
      !Number.isInteger(+this.f.nb_echeances_max) ||
      +this.f.nb_echeances_max < 1 ||
      +this.f.nb_echeances_max > 3
    ) {
      e['nb_echeances_max'] = 'Le nombre d’échéances doit être compris entre 1 et 3.';
    }

    if (
      this.f.periodicite === 'MENSUEL' &&
      +this.f.nb_echeances_max > 1
    ) {
      e['nb_echeances_max'] =
        'Une formule mensuelle se paie en une seule fois.';
    }

    // Validation du quota hors ligne.
    const quota = this.nombreOuNull(this.f.quota_hors_ligne);

    if (
      quota === null ||
      !Number.isInteger(quota) ||
      quota < 0
    ) {
      e['quota_hors_ligne'] =
        'Le quota hors ligne doit être un nombre entier positif ou nul.';
    }

    // Validation de l'essai.
    const joursEssai = this.nombreOuNull(this.f.jours_essai);
    let limiteChapitres = this.nombreOuNull(
      this.f.limite_chapitres_essai,
    );

    if (
      joursEssai === null ||
      !Number.isInteger(joursEssai) ||
      joursEssai < 0
    ) {
      e['jours_essai'] =
        'La durée de l’essai doit être un nombre entier positif ou nul.';
    }

    if (joursEssai !== null && joursEssai > 0) {
      if (
        limiteChapitres === null ||
        !Number.isInteger(limiteChapitres) ||
        limiteChapitres < 1
      ) {
        e['limite_chapitres_essai'] =
          'Indiquez combien de chapitres sont accessibles pendant l’essai.';
      }
    } else {
      // Sans essai, aucune limite de chapitres d'essai.
      limiteChapitres = null;
    }

    // Vérification du doublon de libellé.
    const cible = this.edition();

    const doublon = this.formules().find(
      (x) =>
        x.libelle.trim().toLowerCase() === libelle.toLowerCase() &&
        (cible === 'nouvelle' || x.id !== cible?.id),
    );

    if (doublon) {
      e['libelle'] = `Une formule « ${doublon.libelle} » existe déjà.`;
    }

    this.erreurs.set(e);

    if (Object.keys(e).length) return;

    // Préparation des données à envoyer à Laravel.
    const donnees: DonneesFormule = {
      libelle,
      description: this.f.description?.trim() || null,
      periodicite: this.f.periodicite,
      prix: +this.f.prix,
      nb_echeances_max: +this.f.nb_echeances_max,
      quota_hors_ligne: quota,
      jours_essai: joursEssai,
      limite_chapitres_essai: limiteChapitres,
      active: this.f.active,
    };

    const requete =
      cible === 'nouvelle' || cible === null
        ? this.service.creer(donnees)
        : this.service.modifier(cible.id, donnees);

    this.enregistrement.set(true);

    requete
      .pipe(finalize(() => this.enregistrement.set(false)))
      .subscribe({
        next: () => {
          this.snack.open(
            cible === 'nouvelle'
              ? `Formule « ${libelle} » créée.`
              : 'Formule mise à jour.',
            'OK',
            { duration: 3000 },
          );

          this.edition.set(null);
          this.charger();
        },

        error: (err: HttpErrorResponse) => {
          const champs = err.error?.errors as
            | Record<string, string[]>
            | undefined;

          if (err.status === 422 && champs) {
            // periodicite_id → affiché sous le choix de périodicité.
            this.erreurs.set(
              Object.fromEntries(
                Object.entries(champs).map(([k, v]) => [
                  k === 'periodicite_id' ? 'periodicite' : k,
                  v[0],
                ]),
              ),
            );
          } else {
            this.erreurForm.set(texteErreur(err));
          }
        },
      });
  }

  // ============== Mise en vente / retrait ==============

  basculerActive(x: Formule): void {
    this.basculeEnCours.set(x.id);

    this.service
      .modifier(x.id, { active: !x.active })
      .pipe(finalize(() => this.basculeEnCours.set(null)))
      .subscribe({
        next: (maj) => {
          this.formules.update((liste) =>
            liste.map((y) =>
              y.id === x.id
                ? {
                  ...y,
                  ...maj,
                  abonnements_count: y.abonnements_count,
                  periodes_count: y.periodes_count,
                }
                : y,
            ),
          );

          this.snack.open(
            maj.active
              ? `« ${x.libelle} » est de nouveau en vente.`
              : `« ${x.libelle} » est retirée de la vente. Les abonnés actuels ne sont pas affectés.`,
            'OK',
            { duration: 4000 },
          );
        },

        error: (err) =>
          this.snack.open(texteErreur(err), 'Fermer', {
            duration: 6000,
          }),
      });
  }

  // ============== Suppression ==============

  confirmerSuppression(): void {
    const x = this.aSupprimer();

    if (!x) return;

    this.suppressionEnCours.set(true);

    this.service
      .supprimer(x.id)
      .pipe(finalize(() => this.suppressionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.aSupprimer.set(null);

          this.formules.update((liste) =>
            liste.filter((y) => y.id !== x.id),
          );

          this.snack.open(
            `« ${x.libelle} » supprimée.`,
            'OK',
            { duration: 3000 },
          );
        },

        error: (err) => {
          this.aSupprimer.set(null);

          this.snack.open(texteErreur(err), 'Fermer', {
            duration: 6000,
          });
        },
      });
  }
}
