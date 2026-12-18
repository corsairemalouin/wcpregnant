import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AgentService } from '../../services/agent.service';
import { AuthService } from '../../services/auth.service';
import { SearchStateService } from '../../services/search-state.service';
import { AssistantScreenComponent } from './assistant-screen';

describe('AssistantScreenComponent', () => {
  const registry = [
    {
      type: 'function',
      function: {
        name: 'search_near_toilets',
        description: 'Find the nearest equipped public toilets',
        parameters: { type: 'object', properties: { latitude: { type: 'number' } } }
      }
    },
    {
      type: 'function',
      function: { name: 'get_toilet_details', description: 'Read one equipment' }
    }
  ];

  /** Spy HTTP : aucun appel réseau n'est émis pendant les tests. */
  const httpSpy = {
    get: () => of([]),
    post: () => of({}),
    delete: () => of(null)
  } as unknown as HttpClient;

  /** Spy d'authentification : aucune session ouverte, donc aucun en-tête. */
  const authSpy = { header: '' } as unknown as AuthService;

  let state: SearchStateService;

  /** Builds the component against a stubbed HttpClient so no network call is issued. */
  function build(http: HttpClient): AssistantScreenComponent {
    return new AssistantScreenComponent(new AgentService(http, authSpy), state);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SearchStateService, { provide: HttpClient, useValue: httpSpy }]
    });

    state = TestBed.inject(SearchStateService);
  });

  it('should create', () => {
    expect(build({ get: () => of(registry) } as unknown as HttpClient)).toBeTruthy();
  });

  it('should load the tool registry exposed by the backend', () => {
    const component = build({ get: () => of(registry) } as unknown as HttpClient);

    component.ngOnInit();

    expect(component.tools.length).toBe(2);
    expect(component.tools[0].function.name).toBe('search_near_toilets');

    const properties = component.tools[0].function.parameters?.['properties'] as Record<string, unknown>;
    expect(properties['latitude']).toBeDefined();
    expect(state.notice).toContain('outil(s) agentique(s)');
  });

  it('should ignore malformed tool envelopes', () => {
    const component = build({
      get: () => of([{ type: 'function' }, registry[0]])
    } as unknown as HttpClient);

    component.loadTools();

    expect(component.tools.length).toBe(1);
    expect(component.tools[0].function.name).toBe('search_near_toilets');
  });

  it('should report an error when the registry is unreachable', () => {
    const component = build({
      get: () => throwError(() => new Error('offline'))
    } as unknown as HttpClient);

    component.loadTools();

    expect(component.tools).toEqual([]);
    expect(state.error).toContain('Registre');
    expect(state.notice).toBe('');
  });
});
