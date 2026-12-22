import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClientProfil } from './client-profil';

describe('ClientProfil', () => {
  let component: ClientProfil;
  let fixture: ComponentFixture<ClientProfil>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientProfil],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientProfil);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
