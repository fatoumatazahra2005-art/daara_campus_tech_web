import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../core/services/auth.service';
import { ProfilService } from '../../core/services/profil.service';
import { Profil } from '../../core/models/profil.model';

/** « Mon profil » de l'administrateur et de l'encadreur. */
@Component({
  selector: 'app-mon-profil',
  standalone: true,
  imports: [FormsModule, MatIconModule, DatePipe],
  templateUrl: './mon-profil.html',
  styleUrl: './mon-profil.css',
})
export class MonProfilComponent implements OnInit {
  private service = inject(ProfilService);
  private auth = inject(AuthService);

  readonly profil = signal<Profil | null>(null);
  readonly chargement = signal(true);
  readonly erreurChargement = signal<string | null>(null);

  readonly estEncadreur = computed(() => this.profil()?.role === 'ENCADREUR');
  readonly initiales = computed(() => {
    const p = this.profil();
    return p ? `${p.prenom?.[0] ?? ''}${p.nom?.[0] ?? ''}`.toUpperCase() : '';
  });
  readonly libelleRole = computed(() =>
    this.profil()?.role === 'ADMIN' ? 'Administrateur' : this.profil()?.role === 'ENCADREUR' ? 'Encadreur' : '',
  );

  // Informations
  infos = { prenom: '', nom: '', telephone: '', specialite: '' };
  readonly enregistrementInfos = signal(false);
  readonly messageInfos = signal<{ texte: string; erreur: boolean } | null>(null);

  // Email
  email = { nouveau: '', motDePasse: '' };
  readonly enregistrementEmail = signal(false);
  readonly messageEmail = signal<{ texte: string; erreur: boolean } | null>(null);

  // Mot de passe
  mdp = { actuel: '', nouveau: '', confirmation: '' };
  readonly afficherMdp = signal(false);
  readonly enregistrementMdp = signal(false);
  readonly messageMdp = signal<{ texte: string; erreur: boolean } | null>(null);

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreurChargement.set(null);

    this.service.profil().subscribe({
      next: (p) => {
        this.remplir(p);
        this.chargement.set(false);
      },
      error: (e) => {
        this.chargement.set(false);
        this.erreurChargement.set(this.messageErreur(e));
      },
    });
  }

  // ============== Informations ==============

  enregistrerInfos(): void {
    if (!this.infos.prenom.trim() || !this.infos.nom.trim()) {
      this.messageInfos.set({ texte: 'Le prénom et le nom sont obligatoires.', erreur: true });
      return;
    }

    this.enregistrementInfos.set(true);
    this.messageInfos.set(null);

    this.service
      .modifier({
        prenom: this.infos.prenom.trim(),
        nom: this.infos.nom.trim(),
        telephone: this.infos.telephone.trim() || null,
        ...(this.estEncadreur() ? { specialite: this.infos.specialite.trim() || null } : {}),
      })
      .subscribe({
        next: (p) => {
          this.enregistrementInfos.set(false);
          this.remplir(p);
          this.auth.mettreAJourUtilisateur({ prenom: p.prenom, nom: p.nom, telephone: p.telephone } as any);
          this.messageInfos.set({ texte: 'Informations enregistrées.', erreur: false });
        },
        error: (e) => {
          this.enregistrementInfos.set(false);
          this.messageInfos.set({ texte: this.messageErreur(e), erreur: true });
        },
      });
  }

  // ============== Email ==============

  enregistrerEmail(): void {
    const nouveau = this.email.nouveau.trim().toLowerCase();

    if (!nouveau || nouveau === this.profil()?.email?.toLowerCase()) {
      this.messageEmail.set({ texte: 'Saisissez une nouvelle adresse e-mail.', erreur: true });
      return;
    }
    if (!this.email.motDePasse) {
      this.messageEmail.set({ texte: 'Saisissez votre mot de passe pour confirmer.', erreur: true });
      return;
    }

    this.enregistrementEmail.set(true);
    this.messageEmail.set(null);

    this.service.modifier({ email: nouveau, mot_de_passe_actuel: this.email.motDePasse }).subscribe({
      next: (p) => {
        this.enregistrementEmail.set(false);
        this.remplir(p);
        this.auth.mettreAJourUtilisateur({ email: p.email } as any);
        this.email = { nouveau: '', motDePasse: '' };
        this.messageEmail.set({ texte: 'Adresse e-mail modifiée. Utilisez-la à votre prochaine connexion.', erreur: false });
      },
      error: (e) => {
        this.enregistrementEmail.set(false);
        this.messageEmail.set({ texte: this.messageErreur(e), erreur: true });
      },
    });
  }

  // ============== Mot de passe ==============

  changerMotDePasse(): void {
    const { actuel, nouveau, confirmation } = this.mdp;

    if (!actuel || !nouveau) {
      this.messageMdp.set({ texte: 'Remplissez tous les champs.', erreur: true });
      return;
    }
    if (nouveau.length < 8) {
      this.messageMdp.set({ texte: 'Le nouveau mot de passe doit contenir au moins 8 caractères.', erreur: true });
      return;
    }
    if (nouveau !== confirmation) {
      this.messageMdp.set({ texte: 'La confirmation ne correspond pas.', erreur: true });
      return;
    }

    this.enregistrementMdp.set(true);
    this.messageMdp.set(null);

    this.service
      .changerMotDePasse({
        mot_de_passe_actuel: actuel,
        nouveau_mot_de_passe: nouveau,
        nouveau_mot_de_passe_confirmation: confirmation,
      })
      .subscribe({
        next: () => {
          this.enregistrementMdp.set(false);
          this.mdp = { actuel: '', nouveau: '', confirmation: '' };
          this.messageMdp.set({ texte: 'Mot de passe modifié. Vos autres sessions ont été déconnectées.', erreur: false });
        },
        error: (e) => {
          this.enregistrementMdp.set(false);
          this.messageMdp.set({ texte: this.messageErreur(e), erreur: true });
        },
      });
  }

  // ============== Outils ==============

  private remplir(p: Profil): void {
    this.profil.set(p);
    this.infos = {
      prenom: p.prenom ?? '',
      nom: p.nom ?? '',
      telephone: this.telephoneLisible(p.telephone),
      specialite: p.specialite ?? '',
    };
  }

  /** « +221771234567 » → « 77 123 45 67 ». */
  private telephoneLisible(t: string | null): string {
    if (!t) return '';
    const n = t.replace(/^(\+221|00221|221)/, '').replace(/\D/g, '');
    return n.length === 9 ? `${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5, 7)} ${n.slice(7)}` : t;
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
