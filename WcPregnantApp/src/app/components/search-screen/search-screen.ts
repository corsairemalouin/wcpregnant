import { Component } from '@angular/core';
import { Toilet } from '../../models/toilet.model';
import { SearchStateService } from '../../services/search-state.service';
import { ToiletDetailsComponent } from '../toilet-details/toilet-details';

/**
 * Écran « Recherche » : liste des équipements trouvés autour du point de
 * recherche et fiche détaillée de la sélection.
 *
 * La carte et la barre d'outils vivent dans la coquille ({@link HomeComponent}) :
 * cet écran ne fait que présenter l'état partagé, ce qui évite deux cartes
 * Leaflet simultanées.
 */
@Component({
  selector: 'wc-search-screen',
  standalone: true,
  imports: [ToiletDetailsComponent],
  templateUrl: './search-screen.html',
  styleUrl: './search-screen.css'
})
export class SearchScreenComponent {
  constructor(private state: SearchStateService) {}

  /** Liste des équipements autour du point de recherche. */
  get toilets(): Toilet[] {
    return this.state.toilets;
  }

  /** Équipement sélectionné, affiché dans la fiche détaillée. */
  get selected(): Toilet | null {
    return this.state.selected;
  }

  /** Sélectionne un équipement : la carte partagée le met en avant. */
  select(toilet: Toilet): void {
    this.state.select(toilet);
  }

  /** Supprime un équipement de la liste et du référentiel. */
  remove(toilet: Toilet): void {
    this.state.remove(toilet);
  }
}
