import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import { DemandeRequest, SITUATIONS_PRO } from '../../core/models';

@Component({
  selector: 'app-client-nouvelle-demande',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './client-nouvelle-demande.html',
})
export class ClientNouvelleDemande {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly situations = SITUATIONS_PRO;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    montant: [null as number | null, [Validators.required, Validators.min(1000)]],
    dureeMois: [
      null as number | null,
      [Validators.required, Validators.min(6), Validators.max(360)],
    ],
    revenusMensuels: [null as number | null, [Validators.required, Validators.min(1)]],
    chargesMensuelles: [0, [Validators.required, Validators.min(0)]],
    situationPro: ['CDI', [Validators.required]],
  });
  protected readonly erreur = signal('');
  protected readonly enCours = signal(false);

  protected invalide(nom: keyof DemandeRequest): boolean {
    const champ = this.form.controls[nom];
    return champ.touched && champ.invalid;
  }

  protected soumettre(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const valeurs = this.form.getRawValue();
    const demande: DemandeRequest = {
      montant: Number(valeurs.montant),
      dureeMois: Number(valeurs.dureeMois),
      revenusMensuels: Number(valeurs.revenusMensuels),
      chargesMensuelles: Number(valeurs.chargesMensuelles),
      situationPro: valeurs.situationPro,
    };
    this.enCours.set(true);
    this.erreur.set('');
    this.api.deposerDemande(demande).subscribe({
      next: (creee) =>
        // L'IA analyse en arrière-plan : on ouvre d'abord la page « demande en cours de traitement ».
        this.router.navigate(
          creee.analyseEnCours
            ? ['/client/demandes', creee.id, 'analyse']
            : ['/client/demandes', creee.id],
        ),
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }
}
