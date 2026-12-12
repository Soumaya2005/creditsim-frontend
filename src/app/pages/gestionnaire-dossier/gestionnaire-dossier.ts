import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import { CLASSES_STATUT, DemandeDetail, LIBELLES_STATUT } from '../../core/models';

/** Détail d'un dossier : profil du client, analyse, décision (valider ou rejeter avec motif) et export PDF. */
@Component({
  selector: 'app-gestionnaire-dossier',
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe, DatePipe],
  templateUrl: './gestionnaire-dossier.html',
})
export class GestionnaireDossier {
  private readonly api = inject(ApiService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly dossier = signal<DemandeDetail | null>(null);
  protected readonly erreur = signal('');
  protected readonly message = signal('');
  protected readonly enCours = signal(false);
  protected readonly libelles = LIBELLES_STATUT;
  protected readonly classes = CLASSES_STATUT;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    motif: [''],
    commentaireInterne: [''],
  });

  constructor() {
    this.api.dossier(this.id).subscribe({
      next: (d) => this.afficher(d),
      error: (e: unknown) => this.erreur.set(messageErreur(e, 'Dossier introuvable.')),
    });
  }

  protected valider(): void {
    this.decider('Dossier validé.', () => this.api.valider(this.id, this.form.getRawValue()));
  }

  protected rejeter(): void {
    if (!this.form.controls.motif.value.trim()) {
      this.message.set('');
      this.erreur.set('Le motif du rejet est obligatoire.');
      return;
    }
    this.decider('Dossier rejeté.', () => this.api.rejeter(this.id, this.form.getRawValue()));
  }

  protected enregistrerCommentaire(): void {
    this.decider('Commentaire enregistré.', () =>
      this.api.commenter(this.id, this.form.controls.commentaireInterne.value),
    );
  }

  protected exporterPdf(): void {
    this.api.pdfDossier(this.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const lien = document.createElement('a');
        lien.href = url;
        lien.download = `dossier-${this.id}.pdf`;
        lien.click();
        URL.revokeObjectURL(url);
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  private decider(succes: string, appel: () => ReturnType<ApiService['dossier']>): void {
    this.enCours.set(true);
    this.erreur.set('');
    this.message.set('');
    appel().subscribe({
      next: (d) => {
        this.afficher(d);
        this.message.set(succes);
        this.enCours.set(false);
      },
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }

  private afficher(d: DemandeDetail): void {
    this.dossier.set(d);
    this.form.patchValue({ commentaireInterne: d.commentaireInterne ?? '' });
  }
}
