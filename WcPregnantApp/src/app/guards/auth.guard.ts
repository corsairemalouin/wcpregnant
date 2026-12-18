import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Garde de route : bloque l'accès aux écrans du menu tant que la session
 * n'est pas ouverte, afin qu'un lien direct saisi dans l'URL ne puisse pas
 * afficher un écran réservé aux utilisateurs connectés.
 *
 * @returns true si l'utilisateur est authentifié, false sinon
 */
export const authGuard: CanActivateFn = () => inject(AuthService).isAuthenticated();
