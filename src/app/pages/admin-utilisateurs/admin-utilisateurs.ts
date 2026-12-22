import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { messageErreur } from '../../core/erreurs';
import {
  CLASSES_STATUT,
  DemandeDetail,
  LIBELLES_ROLE,
  LIBELLES_STATUT,
  NouveauClientRequest,
  Role,
  Utilisateur,
} from '../../core/models';

type Onglet = 'clients' | 'equipe';
type Fenetre = 'ajoutClient' | 'voirClient' | 'modifierClient' | 'ajoutCompte' | null;

/** Gestion des comptes : clients (ajouter, voir, modifier, supprimer) et équipe (gestionnaires, administrateurs). */
@Component({
  selector: 'app-admin-utilisateurs',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './admin-utilisateurs.html',
})
export class AdminUtilisateurs {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  protected readonly utilisateurs = signal<Utilisateur[]>([]);
  protected readonly clients = signal<Utilisateur[]>([]);
  protected readonly demandes = signal<DemandeDetail[]>([]);
  protected readonly erreur = signal('');
  protected readonly message = signal('');
  protected readonly enCours = signal(false);
  protected readonly roles: Role[] = ['GESTIONNAIRE', 'ADMIN'];
  protected readonly libellesRole = LIBELLES_ROLE;
  protected readonly libellesStatut = LIBELLES_STATUT;
  protected readonly classesStatut = CLASSES_STATUT;
  protected readonly aujourdhui = new Date().toISOString().split('T')[0];

  protected readonly onglet = signal<Onglet>('clients');
  protected readonly recherche = signal('');
  protected readonly fenetre = signal<Fenetre>(null);
  protected readonly clientSelectionne = signal<Utilisateur | null>(null);

  /** Comptes qui ne sont pas des clients : gestionnaires et administrateurs. */
  protected readonly equipe = computed(() => this.utilisateurs().filter((u) => u.role !== 'CLIENT'));

  protected readonly clientsFiltres = computed(() => {
    const texte = this.recherche().trim().toLowerCase();
    return this.clients().filter((c) =>
      !texte || `${c.prenom} ${c.nom} ${c.email} ${c.cin ?? ''}`.toLowerCase().includes(texte),
    );
  });

