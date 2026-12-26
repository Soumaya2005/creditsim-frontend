import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DemandeDetail } from '../../core/models';
import { unClient, unDossier } from '../../testing/donnees';
import { AdminDemandes } from './admin-demandes';

interface Interne {
  ouvrirAjout(): void;
  changerMode(m: string): void;
  voir(d: DemandeDetail): void;
}

/** Affichage des fenêtres (ajout et détail) : on vérifie ce que voit l'administrateur. */
describe('AdminDemandes : fenêtres', () => {
  let fixture: ComponentFixture<AdminDemandes>;
  let page: Interne;
  let html: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AdminDemandes],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminDemandes);
    page = fixture.componentInstance as unknown as Interne;
    html = fixture.nativeElement as HTMLElement;
    http.expectOne('/api/admin/demandes').flush([unDossier({ id: 1, commentaireInterne: 'Note du gestionnaire' })]);
    http.expectOne('/api/admin/clients').flush([unClient()]);
    fixture.detectChanges();
  });

  it("n'affiche aucune fenêtre au départ", () => {
    expect(html.querySelector('.modal')).toBeNull();
  });

  it("la fenêtre d'ajout propose d'abord les champs d'un nouveau client", () => {
    page.ouvrirAjout();
    fixture.detectChanges();

    expect(html.textContent).toContain('Ajouter une demande');
    expect(html.querySelector('#a-nom')).not.toBeNull();
    expect(html.querySelector('#a-cin')).not.toBeNull();
    expect(html.querySelector('#d-montant')).not.toBeNull();
    expect(html.querySelector('#a-client')).toBeNull();
  });

  it('le mode « client existant » remplace les champs du client par une liste', () => {
    page.ouvrirAjout();
    page.changerMode('existant');
    fixture.detectChanges();

    expect(html.querySelector('#a-client')).not.toBeNull();
    expect(html.querySelector('#a-nom')).toBeNull();
    expect(html.querySelector('#a-client')?.textContent).toContain('AB123456');
    expect(html.querySelector('#d-duree')).not.toBeNull();
  });

  it("la fenêtre de détail montre le client, le score et la décision", () => {
    page.voir(unDossier({ id: 1, commentaireInterne: 'Note du gestionnaire' }));
    fixture.detectChanges();

    const fenetre = html.querySelector('.modal') as HTMLElement;
    expect(fenetre).not.toBeNull();
    expect(fenetre.textContent).toContain('Alaoui');
    expect(fenetre.textContent).toContain('88 / 100');
    expect(fenetre.textContent).toContain('Décision préliminaire');
  });
});
