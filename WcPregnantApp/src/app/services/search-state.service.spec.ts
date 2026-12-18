import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Toilet } from '../models/toilet.model';
import { MapService } from './map.service';
import { SearchStateService } from './search-state.service';
import { SettingsService } from './settings.service';
import { ToiletService } from './toilet.service';

describe('SearchStateService', () => {
  let state: SearchStateService;
  let deleted: number[] = [];
  let developerMode = true;
  let geolocation: { lat: number; lng: number } | null = { lat: 48.9, lng: 2.4 };

  /** Spy du service toilettes : aucun appel réseau n'est émis pendant les tests. */
  const toiletSpy = {
    findNearest: (lat: number, lng: number) =>
      of([{
        id: 1,
        libelle: 'Proche',
        distance: 40,
        adress: { codePostal: '75012' },
        position: { latitude: lat, longitude: lng }
      } as Toilet]),
    getToilets: () =>
      of([{
        id: 2,
        libelle: 'Toutes',
        adress: { codePostal: '75013' },
        position: { latitude: 48.9, longitude: 2.4 }
      } as Toilet]),
    deleteToilet: (id: number) => {
      deleted.push(id);

      return of(undefined);
    }
  } as unknown as ToiletService;

  /** Spy de la géolocalisation : succès ou refus selon le scénario en cours. */
  const mapSpy = {
    getCurrentLocation: () =>
      geolocation ? Promise.resolve(geolocation) : Promise.reject('refusée par le navigateur')
  } as unknown as MapService;

  const settingsSpy = {
    get isDeveloperMode(): boolean {
      return developerMode;
    }
  } as unknown as SettingsService;

  beforeEach(() => {
    deleted = [];
    developerMode = true;
    geolocation = { lat: 48.9, lng: 2.4 };

    TestBed.configureTestingModule({
      providers: [
        SearchStateService,
        { provide: ToiletService, useValue: toiletSpy },
        { provide: MapService, useValue: mapSpy },
        { provide: SettingsService, useValue: settingsSpy }
      ]
    });

    state = TestBed.inject(SearchStateService);
  });

  it('should start the search on the reference position in developer mode', () => {
    state.startSearch();

    expect(state.positionSource).toBe('default');
    expect(state.position.latitude).toBe(environment.defaultPosition.latitude);
    expect(state.toilets.length).toBe(1);
  });

  it('should load the unfiltered list when every toilet is requested', () => {
    state.loadAll();

    expect(state.toilets.map(toilet => toilet.libelle)).toEqual(['Toutes']);
    expect(state.error).toBeNull();
  });

  it('should geolocate the search point when developer mode is off', async () => {
    developerMode = false;

    state.startSearch();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(state.positionSource).toBe('geolocation');
    expect(state.position).toEqual({ latitude: 48.9, longitude: 2.4 });
    expect(state.toilets.length).toBe(1);
  });

  it('should fall back to the reference position when geolocation is refused', async () => {
    developerMode = false;
    geolocation = null;

    state.startSearch();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(state.positionSource).toBe('default');
    expect(state.position.latitude).toBe(environment.defaultPosition.latitude);
    expect(state.notice).toContain('Géolocalisation indisponible');
  });

  it('should select a toilet and highlight it on the map', () => {
    const toilet: Toilet = {
      id: 5,
      libelle: 'Sélectionnée',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    };

    state.select(toilet);

    expect(state.selected).toBe(toilet);
    expect(state.highlight).toBe(toilet);
  });

  it('should warn when the agent returns no equipment', () => {
    state.toilets = [{
      libelle: 'A',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    }];

    state.setResults([]);

    expect(state.notice).toContain('aucun équipement');
    expect(state.toilets.length).toBe(1);
  });

  it('should replace the results and highlight the first equipment', () => {
    state.setResults([
      { id: 1, libelle: 'A', adress: { codePostal: '75012' }, position: { latitude: 48.86, longitude: 2.35 } },
      { id: 2, libelle: 'B', adress: { codePostal: '75013' }, position: { latitude: 48.87, longitude: 2.36 } }
    ]);

    expect(state.toilets.length).toBe(2);
    expect(state.highlight?.libelle).toBe('A');
    expect(state.notice).toContain('2 équipement(s)');
  });

  it('should remove a toilet and clear the selection', () => {
    const toilet: Toilet = {
      id: 7,
      libelle: 'A supprimer',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    };
    state.toilets = [toilet];
    state.selected = toilet;

    state.remove(toilet);

    expect(deleted).toEqual([7]);
    expect(state.toilets.length).toBe(0);
    expect(state.selected).toBeNull();
  });

  it('should skip the API call when the toilet has no identifier', () => {
    state.toilets = [{
      libelle: 'Sans id',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    }];

    state.remove(state.toilets[0]);

    expect(deleted.length).toBe(0);
    expect(state.toilets.length).toBe(1);
  });

  it('should reset the whole session state', () => {
    state.toilets = [{
      id: 1,
      libelle: 'A',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    }];
    state.selected = state.toilets[0];
    state.error = 'erreur';

    state.reset();

    expect(state.toilets).toEqual([]);
    expect(state.selected).toBeNull();
    expect(state.highlight).toBeNull();
    expect(state.error).toBeNull();
    expect(state.position).toEqual({ ...environment.defaultPosition });
    expect(state.positionSource).toBe('default');
  });
});