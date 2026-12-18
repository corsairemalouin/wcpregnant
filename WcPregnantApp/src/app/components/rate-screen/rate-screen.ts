import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Graduation, Toilet } from '../../models/toilet.model';
import { SearchStateService } from '../../services/search-state.service';
import { ToiletService } from '../../services/toilet.service';
import { ToiletDetailsComponent } from '../toilet-details/toilet-details';

/**
 * Écran « Noter une toilette » : choix d'un équipement déjà référencé puis
 * saisie des trois critères de la grille d'évaluation du contrat OpenAPI
 * (propreté, accueil, espace, chacun de 0 à 10).
 *
 * La notation s'appuie sur le service existant {@link ToiletService}
 * (`PUT /toilets/{id}/grade`, ouverte au rôle USER), donc l'agent et
 * l'interface partagent la même source de vérité.
 */
@Component({
  selector: 'wc-rate-screen',
  standalone: true,
  imports: [FormsModule, ToiletDetailsComponent],
  templateUrl: './rate-screen.html',
  styleUrl: './rate-screen.css'
})
export class RateScreenComponent {
  proprete = 0;
  accueil = 0;
  espace = 0;

  constructor(
    private toiletService: ToiletService,
    private state: SearchStateService
  ) {}

  /** Équipements disponibles à la notation. */
  get toilets(): Toilet[] {
    return this.state.toilets;
  }

  /** Équipement choisi pour la notation. */
  get selected(): Toilet | null {
    return this.state.selected;
  }

  select(toilet: Toilet): void {
    this.state.select(toilet);
  }

  /**
   * Sélectionne la toilette choisie dans la liste déroulante.
   *
   * @param event événement `change` du `<select>` de sélection
   */
  pick(event: Event): void {
    const index = Number((event.target as HTMLSelectElement).value);
    const toilet = this.toilets[index];
    if (toilet) {
      this.state.select(toilet);
    }
  }

  /**
   * Transmet la notation à l'API. Aucun appel n'est émis si aucune toilette
   * n'est sélectionnée ou si elle ne possède pas d'identifiant.
   */
  gradeSelected(): void {
    const toilet = this.selected;

    if (!toilet) {
      this.state.error = "Sélectionnez d'abord une toilette à noter.";
      return;
    }

    if (toilet.id === undefined) {
      this.state.error = "La toilette sélectionnée ne possède pas d'identifiant.";
      return;
    }

    const graduation: Graduation = {
      proprete: this.proprete,
      accueil: this.accueil,
      espace: this.espace
    };

    this.toiletService.gradeToilet(toilet.id, graduation).subscribe(updated => {
      this.state.update(updated);
      this.state.notice = `La notation de « ${updated.libelle} » a été enregistrée.`;
    });
  }
}
