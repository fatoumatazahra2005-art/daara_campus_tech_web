import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NgClass } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, forkJoin, Observable, switchMap } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../core/interceptors/error.interceptor';
import { CoursService } from '../../../../core/services/cours';
import { TechnologieService } from '../../../../core/services/technologie';

import { Technologie } from '../../../../core/models/technologie.model';
import { Module, ModuleRequest } from '../../../../core/models/module.model';
import { Chapitre, ChapitreRequest } from '../../../../core/models/chapitre.model';
import { CoursDetail } from '../../../../core/models/cours-detail.model';
import { Bloc, BlocRequest } from '../../../../core/models/bloc.model';

import { ProjetGuideService } from '../../../../core/services/projet-guide.service';
import {
  EtapeProjetGuide,
  ProjetGuide,
  ProjetGuideRequest,
} from '../../../../core/models/projet-guide.model';
import { EtapeRequest } from '../../../../core/models/etape-projet-guide.model';
import { PropositionService } from '../../../../core/services/proposition.service';
import { QuestionService } from '../../../../core/services/question.service';
// Le fichier s'appelle encore « quiz.service.ts » avec un espace au début.
// Si vous le renommez, retirez l'espace dans ce chemin.
import { QuizService } from '../../../../core/services/ quiz.service';
import { BlocService } from '../../../../core/services/bloc.service';
import { ChapitreService } from '../../../../core/services/chapitre.service';
import { ModuleService } from '../../../../core/services/module.service';
import { QuizRequest } from '../../../../core/models/quiz.model';
import { ActivationContenuService, ElementContenu } from '../../../../core/services/activation-contenu.service';

import { InformationsCoursComponent } from '../../creation-cours/components/informations-cours/informations-cours';
import { ModuleItemComponent } from './components/module-item/module-item';
import { ChapitreItem } from './components/chapitre-item/chapitre-item';
import { BlocItem } from './components/bloc-item/bloc-item';
import { BlocFormComponent } from './components/bloc-form/bloc-form';
import { QuizModalComponent } from './components/quiz-modal/quiz-modal';
import { urlStockage } from '../../../../core/utils/url-stockage';

@Component({
  selector: 'app-creation-cours',
  standalone: true,
  imports: [
    FormsModule,
    MatIcon,
    NgClass,
    InformationsCoursComponent,
    ModuleItemComponent,
    ChapitreItem,
    BlocItem,
    BlocFormComponent,
    QuizModalComponent,
  ],
  templateUrl: './creation-cours.html',
  styleUrl: './creation-cours.css',
})
export class CreationCoursComponent implements OnInit {
  private moduleService = inject(ModuleService);
  private chapitreService = inject(ChapitreService);
  private blocService = inject(BlocService);
  private quizService = inject(QuizService);
  private questionService = inject(QuestionService);
  private propositionService = inject(PropositionService);

  private coursService = inject(CoursService);
  private technologieService = inject(TechnologieService);
  private projetGuideService = inject(ProjetGuideService);
  private activation = inject(ActivationContenuService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  nouveauBlocCode = {
    code: '',
    langage: 'javascript',
  };

  // =====================================================
  // ÉTAPES
  // =====================================================

  etapeActuelle = signal(1);

  etapes = [
    {
      numero: 1,
      titre: 'Informations générales',
      description: 'Présentez votre cours',
      icone: 'info',
    },
    {
      numero: 2,
      titre: 'Structure du cours',
      description: 'Organisez vos modules, chapitres et quiz',
      icone: 'account_tree',
    },
    {
      numero: 3,
      titre: 'Projet guidé',
      description: 'Construisez un projet étape par étape',
      icone: 'code',
    },
    {
      numero: 4,
      titre: 'Publication',
      description: 'Vérifiez et soumettez votre cours',
      icone: 'publish',
    },
  ];

  // =====================================================
  // GESTION DU QUIZ
  // =====================================================

  afficherModalQuiz = signal(false);
  chapitreQuizSelectionne = signal<number | null>(null);

  quizId = signal<number | null>(null);

  /** Le quiz ouvert dans la fenêtre est-il actif ? */
  quizActif = signal(true);

  enregistrementQuiz = signal(false);

  questionsQuiz = signal<any[]>([]);

  etapeModalQuiz = signal<1 | 2>(1);

  afficherFormulaireQuestion = signal(false);

  questionEnModificationId = signal<number | null>(null);

  enregistrementQuestion = signal(false);

  propositionsOriginalesIds = signal<number[]>([]);

  /** Information non bloquante (ex. cours publié en cours de modification). */
  messageInfo = signal('');

  /** Statut du cours chargé (BROUILLON, REFUSE, PUBLIE…), null pour un nouveau cours. */
  statutCours = signal<string | null>(null);

  /** Élément en cours d'activation / désactivation (ex. « chapitres-12 »). */
  bascule = signal<string | null>(null);

  nouveauQuiz: QuizRequest = {
    titre: '',
    mode: 'ENTRAINEMENT',
    duree_limite: null,
    seuil_reussite: 50,
    xp_bonus: 0,
  };

  nouvelleQuestion = {
    enonce: '',
    type: 'CHOIX_UNIQUE',
    points: 1,
    explication: '',
    propositions: [
      { id: null as number | null, texte: '', est_correcte: false },
      { id: null as number | null, texte: '', est_correcte: false },
    ],
  };

  etapeSuivante(): void {
    const id = this.coursId();

    if (id === null) {
      this.messageErreur.set('Veuillez d’abord enregistrer votre cours.');
      return;
    }

    this.messageErreur.set('');

    // Après l'étape du projet guidé, ouvrir la prévisualisation
    if (this.etapeActuelle() === 3) {
      this.router.navigate(['/encadreur/cours', id, 'apercu']);
      return;
    }

    if (this.etapeActuelle() < 4) {
      this.etapeActuelle.update((e) => e + 1);
    }
  }

  etapePrecedente(): void {
    if (this.etapeActuelle() > 1) {
      this.etapeActuelle.update((e) => e - 1);
    }
  }

  allerAEtape(numero: number): void {
    if (this.coursId() === null && numero !== 1) {
      this.messageErreur.set('Veuillez enregistrer les informations du cours avant de continuer.');
      return;
    }

    this.messageErreur.set('');
    this.etapeActuelle.set(numero);
  }

  // =====================================================
  // IDENTIFIANT ET DONNÉES DU COURS
  // =====================================================

  coursId = signal<number | null>(null);

  cours = {
    titre: '',
    description: '',
    niveau: 'DEBUTANT',
    langue: 'fr',
    est_certifiant: false,
    technologie_id: null as number | null,
  };

  imageCouverture: File | null = null;

  apercuImage = signal<string | null>(null);

  technologies = signal<Technologie[]>([]);

  chargementTechnologies = signal(false);

  enregistrementEnCours = signal(false);

  // =====================================================
  // MODULES
  // =====================================================

  modules = signal<Module[]>([]);

  modulesOuverts = signal<number[]>([]);

  afficherFormulaireModule = signal(false);

  enregistrementModule = signal(false);

  nouveauModule = {
    titre: '',
    description: '',
  };

  moduleEnModification = signal<number | null>(null);

  moduleModifie = {
    titre: '',
    description: '',
  };

  // =====================================================
  // CHAPITRES
  // =====================================================

  chapitresParModule = signal<Record<number, Chapitre[]>>({});

  chapitresOuverts = signal<number[]>([]);

  modulesAvecFormulaireChapitre = signal<number[]>([]);

  enregistrementChapitre = signal(false);

  nouveauChapitre = {
    titre: '',
    objectif: '',
    prerequis: '',
    duree_estimee: 0,
    xp_recompense: 10,
  };

  chapitreEnModification = signal<number | null>(null);

  chapitreModifie = {
    titre: '',
    objectif: '',
    prerequis: '',
    duree_estimee: 0,
    xp_recompense: 10,
  };

  // =====================================================
  // BLOCS DE CONTENU
  // =====================================================

  blocsParChapitre = signal<Record<number, Bloc[]>>({});

  afficherFormulaireTexte = signal<number | null>(null);

  nouveauBlocTexte = {
    contenu: '',
  };

  chapitrePourBloc = signal<number | null>(null);

  blocEnModification = signal<number | null>(null);

  formulaireBloc = {
    type_bloc: 'TEXTE' as 'TEXTE' | 'IMAGE' | 'CODE',
    contenu: '',
    url_image: '',
    alt: '',
    code: '',
    langage: 'javascript',
  };

  enregistrementBloc = signal(false);

  // =====================================================
  // MESSAGES
  // =====================================================

  messageSucces = signal('');

  messageErreur = signal('');

  enregistrementSoumission = signal(false);

  // =====================================================
  // INITIALISATION
  // =====================================================

  ngOnInit(): void {
    this.chargerTechnologies();

    const id = this.route.snapshot.paramMap.get('id');
    const etape = Number(this.route.snapshot.queryParamMap.get('etape'));

    if (id !== null) {
      this.chargerCoursExistant(Number(id));

      if (etape >= 1 && etape <= 4) {
        this.etapeActuelle.set(etape);
      }
    }
  }

  // =====================================================
  // CHARGER LES TECHNOLOGIES
  // =====================================================

  chargerTechnologies(): void {
    this.chargementTechnologies.set(true);

    this.technologieService
      .getTechnologies()
      .pipe(finalize(() => this.chargementTechnologies.set(false)))
      .subscribe({
        next: (response) => {
          this.technologies.set(response.data);
        },
        error: (error) => {
          console.error('Erreur technologies :', error);
          this.messageErreur.set('Impossible de charger les technologies.');
        },
      });
  }

  // =====================================================
  // IMAGE DE COUVERTURE
  // =====================================================

  selectionnerImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const fichier = input.files?.[0];

    if (!fichier) return;

    if (!fichier.type.startsWith('image/')) {
      this.messageErreur.set('Veuillez sélectionner une image valide.');
      input.value = '';
      return;
    }

    this.imageCouverture = fichier;

    const lecteur = new FileReader();

    lecteur.onload = () => {
      this.apercuImage.set(lecteur.result as string);
    };

    lecteur.readAsDataURL(fichier);
  }

