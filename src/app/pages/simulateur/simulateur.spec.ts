import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Simulateur } from './simulateur';

describe('Simulateur', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Simulateur],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  it("demande la mensualité à l'API et l'affiche", async () => {
    const fixture = TestBed.createComponent(Simulateur);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 350));

    const requete = TestBed.inject(HttpTestingController).expectOne('/api/public/simulation');
    expect(requete.request.body).toEqual({ montant: 100000, dureeMois: 120 });
    requete.flush({ montant: 100000, dureeMois: 120, tauxAnnuel: 7, mensualite: 1161.08, coutTotal: 139329.6, coutCredit: 39329.6 });

    await fixture.whenStable();
    fixture.detectChanges();
    const texte = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texte).toContain('Mensualité estimée');
    expect(texte).toContain('DH');
  });

  it("n'appelle pas l'API quand le formulaire est invalide", async () => {
    const fixture = TestBed.createComponent(Simulateur);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 350));
    TestBed.inject(HttpTestingController).expectOne('/api/public/simulation').flush({});

    const champ = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#montant')!;
    champ.value = '10';
    champ.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 350));

    TestBed.inject(HttpTestingController).expectNone('/api/public/simulation');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('compris entre 1 000');
  });
});
