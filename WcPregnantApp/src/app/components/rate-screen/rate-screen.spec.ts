import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Graduation, Toilet } from '../../models/toilet.model';
import { SearchStateService } from '../../services/search-state.service';
import { ToiletService } from '../../services/toilet.service';
import { RateScreenComponent } from './rate-screen';

describe('RateScreenComponent', () => {
  let component: RateScreenComponent;
  let state: SearchStateService;
  let puts: { url: string; body: Graduation }[] = [];

  /** Spy HTTP : la notation est capturée, aucun appel réseau n'est émis. */
  const httpSpy = {
    get: () => of([]),
    put: (url: string, body: Graduation) => {
      puts.push({ url, body });

      return of({
        id: 3,
        libelle: 'A',
        adress: { codePostal: '75012' },
        position: { latitude: 48.86, longitude: 2.35 },
        grade: body
      } as Toilet);
    },
    delete: () => of(null)
  } as unknown as HttpClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ToiletService,
        SearchStateService,
        { provide: HttpClient, useValue: httpSpy }
      ]
    });

    puts = [];
    state = TestBed.inject(SearchStateService);
    component = new RateScreenComponent(TestBed.inject(ToiletService), state);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should fail when no toilet is selected', () => {
    component.gradeSelected();

    expect(puts.length).toBe(0);
    expect(state.error).toContain('Sélectionnez');
  });

  it('should fail when the selected toilet has no identifier', () => {
    state.selected = {
      libelle: 'Sans id',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    };

    component.gradeSelected();

    expect(puts.length).toBe(0);
    expect(state.error).toContain('identifiant');
  });

  it('should send the graduation and refresh the shared state', () => {
    state.toilets = [{
      id: 3,
      libelle: 'A',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    }];
    state.selected = state.toilets[0];
    component.proprete = 8;
    component.accueil = 7;
    component.espace = 6;

    component.gradeSelected();

    expect(puts.length).toBe(1);
    expect(puts[0].url).toContain('/toilets/3/grade');
    expect(puts[0].body).toEqual({ proprete: 8, accueil: 7, espace: 6 });
    expect(state.toilets[0].grade?.proprete).toBe(8);
    expect(state.notice).toContain('notation');
  });

  it('should select a toilet from the dropdown', () => {
    state.toilets = [
      {
        id: 1,
        libelle: 'A',
        adress: { codePostal: '75012' },
        position: { latitude: 48.86, longitude: 2.35 }
      },
      {
        id: 2,
        libelle: 'B',
        adress: { codePostal: '75013' },
        position: { latitude: 48.87, longitude: 2.36 }
      }
    ];

    const select = document.createElement('select');
    select.innerHTML = '<option value="0">A</option><option value="1">B</option>';
    select.value = '1';
    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: select });

    component.pick(event);

    expect(state.selected?.libelle).toBe('B');
  });

  it('should keep the previous selection when the index is out of range', () => {
    state.toilets = [{
      id: 1,
      libelle: 'A',
      adress: { codePostal: '75012' },
      position: { latitude: 48.86, longitude: 2.35 }
    }];
    state.selected = state.toilets[0];

    const select = document.createElement('select');
    select.innerHTML = '<option value="0">A</option>';
    select.value = '9';
    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: select });

    component.pick(event);

    expect(state.selected?.libelle).toBe('A');
  });
});
