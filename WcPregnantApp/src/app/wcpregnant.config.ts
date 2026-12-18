import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';

/**
 * Configuration de l'application : le client HTTP est nécessaire pour
 * appeler l'API WC Pregnant via le proxy Angular, et le routeur rend les
 * écrans (recherche, création, notation, assistant) accessibles via le menu.
 */
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(), provideRouter(routes)]
};

