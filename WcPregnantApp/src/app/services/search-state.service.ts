import { Injectable } from '@angular/core';
import { GeoPosition, Toilet } from '../models/toilet.model';
import { ToiletService } from './toilet.service';
import { MapService } from './map.service';
import { SettingsService } from './settings.service';
import { environment } from '../../environments/environment';

/** Origine du point de recherche : géolocalisation ou position de référence. */
export type PositionSource = 'geolocation' | 'default';

/**
 * État partagé de la recherche, porté par le menu post-login.
 *
 * Les écrans « Rechercher », « Créer », « Noter » et « Assistant » affichent
 * tous la même position de recherche et la même liste d'équipements : ce
 * service centralise ces données pour éviter de les recopier d'un écran à
 * l'autre et pour qu'une création ou une note déposée sur un écran soit
 * visible sur les autres.
 */
@Injectable({ providedIn: 'root' })
export class SearchStateService {
  /** Point de recherche commun à tous les écrans. */
  position: GeoPosition = { ...environment.defaultPosition };
  /** Origine réelle du point de recherche. */
  positionSource: PositionSource = 'default';
  /** Équipements affichés par les écrans. */
  toilets: Toilet[] = [];
  /** Équipement retenu pour la fiche de détails ou le centrage de la carte. */
  selected: Toilet | null = null;
  /** Équipement mis en avant sur la carte après une réponse de l'agent. */
  highlight: Toilet | null = null;
  /** Message informatif affiché par la coquille (vide tant qu'aucune action n'a eu lieu). */
  notice: string | null = '';
  /** Message d'erreur affiché par la coquille. */
  error: string | null = null;

  constructor(
    private toiletService: ToiletService,
    private mapService: MapService,
    private settings: SettingsService
  ) {}

  /**
   * Point de départ de la recherche après la connexion : géolocalisation par
   * défaut, position de référence en mode développeur.
   */
  startSearch(): void {
    if (this.settings.isDeveloperMode) {
      this.positionSource = 'default';
      this.loadNearest();

      return;
    }

    this.useMyLocation();
  }

  /**
   * Recherche les équipements les plus proches de la position courante.
   */
  loadNearest(): void {
    this.error = null;
    this.toiletService.findNearest(this.position.latitude, this.position.longitude).subscribe({
      next: (toilets: Toilet[]) => this.toilets = toilets,
      error: (err: Error) => this.error = err.message ?? 'Unable to load toilets'
    });
  }

  /**
   * Charge la liste complète des équipements, sans filtre de proximité.
   */
  loadAll(): void {
    this.error = null;
    this.toiletService.getToilets().subscribe({
      next: (toilets: Toilet[]) => this.toilets = toilets,
      error: (err: Error) => this.error = err.message ?? 'Unable to load toilets'
    });
  }

  /**
   * Remplace la position de recherche par la géolocalisation du navigateur.
   * En cas d'échec, la recherche retombe sur la position de référence.
   */
  useMyLocation(): void {
    this.notice = null;
    this.mapService.getCurrentLocation().then(position => {
      this.position = { latitude: position.lat, longitude: position.lng };
      this.positionSource = 'geolocation';
      this.loadNearest();
    }).catch(err => {
      this.position = { ...environment.defaultPosition };
      this.positionSource = 'default';
      this.notice = `Géolocalisation indisponible : ${String(err)}. Recherche sur la position de référence.`;
      this.loadNearest();
    });
  }

  /**
   * Sélectionne un équipement : il devient le point d'intérêt de la carte et
   * de la fiche de détails.
   *
   * @param toilet équipement sélectionné
   */
  select(toilet: Toilet): void {
    this.selected = toilet;
    this.highlight = toilet;
  }

  /**
   * Remplace la liste affichée par les équipements trouvés par l'assistant
   * agentique.
   *
   * @param toilets équipements renvoyés par la boucle Tool Calling
   */
  setResults(toilets: Toilet[]): void {
    if (toilets.length === 0) {
      this.notice = 'L\'agent n\'a trouvé aucun équipement dans ce rayon.';

      return;
    }

    this.toilets = toilets;
    this.highlight = toilets[0];
    this.notice = `L'agent a trouvé ${toilets.length} équipement(s) : la carte a été mise à jour.`;
  }

  /**
   * Ajoute une toilette créée depuis l'écran « Créer » en tête de la liste.
   *
   * @param toilet toilette retournée par l'API
   */
  add(toilet: Toilet): void {
    this.toilets = [toilet, ...this.toilets];
    this.selected = toilet;
  }

  /**
   * Remplace une toilette existante par sa version mise à jour (note déposée,
   * fiche modifiée), en conservant l'ordre de la liste.
   *
   * @param toilet toilette actualisée renvoyée par l'API
   */
  update(toilet: Toilet): void {
    this.toilets = this.toilets.map(t => (t.id === toilet.id ? toilet : t));

    if (this.selected?.id === toilet.id) {
      this.selected = toilet;
    }
  }

  /**
   * Supprime une équipement de la liste après appel à l'API (rôle ADMIN).
   *
   * @param toilet équipement à supprimer
   */
  remove(toilet: Toilet): void {
    if (toilet.id === undefined) {
      return;
    }

    this.toiletService.deleteToilet(toilet.id).subscribe({
      next: () => {
        this.toilets = this.toilets.filter(t => t.id !== toilet.id);

        if (this.selected?.id === toilet.id) {
          this.selected = null;
        }
      },
      error: (err: Error) => this.error = err.message ?? 'Unable to delete toilet'
    });
  }

  /**
   * Vide l'état de la session : liste, sélection, notification et erreur.
   */
  reset(): void {
    this.toilets = [];
    this.selected = null;
    this.highlight = null;
    this.notice = null;
    this.error = null;
    this.position = { ...environment.defaultPosition };
    this.positionSource = 'default';
  }
}
