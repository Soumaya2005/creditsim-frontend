import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Role } from './core/models';
import { App } from './app';

interface Interne {
  menuOuvert(): boolean;
  initiales(): string;
  basculerMenu(): void;
  fermerMenu(): void;
  deconnexion(): void;
  basculerNotifications(): void;
  ouvrirNotification(n: unknown): void;
}

function demarrer(role: Role) {
  localStorage.clear();
  localStorage.setItem(
    'creditsim_session',
    JSON.stringify({
      token: 'jeton',
      expireLe: Date.now() + 60_000,
      utilisateur: { id: 1, nom: 'Alaoui', prenom: 'Sara', email: 's@test.ma', role },
    }),
  );
  TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  return { fixture, html: fixture.nativeElement as HTMLElement, page: fixture.componentInstance as unknown as Interne };
}

describe('App (utilisateur connecté)', () => {
  it('affiche le menu client et les initiales', () => {
    const { html, page } = demarrer('CLIENT');

    expect(html.textContent).toContain('Mes demandes');
    expect(html.textContent).toContain('Assistant');
    expect(html.textContent).toContain('Profil');
    expect(html.textContent).not.toContain('Dossiers');
    expect(html.textContent).toContain('Déconnexion');
    expect(page.initiales()).toBe('SA');
  });

  it('affiche le menu gestionnaire', () => {
    const { html } = demarrer('GESTIONNAIRE');

    expect(html.textContent).toContain('Dossiers');
    expect(html.textContent).not.toContain('Mes demandes');
  });

  it('affiche le menu administrateur', () => {
    const { html } = demarrer('ADMIN');

    expect(html.textContent).toContain('Utilisateurs');
    expect(html.textContent).toContain('Paramètres du scoring');
  });

  it('ouvre et ferme le menu mobile', () => {
    const { page } = demarrer('CLIENT');

    page.basculerMenu();
    expect(page.menuOuvert()).toBe(true);
    page.fermerMenu();
    expect(page.menuOuvert()).toBe(false);
  });

  it('la déconnexion vide la session et renvoie vers la connexion', () => {
    const { page } = demarrer('CLIENT');
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    page.deconnexion();

    expect(localStorage.getItem('creditsim_session')).toBeNull();
    expect(navigation).toHaveBeenCalledWith(['/login']);
  });
});

describe('App (cloche de notifications du client)', () => {
  const notifs = [
    { id: 1, demandeId: 7, type: 'ANALYSE_TERMINEE', message: 'Analyse terminée', lue: false, dateCreation: '2026-12-26T10:00:00' },
    { id: 2, demandeId: 7, type: 'DECISION_GESTIONNAIRE', message: 'Décision du gestionnaire', lue: true, dateCreation: '2026-12-26T11:00:00' },
  ];

  it('affiche le nombre de notifications non lues et ouvre la fenêtre', () => {
    const { fixture, html, page } = demarrer('CLIENT');
    TestBed.inject(HttpTestingController).expectOne('/api/client/notifications').flush(notifs);
    fixture.detectChanges();

    expect(html.querySelector('#badge-notifications')?.textContent).toContain('1');
    expect(html.querySelector('#panneau-notifications')).toBeNull();

    page.basculerNotifications();
    fixture.detectChanges();

    const panneau = html.querySelector('#panneau-notifications') as HTMLElement;
    expect(panneau.textContent).toContain('Analyse terminée');
    expect(panneau.textContent).toContain('Décision du gestionnaire');
  });

  it("affiche un message quand il n'y a aucune notification", () => {
    const { fixture, html, page } = demarrer('CLIENT');
    TestBed.inject(HttpTestingController).expectOne('/api/client/notifications').flush([]);
    page.basculerNotifications();
    fixture.detectChanges();

    expect(html.querySelector('#badge-notifications')).toBeNull();
    expect(html.textContent).toContain('Aucune notification pour le moment.');
  });

  it('ouvre le détail de la demande, marque la notification lue et ferme la fenêtre', () => {
    const { fixture, html, page } = demarrer('CLIENT');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/client/notifications').flush(notifs);
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    page.basculerNotifications();
    fixture.detectChanges();

    (html.querySelector('.notif-ligne') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(navigation).toHaveBeenCalledWith(['/client/demandes', 7]);
    http.expectOne('/api/client/notifications/1/lue').flush({ ...notifs[0], lue: true });
    expect(html.querySelector('#panneau-notifications')).toBeNull();
    expect(html.querySelector('#badge-notifications')).toBeNull();
  });

  it('propose de tout marquer comme lu', () => {
    const { fixture, html, page } = demarrer('CLIENT');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/client/notifications').flush(notifs);
    page.basculerNotifications();
    fixture.detectChanges();

    const bouton = Array.from(html.querySelectorAll('.panneau-notifs-entete button')).find((b) =>
      b.textContent?.includes('Tout marquer comme lu'),
    ) as HTMLButtonElement;
    bouton.click();

    http.expectOne('/api/client/notifications/lues').flush(null);
  });

  it("n'affiche pas la cloche aux gestionnaires et aux administrateurs", () => {
    for (const role of ['GESTIONNAIRE', 'ADMIN'] as const) {
      const { html } = demarrer(role);
      TestBed.inject(HttpTestingController).expectNone('/api/client/notifications');
      expect(html.querySelector('#bouton-notifications')).toBeNull();
      TestBed.resetTestingModule();
    }
  });
});
