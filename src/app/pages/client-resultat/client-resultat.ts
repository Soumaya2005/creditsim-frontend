import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import { enregistrerFichier } from '../../core/telechargement';
import { CLASSES_STATUT, Demande, LIBELLES_STATUT, StatutDemande } from '../../core/models';

const DECISIONS: Record<StatutDemande, string> = {
  SOUMISE: 'En attente',
  EN_ETUDE: 'Étude manuelle',
  ACCEPTEE: 'Accord',
  REFUSEE: 'Refus',
};

/** Résultat d'une demande : score, décision, taux proposé et mensualité. */
@Component({
  selector: 'app-client-resultat',
  imports: [RouterLink, DecimalPipe, DatePipe],
  templateUrl: './client-resultat.html',
})
export class ClientResultat {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly demande = signal<Demande | null>(null);
  protected readonly erreur = signal('');
  protected readonly libelles = LIBELLES_STATUT;
  protected readonly classes = CLASSES_STATUT;
  protected readonly decision = computed(() => {
    const d = this.demande();
    return d ? DECISIONS[d.statut] : '';
  });
  protected readonly classeScore = computed(() => {
    const score = this.demande()?.scoreRisque ?? 0;
    return score >= 70 ? 'bg-success' : score >= 40 ? 'bg-warning' : 'bg-danger';
  });
  protected readonly coutTotal = computed(() => {
    const d = this.demande();
    return d && d.mensualite !== null ? d.mensualite * d.dureeMois : null;
  });

  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  constructor() {
    const id = this.id;
    this.api.maDemande(id).subscribe({
      next: (d) => {
        if (d.analyseEnCours) {
          // L'IA n'a pas fini : on affiche la page d'attente plutôt qu'un résultat vide.
          this.router.navigate(['/client/demandes', id, 'analyse'], { replaceUrl: true });
          return;
        }
        this.demande.set(d);
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e, 'Demande introuvable.')),
    });
  }

  /** Télécharge le récapitulatif PDF de la demande. */
  protected telecharger(): void {
    this.api.pdfDemandeClient(this.id).subscribe({
      next: (blob) => enregistrerFichier(blob, `demande-${this.id}.pdf`),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }
}
