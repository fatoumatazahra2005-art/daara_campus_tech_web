import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { AdminUtilisateurService } from '../../../../../core/services/admin-utilisateur.service';
import { DonneesUtilisateur, genererMotDePasse, roleDe } from '../../../../../core/models/admin-utilisateur.model';

type RoleCreable = 'ENCADREUR' | 'ADMIN';

@Component({
  selector: 'app-utilisateur-form',
  standalone: true,
  imports: [FormsModule, RouterLink, MatIcon],
  templateUrl: './utilisateur-form.html',
  styleUrl: './utilisateur-form.css',
})
export class UtilisateurForm implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(AdminUtilisateurService);
  private snack = inject(MatSnackBar);

  id = signal<number | null>(null);
  modeEdition = computed(() => this.id() !== null);

  chargement = signal(false);
  enregistrement = signal(false);
  erreur = signal('');
  erreurs = signal<Record<string, string>>({});
  nonModifiable = signal('');

  afficherMdp = signal(false);
  mdpCopie = signal(false);

  f = {
    role: 'ENCADREUR' as RoleCreable,
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    password: '',
    password_confirmation: '',
    specialite: '',
  };

  readonly rolesCreation: { valeur: RoleCreable; titre: string; description: string; icone: string }[] = [
    {
      valeur: 'ENCADREUR',
      titre: 'Encadreur',
      description: 'Crée et soumet des cours, suit ses apprenants et corrige leurs rendus.',
      icone: 'co_present',
    },
    {
      valeur: 'ADMIN',
      titre: 'Administrateur',
      description: 'Valide les cours, gère les comptes et pilote la plateforme.',
      icone: 'admin_panel_settings',
    },
  ];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.id.set(id);
      this.charger(id);
    }
  }

  private charger(id: number): void {
    this.chargement.set(true);

    this.service
      .consulter(id)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (u) => {
          const role = roleDe(u);
          if (role !== 'ADMIN' && role !== 'ENCADREUR') {
            this.nonModifiable.set(
              "Les apprenants gèrent leur profil depuis l'application mobile. Depuis l'administration, vous pouvez changer leur niveau, leur statut ou leur mot de passe.",
            );
          }
          this.f = {
            ...this.f,
            role: (role === 'ADMIN' ? 'ADMIN' : 'ENCADREUR'),
            nom: u.nom ?? '',
            prenom: u.prenom ?? '',
            email: u.email ?? '',
            telephone: u.telephone ?? '',
            specialite: u.encadreur?.specialite ?? '',
          };
        },
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  // ============== Mot de passe ==============

  genererMdp(): void {
    const mdp = genererMotDePasse();
    this.f.password = mdp;
    this.f.password_confirmation = mdp;
    this.afficherMdp.set(true);
    this.effacer('password');
    this.effacer('password_confirmation');
  }

  copierMdp(): void {
    if (!this.f.password) return;
    navigator.clipboard?.writeText(this.f.password).then(() => {
      this.mdpCopie.set(true);
      setTimeout(() => this.mdpCopie.set(false), 2000);
    });
  }

  // ============== Validation ==============

  erreurChamp(champ: string): string {
    return this.erreurs()[champ] ?? '';
  }

  effacer(champ: string): void {
    if (!this.erreurs()[champ]) return;
    const copie = { ...this.erreurs() };
    delete copie[champ];
    this.erreurs.set(copie);
  }

  private valider(): boolean {
    const e: Record<string, string> = {};
    const f = this.f;

    if (!f.prenom.trim()) e['prenom'] = 'Le prénom est obligatoire.';
    if (!f.nom.trim()) e['nom'] = 'Le nom est obligatoire.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e['email'] = 'Adresse e-mail invalide.';
    if (f.role === 'ENCADREUR' && !f.specialite.trim()) e['specialite'] = 'La spécialité est obligatoire pour un encadreur.';

    if (!this.modeEdition()) {
      if (f.password.length < 8) e['password'] = 'Au moins 8 caractères.';
      if (f.password !== f.password_confirmation) e['password_confirmation'] = 'Les deux mots de passe ne correspondent pas.';
    }

    this.erreurs.set(e);
    return Object.keys(e).length === 0;
  }

  // ============== Enregistrement ==============

  enregistrer(): void {
    this.erreur.set('');
    if (this.nonModifiable() || !this.valider()) return;

    const f = this.f;
    const donnees: DonneesUtilisateur = {
      nom: f.nom.trim(),
      prenom: f.prenom.trim(),
      email: f.email.trim().toLowerCase(),
      telephone: f.telephone.trim() || null,
      specialite: f.role === 'ENCADREUR' ? f.specialite.trim() : null,
    };

    if (!this.modeEdition()) {
      donnees.role = f.role;
      donnees.password = f.password;
      donnees.password_confirmation = f.password_confirmation;
    }

    this.enregistrement.set(true);

    const requete = this.modeEdition()
      ? this.service.modifier(this.id()!, donnees)
      : this.service.creer(donnees);

    requete.pipe(finalize(() => this.enregistrement.set(false))).subscribe({
      next: (u) => {
        this.snack.open(
          this.modeEdition() ? 'Compte mis à jour.' : `Compte de ${donnees.prenom} ${donnees.nom} créé.`,
          'OK',
          { duration: 3500 },
        );
        this.router.navigate(['/admin/utilisateurs/details', u?.id ?? this.id()]);
      },
      error: (err: HttpErrorResponse) => {
        // Erreurs de validation Laravel (422) : affichées sous chaque champ.
        const champs = err.error?.errors as Record<string, string[]> | undefined;
        if (err.status === 422 && champs) {
          this.erreurs.set(Object.fromEntries(Object.entries(champs).map(([k, v]) => [k, v[0]])));
          this.erreur.set('Corrigez les champs indiqués.');
        } else {
          this.erreur.set(texteErreur(err));
        }
      },
    });
  }
}
