import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { messageErreur } from '../../core/erreurs';
import { RegisterRequest } from '../../core/models';

/** Création d'un compte client : identité, coordonnées et date de naissance (l'âge en est déduit). */
@Component({
  selector: 'app-inscription',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './inscription.html',
})
export class Inscription {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly aujourdhui = new Date().toISOString().slice(0, 10);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required, Validators.maxLength(50)]],
    prenom: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required, Validators.minLength(6)]],
    cin: ['', [Validators.required, Validators.maxLength(20)]],
    telephone: ['', [Validators.required, Validators.maxLength(20)]],
    adresse: [''],
    dateNaissance: ['', [Validators.required]],
  });
  protected readonly erreur = signal('');
  protected readonly enCours = signal(false);

  protected invalide(nom: keyof RegisterRequest): boolean {
    const champ = this.form.controls[nom];
    return champ.touched && champ.invalid;
  }

  protected inscrire(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set('');
    this.auth.inscrire(this.form.getRawValue()).subscribe({
      next: () => this.router.navigateByUrl('/client/demandes'),
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }
}
