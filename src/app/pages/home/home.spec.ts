import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Role } from '../../core/models';
import { Home } from './home';

function afficher(role: Role | null): HTMLElement {
  localStorage.clear();
  if (role) {
    localStorage.setItem(
      'creditsim_session',
      JSON.stringify({
        token: 'jeton',
        expireLe: Date.now() + 60_000,
        utilisateur: { id: 1, nom: 'N', prenom: 'P', email: 'e@test.ma', role },
      }),
    );
  }
  TestBed.configureTestingModule({ imports: [Home], providers: [provideRouter([]), provideHttpClient()] });
  const fixture = TestBed.createComponent(Home);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('Home', () => {
  it('propose de créer un compte ou de se connecter à un visiteur', () => {
    const html = afficher(null);

    expect(html.textContent).toContain('Créer un compte');
    expect(html.textContent).toContain('Se connecter');
    expect(html.textContent).not.toContain('Accéder à mon espace');
  });

  it.each([
    ['CLIENT', '/client/demandes'],
    ['GESTIONNAIRE', '/gestionnaire/demandes'],
    ['ADMIN', '/admin/utilisateurs'],
  ] as [Role, string][])('renvoie un %s vers son espace', (role, chemin) => {
    const html = afficher(role);

    const lien = html.querySelector('a.btn-light.btn-lg') as HTMLAnchorElement;
    expect(lien.textContent).toContain('Accéder à mon espace');
    expect(lien.getAttribute('href')).toBe(chemin);
  });
});
