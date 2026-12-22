import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { messageErreur } from '../../core/erreurs';
import { Role, Utilisateur } from '../../core/models';

/** Gestion des comptes : ajout de gestionnaires ou d'administrateurs, suppression de comptes, et gestion des clients. */
@Component({
  selector: 'app-admin-utilisateurs',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './admin-utilisateurs.html',
})
export class AdminUtilisateurs {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  protected readonly utilisateurs = signal<Utilisateur[]>([]);
  protected readonly clients = signal<Utilisateur[]>([]);
  protected readonly erreur = signal('');
  protected readonly message = signal('');
  protected readonly enCours = signal(false);
  protected readonly roles: Role[] = ['GESTIONNAIRE', 'ADMIN'];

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

  protected readonly clientSelectionne = signal<Utilisateur | null>(null);

  constructor() {
    this.charger();
    this.chargerClients();
  }

  protected estMoi(u: Utilisateur): boolean {
    return u.email === this.auth.utilisateur()?.email;
  }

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

  // ---------- Gestion des clients ----------

  protected selectionnerClient(c: Utilisateur): void {
    this.clientSelectionne.set(c);
    this.formClient.patchValue({
      nom: c.nom,
      prenom: c.prenom,
      telephone: c.telephone ?? '',
      adresse: c.adresse ?? '',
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
        this.chargerClients();
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  protected supprimerClient(c: Utilisateur): void {
    if (!confirm(`Supprimer le client ${c.prenom} ${c.nom} ?`)) {
      return;
    }
    this.erreur.set('');
    this.message.set('');
    this.api.supprimerClient(c.id).subscribe({
      next: () => {
        this.message.set('Client supprimé.');
        this.chargerClients();
        this.charger();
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
}
