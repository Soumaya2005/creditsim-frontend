import { Component, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { messageErreur } from '../../core/erreurs';
import { ParametreScoring } from '../../core/models';

interface Description {
  libelle: string;
  unite: string;
}

const DESCRIPTIONS: Record<string, Description> = {
  seuil_endettement_max: { libelle: "Taux d'endettement maximal", unite: '%' },
  taux_base: { libelle: "Taux d'intérêt de base", unite: '% par an' },
  age_min: { libelle: 'Âge minimum', unite: 'ans' },
  age_max: { libelle: 'Âge maximum', unite: 'ans' },
  ia_activee: { libelle: "Analyse par l'IA (Ollama) : 1 = activée, 0 = désactivée", unite: '' },
};

/** Paramétrage du moteur de scoring : seuil d'endettement, taux de base, âges limites. */
@Component({
  selector: 'app-admin-parametres',
  templateUrl: './admin-parametres.html',
})
export class AdminParametres {
  private readonly api = inject(ApiService);

  protected readonly parametres = signal<ParametreScoring[]>([]);
  protected readonly valeurs = signal<Record<string, string>>({});
  protected readonly erreur = signal('');
  protected readonly message = signal('');

  constructor() {
    this.api.parametres().subscribe({
      next: (liste) => {
        this.parametres.set(liste);
        this.valeurs.set(Object.fromEntries(liste.map((p) => [p.nomParametre, p.valeur])));
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  protected libelle(nom: string): string {
    return DESCRIPTIONS[nom]?.libelle ?? nom;
  }

  protected unite(nom: string): string {
    return DESCRIPTIONS[nom]?.unite ?? '';
  }

  protected modifier(nom: string, valeur: string): void {
    this.valeurs.update((courantes) => ({ ...courantes, [nom]: valeur }));
  }

  protected enregistrer(nom: string): void {
    this.erreur.set('');
    this.message.set('');
    this.api.modifierParametre(nom, this.valeurs()[nom] ?? '').subscribe({
      next: (p) => {
        this.modifier(nom, p.valeur);
        this.message.set(`${this.libelle(nom)} : valeur enregistrée.`);
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }
}
