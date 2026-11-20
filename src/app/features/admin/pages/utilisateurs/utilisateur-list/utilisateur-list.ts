import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { AuthService } from '../../../../../core/services/auth.service';
import { AdminUtilisateurService } from '../../../../../core/services/admin-utilisateur.service';
import {
  ActionCompte, ROLES, RoleUtilisateur, STATUTS_COMPTE, StatutCompte, UtilisateurAdmin,
  actionsStatut, initiales, nomComplet, peutModifier, peutSupprimer, roleDe, statutDe,
} from '../../../../../core/models/admin-utilisateur.model';
import { Confirmation } from '../../../../../shared/confirmation/confirmation';

interface Demande {
  utilisateur: UtilisateurAdmin;
  action: ActionCompte | 'supprimer';
}

@Component({
  selector: 'app-utilisateurs',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MatIcon, MatMenuModule, Confirmation],
  templateUrl: './utilisateur-list.html',
  styleUrl: './utilisateur-list.css',
})
export class UtilisateursComponent implements OnInit {
  private service = inject(AdminUtilisateurService);
  private auth = inject(AuthService);
  private snack = inject(MatSnackBar);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly roles = ROLES;
  readonly statuts = STATUTS_COMPTE;
  readonly nomComplet = nomComplet;
  readonly initiales = initiales;
  readonly roleDe = roleDe;
  readonly statutDe = statutDe;
  readonly peutModifier = peutModifier;

  utilisateurs = signal<UtilisateurAdmin[]>([]);
  chargement = signal(false);
  erreur = signal('');

  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);

  role = signal<RoleUtilisateur | null>(null);
  statut = signal<StatutCompte | null>(null);
  recherche = signal('');
  private recherche$ = new Subject<string>();

  demande = signal<Demande | null>(null);
  actionEnCours = signal(false);

  readonly ongletsRole: { valeur: RoleUtilisateur | null; libelle: string; icone: string }[] = [
    { valeur: null, libelle: 'Tous', icone: 'groups' },
    { valeur: 'APPRENANT', libelle: 'Apprenants', icone: 'school' },
    { valeur: 'ENCADREUR', libelle: 'Encadreurs', icone: 'co_present' },
    { valeur: 'ADMIN', libelle: 'Admins', icone: 'admin_panel_settings' },
  ];

  readonly filtresStatut: { valeur: StatutCompte | null; libelle: string }[] = [
    { valeur: null, libelle: 'Tous les statuts' },
    { valeur: 'ACTIF', libelle: 'Actifs' },
    { valeur: 'BLOQUE', libelle: 'Bloqués' },
    { valeur: 'DESACTIVE', libelle: 'Désactivés' },
  ];

  moiId = computed<number | null>(() => (this.auth as any).utilisateur?.()?.id ?? null);
  pages = computed(() => Array.from({ length: this.dernierePage() }, (_, i) => i + 1));

  constructor() {
    this.recherche$.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => this.charger(1));
  }

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.role.set((q.get('role') as RoleUtilisateur) || null);
    this.statut.set((q.get('statut') as StatutCompte) || null);
    this.charger();
  }

  charger(page = 1): void {
    this.chargement.set(true);
    this.erreur.set('');

    this.service
      .lister({ page, recherche: this.recherche(), role: this.role(), statut: this.statut() })
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (r) => {
          this.utilisateurs.set(r.data ?? []);
          this.page.set(r.current_page ?? 1);
          this.dernierePage.set(r.last_page ?? 1);
          this.total.set(r.total ?? 0);
        },
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  choisirRole(role: RoleUtilisateur | null): void {
    this.role.set(role);
    this.synchroniserUrl();
    this.charger(1);
  }

  choisirStatut(statut: StatutCompte | null): void {
    this.statut.set(statut);
    this.synchroniserUrl();
    this.charger(1);
  }

  surRecherche(texte: string): void {
    this.recherche.set(texte);
    this.recherche$.next(texte);
  }

  allerPage(p: number): void {
    if (p < 1 || p > this.dernierePage() || p === this.page()) return;
    this.charger(p);
  }

  private synchroniserUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { role: this.role(), statut: this.statut() },
      replaceUrl: true,
    });
  }

  // ============== Actions ==============

  actions(u: UtilisateurAdmin): ActionCompte[] {
    return actionsStatut(u, this.moiId());
  }

  peutSupprimer(u: UtilisateurAdmin): boolean {
    return peutSupprimer(u, this.moiId());
  }

  demander(utilisateur: UtilisateurAdmin, action: ActionCompte | 'supprimer'): void {
    this.demande.set({ utilisateur, action });
  }

  titreDemande(d: Demande): string {
    const nom = nomComplet(d.utilisateur);
    return d.action === 'supprimer' ? `Supprimer le compte de ${nom} ?` : `${d.action.libelle} le compte de ${nom} ?`;
  }

  messageDemande(d: Demande): string {
    return d.action === 'supprimer'
      ? "La suppression n'est possible que si le compte n'a aucune activité. Sinon, désactivez-le (RG32)."
      : d.action.explication;
  }

  confirmer(): void {
    const d = this.demande();
    if (!d) return;

    this.actionEnCours.set(true);
    const nom = nomComplet(d.utilisateur);

    const requete = d.action === 'supprimer'
      ? this.service.supprimer(d.utilisateur.id)
      : this.service.changerStatut(d.utilisateur.id, d.action.action);

    requete.pipe(finalize(() => this.actionEnCours.set(false))).subscribe({
      next: () => {
        this.demande.set(null);
        this.snack.open(
          d.action === 'supprimer' ? `Compte de ${nom} supprimé.` : `${d.action.libelle} : ${nom}.`,
          'OK',
          { duration: 3500 },
        );
        // Dernier élément de la page supprimé : revenir à la page précédente.
        const page = d.action === 'supprimer' && this.utilisateurs().length === 1 && this.page() > 1
          ? this.page() - 1
          : this.page();
        this.charger(page);
      },
      error: (err) => {
        this.demande.set(null);
        this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 });
      },
    });
  }
}
