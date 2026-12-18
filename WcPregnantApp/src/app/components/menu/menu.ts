import { Component, EventEmitter, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SettingsService } from '../../services/settings.service';

/**
 * Menu affiché après la connexion : il sert de hub de navigation entre les
 * quatre écrans dédiés (Rechercher, Créer, Noter, Assistant) et donne accès
 * aux paramètres et à la fin de session.
 *
 * Le composant ne gère pas la session : il émet `logout` et laisse la coquille
 * `HomeComponent` fermer la session et revenir à la carte de connexion.
 */
@Component({
  selector: 'wc-menu',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './menu.html',
  styleUrl: './menu.css'
})
export class MenuComponent {
  /** Le panneau de paramètres est-il ouvert ? */
  settingsOpen = false;

  /** Émis lorsque l'utilisateur clique sur « Déconnexion ». */
  @Output() logout = new EventEmitter<void>();

  constructor(private settings: SettingsService) {}

  /** Le mode développeur expose la saisie manuelle des coordonnées. */
  get developerMode(): boolean {
    return this.settings.isDeveloperMode;
  }

  /**
   * Ouvre le panneau de paramètres.
   */
  openSettings(): void {
    this.settingsOpen = true;
  }

  /**
   * Ferme le panneau de paramètres.
   */
  closeSettings(): void {
    this.settingsOpen = false;
  }

  /**
   * Bascule le panneau de paramètres depuis le bouton du menu.
   */
  toggleSettings(): void {
    this.settingsOpen = !this.settingsOpen;
  }

  /**
   * Bascule le mode développeur (saisie manuelle des coordonnées).
   */
  toggleDeveloperMode(): void {
    this.settings.setDeveloperMode(!this.settings.isDeveloperMode);
  }

  /**
   * Demande la fermeture de la session à la coquille `HomeComponent`.
   */
  onLogout(): void {
    this.logout.emit();
  }
}
