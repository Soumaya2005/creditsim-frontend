import { Component, OnDestroy, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import { NotificationsService } from '../../core/notifications.service';

const DELAI_MS = 2000;

/** Page affichée juste après le dépôt : la demande est reçue et l'IA l'analyse en arrière-plan. */
@Component({
  selector: 'app-client-analyse',
  imports: [RouterLink],
  templateUrl: './client-analyse.html',
})
export class ClientAnalyse implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly notifications = inject(NotificationsService);
  private minuteur: ReturnType<typeof setInterval> | null = null;

  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly terminee = signal(false);
  protected readonly erreur = signal('');

  constructor() {
    this.verifier();
    if (!this.terminee() && !this.erreur()) {
      this.minuteur = setInterval(() => this.verifier(), DELAI_MS);
    }
  }

  /** Demande à l'API si l'analyse est terminée ; si oui, arrête de patienter et rafraîchit la cloche. */
  protected verifier(): void {
    this.api.maDemande(this.id).subscribe({
      next: (demande) => {
        if (!demande.analyseEnCours) {
          this.terminee.set(true);
          this.arreter();
          this.notifications.charger();
        }
      },
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e, 'Demande introuvable.'));
        this.arreter();
      },
    });
  }

  private arreter(): void {
    if (this.minuteur !== null) {
      clearInterval(this.minuteur);
      this.minuteur = null;
    }
  }

  ngOnDestroy(): void {
    this.arreter();
  }
}
