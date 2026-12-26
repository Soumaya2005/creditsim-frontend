import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Notification } from './models';

const DELAI_MS = 5000;

/** Notifications du client : chargées régulièrement pour que la cloche se mette à jour toute seule. */
@Injectable({ providedIn: 'root' })
export class NotificationsService implements OnDestroy {
  private readonly api = inject(ApiService);
  private minuteur: ReturnType<typeof setInterval> | null = null;

  readonly liste = signal<Notification[]>([]);
  readonly nonLues = computed(() => this.liste().filter((n) => !n.lue).length);

  /** Charge les notifications maintenant puis toutes les 5 secondes. */
  demarrer(): void {
    if (this.minuteur !== null) {
      return;
    }
    this.charger();
    this.minuteur = setInterval(() => this.charger(), DELAI_MS);
  }

  arreter(): void {
    if (this.minuteur !== null) {
      clearInterval(this.minuteur);
      this.minuteur = null;
    }
    this.liste.set([]);
  }

  charger(): void {
    this.api.mesNotifications().subscribe({
      next: (liste) => this.liste.set(liste),
      error: () => {
        /* réseau coupé ou session expirée : on réessaiera au prochain passage */
      },
    });
  }

  marquerLue(notification: Notification): void {
    if (notification.lue) {
      return;
    }
    this.liste.update((l) => l.map((n) => (n.id === notification.id ? { ...n, lue: true } : n)));
    this.api.marquerNotificationLue(notification.id).subscribe({ error: () => this.charger() });
  }

  toutMarquerLu(): void {
    this.liste.update((l) => l.map((n) => ({ ...n, lue: true })));
    this.api.toutMarquerLu().subscribe({ error: () => this.charger() });
  }

  ngOnDestroy(): void {
    this.arreter();
  }
}
