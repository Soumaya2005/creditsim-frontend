import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import { CLASSES_STATUT, DemandeDetail, LIBELLES_STATUT } from '../../core/models';

/** Tableau de bord du gestionnaire : tous les dossiers, avec code couleur selon le score. */
@Component({
  selector: 'app-gestionnaire-demandes',
  imports: [RouterLink, DecimalPipe, DatePipe],
  templateUrl: './gestionnaire-demandes.html',
})
export class GestionnaireDemandes {
  private readonly api = inject(ApiService);

  protected readonly demandes = signal<DemandeDetail[]>([]);
  protected readonly statutFiltre = signal('');
  protected readonly recherche = signal('');
  protected readonly chargement = signal(true);
  protected readonly erreur = signal('');
  protected readonly libelles = LIBELLES_STATUT;
  protected readonly classes = CLASSES_STATUT;

  protected readonly filtrees = computed(() => {
    const statut = this.statutFiltre();
    const texte = this.recherche().trim().toLowerCase();
    return this.demandes().filter((d) => {
      const correspondStatut = !statut || d.statut === statut;
      const nomComplet = `${d.clientPrenom} ${d.clientNom} ${d.clientCin}`.toLowerCase();
      return correspondStatut && (!texte || nomComplet.includes(texte));
    });
  });

  protected readonly aTraiter = computed(
    () => this.demandes().filter((d) => d.statut === 'EN_ETUDE' || d.statut === 'SOUMISE').length,
  );

  protected readonly acceptees = computed(() => this.demandes().filter((d) => d.statut === 'ACCEPTEE').length);
  protected readonly refusees = computed(() => this.demandes().filter((d) => d.statut === 'REFUSEE').length);

  /** Classe CSS de la pastille de score selon la couleur calculée par le backend. */
  protected classeScore(couleur: string): string {
    return couleur === 'VERT' ? 'score-vert' : couleur === 'ROUGE' ? 'score-rouge' : 'score-orange';
  }

  constructor() {
    this.api.toutesLesDemandes().subscribe({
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

  protected changerStatut(valeur: string): void {
    this.statutFiltre.set(valeur);
  }

  protected changerRecherche(valeur: string): void {
    this.recherche.set(valeur);
  }
}
