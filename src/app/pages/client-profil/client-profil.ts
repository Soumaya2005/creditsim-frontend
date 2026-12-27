import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-client-profil',
  imports: [ReactiveFormsModule],
  templateUrl: './client-profil.html',
})
export class ClientProfil {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required]],
    prenom: ['', [Validators.required]],
    telephone: [''],
    adresse: [''],
  });

  protected readonly message = signal('');
  protected readonly erreur = signal('');

  protected readonly email = computed(() => this.auth.utilisateur()?.email ?? '');
  protected readonly role = computed(() => this.auth.utilisateur()?.role ?? '');
  protected readonly initiales = computed(() => {
    const u = this.auth.utilisateur();
    if (!u) return '?';
    return ((u.prenom?.[0] ?? '') + (u.nom?.[0] ?? '')).toUpperCase();
  });
  protected readonly dateInscription = computed(() => {
    const u = this.auth.utilisateur() as any;
    if (!u?.dateCreation) return '-';
    return new Date(u.dateCreation).toLocaleDateString('fr-FR');
  });

  constructor() {
    const u = this.auth.utilisateur();
    if (u) {
      this.form.patchValue({
        nom: u.nom,
        prenom: u.prenom,
        telephone: u.telephone ?? '',
        adresse: u.adresse ?? '',
      });
    }
  }

  protected sauvegarder(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.message.set('');
    this.erreur.set('');
    this.api.modifierProfil(this.form.getRawValue()).subscribe({
      next: () => this.message.set('Profil mis à jour avec succès.'),
      error: () => this.erreur.set('Erreur lors de la mise à jour.'),
    });
  }
}
