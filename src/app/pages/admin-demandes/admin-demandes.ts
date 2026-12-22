import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import { DemandeDetail, DemandeRequest, SITUATIONS_PRO } from '../../core/models';

@Component({
  selector: 'app-admin-demandes',
  imports: [DecimalPipe, ReactiveFormsModule],
  templateUrl: './admin-demandes.html',
})
export class AdminDemandes {
  private readonly api = inject(ApiService);

  protected readonly demandes = signal<DemandeDetail[]>([]);
  protected readonly erreur = signal('');
  protected readonly message = signal('');
  protected readonly enCours = signal(false);
  protected readonly situations = SITUATIONS_PRO;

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
  }

  private charger(): void {
    this.api.toutesLesDemandesAdmin().subscribe({
      next: (liste) => this.demandes.set(liste),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  protected creerDemande(): void {
    if (this.formDemande.invalid) return;
    this.enCours.set(true);
    this.erreur.set('');
    this.message.set('');
    const v = this.formDemande.getRawValue();
    const demande: DemandeRequest = {
      montant: Number(v.montant),
      dureeMois: Number(v.dureeMois),
      revenusMensuels: Number(v.revenusMensuels),
      chargesMensuelles: Number(v.chargesMensuelles),
      situationPro: v.situationPro,
    };
    this.api.creerDemandeAdmin(demande).subscribe({
      next: () => {
        this.message.set('Demande créée avec succès.');
        this.formDemande.reset({
          montant: null,
          dureeMois: null,
          revenusMensuels: null,
          chargesMensuelles: 0,
          situationPro: 'CDI',
        });
        this.enCours.set(false);
        this.charger();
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
      next: () => this.charger(),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }
}
