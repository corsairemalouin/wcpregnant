package org.manu.wcpregnant.bdd.repository;

import org.manu.wcpregnant.bdd.dao.ToiletDAO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ToiletteRepository extends JpaRepository<ToiletDAO, Long> {

    /**
     * Retourne les toilettes dont la position tombe dans la boîte englobante
     * (bounding box) définie par les bornes de latitude et de longitude.
     *
     * <p>Utilisé comme <strong>pré-filtre</strong> par la recherche de proximité :
     * toute toilette située au-delà de la distance maximale ne peut pas se trouver
     * dans cette boîte, ce qui évite de charger l'intégralité de la table avant de
     * calculer les distances Haversine.</p>
     *
     * @param minLatitude  borne sud de la boîte (degrés, -90 à 90)
     * @param maxLatitude  borne nord de la boîte (degrés, -90 à 90)
     * @param minLongitude borne ouest de la boîte (degrés, -180 à 180)
     * @param maxLongitude borne est de la boîte (degrés, -180 à 180)
     * @return les toilettes dont la position est dans la boîte, jamais {@code null}
     */
    java.util.List<ToiletDAO> findByPositionLatitudeBetweenAndPositionLongitudeBetween(
            double minLatitude, double maxLatitude,
            double minLongitude, double maxLongitude);
}