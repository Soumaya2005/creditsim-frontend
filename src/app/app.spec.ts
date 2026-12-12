import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([]), provideHttpClient()] });
  });

  it('affiche la barre de navigation pour un visiteur', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.navbar-brand')?.textContent).toContain('CreditSim');
    expect(html.textContent).toContain('Connexion');
    expect(html.textContent).toContain('Inscription');
    expect(html.textContent).not.toContain('Déconnexion');
  });
});