  private construireFormDataCours(): FormData {
    const formData = new FormData();

    formData.append('titre', this.cours.titre);
    formData.append('description', this.cours.description);
    formData.append('niveau', this.cours.niveau);
    formData.append('langue', this.cours.langue);
    formData.append('est_certifiant', this.cours.est_certifiant ? '1' : '0');

    if (this.cours.technologie_id !== null) {
      formData.append('technologie_id', String(this.cours.technologie_id));
    }

    if (this.imageCouverture) {
      formData.append('image_couverture', this.imageCouverture);
    }

    return formData;
  }

  // =====================================================
  // CRÉER UN COURS
  // =====================================================

  enregistrerCours(): void {
    this.messageSucces.set('');
    this.messageErreur.set('');

    if (this.coursId() !== null) {
      this.messageErreur.set('Ce cours est déjà enregistré.');
      return;
    }

    if (!this.cours.titre.trim() || !this.cours.description.trim()) {
      this.messageErreur.set('Le titre et la description sont obligatoires.');
      return;
    }

    if (this.cours.technologie_id === null) {
      this.messageErreur.set('Veuillez choisir une technologie.');
      return;
    }

    this.enregistrementEnCours.set(true);

    this.coursService
      .creerCours(this.construireFormDataCours())
      .pipe(finalize(() => this.enregistrementEnCours.set(false)))
      .subscribe({
        next: (response) => {
          this.coursId.set(response.data.id);
          this.messageSucces.set('Cours créé avec succès ! Vous pouvez maintenant ajouter des modules.');
        },
        error: (error) => {
          console.error('Erreur création cours :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // MODIFIER UN COURS
  // =====================================================

  modifierCours(): void {
    const id = this.coursId();

    if (id === null) return;

    this.messageErreur.set('');
    this.messageSucces.set('');
    this.enregistrementEnCours.set(true);

    const formData = this.construireFormDataCours();
    formData.append('_method', 'PUT');

    this.coursService
      .modifierCours(id, formData)
      .pipe(finalize(() => this.enregistrementEnCours.set(false)))
      .subscribe({
        next: () => {
          this.messageSucces.set('Informations du cours modifiées avec succès.');
        },
        error: (error) => {
          console.error('Erreur modification cours :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // SUPPRIMER UN COURS
  // =====================================================

  supprimerCours(): void {
    const id = this.coursId();

    if (id === null) return;

    if (!confirm('Voulez-vous vraiment supprimer ce cours et son contenu ?')) {
      return;
    }

    this.coursService.supprimerCours(id).subscribe({
      next: () => {
        this.coursId.set(null);
        this.modules.set([]);
        this.chapitresParModule.set({});
        this.blocsParChapitre.set({});
        this.projetGuide.set(null);

        this.messageSucces.set('Cours supprimé avec succès.');
        this.messageErreur.set('');
        this.etapeActuelle.set(1);
      },
      error: (error) => {
        console.error('Erreur suppression cours :', error);
        this.messageErreur.set(texteErreur(error));
      },
    });
  }

  // =====================================================
  // AJOUTER UN MODULE
  // =====================================================

  ouvrirFormulaireModule(): void {
    if (this.coursId() === null) {
      this.messageErreur.set('Enregistrez d’abord le cours.');
      return;
    }

    this.nouveauModule = { titre: '', description: '' };
    this.afficherFormulaireModule.set(true);
    this.messageErreur.set('');
  }

  ajouterModule(): void {
    const idCours = this.coursId();

    if (idCours === null) return;

    if (!this.nouveauModule.titre.trim()) {
      this.messageErreur.set('Le titre du module est obligatoire.');
      return;
    }

    const donnees: ModuleRequest = {
      titre: this.nouveauModule.titre.trim(),
      description: this.nouveauModule.description.trim(),
    };

    this.enregistrementModule.set(true);
    this.messageErreur.set('');

    this.moduleService
      .creerModule(idCours, donnees)
      .pipe(finalize(() => this.enregistrementModule.set(false)))
      .subscribe({
        next: (response) => {
          this.modules.update((liste) => [...liste, response.data]);

          this.nouveauModule = { titre: '', description: '' };
          this.afficherFormulaireModule.set(false);

          this.messageSucces.set('Module ajouté avec succès.');
        },
        error: (error) => {
          console.error('Erreur création module :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // MODIFIER UN MODULE
  // =====================================================

  ouvrirModificationModule(module: Module): void {
    this.moduleEnModification.set(module.id);

    this.moduleModifie = {
      titre: module.titre,
      description: module.description,
    };
  }

  annulerModificationModule(): void {
    this.moduleEnModification.set(null);
  }

  modifierModule(idModule: number): void {
    if (!this.moduleModifie.titre.trim()) {
      this.messageErreur.set('Le titre du module est obligatoire.');
      return;
    }

    const donnees: ModuleRequest = {
      titre: this.moduleModifie.titre.trim(),
      description: this.moduleModifie.description.trim(),
    };

    this.moduleService.modifierModule(idModule, donnees).subscribe({
      next: (response) => {
        this.modules.update((liste) =>
          liste.map((module) => (module.id === idModule ? { ...module, ...response.data } : module)),
        );

        this.moduleEnModification.set(null);
        this.messageSucces.set('Module modifié avec succès.');
        this.messageErreur.set('');
      },
      error: (error) => {
        console.error('Erreur modification module :', error);
        this.messageErreur.set(texteErreur(error));
      },
    });
  }

  // =====================================================
  // SUPPRIMER UN MODULE
  // =====================================================

  supprimerModule(idModule: number): void {
    if (!confirm('Voulez-vous vraiment supprimer ce module ?')) return;

    this.moduleService.supprimerModule(idModule).subscribe({
      next: () => {
        this.modules.update((liste) => liste.filter((module) => module.id !== idModule));

        const nouveauxChapitres = { ...this.chapitresParModule() };
        const chapitresSupprimes = nouveauxChapitres[idModule] ?? [];

        delete nouveauxChapitres[idModule];
        this.chapitresParModule.set(nouveauxChapitres);

        const nouveauxBlocs = { ...this.blocsParChapitre() };

        chapitresSupprimes.forEach((chapitre) => {
          delete nouveauxBlocs[chapitre.id];
        });

        this.blocsParChapitre.set(nouveauxBlocs);

        this.messageSucces.set('Module supprimé avec succès.');
      },
      error: (error) => {
        console.error('Erreur suppression module :', error);
        this.messageErreur.set(texteErreur(error));
      },
    });
  }

  // =====================================================
  // AJOUTER UN CHAPITRE
  // =====================================================

  ouvrirFormulaireChapitre(idModule: number): void {
    this.modulesAvecFormulaireChapitre.update((ids) =>
      ids.includes(idModule) ? ids.filter((id) => id !== idModule) : [...ids, idModule],
    );

    this.nouveauChapitre = {
      titre: '',
      objectif: '',
      prerequis: '',
      duree_estimee: 0,
      xp_recompense: 10,
    };

    this.messageErreur.set('');
  }

  formulaireChapitreOuvert(idModule: number): boolean {
    return this.modulesAvecFormulaireChapitre().includes(idModule);
  }

  fermerFormulaireChapitre(idModule: number): void {
    this.modulesAvecFormulaireChapitre.update((ids) => ids.filter((id) => id !== idModule));
  }

  ajouterChapitre(idModule: number): void {
    if (!this.nouveauChapitre.titre.trim()) {
      this.messageErreur.set('Le titre du chapitre est obligatoire.');
      return;
    }

    const donnees: ChapitreRequest = {
      titre: this.nouveauChapitre.titre.trim(),
      objectif: this.nouveauChapitre.objectif.trim(),
      prerequis: this.nouveauChapitre.prerequis.trim(),
      duree_estimee: Number(this.nouveauChapitre.duree_estimee),
      xp_recompense: Number(this.nouveauChapitre.xp_recompense),
    };

    this.enregistrementChapitre.set(true);
    this.messageErreur.set('');

    this.chapitreService
      .creerChapitre(idModule, donnees)
      .pipe(finalize(() => this.enregistrementChapitre.set(false)))
      .subscribe({
        next: (response) => {
          this.chapitresParModule.update((liste) => ({
            ...liste,
            [idModule]: [...(liste[idModule] ?? []), response.data],
          }));

          this.fermerFormulaireChapitre(idModule);

          this.messageSucces.set('Chapitre ajouté avec succès.');
        },
        error: (error) => {
          console.error('Erreur création chapitre :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // MODIFIER UN CHAPITRE
  // =====================================================

  ouvrirModificationChapitre(chapitre: Chapitre): void {
    this.chapitreEnModification.set(chapitre.id);

    this.chapitreModifie = {
      titre: chapitre.titre,
      objectif: chapitre.objectif ?? '',
      prerequis: chapitre.prerequis ?? '',
      duree_estimee: chapitre.duree_estimee ?? 0,
      xp_recompense: chapitre.xp_recompense,
    };
  }

  annulerModificationChapitre(): void {
    this.chapitreEnModification.set(null);
  }

  modifierChapitre(idModule: number, idChapitre: number): void {
    if (!this.chapitreModifie.titre.trim()) {
      this.messageErreur.set('Le titre du chapitre est obligatoire.');
      return;
    }

    const donnees: ChapitreRequest = {
      titre: this.chapitreModifie.titre.trim(),
      objectif: this.chapitreModifie.objectif.trim(),
      prerequis: this.chapitreModifie.prerequis.trim(),
      duree_estimee: Number(this.chapitreModifie.duree_estimee),
      xp_recompense: Number(this.chapitreModifie.xp_recompense),
    };

    this.chapitreService.modifierChapitre(idChapitre, donnees).subscribe({
      next: (response) => {
        this.chapitresParModule.update((liste) => ({
          ...liste,
          [idModule]: (liste[idModule] ?? []).map((chapitre) =>
            chapitre.id === idChapitre ? { ...chapitre, ...response.data } : chapitre,
          ),
        }));

        this.chapitreEnModification.set(null);
        this.messageSucces.set('Chapitre modifié avec succès.');
        this.messageErreur.set('');
      },
      error: (error) => {
        console.error('Erreur modification chapitre :', error);
        this.messageErreur.set(texteErreur(error));
      },
    });
  }

  // =====================================================
  // SUPPRIMER UN CHAPITRE
  // =====================================================

  supprimerChapitre(idModule: number, idChapitre: number): void {
    if (!confirm('Voulez-vous vraiment supprimer ce chapitre ?')) return;

    this.chapitreService.supprimerChapitre(idChapitre).subscribe({
      next: () => {
        this.chapitresParModule.update((liste) => ({
          ...liste,
          [idModule]: (liste[idModule] ?? []).filter((chapitre) => chapitre.id !== idChapitre),
        }));

        const blocs = { ...this.blocsParChapitre() };
        delete blocs[idChapitre];
        this.blocsParChapitre.set(blocs);

        this.messageSucces.set('Chapitre supprimé avec succès.');
      },
      error: (error) => {
        console.error('Erreur suppression chapitre :', error);
        this.messageErreur.set(texteErreur(error));
      },
    });
  }

  // =====================================================
  // AJOUTER UN BLOC
  // =====================================================

  ouvrirFormulaireBloc(idChapitre: number): void {
    this.chapitrePourBloc.set(idChapitre);
    this.blocEnModification.set(null);

    this.formulaireBloc = {
      type_bloc: 'TEXTE',
      contenu: '',
      url_image: '',
      alt: '',
      code: '',
      langage: 'javascript',
    };
  }

  annulerFormulaireBloc(): void {
    this.chapitrePourBloc.set(null);
    this.blocEnModification.set(null);
  }

  enregistrerNouveauBloc(): void {
    const idChapitre = this.chapitrePourBloc();

    if (idChapitre === null) return;

    const donnees = this.construireDonneesBloc();

    if (!donnees) return;

    this.enregistrementBloc.set(true);

    this.blocService
      .creerBloc(idChapitre, donnees)
      .pipe(finalize(() => this.enregistrementBloc.set(false)))
      .subscribe({
        next: (response) => {
          this.blocsParChapitre.update((blocs) => ({
            ...blocs,
            [idChapitre]: [...(blocs[idChapitre] ?? []), response.data],
          }));

          this.annulerFormulaireBloc();
          this.messageSucces.set('Contenu ajouté avec succès.');
          this.messageErreur.set('');
        },
        error: (error) => {
          console.error('Erreur création bloc :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // PRÉPARER LES DONNÉES D'UN BLOC
  // =====================================================

  private construireDonneesBloc(): BlocRequest | null {
    const type = this.formulaireBloc.type_bloc;

    if (type === 'TEXTE') {
      if (!this.formulaireBloc.contenu.trim()) {
        this.messageErreur.set('Veuillez saisir le contenu du texte.');
        return null;
      }

      return {
        type_bloc: 'TEXTE',
        contenu: this.formulaireBloc.contenu,
      };
    }

    if (type === 'IMAGE') {
      if (!this.formulaireBloc.url_image.trim()) {
        this.messageErreur.set('Veuillez renseigner l’URL de l’image.');
        return null;
      }

      return {
        type_bloc: 'IMAGE',
        url_image: this.formulaireBloc.url_image.trim(),
        alt: this.formulaireBloc.alt.trim(),
      };
    }

    if (!this.formulaireBloc.code.trim()) {
      this.messageErreur.set('Veuillez saisir le code.');
      return null;
    }

    return {
      type_bloc: 'CODE',
      code: this.formulaireBloc.code,
      langage: this.formulaireBloc.langage,
    };
  }

  // =====================================================
  // MODIFIER UN BLOC
  // =====================================================

  ouvrirModificationBloc(idChapitre: number, bloc: Bloc): void {
    this.chapitrePourBloc.set(idChapitre);
    this.blocEnModification.set(bloc.id);

    this.formulaireBloc = {
      type_bloc: bloc.type_bloc,
      contenu: bloc.contenu ?? '',
      url_image: bloc.url_image ?? '',
      alt: bloc.alt ?? '',
      code: bloc.code ?? '',
      langage: bloc.langage ?? 'javascript',
    };
  }

  modifierBloc(): void {
    const idChapitre = this.chapitrePourBloc();
    const idBloc = this.blocEnModification();

    if (idChapitre === null || idBloc === null) return;

    const donnees = this.construireDonneesBloc();

    if (!donnees) return;

    this.enregistrementBloc.set(true);

    this.blocService
      .modifierBloc(idBloc, donnees)
      .pipe(finalize(() => this.enregistrementBloc.set(false)))
      .subscribe({
        next: (response) => {
          this.blocsParChapitre.update((blocs) => ({
            ...blocs,
            [idChapitre]: (blocs[idChapitre] ?? []).map((bloc) =>
              bloc.id === idBloc ? { ...bloc, ...response.data } : bloc,
            ),
          }));

          this.annulerFormulaireBloc();
          this.messageSucces.set('Contenu modifié avec succès.');
          this.messageErreur.set('');
        },
        error: (error) => {
          console.error('Erreur modification bloc :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // SUPPRIMER UN BLOC
  // =====================================================

  supprimerBloc(idChapitre: number, idBloc: number): void {
    if (!confirm('Voulez-vous vraiment supprimer ce contenu ?')) return;

    this.blocService.supprimerBloc(idBloc).subscribe({
      next: () => {
        this.blocsParChapitre.update((blocs) => ({
          ...blocs,
          [idChapitre]: (blocs[idChapitre] ?? []).filter((bloc) => bloc.id !== idBloc),
        }));

        this.messageSucces.set('Contenu supprimé avec succès.');
      },
      error: (error) => {
        console.error('Erreur suppression bloc :', error);
        this.messageErreur.set(texteErreur(error));
      },
    });
  }

  // =====================================================
  // CHARGER UN COURS EXISTANT (brouillon, refusé ou publié)
  // =====================================================

  chargerCoursExistant(id: number): void {
    this.messageErreur.set('');
    this.messageSucces.set('');
    this.messageInfo.set('');
    this.enregistrementEnCours.set(true);

    this.coursService
      .getCoursById(id)
      .pipe(finalize(() => this.enregistrementEnCours.set(false)))
      .subscribe({
        next: (response) => {
          const donnees: CoursDetail = response.data;

          // Le statut arrive en texte (« PUBLIE ») ou en objet ({ value: 'PUBLIE' }).
          const brut = donnees.statut as unknown;
          const statut = typeof brut === 'string' ? brut : (brut as { value?: string } | null)?.value;
          this.statutCours.set(statut ?? null);

          // Revalidation : cours déjà publié, modifié, en attente → reste modifiable (règle 1).
          this.enRevalidation.set(statut === 'EN_ATTENTE_VALIDATION' && !!donnees.a_relire);

          // Archivé, ou première soumission en attente : non modifiable.
          if (statut === 'ARCHIVE' || (statut === 'EN_ATTENTE_VALIDATION' && !this.enRevalidation())) {
            this.messageErreur.set(
              statut === 'ARCHIVE'
                ? 'Ce cours est archivé : il ne peut plus être modifié.'
                : 'Ce cours est en cours de validation : attendez la décision de l’administrateur.',
            );
            return;
          }

          if (this.enRevalidation()) {
            this.messageInfo.set(
              'Ce cours est en revalidation : vos modifications sont visibles par les apprenants déjà inscrits. ' +
              'Vous pouvez continuer à le modifier jusqu’à la décision de l’administration.',
            );
          }

          if (statut === 'REFUSE' && donnees.motif_refus) {
            this.messageErreur.set(`Cours refusé — motif : ${donnees.motif_refus}`);
          }

          if (statut === 'PUBLIE') {
            this.messageInfo.set(
              'Ce cours est publié. Toute modification (contenu, activation ou désactivation) le renverra en validation : ' +
              'il sera retiré du catalogue pour les nouveaux apprenants jusqu’à la décision de l’administration. ' +
              'Les apprenants déjà inscrits continuent de le suivre, et vous pourrez poursuivre vos modifications.',
            );
          }

          this.coursId.set(donnees.id);

          // Image de couverture déjà enregistrée (chemin relatif → URL complète)
          this.apercuImage.set(urlStockage(donnees.image_couverture));
          this.imageCouverture = null;

          this.cours = {
            titre: donnees.titre,
            description: donnees.description ?? '',
            niveau: this.valeurCode(donnees.niveau, 'DEBUTANT'),
            langue: this.valeurCode(donnees.langue, 'FR'),
            est_certifiant: donnees.est_certifiant,
            technologie_id: donnees.technologie?.id ?? null,
          };

          this.modules.set(
            (donnees.modules ?? []).map((module) => ({
              id: module.id,
              titre: module.titre,
              description: module.description,
              ordre: module.ordre,
              actif: module.actif,
            })),
          );

          const chapitres: Record<number, Chapitre[]> = {};
          const blocs: Record<number, Bloc[]> = {};

          (donnees.modules ?? []).forEach((module) => {
            chapitres[module.id] = (module.chapitres ?? []).map((chapitre) => ({
              id: chapitre.id,
              titre: chapitre.titre,
              objectif: chapitre.objectif,
              prerequis: chapitre.prerequis,
              duree_estimee: chapitre.duree_estimee,
              xp_recompense: chapitre.xp_recompense,
              actif: chapitre.actif,
            }));

            (module.chapitres ?? []).forEach((chapitre) => {
              blocs[chapitre.id] = chapitre.blocs ?? [];
            });
          });

          this.chapitresParModule.set(chapitres);
          this.blocsParChapitre.set(blocs);

          // Charger le projet guidé du cours (toujours avec un tableau d'étapes)
          const projetBrut = donnees.projets_guides?.[0] ?? null;
          const projet = projetBrut ? { ...projetBrut, etapes: projetBrut.etapes ?? [] } : null;

          this.projetGuide.set(projet);

          if (projet !== null) {
            this.nouveauProjet = {
              titre: projet.titre,
              description: projet.description ?? '',
              image_resultat: projet.image_resultat,
            };
            this.afficherFormulaireProjet.set(false);
          } else {
            this.nouveauProjet = {
              titre: '',
              description: '',
              image_resultat: null,
            };
            this.afficherFormulaireProjet.set(true);
          }

          // Ne pas masquer le motif de refus ni l'information de publication.
          if (!this.messageErreur() && !this.messageInfo()) {
            this.messageSucces.set('Cours chargé. Vous pouvez continuer sa création.');
          }
        },
        error: (error) => {
          console.error('Erreur chargement cours :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  /** Cours publié (statut PUBLIE). */
  estPublie(): boolean {
    return this.statutCours() === 'PUBLIE';
  }

  /** Cours déjà publié, modifié, en attente de l'administrateur : encore modifiable (règle 1). */
  readonly enRevalidation = signal(false);

  /** Cours en ligne (publié ou en revalidation) : pas de soumission, bouton « Terminer ». */
  estEnLigne(): boolean {
    return this.estPublie() || this.enRevalidation();
  }

  terminerModification(): void {
    this.router.navigate(['/encadreur/cours']);
  }

  /**
   * Valeur texte d'un champ CodeList : accepte 'FR' ou { value: 'FR' }.
   * Le backend renvoie niveau et langue sous forme d'objets CodeList.
   */
  private valeurCode(champ: unknown, defaut: string): string {
    if (typeof champ === 'string' && champ) return champ.toUpperCase();
    const valeur = (champ as { value?: string } | null)?.value;
    return valeur ? valeur.toUpperCase() : defaut;
  }

  // =====================================================
  // OUVRIR / FERMER LES MODULES
  // =====================================================

  basculerModule(idModule: number): void {
    this.modulesOuverts.update((ids) =>
      ids.includes(idModule) ? ids.filter((id) => id !== idModule) : [...ids, idModule],
    );
  }

  moduleEstOuvert(idModule: number): boolean {
    return this.modulesOuverts().includes(idModule);
  }

  // =====================================================
  // OUVRIR / FERMER LES CHAPITRES
  // =====================================================

  basculerChapitre(idChapitre: number): void {
    this.chapitresOuverts.update((ids) =>
      ids.includes(idChapitre) ? ids.filter((id) => id !== idChapitre) : [...ids, idChapitre],
    );
  }

  chapitreEstOuvert(idChapitre: number): boolean {
    return this.chapitresOuverts().includes(idChapitre);
  }

  // =====================================================
  // SOUMETTRE UN COURS
  // =====================================================

  soumettreCours(): void {
    const id = this.coursId();

    if (id === null || this.enregistrementSoumission()) {
      return;
    }

    this.enregistrementSoumission.set(true);
    this.messageSucces.set('');
    this.messageErreur.set('');

    // Le backend vérifie les règles (RG1 : chapitre actif, blocs…) au moment de la soumission.
    this.coursService
      .soumettreCours(id)
      .pipe(finalize(() => this.enregistrementSoumission.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Cours soumis : il est en attente de validation.', 'OK', { duration: 4000 });
          this.router.navigate(['/encadreur/dashboard']);
        },
        error: (erreur) => {
          console.error('Erreur soumission cours :', erreur);
          this.messageErreur.set(texteErreur(erreur));
        },
      });
  }

  // =====================================================
  // OUVRIR UN QUIZ
  // =====================================================

  ouvrirQuiz(chapitreId: number): void {
    // Une ancienne erreur de la page ne doit pas s'afficher dans la fenêtre du quiz.
    this.messageErreur.set('');

    this.chapitreQuizSelectionne.set(chapitreId);
    this.afficherModalQuiz.set(true);
    this.etapeModalQuiz.set(1);
    this.afficherFormulaireQuestion.set(false);

    // État par défaut (chapitre sans quiz) : remplacé dès que le quiz est chargé.
    this.quizId.set(null);
    this.quizActif.set(true);
    this.questionsQuiz.set([]);

    this.nouveauQuiz = {
      titre: '',
      mode: 'ENTRAINEMENT',
      duree_limite: null,
      seuil_reussite: 50,
      xp_bonus: 0,
    };

    this.quizService.getQuiz(chapitreId).subscribe({
      next: (response) => {
        const quiz = response.data;

        // Chapitre sans quiz (si le backend renvoie 200 avec data: null) : formulaire vide.
        if (!quiz) return;

        this.quizId.set(quiz.id);
        // Un quiz désactivé doit rester affiché comme tel quand on rouvre la fenêtre.
        this.quizActif.set((quiz as any).actif !== false);

        this.nouveauQuiz = {
          titre: quiz.titre,
          mode: quiz.mode,
          duree_limite: quiz.duree_limite,
          seuil_reussite: quiz.seuil_reussite,
          xp_bonus: quiz.xp_bonus,
        };

        this.questionsQuiz.set(quiz.questions ?? []);
      },
      error: (error) => {
        // 404 = le chapitre n'a pas encore de quiz : formulaire vide.
        if (error.status !== 404) {
          console.error('Erreur chargement quiz :', error);
          this.messageErreur.set('Impossible de charger le quiz.');
        }
      },
    });
  }

  fermerQuiz(): void {
    this.afficherModalQuiz.set(false);
    this.chapitreQuizSelectionne.set(null);
  }

  // =====================================================
  // GESTION DES PROPOSITIONS
  // =====================================================

  ajouterProposition(): void {
    this.nouvelleQuestion.propositions.push({
      id: null,
      texte: '',
      est_correcte: false,
    });
  }

  supprimerProposition(index: number): void {
    if (this.nouvelleQuestion.propositions.length <= 2) {
      return;
    }

    this.nouvelleQuestion.propositions.splice(index, 1);
  }

  selectionnerBonneReponse(index: number): void {
    this.nouvelleQuestion.propositions.forEach((proposition, i) => {
      proposition.est_correcte = i === index;
    });
  }

  changerTypeQuestion(type: string): void {
    this.nouvelleQuestion.type = type;

    const vide = () => ({ id: null as number | null, texte: '', est_correcte: false });

    if (type === 'VRAI_FAUX') {
      this.nouvelleQuestion.propositions = [
        { id: null, texte: 'Vrai', est_correcte: false },
        { id: null, texte: 'Faux', est_correcte: false },
      ];
    } else if (type === 'CHOIX_MULTIPLE') {
      this.nouvelleQuestion.propositions = [vide(), vide(), vide()];
    } else {
      this.nouvelleQuestion.propositions = [vide(), vide()];
    }
  }

  // =====================================================
  // ENREGISTRER LES PARAMÈTRES DU QUIZ
  // =====================================================

  enregistrerQuiz(): void {
    const chapitreId = this.chapitreQuizSelectionne();

    if (chapitreId === null) return;

    if (!this.nouveauQuiz.titre.trim()) {
      this.messageErreur.set('Le titre du quiz est obligatoire.');
      return;
    }

    const donnees: QuizRequest = {
      ...this.nouveauQuiz,
      titre: this.nouveauQuiz.titre.trim(),
    };

    this.enregistrementQuiz.set(true);
    this.messageErreur.set('');

    const requete =
      this.quizId() === null
        ? this.quizService.creerQuiz(chapitreId, donnees)
        : this.quizService.modifierQuiz(this.quizId()!, donnees);

    requete.pipe(finalize(() => this.enregistrementQuiz.set(false))).subscribe({
      next: (response) => {
        this.quizId.set(response.data.id);
        this.messageSucces.set('Paramètres du quiz enregistrés avec succès.');
        this.messageErreur.set('');
        this.etapeModalQuiz.set(2);
      },
      error: (error) => {
        console.error('Erreur enregistrement quiz :', error);
        this.messageErreur.set(texteErreur(error));
      },
    });
  }

  // =====================================================
  // ENREGISTRER UNE QUESTION
  // =====================================================

  enregistrerQuestion(): void {
    const idQuiz = this.quizId();

    if (idQuiz === null) {
      this.messageErreur.set('Enregistrez d’abord les paramètres du quiz.');
      return;
    }

    if (!this.nouvelleQuestion.enonce.trim()) {
      this.messageErreur.set('Veuillez saisir l’énoncé de la question.');
      return;
    }

    const propositions = this.nouvelleQuestion.propositions;

    if (propositions.some((p) => !p.texte.trim())) {
      this.messageErreur.set('Toutes les propositions doivent être renseignées.');
      return;
    }

    if (!propositions.some((p) => p.est_correcte)) {
      this.messageErreur.set('Veuillez sélectionner au moins une bonne réponse.');
      return;
    }

    const donneesQuestion = {
      enonce: this.nouvelleQuestion.enonce.trim(),
      type: this.nouvelleQuestion.type,
      points: this.nouvelleQuestion.points,
      explication: this.nouvelleQuestion.explication.trim(),
    };

    this.enregistrementQuestion.set(true);
    this.messageErreur.set('');
    this.messageSucces.set('');

    const idQuestion = this.questionEnModificationId();

    // Création d'une nouvelle question
    if (idQuestion === null) {
      const donnees = {
        ...donneesQuestion,
        propositions: propositions.map((p) => ({
          texte: p.texte.trim(),
          est_correcte: p.est_correcte,
        })),
      };

      this.questionService
        .creerQuestion(idQuiz, donnees)
        .pipe(finalize(() => this.enregistrementQuestion.set(false)))
        .subscribe({
          next: (response) => {
            this.questionsQuiz.update((questions) => [...questions, response.data]);

            this.messageSucces.set('Question enregistrée avec succès.');
            this.reinitialiserFormulaireQuestion();
          },
          error: (error) => {
            console.error('Erreur création question :', error);
            this.messageErreur.set(texteErreur(error));
          },
        });

      return;
    }

    // Modification d'une question existante
    // (à remplacer plus tard par une route groupée côté backend)
    this.questionService
      .modifierQuestion(idQuestion, donneesQuestion)
      .pipe(
        switchMap(() => {
          const idsActuels = propositions.filter((p) => p.id !== null).map((p) => p.id as number);

          const idsASupprimer = this.propositionsOriginalesIds().filter((id) => !idsActuels.includes(id));

          const operations: Observable<unknown>[] = propositions.map((p) => {
            const donneesProposition = {
              texte: p.texte.trim(),
              est_correcte: p.est_correcte,
            };

            if (p.id !== null) {
              return this.propositionService.modifierProposition(p.id, donneesProposition);
            }

            return this.propositionService.creerProposition(idQuestion, donneesProposition);
          });

          idsASupprimer.forEach((id) => {
            operations.push(this.propositionService.supprimerProposition(id));
          });

          return forkJoin(operations);
        }),
        finalize(() => this.enregistrementQuestion.set(false)),
      )
      .subscribe({
        next: () => {
          const chapitreId = this.chapitreQuizSelectionne();

          if (chapitreId !== null) {
            this.quizService.getQuiz(chapitreId).subscribe({
              next: (response) => {
                this.questionsQuiz.set(response.data?.questions ?? []);
              },
              error: (error) => {
                console.error('Erreur actualisation quiz :', error);
              },
            });
          }

          this.messageSucces.set('Question modifiée avec succès.');
          this.messageErreur.set('');

          this.reinitialiserFormulaireQuestion();
        },
        error: (error) => {
          console.error('Erreur modification question :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // MODIFIER UNE QUESTION
  // =====================================================

  modifierQuestion(question: any): void {
    this.questionEnModificationId.set(question.id);

    this.propositionsOriginalesIds.set((question.propositions ?? []).map((proposition: any) => proposition.id));

    this.nouvelleQuestion = {
      enonce: question.enonce,
      type: question.type,
      points: question.points,
      explication: question.explication ?? '',
      propositions: (question.propositions ?? []).map((proposition: any) => ({
        id: proposition.id,
        texte: proposition.texte,
        est_correcte: proposition.est_correcte,
      })),
    };

    this.afficherFormulaireQuestion.set(true);

    this.messageErreur.set('');
    this.messageSucces.set('');
  }

  annulerModificationQuestion(): void {
    this.reinitialiserFormulaireQuestion();
    this.messageErreur.set('');
  }

  reinitialiserFormulaireQuestion(): void {
    this.questionEnModificationId.set(null);
    this.propositionsOriginalesIds.set([]);

    this.afficherFormulaireQuestion.set(false);

    this.nouvelleQuestion = {
      enonce: '',
      type: 'CHOIX_UNIQUE',
      points: 1,
      explication: '',
      propositions: [
        { id: null, texte: '', est_correcte: false },
        { id: null, texte: '', est_correcte: false },
      ],
    };
  }

  // =====================================================
  // ACTIVER / DÉSACTIVER LE CONTENU (suppression logique)
  // =====================================================

  /** Cours publié : la première modification le renverra en validation (règle 1). */
  private confirmerSiPublie(actif: boolean, nom: string): boolean {
    if (!this.estPublie()) return true;

    return confirm(
      `${actif ? 'Réactiver' : 'Désactiver'} « ${nom} » ?\n\n` +
      'Le cours est publié : il repassera en validation et sortira du catalogue pour les nouveaux apprenants ' +
      'jusqu’à la décision de l’administration. Les apprenants déjà inscrits continuent de le suivre.',
    );
  }

  private basculer(element: ElementContenu, id: number, actif: boolean, nom: string, apres: () => void): void {
    if (this.bascule() || !this.confirmerSiPublie(actif, nom)) return;

    this.bascule.set(`${element}-${id}`);
    this.messageErreur.set('');
    this.messageSucces.set('');

    this.activation
      .changer(element, id, actif)
      .pipe(finalize(() => this.bascule.set(null)))
      .subscribe({
        next: () => {
          apres();

          // Règle 1 : un cours publié modifié repasse en validation, et reste modifiable (revalidation).
          if (this.estPublie()) {
            this.statutCours.set('EN_ATTENTE_VALIDATION');
            this.enRevalidation.set(true);
            this.messageInfo.set(
              'Le cours est repassé en validation. Vous pouvez continuer à le modifier jusqu’à la décision de l’administration.',
            );
          }

          this.messageSucces.set(actif ? `« ${nom} » est de nouveau actif.` : `« ${nom} » est désactivé.`);
        },
        error: (error) => {
          console.error('Erreur activation / désactivation :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  /** Vrai pendant l'appel d'activation de cet élément (pour griser l'interrupteur). */
  enBascule(element: ElementContenu, id: number): boolean {
    return this.bascule() === `${element}-${id}`;
  }

  basculerActifModule(module: Module): void {
    const actif = module.actif === false;

    this.basculer('modules', module.id, actif, module.titre, () =>
      this.modules.update((liste) => liste.map((m) => (m.id === module.id ? { ...m, actif } : m))),
    );
  }

  basculerActifChapitre(idModule: number, chapitre: Chapitre): void {
    const actif = chapitre.actif === false;

    this.basculer('chapitres', chapitre.id, actif, chapitre.titre, () =>
      this.chapitresParModule.update((liste) => ({
        ...liste,
        [idModule]: (liste[idModule] ?? []).map((c) => (c.id === chapitre.id ? { ...c, actif } : c)),
      })),
    );
  }

  basculerActifQuiz(): void {
    const id = this.quizId();

    if (id === null) return;

    const actif = !this.quizActif();

    this.basculer('quiz', id, actif, this.nouveauQuiz.titre || 'le quiz', () => this.quizActif.set(actif));
  }

  basculerActifQuestion(question: any): void {
    const actif = question.actif === false;

    this.basculer('questions', question.id, actif, question.enonce, () =>
      this.questionsQuiz.update((liste) => liste.map((q) => (q.id === question.id ? { ...q, actif } : q))),
    );
  }

  basculerActifProposition(question: any, proposition: any): void {
    const actif = proposition.actif === false;

    this.basculer('propositions', proposition.id, actif, proposition.texte, () =>
      this.questionsQuiz.update((liste) =>
        liste.map((q) =>
          q.id === question.id
            ? {
              ...q,
              propositions: (q.propositions ?? []).map((p: any) => (p.id === proposition.id ? { ...p, actif } : p)),
            }
            : q,
        ),
      ),
    );
  }

  // =====================================================
  // PROJET GUIDÉ
  // =====================================================

  projetGuide = signal<ProjetGuide | null>(null);

  afficherFormulaireProjet = signal(true);

  nouveauProjet = {
    titre: '',
    description: '',
    image_resultat: null as string | null,
  };

  enregistrementProjet = signal(false);

  afficherFormulaireEtape = signal(false);

  etapeEnModification = signal<number | null>(null);

  nouvelleEtape = {
    consigne: '',
    code_depart: '',
    tests_attendus: '',
    chapitre_id: null as number | null,
  };

  enregistrementEtape = signal(false);

  // =====================================================
  // CRÉER UN PROJET GUIDÉ
  // =====================================================

  creerProjet(): void {
    const idCours = this.coursId();

    if (idCours === null) {
      this.messageErreur.set('Enregistrez d’abord le cours.');
      return;
    }

    if (!this.nouveauProjet.titre.trim()) {
      this.messageErreur.set('Le titre du projet est obligatoire.');
      return;
    }

    const donnees: ProjetGuideRequest = {
      titre: this.nouveauProjet.titre.trim(),
      description: this.nouveauProjet.description.trim(),
      image_resultat: this.nouveauProjet.image_resultat,
    };

    this.enregistrementProjet.set(true);
    this.messageErreur.set('');

    this.projetGuideService
      .creerProjet(idCours, donnees)
      .pipe(finalize(() => this.enregistrementProjet.set(false)))
      .subscribe({
        next: (response) => {
          // Le backend ne renvoie pas les étapes d'un projet tout juste créé.
          this.projetGuide.set({ ...response.data, etapes: response.data.etapes ?? [] });
          this.afficherFormulaireProjet.set(false);

          this.messageSucces.set('Projet guidé créé avec succès.');
          this.messageErreur.set('');
        },
        error: (error) => {
          console.error('Erreur création projet guidé :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // AJOUTER UNE ÉTAPE
  // =====================================================

  ajouterEtape(): void {
    const projet = this.projetGuide();

    if (projet === null) {
      this.messageErreur.set('Créez d’abord le projet guidé.');
      return;
    }

    if (!this.nouvelleEtape.consigne.trim()) {
      this.messageErreur.set('La consigne de l’étape est obligatoire.');
      return;
    }

    if (this.nouvelleEtape.chapitre_id === null) {
      this.messageErreur.set('Veuillez sélectionner un chapitre.');
      return;
    }

    const donnees: EtapeRequest = {
      consigne: this.nouvelleEtape.consigne.trim(),
      code_depart: this.nouvelleEtape.code_depart.trim(),
      tests_attendus: this.nouvelleEtape.tests_attendus.trim(),
      chapitre_id: this.nouvelleEtape.chapitre_id,
    };

    this.enregistrementEtape.set(true);
    this.messageErreur.set('');

    this.projetGuideService
      .ajouterEtape(projet.id, donnees)
      .pipe(finalize(() => this.enregistrementEtape.set(false)))
      .subscribe({
        next: (response) => {
          this.projetGuide.update((projetActuel) => {
            if (projetActuel === null) return null;

            return {
              ...projetActuel,
              etapes: [...(projetActuel.etapes ?? []), response.data],
            };
          });

          this.reinitialiserFormulaireEtape();

          this.messageSucces.set('Étape ajoutée avec succès.');
          this.messageErreur.set('');
        },
        error: (error) => {
          console.error('Erreur ajout étape :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // RÉINITIALISER LE FORMULAIRE D'ÉTAPE
  // =====================================================

  reinitialiserFormulaireEtape(): void {
    this.nouvelleEtape = {
      consigne: '',
      code_depart: '',
      tests_attendus: '',
      chapitre_id: null,
    };

    this.afficherFormulaireEtape.set(false);
    this.etapeEnModification.set(null);
  }

  // =====================================================
  // MODIFIER UNE ÉTAPE
  // =====================================================

  modifierEtape(): void {
    const projet = this.projetGuide();
    const idEtape = this.etapeEnModification();

    if (projet === null || idEtape === null) return;

    if (!this.nouvelleEtape.consigne.trim()) {
      this.messageErreur.set('La consigne est obligatoire.');
      return;
    }

    if (this.nouvelleEtape.chapitre_id === null) {
      this.messageErreur.set('Veuillez sélectionner un chapitre.');
      return;
    }

    const donnees: EtapeRequest = {
      consigne: this.nouvelleEtape.consigne.trim(),
      code_depart: this.nouvelleEtape.code_depart.trim(),
      tests_attendus: this.nouvelleEtape.tests_attendus.trim(),
      chapitre_id: this.nouvelleEtape.chapitre_id,
    };

    this.enregistrementEtape.set(true);
    this.messageErreur.set('');

    this.projetGuideService
      .modifierEtape(idEtape, donnees)
      .pipe(finalize(() => this.enregistrementEtape.set(false)))
      .subscribe({
        next: (response) => {
          this.projetGuide.update((projetActuel) => {
            if (projetActuel === null) return null;

            return {
              ...projetActuel,
              etapes: (projetActuel.etapes ?? []).map((etape) => (etape.id === idEtape ? response.data : etape)),
            };
          });

          this.reinitialiserFormulaireEtape();
          this.messageSucces.set('Étape modifiée avec succès.');
          this.messageErreur.set('');
        },
        error: (error) => {
          console.error('Erreur modification étape :', error);
          this.messageErreur.set(texteErreur(error));
        },
      });
  }

  // =====================================================
  // OUVRIR LA MODIFICATION D'UNE ÉTAPE
  // =====================================================

  ouvrirModificationEtape(etape: EtapeProjetGuide): void {
    this.etapeEnModification.set(etape.id);

    this.nouvelleEtape = {
      consigne: etape.consigne,
      code_depart: etape.code_depart ?? '',
      tests_attendus: etape.tests_attendus ?? '',
      chapitre_id: etape.chapitre_id,
    };

    this.afficherFormulaireEtape.set(true);
    this.messageErreur.set('');
  }

  // =====================================================
  // SUPPRIMER UNE ÉTAPE
  // =====================================================

  supprimerEtape(idEtape: number): void {
    if (!confirm('Voulez-vous vraiment supprimer cette étape ?')) {
      return;
    }

    this.projetGuideService.supprimerEtape(idEtape).subscribe({
      next: () => {
        this.projetGuide.update((projet) => {
          if (projet === null) return null;

          return {
            ...projet,
            etapes: (projet.etapes ?? []).filter((etape) => etape.id !== idEtape),
          };
        });

        this.messageSucces.set('Étape supprimée avec succès.');
        this.messageErreur.set('');
      },
      error: (error) => {
        console.error('Erreur suppression étape :', error);
        this.messageErreur.set(texteErreur(error));
      },
    });
  }

  nomChapitre(chapitreId: number): string {
    for (const chapitres of Object.values(this.chapitresParModule())) {
      const chapitre = chapitres.find((c) => c.id === chapitreId);

      if (chapitre) {
        return chapitre.titre;
      }
    }

    return 'Chapitre associé';
  }

  /** Récapitulatif de l'étape 4 et chapitres sans contenu (bloquants, RG1). Seuls les éléments actifs comptent. */
  readonly recapitulatif = computed(() => {
    const modulesActifs = this.modules().filter((m) => m.actif !== false);
    const parModule = this.chapitresParModule();
    const chapitres = modulesActifs.flatMap((m) => (parModule[m.id] ?? []).filter((c) => c.actif !== false));
    const blocs = this.blocsParChapitre();

    return {
      modules: modulesActifs.length,
      chapitres: chapitres.length,
      blocs: chapitres.reduce((total, c) => total + (blocs[c.id]?.length ?? 0), 0),
      sansBloc: chapitres.filter((c) => (blocs[c.id] ?? []).length === 0),
      etapesProjet: this.projetGuide()?.etapes?.length ?? 0,
    };
  });
}
