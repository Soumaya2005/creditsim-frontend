import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AssistantComponent } from './assistant';

describe('AssistantComponent', () => {
  let component: AssistantComponent;
  let fixture: ComponentFixture<AssistantComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssistantComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AssistantComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.messages).toEqual([]);
  });

  it('ignore une question vide', () => {
    component.question = '   ';

    component.ask();

    http.expectNone('/api/assistant/ask');
    expect(component.messages).toHaveLength(0);
  });

  it('envoie la question puis affiche la réponse', () => {
    component.question = "Qu'est-ce que le taux d'endettement ?";

    component.ask();

    expect(component.loading).toBe(true);
    expect(component.question).toBe('');
    const requete = http.expectOne('/api/assistant/ask');
    expect(requete.request.body).toEqual({ question: "Qu'est-ce que le taux d'endettement ?" });
    requete.flush({ answer: 'Charges divisées par revenus.' });
    expect(component.messages).toEqual([
      { from: 'user', text: "Qu'est-ce que le taux d'endettement ?" },
      { from: 'bot', text: 'Charges divisées par revenus.' },
    ]);
    expect(component.loading).toBe(false);
  });

  it("affiche un message d'erreur quand l'IA est injoignable", () => {
    component.question = 'Bonjour';

    component.ask();

    http.expectOne('/api/assistant/ask').flush('panne', { status: 500, statusText: 'Server Error' });
    expect(component.messages[1].text).toContain('impossible de contacter');
    expect(component.loading).toBe(false);
  });

  it('ne lance pas une deuxième question pendant le chargement', () => {
    component.question = 'Première';
    component.ask();
    component.question = 'Deuxième';

    component.ask();

    http.expectOne('/api/assistant/ask');
    expect(component.messages).toHaveLength(1);
  });
});
