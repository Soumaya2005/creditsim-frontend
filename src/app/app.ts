import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { LIBELLES_ROLE, Notification } from './core/models';
import { NotificationsService } from './core/notifications.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe],
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationsService);
  private readonly router = inject(Router);
  protected readonly menuOuvert = signal(false);
  protected readonly notificationsOuvertes = signal(false);
  protected readonly libellesRole = LIBELLES_ROLE;

  constructor() {
    // La cloche n'existe que pour les clients : on charge les notifications tant qu'un client est connecté.
    effect(() => {
      if (this.auth.connecte() && this.auth.role() === 'CLIENT') {
        this.notifications.demarrer();
      } else {
        this.notifications.arreter();
        this.notificationsOuvertes.set(false);
      }
    });
  }

  /** Initiales affichées dans la pastille de l'utilisateur connecté. */
  protected initiales(): string {
    const u = this.auth.utilisateur();
    return ((u?.prenom?.[0] ?? '') + (u?.nom?.[0] ?? '')).toUpperCase();
  }

  protected basculerMenu(): void {
    this.menuOuvert.update((ouvert) => !ouvert);
  }

  protected fermerMenu(): void {
    this.menuOuvert.set(false);
  }

  protected basculerNotifications(): void {
    this.notificationsOuvertes.update((ouvert) => !ouvert);
  }

  /** Ouvre le détail de la demande concernée et marque la notification comme lue. */
  protected ouvrirNotification(notification: Notification): void {
    this.notifications.marquerLue(notification);
    this.notificationsOuvertes.set(false);
    this.fermerMenu();
    this.router.navigate(['/client/demandes', notification.demandeId]);
  }

  protected deconnexion(): void {
    this.fermerMenu();
    this.notificationsOuvertes.set(false);
    this.auth.logout();
  }
}
