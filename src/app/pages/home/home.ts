import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

/** Page d'accueil : présentation de CreditSim et accès au simulateur. */
@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
})
export class Home {
  protected readonly auth = inject(AuthService);

  protected espace(): string {
    return this.auth.espaceDe(this.auth.role());
  }
}
