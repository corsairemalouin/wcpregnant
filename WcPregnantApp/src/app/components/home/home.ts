import { Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SettingsService } from '../../services/settings.service';
import { SearchStateService } from '../../services/search-state.service';
import { GeoPosition, Toilet } from '../../models/toilet.model';
import { environment } from '../../../environments/environment';
import { MenuComponent } from '../menu/menu';
import { WcMapComponent } from '../map/map';
import { AgentChatComponent } from '../agent-chat/agent-chat';
import { AgentChatComponent as AgentChatFabComponent } from '../../agent/agent-chat.component';

/** Origine du point de recherche : géolocalisation ou position de référence. */
export type PositionSource = 'geolocation' | 'default';

/**
 * Coquille de l'application : authentification, menu de navigation, barre
 * d'outils de recherche, assistant agentique et carte Leaflet partagée.
 *
 * L'état de recherche (liste, sélection, position) vit dans
 * {@link SearchStateService} : chaque écran routé affiche la même liste et la
 * même sélection, ce qui supprime la duplication entre les écrans.
 */
@Component({
  selector: 'wc-home',
  standalone: true,
  imports: [FormsModule, RouterOutlet, MenuComponent, WcMapComponent, AgentChatComponent, AgentChatFabComponent],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent {
  username = 'manu';
  password = 'manu';
  loggedIn = false;

  /** Carte partagée, centrée sur la position de recherche. */
  @ViewChild('agentMap') map: WcMapComponent | undefined;

  constructor(
    private auth: AuthService,
    private settings: SettingsService,
    private state: SearchStateService,
    private router: Router
  ) {}

  /** Le hub de recherche (route racine) affiche la liste des résultats. */
  get isHub(): boolean {
    return this.router.url === '/' || this.router.url === '';
  }

  get developerMode(): boolean {
    return this.settings.isDeveloperMode;
  }

  /* ---------- État partagé, exposé à la coquille ---------- */

  get lat(): number {
    return this.state.position.latitude;
  }

  set lat(value: number) {
    this.state.position = { latitude: value, longitude: this.state.position.longitude };
  }

  get lng(): number {
    return this.state.position.longitude;
  }

  set lng(value: number) {
    this.state.position = { latitude: this.state.position.latitude, longitude: value };
  }

  get searchPosition(): GeoPosition {
    return this.state.position;
  }

  get positionSource(): PositionSource {
    return this.state.positionSource;
  }

  get toilets(): Toilet[] {
    return this.state.toilets;
  }

  set toilets(toilets: Toilet[]) {
    this.state.toilets = toilets;
  }

  get selectedToilet(): Toilet | null {
    return this.state.selected;
  }

  set selectedToilet(toilet: Toilet | null) {
    this.state.selected = toilet;
  }

  get agentHighlight(): Toilet | null {
    return this.state.highlight;
  }

  set agentHighlight(toilet: Toilet | null) {
    this.state.highlight = toilet;
  }

  get notice(): string | null {
    return this.state.notice;
  }

  set notice(notice: string | null) {
    this.state.notice = notice;
  }

  get error(): string | null {
    return this.state.error;
  }

  set error(error: string | null) {
    this.state.error = error;
  }

  /* ---------- Actions ---------- */

  login(): void {
    this.auth.login(this.username, this.password);
    this.loggedIn = true;
    this.startSearch();
  }

  logout(): void {
    this.auth.logout();
    this.loggedIn = false;
    this.state.reset();
  }

  loadNearest(): void {
    this.state.loadNearest();
  }

  loadAll(): void {
    this.state.loadAll();
  }

  useMyLocation(): void {
    this.state.useMyLocation();
  }

  select(toilet: Toilet): void {
    this.state.select(toilet);
  }

  /**
   * La carte est le point d'entrée unique de l'agent : chaque résultat obtenu
   * via le Tool Calling est ajouté à la liste partagée puis centré sur la carte.
   */
  onAgentResults(toilets: Toilet[]): void {
    this.state.setResults(toilets);
  }

  selectFromAgent(toilet: Toilet): void {
    this.state.select(toilet);
    if (!this.map?.focusToilet(toilet)) {
      this.state.notice = 'Impossible de centrer la carte : les coordonnées de cette toilette sont absentes.';
    }
  }

  onCreated(toilet: Toilet): void {
    this.state.add(toilet);
  }

  remove(toilet: Toilet): void {
    this.state.remove(toilet);
  }

  private startSearch(): void {
    this.state.startSearch();
  }
}
