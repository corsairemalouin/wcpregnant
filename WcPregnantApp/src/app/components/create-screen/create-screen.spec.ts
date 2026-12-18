import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Toilet } from '../../models/toilet.model';
import { environment } from '../../../environments/environment';
import { MapService } from '../../services/map.service';
import { SearchStateService } from '../../services/search-state.service';
import { ToiletService } from '../../services/toilet.service';
import { CreateScreenComponent } from './create-screen';

describe('CreateScreenComponent', () => {
  let component: CreateScreenComponent;
  let state: SearchStateService;
  let posts: Toilet[] = [];

  const httpSpy = {
    get: () => of([]),
    post: (_url: string, body: Toilet) => {
      posts.push(body);
      return of({ id: 42, ...body });
    },
    delete: () => of(null)
  } as unknown as HttpClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ToiletService,
        MapService,
        SearchStateService,
        { provide: HttpClient, useValue: httpSpy }
      ]
    });

    posts = [];
    state = TestBed.inject(SearchStateService);
    component = new CreateScreenComponent(
      TestBed.inject(ToiletService),
      TestBed.inject(MapService),
      state
    );
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should refuse an empty label without calling the API', () => {
    component.libelle = '   ';

    component.create();

    expect(posts.length).toBe(0);
    expect(state.error).toBe('Le libellé de la toilette est obligatoire.');
  });

  it('should post the form and add the created toilet to the shared state', () => {
    component.libelle = 'Toilette du parc';
    component.voie = 'Avenue verte';
    component.codePostal = '75012';
    component.ville = 'Paris';
    component.lat = 48.84;
    component.lng = 2.36;

    component.create();

    expect(posts.length).toBe(1);
    expect(posts[0].libelle).toBe('Toilette du parc');
    expect(component.created.length).toBe(1);
    expect(state.toilets.length).toBe(1);
    expect(state.notice).toContain('a été créée');
    expect(component.libelle).toBe('');
  });

  it('should fill the coordinates from the browser geolocation', async () => {
    const mapService = TestBed.inject(MapService);
    spyOn(mapService, 'getCurrentLocation').and.returnValue(Promise.resolve({ lat: 48.9, lng: 2.4 }));

    await component.useMyLocation();

    expect(component.lat).toBe(48.9);
    expect(component.lng).toBe(2.4);
  });

  it('should keep the reference position when geolocation is refused', async () => {
    const mapService = TestBed.inject(MapService);
    spyOn(mapService, 'getCurrentLocation').and.returnValue(Promise.reject('refusée par le navigateur'));

    await component.useMyLocation();

    expect(component.lat).toBe(environment.defaultPosition.latitude);
    expect(component.lng).toBe(environment.defaultPosition.longitude);
    expect(state.error).toContain('Géolocalisation indisponible');
  });
});
