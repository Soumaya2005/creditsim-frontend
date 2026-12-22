import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { LIBELLES_ROLE } from './core/models';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly menuOuvert = signal(false);
  protected readonly libellesRole = LIBELLES_ROLE;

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

  protected deconnexion(): void {
    this.fermerMenu();
    this.auth.logout();
  }
}
