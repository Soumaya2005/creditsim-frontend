import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Notification } from './models';
import { NotificationsService } from './notifications.service';

function uneNotification(surcharge: Partial<Notification> = {}): Notification {
  return {
    id: 1,
    demandeId: 7,
    type: 'ANALYSE_TERMINEE',
    message: 'Analyse terminée',
    lue: false,
    dateCreation: '2026-12-26T10:00:00',
    ...surcharge,
  };
}

describe('NotificationsService', () => {
  let service: NotificationsService;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(NotificationsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    service.arreter();
    vi.useRealTimers();
  });

  it('charge les notifications au démarrage puis toutes les 5 secondes', () => {
    service.demarrer();
    http.expectOne('/api/client/notifications').flush([uneNotification(), uneNotification({ id: 2, lue: true })]);

    expect(service.liste()).toHaveLength(2);
    expect(service.nonLues()).toBe(1);

    vi.advanceTimersByTime(5000);
    http.expectOne('/api/client/notifications').flush([]);
    expect(service.liste()).toHaveLength(0);
  });

  it('ne démarre pas deux fois la même surveillance', () => {
    service.demarrer();
    service.demarrer();

    http.expectOne('/api/client/notifications').flush([]);
  });

  it("garde l'ancienne liste quand le serveur ne répond pas", () => {
    service.demarrer();
    http.expectOne('/api/client/notifications').flush([uneNotification()]);

    vi.advanceTimersByTime(5000);
    http.expectOne('/api/client/notifications').flush('erreur', { status: 500, statusText: 'KO' });

    expect(service.liste()).toHaveLength(1);
  });

  it('marque une notification comme lue tout de suite puis prévient le serveur', () => {
    service.liste.set([uneNotification()]);

    service.marquerLue(service.liste()[0]);

    expect(service.nonLues()).toBe(0);
    const requete = http.expectOne('/api/client/notifications/1/lue');
    expect(requete.request.method).toBe('PUT');
    requete.flush(uneNotification({ lue: true }));
  });

  it('ne rappelle pas le serveur pour une notification déjà lue', () => {
    service.marquerLue(uneNotification({ lue: true }));

    http.expectNone('/api/client/notifications/1/lue');
  });

  it('recharge la liste si le marquage échoue', () => {
    service.liste.set([uneNotification()]);

    service.marquerLue(service.liste()[0]);
    http.expectOne('/api/client/notifications/1/lue').flush('x', { status: 500, statusText: 'KO' });

    http.expectOne('/api/client/notifications').flush([uneNotification()]);
    expect(service.nonLues()).toBe(1);
  });

  it('marque tout comme lu', () => {
    service.liste.set([uneNotification(), uneNotification({ id: 2 })]);

    service.toutMarquerLu();

    expect(service.nonLues()).toBe(0);
    const requete = http.expectOne('/api/client/notifications/lues');
    expect(requete.request.method).toBe('PUT');
    requete.flush(null);
  });

  it("vide la liste à l'arrêt (déconnexion)", () => {
    service.demarrer();
    http.expectOne('/api/client/notifications').flush([uneNotification()]);

    service.arreter();

    expect(service.liste()).toHaveLength(0);
    vi.advanceTimersByTime(10000);
    http.expectNone('/api/client/notifications');
  });
});
