import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import { enregistrerFichier } from '../../core/telechargement';
import { CLASSES_STATUT, Demande, LIBELLES_STATUT } from '../../core/models';

/** Tableau de bord du client : ses demandes et leur statut. */
@Component({
  selector: 'app-client-demandes',
  imports: [RouterLink, DecimalPipe, DatePipe],
  templateUrl: './client-demandes.html',
})
export class ClientDemandes {
  private readonly api = inject(ApiService);

  protected readonly demandes = signal<Demande[]>([]);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal('');
  protected readonly libelles = LIBELLES_STATUT;
  protected readonly classes = CLASSES_STATUT;
  protected readonly acceptees = computed(() => this.demandes().filter((d) => d.statut === 'ACCEPTEE').length);
  protected readonly enEtude = computed(
    () => this.demandes().filter((d) => d.statut === 'EN_ETUDE' || d.statut === 'SOUMISE').length,
  );
  protected readonly refusees = computed(() => this.demandes().filter((d) => d.statut === 'REFUSEE').length);

  constructor() {
    this.charger();
  }

  private charger(): void {
    this.chargement.set(true);
    this.api.mesDemandes().subscribe({
      next: (liste) => {
        this.demandes.set(liste);
        this.chargement.set(false);
      },
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.chargement.set(false);
      },
    });
  }

  protected supprimer(id: number): void {
    if (!confirm('Voulez-vous vraiment supprimer cette demande ?')) return;
    this.api.supprimerDemande(id).subscribe({
      next: () => this.charger(),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  /** Télécharge le récapitulatif PDF d'une demande. */
  protected telecharger(id: number): void {
    this.api.pdfDemandeClient(id).subscribe({
      next: (blob) => enregistrerFichier(blob, `demande-${id}.pdf`),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }
}