  /** Demandes du client affiché dans la fenêtre « Voir ». */
  protected readonly demandesDuClient = computed(() => {
    const client = this.clientSelectionne();
    return client ? this.demandes().filter((d) => d.clientId === client.id) : [];
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required]],
    prenom: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required, Validators.minLength(6)]],
    role: ['GESTIONNAIRE' as Role, [Validators.required]],
  });

  // Formulaire de modification d'un client
  protected readonly formClient = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required]],
    prenom: ['', [Validators.required]],
    telephone: [''],
    adresse: [''],
  });

  // Formulaire d'ajout d'un client
  protected readonly formNouveauClient = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required]],
    prenom: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.minLength(6)]],
    cin: ['', [Validators.required]],
    telephone: ['', [Validators.required]],
    adresse: [''],
    dateNaissance: ['', [Validators.required]],
  });

  constructor() {
    this.charger();
    this.chargerClients();
    this.chargerDemandes();
  }

  protected estMoi(u: Utilisateur): boolean {
    return u.email === this.auth.utilisateur()?.email;
  }

  protected invalideClient(nom: 'nom' | 'prenom' | 'email' | 'motDePasse' | 'cin' | 'telephone' | 'dateNaissance'): boolean {
    const champ = this.formNouveauClient.controls[nom];
    return champ.touched && champ.invalid;
  }

  protected nombreDemandes(clientId: number): number {
    return this.demandes().filter((d) => d.clientId === clientId).length;
  }

  protected changerRecherche(valeur: string): void {
    this.recherche.set(valeur);
  }

  protected changerOnglet(onglet: Onglet): void {
    this.onglet.set(onglet);
    this.recherche.set('');
  }

  // ---------- Fenêtres ----------

  protected ouvrir(fenetre: Fenetre, client: Utilisateur | null = null): void {
    this.erreur.set('');
    this.message.set('');
    this.clientSelectionne.set(client);
    if (fenetre === 'modifierClient' && client) {
      this.formClient.patchValue({
        nom: client.nom,
        prenom: client.prenom,
        telephone: client.telephone ?? '',
        adresse: client.adresse ?? '',
      });
    }
    this.fenetre.set(fenetre);
  }

  protected fermer(): void {
    this.fenetre.set(null);
    this.clientSelectionne.set(null);
  }

  // ---------- Équipe (gestionnaires et administrateurs) ----------

  protected creer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set('');
    this.message.set('');
    this.api.creerUtilisateur(this.form.getRawValue()).subscribe({
      next: (u) => {
        this.message.set(`Compte créé : ${u.email}`);
        this.form.reset({ nom: '', prenom: '', email: '', motDePasse: '', role: 'GESTIONNAIRE' });
        this.enCours.set(false);
        this.fermer();
        this.charger();
      },
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }

  protected supprimer(u: Utilisateur): void {
    if (!confirm(`Supprimer le compte de ${u.prenom} ${u.nom} ?`)) {
      return;
    }
    this.erreur.set('');
    this.message.set('');
    this.api.supprimerUtilisateur(u.id).subscribe({
      next: () => {
        this.message.set('Compte supprimé.');
        this.charger();
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  // ---------- Clients ----------

  protected creerClient(): void {
    if (this.formNouveauClient.invalid) {
      this.formNouveauClient.markAllAsTouched();
      return;
    }
    const valeurs = this.formNouveauClient.getRawValue();
    const client: NouveauClientRequest = { ...valeurs, motDePasse: valeurs.motDePasse || undefined };
    this.enCours.set(true);
    this.erreur.set('');
    this.api.creerClient(client).subscribe({
      next: (c) => {
        this.message.set(`Client créé : ${c.prenom} ${c.nom}`);
        this.formNouveauClient.reset({
          nom: '', prenom: '', email: '', motDePasse: '', cin: '', telephone: '', adresse: '', dateNaissance: '',
        });
        this.enCours.set(false);
        this.fermer();
        this.chargerClients();
        this.charger();
      },
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }

  protected modifierClient(): void {
    const client = this.clientSelectionne();
    if (!client) return;
    if (this.formClient.invalid) {
      this.formClient.markAllAsTouched();
      return;
    }
    this.erreur.set('');
    this.message.set('');
    this.api.modifierClient(client.id, this.formClient.getRawValue()).subscribe({
      next: () => {
        this.message.set('Client modifié avec succès.');
        this.fermer();
        this.chargerClients();
        this.charger();
        this.chargerDemandes();
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  protected supprimerClient(c: Utilisateur): void {
    const n = this.nombreDemandes(c.id);
    const avertissement = n > 0 ? `\n\nSes ${n} demande(s) de crédit seront aussi supprimées.` : '';
    if (!confirm(`Supprimer le client ${c.prenom} ${c.nom} ?${avertissement}`)) {
      return;
    }
    this.erreur.set('');
    this.message.set('');
    this.api.supprimerClient(c.id).subscribe({
      next: () => {
        this.message.set('Client supprimé.');
        this.fermer();
        this.chargerClients();
        this.charger();
        this.chargerDemandes();
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  // ---------- Chargement ----------

  private charger(): void {
    this.api.utilisateurs().subscribe({
      next: (liste) => this.utilisateurs.set(liste),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  private chargerClients(): void {
    this.api.tousLesClients().subscribe({
      next: (liste) => this.clients.set(liste),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  private chargerDemandes(): void {
    this.api.toutesLesDemandesAdmin().subscribe({
      next: (liste) => this.demandes.set(liste),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }
}
