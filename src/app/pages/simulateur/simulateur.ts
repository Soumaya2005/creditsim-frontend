import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, debounceTime, filter, startWith, switchMap, tap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { messageErreur } from '../../core/erreurs';
import { Simulation } from '../../core/models';

/** Simulateur de prêt ouvert aux visiteurs : la mensualité se recalcule à chaque modification. */
@Component({
  selector: 'app-simulateur',
  imports: [ReactiveFormsModule, DecimalPipe, RouterLink],
  templateUrl: './simulateur.html',
})
export class Simulateur {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    montant: [100000, [Validators.required, Validators.min(1000), Validators.max(5000000)]],
    dureeMois: [120, [Validators.required, Validators.min(6), Validators.max(360)]],
  });

  protected readonly resultat = signal<Simulation | null>(null);
  protected readonly erreur = signal('');

  constructor() {
    this.form.valueChanges
      .pipe(
        startWith(this.form.getRawValue()),
        debounceTime(250),
        tap(() => {
          if (this.form.invalid) {
            this.resultat.set(null);
          }
        }),
        filter(() => this.form.valid),
        switchMap(() => {
          const { montant, dureeMois } = this.form.getRawValue();
          return this.api.simuler(Number(montant), Number(dureeMois)).pipe(
            catchError((e: unknown) => {
              this.erreur.set(messageErreur(e));
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((simulation) => {
        this.erreur.set('');
        this.resultat.set(simulation);
      });
  }

  protected lienDemande(): string {
    return this.auth.role() === 'CLIENT' ? '/client/demandes/nouvelle' : '/inscription';
  }
}
