import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { SearchStateService } from '../../services/search-state.service';
import { SettingsService } from '../../services/settings.service';
import { Toilet } from '../../models/toilet.model';
import { environment } from '../../../environments/environment';
import { HomeComponent } from './home';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let state: SearchStateService;

  // Spy HTTP : la coquille ne déclenche jamais d'appel réseau dans les tests.
  const httpSpy = {
    get: () => of([]),
    delete: () => of(null)
  } as unknown as HttpClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        SettingsService,
        SearchStateService,
        { provide: HttpClient, useValue: httpSpy },
        { provide: Router, useValue: { url: '/' } }
      ]
    });

    component = new HomeComponent(
      TestBed.inject(AuthService),
      TestBed.inject(SettingsService),
      TestBed.inject(SearchStateService),
      TestBed.inject(Router)
    );
    state = TestBed.inject(SearchStateService);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose the default search position from the shared state', () => {
    expect(component.lat).toBe(environment.defaultPosition.latitude);
    expect(component.lng).toBe(environment.defaultPosition.longitude);
    expect(component.positionSource).toBe('default');
  });

  it('should forward toolbar coordinates to the shared state', () => {
    component.lat = 48.86;
    component.lng = 2.36;

    expect(state.position.latitude).toBe(48.86);
    expect(state.position.longitude).toBe(2.36);
  });

  it('should delegate agent results to the shared state', () => {
    const toilets: Toilet[] = [
      {
        id: 1,
        libelle: 'Toilette de l agent',
        distance: 120,
        adress: { codePostal: '75012' },
        position: { latitude: 48.86, longitude: 2.35 }
      }
    ];

    component.onAgentResults(toilets);

    expect(state.toilets).toEqual(toilets);
  });

  it('should select an agent result and warn when the map cannot focus it', () => {
    component.map = undefined;

    component.selectFromAgent({
      libelle: 'Sans coordonnées',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    });

    expect(state.selected?.libelle).toBe('Sans coordonnées');
    expect(state.notice).toContain('Impossible de centrer la carte');
  });

  it('should reset the shared state on logout', () => {
    state.toilets = [
      {
        id: 1,
        libelle: 'A',
        adress: { codePostal: '75012' },
        position: { latitude: 1, longitude: 2 }
      }
    ];
    component.loggedIn = true;

    component.logout();

    expect(component.loggedIn).toBe(false);
    expect(state.toilets).toEqual([]);
    expect(state.selected).toBeNull();
  });
});
