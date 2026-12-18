import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Toilet } from '../../models/toilet.model';
import { MapService } from '../../services/map.service';
import { SearchStateService } from '../../services/search-state.service';
import { ToiletService } from '../../services/toilet.service';
import { environment } from '../../../environments/environment';

/**
 * Écran « Créer une toilette » : formulaire d'ajout d'un équipement et
 * rappel des créations effectuées durant la session.
 *
 * Chaque création est reversée à l'état partagé ({@link SearchStateService}),
 * donc la carte et la liste de recherche affichent immédiatement le nouvel
 * équipement.
 */
@Component({
  selector: 'wc-create-screen',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './create-screen.html',
  styleUrl: './create-screen.css'
})
export class CreateScreenComponent {
  libelle = '';
  numero = '';
  voie = '';
  codePostal = '';
  ville = '';
  pays = 'France';
  lat = environment.defaultPosition.latitude;
  lng = environment.defaultPosition.longitude;

  /** Équipements créés au cours de la session. */
  created: Toilet[] = [];

  constructor(
    private toiletService: ToiletService,
    private mapService: MapService,
    private state: SearchStateService
  ) {}

  /** Remplit les coordonnées du formulaire avec la position du navigateur. */
  useMyLocation(): Promise<void> {
    return this.mapService.getCurrentLocation()
      .then(position => {
        this.lat = position.lat;
        this.lng = position.lng;
      })
      .catch(reason => {
        this.state.error = `Géolocalisation indisponible : ${reason}`;
      });
  }

  /**
   * Envoie le formulaire à l'API. Le libellé est obligatoire ; les autres
   * champs sont optionnels et laissés tels quels.
   */
  create(): void {
    const libelle = this.libelle.trim();
    if (!libelle) {
      this.state.error = 'Le libellé de la toilette est obligatoire.';
      return;
    }

    const toilet: Toilet = {
      libelle,
      adress: {
        numero: this.numero || undefined,
        voie: this.voie || undefined,
        codePostal: this.codePostal,
        ville: this.ville || undefined,
        pays: this.pays || undefined
      },
      position: {
        latitude: this.lat,
        longitude: this.lng
      }
    };

    this.toiletService.createToilet(toilet).subscribe(created => {
      this.created = [created, ...this.created];
      this.state.add(created);
      this.state.notice = `La toilette « ${created.libelle} » a été créée.`;
      this.libelle = '';
    });
  }
}
