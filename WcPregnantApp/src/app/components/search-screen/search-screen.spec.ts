import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Toilet } from '../../models/toilet.model';
import { SearchStateService } from '../../services/search-state.service';
import { SearchScreenComponent } from './search-screen';

describe('SearchScreenComponent', () => {
  let component: SearchScreenComponent;
  let state: SearchStateService;

  const httpSpy = {
    get: () => of([]),
    delete: () => of(null)
  } as unknown as HttpClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SearchStateService,
        { provide: HttpClient, useValue: httpSpy }
      ]
    });

    state = TestBed.inject(SearchStateService);
    component = new SearchScreenComponent(state);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose the shared toilet list', () => {
    state.toilets = [
      { libelle: 'A', distance: 100, adress: { codePostal: '75012' }, position: { latitude: 48.86, longitude: 2.35 } },
      { libelle: 'B', distance: 250, adress: { codePostal: '75013' }, position: { latitude: 48.87, longitude: 2.36 } }
    ];

    expect(component.toilets.length).toBe(2);
  });

  it('should select a toilet into the shared state', () => {
    const toilet: Toilet = {
      libelle: 'A',
      distance: 100,
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    };

    component.select(toilet);

    expect(state.selected).toBe(toilet);
    expect(state.highlight).toBe(toilet);
  });

  it('should remove a toilet from the shared state', () => {
    const toilet: Toilet = {
      id: 7,
      libelle: 'A',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    };
    state.toilets = [
      toilet,
      {
        id: 8,
        libelle: 'B',
        adress: { codePostal: '75013' },
        position: { latitude: 48.87, longitude: 2.36 }
      }
    ];
    state.selected = toilet;

    component.remove(toilet);

    expect(state.toilets.length).toBe(1);
    expect(state.toilets[0].libelle).toBe('B');
    expect(state.selected).toBeNull();
  });

  it('should ignore a removal of a toilet without identifier', () => {
    const withoutId: Toilet = {
      libelle: 'A',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    };
    state.toilets = [withoutId];

    component.remove(withoutId);

    expect(state.toilets.length).toBe(1);
  });

  it('should keep an empty selection when nothing has been picked', () => {
    expect(component.selected).toBeNull();
  });
});
