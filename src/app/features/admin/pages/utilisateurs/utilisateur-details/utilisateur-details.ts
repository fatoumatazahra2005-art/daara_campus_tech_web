import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { AuthService } from '../../../../../core/services/auth.service';
import { AdminUtilisateurService } from '../../../../../core/services/admin-utilisateur.service';
import {
  ActionCompte, NIVEAUX_APPRENANT, NiveauApprenant, ROLES, STATUTS_COMPTE, UtilisateurAdmin,
  actionsStatut, genererMotDePasse, initiales, nomComplet, peutModifier, peutSupprimer, roleDe, statutDe,
} from '../../../../../core/models/admin-utilisateur.model';
import { Confirmation } from '../../../../../shared/confirmation/confirmation';

@Component({
  selector: 'app-utilisateur-details',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, MatIcon, Confirmation],
  templateUrl: './utilisateur-details.html',
  styleUrl: './utilisateur-details.css',
})
export class UtilisateurDetails implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(AdminUtilisateurService);
  private auth = inject(AuthService);
  private snack = inject(MatSnackBar);

  readonly roles = ROLES;
  readonly statuts = STATUTS_COMPTE;
  readonly niveaux = Object.entries(NIVEAUX_APPRENANT) as [NiveauApprenant, string][];

  utilisateur = signal<UtilisateurAdmin | null>(null);
  chargement = signal(true);
  erreur = signal('');

  moiId = computed<number | null>(() => (this.auth as any).utilisateur?.()?.id ?? null);

  role = computed(() => roleDe(this.utilisateur()));
  statut = computed(() => statutDe(this.utilisateur()));
  nom = computed(() => nomComplet(this.utilisateur()));
  initiales = computed(() => initiales(this.utilisateur()));
  estMoi = computed(() => this.utilisateur()?.id === this.moiId());

  actions = computed<ActionCompte[]>(() => {
    const u = this.utilisateur();
    return u ? actionsStatut(u, this.moiId()) : [];
  });

  modifiable = computed(() => !!this.utilisateur() && peutModifier(this.utilisateur()!));
  supprimable = computed(() => !!this.utilisateur() && peutSupprimer(this.utilisateur()!, this.moiId()));

  niveauActuel = computed(() => (this.utilisateur()?.apprenant?.niveau?.value ?? null) as NiveauApprenant | null);

  // Confirmation statut / suppression
  demande = signal<ActionCompte | 'supprimer' | null>(null);
  actionEnCours = signal(false);

  // Réinitialisation du mot de passe
  fenetreMdp = signal(false);
  mdp = '';
  mdpConfirmation = '';
  afficherMdp = signal(false);
  erreurMdp = signal('');

  niveauEnCours = signal<NiveauApprenant | null>(null);

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.erreur.set('Identifiant invalide.');
      this.chargement.set(false);
      return;
    }

    this.chargement.set(true);
    this.service
      .consulter(id)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (u) => this.utilisateur.set(u),
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  // ============== Statut et suppression ==============

  titreDemande(d: ActionCompte | 'supprimer'): string {
    return d === 'supprimer' ? `Supprimer le compte de ${this.nom()} ?` : `${d.libelle} le compte de ${this.nom()} ?`;
  }

  messageDemande(d: ActionCompte | 'supprimer'): string {
    return d === 'supprimer'
      ? "La suppression n'est possible que si le compte n'a aucune activité. Sinon, désactivez-le (RG32)."
      : d.explication;
  }

  confirmer(): void {
    const d = this.demande();
    const u = this.utilisateur();
    if (!d || !u) return;

    this.actionEnCours.set(true);

    if (d === 'supprimer') {
      this.service.supprimer(u.id).pipe(finalize(() => this.actionEnCours.set(false))).subscribe({
        next: () => {
          this.snack.open(`Compte de ${this.nom()} supprimé.`, 'OK', { duration: 3500 });
          this.router.navigate(['/admin/utilisateurs']);
        },
        error: (err) => {
          this.demande.set(null);
          this.snack.open(texteErreur(err), 'Fermer', { duration: 7000 });
        },
      });
      return;
    }

    this.service.changerStatut(u.id, d.action).pipe(finalize(() => this.actionEnCours.set(false))).subscribe({
      next: (maj) => {
        this.demande.set(null);
        this.utilisateur.set(maj);
        this.snack.open(`${d.libelle} : ${this.nom()}.`, 'OK', { duration: 3500 });
      },
      error: (err) => {
        this.demande.set(null);
        this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 });
      },
    });
  }

  // ============== Mot de passe ==============

  ouvrirMdp(): void {
    this.mdp = '';
    this.mdpConfirmation = '';
    this.erreurMdp.set('');
    this.afficherMdp.set(false);
    this.fenetreMdp.set(true);
  }

  genererMdp(): void {
    this.mdp = this.mdpConfirmation = genererMotDePasse();
    this.afficherMdp.set(true);
    this.erreurMdp.set('');
  }

  reinitialiserMdp(): void {
    const u = this.utilisateur();
    if (!u) return;

    if (this.mdp.length < 8) return this.erreurMdp.set('Au moins 8 caractères.');
    if (this.mdp !== this.mdpConfirmation) return this.erreurMdp.set('Les deux mots de passe ne correspondent pas.');

    this.actionEnCours.set(true);
    this.service
      .reinitialiserMotDePasse(u.id, this.mdp, this.mdpConfirmation)
      .pipe(finalize(() => this.actionEnCours.set(false)))
      .subscribe({
        next: () => {
          navigator.clipboard?.writeText(this.mdp).catch(() => undefined);
          this.fenetreMdp.set(false);
          this.snack.open('Mot de passe réinitialisé (copié dans le presse-papiers). L’utilisateur a été déconnecté.', 'OK', { duration: 5000 });
        },
        error: (err) => this.erreurMdp.set(texteErreur(err)),
      });
  }

  // ============== Niveau (apprenant) ==============

  changerNiveau(niveau: NiveauApprenant): void {
    const u = this.utilisateur();
    if (!u || niveau === this.niveauActuel() || this.niveauEnCours()) return;

    this.niveauEnCours.set(niveau);
    this.service
      .modifierNiveau(u.id, niveau)
      .pipe(finalize(() => this.niveauEnCours.set(null)))
      .subscribe({
        next: (maj) => {
          this.utilisateur.set(maj);
          this.snack.open(`Niveau : ${NIVEAUX_APPRENANT[niveau]}.`, 'OK', { duration: 3000 });
        },
        error: (err) => this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 }),
      });
  }
}
