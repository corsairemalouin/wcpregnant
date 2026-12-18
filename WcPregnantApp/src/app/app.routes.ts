import { Route } from '@angular/router';
import { authGuard } from './guards/auth.guard';

/**
 * Routes du menu post-login : chaque entrée du menu pointe vers un écran
 * dédié, chargé à la demande et protégé par `authGuard`.
 *
 * La route racine reste la coquille `HomeComponent`, qui affiche la carte de
 * connexion puis le menu et le `<router-outlet>`.
 */
export const routes: Route[] = [
  {
    path: 'search',
    canActivate: [authGuard],
    loadComponent: () => import('./components/search-screen/search-screen').then(c => c.SearchScreenComponent)
  },
  {
    path: 'create',
    canActivate: [authGuard],
    loadComponent: () => import('./components/create-screen/create-screen').then(c => c.CreateScreenComponent)
  },
  {
    path: 'rate',
    canActivate: [authGuard],
    loadComponent: () => import('./components/rate-screen/rate-screen').then(c => c.RateScreenComponent)
  },
  {
    path: 'assistant',
    canActivate: [authGuard],
    loadComponent: () => import('./components/assistant-screen/assistant-screen').then(c => c.AssistantScreenComponent)
  }
];
