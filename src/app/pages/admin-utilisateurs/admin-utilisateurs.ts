import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { messageErreur } from '../../core/erreurs';
import { Role, Utilisateur } from '../../core/models';

/** Gestion des comptes : ajout de gestionnaires ou d'administrateurs, suppression de comptes. */
@Component({
  selector: 'app-admin-utilisateurs',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './admin-utilisateurs.html',
})
export class AdminUtilisateurs {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  protected readonly utilisateurs = signal<Utilisateur[]>([]);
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

  constructor() {
    this.charger();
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

  private charger(): void {
    this.api.utilisateurs().subscribe({
      next: (liste) => this.utilisateurs.set(liste),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }
}
