import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import {
  AdminDemandeRequest,
  CLASSES_STATUT,
  DemandeDetail,
  DemandeRequest,
  LIBELLES_STATUT,
  SITUATIONS_PRO,
  Utilisateur,
} from '../../core/models';

type ModeClient = 'existant' | 'nouveau';

/** Gestion des demandes par l'administrateur : liste, détail, suppression et ajout d'une demande (client existant ou nouveau). */
@Component({
  selector: 'app-admin-demandes',
  imports: [DecimalPipe, DatePipe, ReactiveFormsModule],
  templateUrl: './admin-demandes.html',
})
export class AdminDemandes {
  private readonly api = inject(ApiService);

  protected readonly demandes = signal<DemandeDetail[]>([]);
  protected readonly clients = signal<Utilisateur[]>([]);
  protected readonly erreur = signal('');
  protected readonly message = signal('');
  protected readonly enCours = signal(false);
  protected readonly situations = SITUATIONS_PRO;
  protected readonly libelles = LIBELLES_STATUT;
  protected readonly classes = CLASSES_STATUT;
  protected readonly aujourdhui = new Date().toISOString().split('T')[0];

  protected readonly recherche = signal('');
  protected readonly statutFiltre = signal('');
  protected readonly ajoutOuvert = signal(false);
  protected readonly detail = signal<DemandeDetail | null>(null);
  protected readonly modeClient = signal<ModeClient>('nouveau');

  protected readonly filtrees = computed(() => {
    const statut = this.statutFiltre();
    const texte = this.recherche().trim().toLowerCase();
    return this.demandes().filter((d) => {
      const nom = `${d.clientPrenom} ${d.clientNom} ${d.clientCin}`.toLowerCase();
      return (!statut || d.statut === statut) && (!texte || nom.includes(texte));
    });
  });

  protected readonly acceptees = computed(() => this.demandes().filter((d) => d.statut === 'ACCEPTEE').length);
  protected readonly enEtude = computed(
    () => this.demandes().filter((d) => d.statut === 'EN_ETUDE' || d.statut === 'SOUMISE').length,
  );
  protected readonly refusees = computed(() => this.demandes().filter((d) => d.statut === 'REFUSEE').length);

  /** Choix d'un client déjà inscrit. */
  protected readonly formExistant = inject(FormBuilder).nonNullable.group({
    clientId: [null as number | null, [Validators.required]],
  });

  /** Informations d'un nouveau client. */
  protected readonly formNouveau = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required]],
    prenom: ['', [Validators.required]],
    cin: ['', [Validators.required]],
    dateNaissance: ['', [Validators.required]],
    telephone: ['', [Validators.required]],
    adresse: [''],
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.minLength(6)]],
  });

  protected readonly formDemande = inject(FormBuilder).nonNullable.group({
    montant: [null as number | null, [Validators.required, Validators.min(1000)]],
    dureeMois: [
      null as number | null,
      [Validators.required, Validators.min(6), Validators.max(360)],
    ],
    revenusMensuels: [null as number | null, [Validators.required, Validators.min(1)]],
    chargesMensuelles: [0, [Validators.required, Validators.min(0)]],
    situationPro: ['CDI', [Validators.required]],
  });

  constructor() {
    this.charger();
    this.api.tousLesClients().subscribe({
      next: (liste) => this.clients.set(liste),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  private charger(): void {
    this.api.toutesLesDemandesAdmin().subscribe({
      next: (liste) => this.demandes.set(liste),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  protected changerRecherche(valeur: string): void {
    this.recherche.set(valeur);
  }

  protected changerStatut(valeur: string): void {
    this.statutFiltre.set(valeur);
  }

  protected invalideNouveau(
    nom: 'nom' | 'prenom' | 'cin' | 'dateNaissance' | 'telephone' | 'email' | 'motDePasse',
  ): boolean {
    const champ = this.formNouveau.controls[nom];
    return champ.touched && champ.invalid;
  }

  protected invalideDemande(nom: keyof DemandeRequest): boolean {
    const champ = this.formDemande.controls[nom];
    return champ.touched && champ.invalid;
  }

  protected ouvrirAjout(): void {
    this.erreur.set('');
    this.message.set('');
    this.ajoutOuvert.set(true);
  }

  protected fermerAjout(): void {
    this.ajoutOuvert.set(false);
    this.erreur.set('');
  }

  protected changerMode(mode: ModeClient): void {
    this.modeClient.set(mode);
  }

  protected voir(d: DemandeDetail): void {
    this.detail.set(d);
  }

  protected fermerDetail(): void {
    this.detail.set(null);
  }

  protected creerDemande(): void {
    const mode = this.modeClient();
    const formClient = mode === 'existant' ? this.formExistant : this.formNouveau;
    formClient.markAllAsTouched();
    this.formDemande.markAllAsTouched();
    if (formClient.invalid || this.formDemande.invalid) return;

    const v = this.formDemande.getRawValue();
    const demande: DemandeRequest = {
      montant: Number(v.montant),
      dureeMois: Number(v.dureeMois),
      revenusMensuels: Number(v.revenusMensuels),
      chargesMensuelles: Number(v.chargesMensuelles),
      situationPro: v.situationPro,
    };
    const requete: AdminDemandeRequest =
      mode === 'existant'
        ? { clientId: Number(this.formExistant.getRawValue().clientId), demande }
        : {
            nouveauClient: {
              ...this.formNouveau.getRawValue(),
              motDePasse: this.formNouveau.getRawValue().motDePasse || undefined,
            },
            demande,
          };

    this.enCours.set(true);
    this.erreur.set('');
    this.message.set('');
    this.api.creerDemandeAdmin(requete).subscribe({
      next: () => {
        this.message.set('Demande créée avec succès.');
        this.formDemande.reset({
          montant: null,
          dureeMois: null,
          revenusMensuels: null,
          chargesMensuelles: 0,
          situationPro: 'CDI',
        });
        this.formNouveau.reset({
          nom: '', prenom: '', cin: '', dateNaissance: '', telephone: '', adresse: '', email: '', motDePasse: '',
        });
        this.formExistant.reset({ clientId: null });
        this.enCours.set(false);
        this.ajoutOuvert.set(false);
        this.charger();
        this.api.tousLesClients().subscribe({ next: (liste) => this.clients.set(liste) });
      },
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }

  protected supprimer(id: number): void {
    if (!confirm('Supprimer cette demande ?')) return;
    this.api.supprimerDemandeAdmin(id).subscribe({
      next: () => {
        this.detail.set(null);
        this.message.set('Demande supprimée.');
        this.charger();
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }
}
