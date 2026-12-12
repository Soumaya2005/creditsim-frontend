import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, switchMap, tap } from 'rxjs';
import { LoginResponse, RegisterRequest, Role, Utilisateur } from './models';

const CLE_SESSION = 'creditsim_session';

interface SessionStockee {
  token: string;
  expireLe: number;
  utilisateur: Utilisateur;
}

/** Connexion, déconnexion et session (jeton JWT conservé dans le navigateur). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly token = signal<string | null>(null);
  readonly utilisateur = signal<Utilisateur | null>(null);
  readonly connecte = computed(() => this.token() !== null);
  readonly role = computed<Role | null>(() => this.utilisateur()?.role ?? null);

  constructor() {
    this.restaurer();
  }

  login(email: string, password: string): Observable<Utilisateur> {
    return this.http.post<LoginResponse>('/api/auth/login', { email, password }).pipe(
      tap((reponse) => this.ouvrirSession(reponse)),
      map((reponse) => reponse.user),
    );
  }

  /** Crée le compte client puis le connecte directement. */
  inscrire(demande: RegisterRequest): Observable<Utilisateur> {
    return this.http
      .post<Utilisateur>('/api/auth/register', demande)
      .pipe(switchMap(() => this.login(demande.email, demande.motDePasse)));
  }

  logout(): void {
    this.fermerSession();
    this.router.navigate(['/login']);
  }

  /** Page d'accueil de l'espace correspondant au rôle. */
  espaceDe(role: Role | null): string {
    switch (role) {
      case 'CLIENT':
        return '/client/demandes';
      case 'GESTIONNAIRE':
        return '/gestionnaire/demandes';
      case 'ADMIN':
        return '/admin/utilisateurs';
      default:
        return '/login';
    }
  }

  private ouvrirSession(reponse: LoginResponse): void {
    this.token.set(reponse.token);
    this.utilisateur.set(reponse.user);
    const session: SessionStockee = {
      token: reponse.token,
      expireLe: Date.now() + reponse.expiresIn * 1000,
      utilisateur: reponse.user,
    };
    try {
      localStorage.setItem(CLE_SESSION, JSON.stringify(session));
    } catch {
      // stockage indisponible : la session reste valable tant que la page est ouverte
    }
  }

  private fermerSession(): void {
    this.token.set(null);
    this.utilisateur.set(null);
    try {
      localStorage.removeItem(CLE_SESSION);
    } catch {
      // rien à faire
    }
  }

  private restaurer(): void {
    try {
      const brut = localStorage.getItem(CLE_SESSION);
      if (!brut) {
        return;
      }
      const session = JSON.parse(brut) as SessionStockee;
      if (session.expireLe > Date.now() && session.token && session.utilisateur) {
        this.token.set(session.token);
        this.utilisateur.set(session.utilisateur);
      } else {
        localStorage.removeItem(CLE_SESSION);
      }
    } catch {
      // session illisible : on repart d'une session vide
    }
  }
}
