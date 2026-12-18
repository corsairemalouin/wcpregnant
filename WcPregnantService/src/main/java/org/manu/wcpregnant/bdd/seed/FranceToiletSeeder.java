package org.manu.wcpregnant.bdd.seed;

import jakarta.persistence.EntityManager;
import lombok.extern.slf4j.Slf4j;
import org.manu.wcpregnant.bdd.dao.AdressDAO;
import org.manu.wcpregnant.bdd.dao.GraduationDAO;
import org.manu.wcpregnant.bdd.dao.GeoPositionDAO;
import org.manu.wcpregnant.bdd.dao.ToiletDAO;
import org.manu.wcpregnant.bdd.repository.ToiletteRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Precharge la base de l'environnement de test avec un jeu de donnees sintetique
 * repandu sur toute la France metropolitan, a une densite parametre
 * (par defaut ~3 toilettes par km2).
 *
 * <p>Concu pour les gros volumes : les lignes sont inserees par lots
 * ({@code chunk-size}) avec {@code saveAllAndFlush} puis {@code clear()} du
 * contexte de persistance, afin de borner la memoire. Le seed n'est execute que
 * lorsque la base est vide, et uniquement lorsque la propriete
 * {@code wcpregnant.seed.france.enabled} vaut {@code true}.</p>
 *
 * <p>Les coordonnees sont tirees aleatoirement (graine fixe, donc reproductible)
 * a l'interieur de cellules de 1 km x 1 km couvrant la bounding box de la France
 * metropolitan ; {@code density-per-km2} donne le nombre de points par cellule.</p>
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "wcpregnant.seed.france.enabled", havingValue = "true")
public class FranceToiletSeeder {

    /** Graine fixes pour un jeu de donnees reproductible d'une execution a l'autre. */
    private static final long RANDOM_SEED = 42L;

    private static final String[] VOIES = {
            "Rue de la Pairie", "Avenue des Chenes", "Place de la Mairie",
            "Rue des Lilas", "Boulevard Victor Hugo", "Chememont",
            "Rue du Porte Mors", "Impasse des Fresnes"
    };

    private static final String[] VILLES = {
            "Rennes", "Nantes", "Brest", "Quimper", "Lorient", "Vannes",
            "Saint-Malo", "Angers", "Le Mans", "Paris", "Lyon", "Marseille",
            "Toulouse", "Bordeaux", "Lille", "Strasbourg"
    };

    private static final String[] TYPES = {
            "Toilettes de la Gare", "Toilettes de la Mairie", "Toilettes du Parc",
            "Toilettes du Centre Commercial", "Toilettes de la Gare Routiere",
            "Toilettes du Stade"
    };

    private final ToiletteRepository repository;
    private final EntityManager entityManager;
    private final double densityPerKm2;
    private final int chunkSize;
    private final double minLatitude;
    private final double maxLatitude;
    private final double minLongitude;
    private final double maxLongitude;

    /**
     * Construit le seedeur.
     *
     * @param repository    repository des toilettes
     * @param entityManager gestionnaire de persistance (pour borner la memoire)
     * @param densityPerKm2 nombre de toilettes par km2 (par cellule de 1 km)
     * @param chunkSize     taille des lots d'insertion
     * @param minLatitude   bounding box : latitude sud
     * @param maxLatitude   bounding box : latitude nord
     * @param minLongitude  bounding box : longitude ouest
     * @param maxLongitude  bounding box : longitude est
     */
    public FranceToiletSeeder(ToiletteRepository repository,
                              EntityManager entityManager,
                              @Value("${wcpregnant.seed.france.density-per-km2:3.0}") double densityPerKm2,
                              @Value("${wcpregnant.seed.france.chunk-size:5000}") int chunkSize,
                              @Value("${wcpregnant.seed.france.min-lat:42.3}") double minLatitude,
                              @Value("${wcpregnant.seed.france.max-lat:51.1}") double maxLatitude,
                              @Value("${wcpregnant.seed.france.min-lng:-4.8}") double minLongitude,
                              @Value("${wcpregnant.seed.france.max-lng:8.2}") double maxLongitude) {
        this.repository = repository;
        this.entityManager = entityManager;
        this.densityPerKm2 = densityPerKm2;
        this.chunkSize = chunkSize;
        this.minLatitude = minLatitude;
        this.maxLatitude = maxLatitude;
        this.minLongitude = minLongitude;
        this.maxLongitude = maxLongitude;
    }

    /**
     * Insere le jeu de donnees national si la base ne contient encore aucune
     * toilette. Ne touche jamais a des donnees deja presentes.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void seedFrance() {
        long alreadyPresent = repository.count();
        if (alreadyPresent > 0) {
            log.info("Database already contains {} toilets, France seed skipped", alreadyPresent);
            return;
        }

        Random random = new Random(RANDOM_SEED);
        int perCell = Math.max(1, (int) Math.round(densityPerKm2));
        long cellsLat = Math.max(1, Math.round((maxLatitude - minLatitude) * 111.32));
        double kmPerDegLng = 111.32 * Math.cos(Math.toRadians((minLatitude + maxLatitude) / 2));
        long cellsLng = Math.max(1, Math.round((maxLongitude - minLongitude) * kmPerDegLng));
        long totalCells = cellsLat * cellsLng;
        log.info("France seed enabled: {} cells of 1km x 1km, {} toilet per cell, density {} /km2",
                totalCells, perCell, densityPerKm2);

        List<ToiletDAO> chunk = new ArrayList<>(chunkSize);
        long inserted = 0;
        for (long cell = 0; cell < totalCells; cell++) {
            long row = cell / cellsLng;
            long col = cell % cellsLng;
            double cellLat0 = minLatitude + (row / (double) cellsLat) * (maxLatitude - minLatitude);
            double cellLng0 = minLongitude + (col / (double) cellsLng) * (maxLongitude - minLongitude);
            double latStep = (maxLatitude - minLatitude) / cellsLat;
            double lngStep = (maxLongitude - minLongitude) / cellsLng;
            for (int k = 0; k < perCell; k++) {
                double latitude = cellLat0 + random.nextDouble() * latStep;
                double longitude = cellLng0 + random.nextDouble() * lngStep;
                chunk.add(buildToilet(random, latitude, longitude, (int) inserted + k));
                if (chunk.size() >= chunkSize) {
                    inserted += flushChunk(chunk);
                    chunk.clear();
                }
            }
        }
        if (!chunk.isEmpty()) {
            inserted += flushChunk(chunk);
            chunk.clear();
        }
        log.info("France seed complete: {} toilets inserted across the bounding box", inserted);
    }

    /**
     * Persiste un lot puis vide le contexte de persistance pour borner la memoire.
     *
     * @param chunk lot de toilettes a persister
     * @return le nombre de lignes persistees
     */
    private long flushChunk(List<ToiletDAO> chunk) {
        repository.saveAllAndFlush(new ArrayList<>(chunk));
        entityManager.clear();
        return chunk.size();
    }

    /**
     * Fabrique une {@link ToiletDAO} complete pour une position donnee.
     *
     * @param random    generateur aleatoire (graine fixes)
     * @param latitude  latitude WGS84 de la toilette
     * @param longitude longitude WGS84 de la toilette
     * @param index     index sequentiel, sert a varier libelle/ville/voie
     * @return une {@link ToiletDAO} prete a etre persistee
     */
    private ToiletDAO buildToilet(Random random, double latitude, double longitude, int index) {
        AdressDAO adress = new AdressDAO();
        adress.setNumero(String.valueOf(1 + random.nextInt(120)));
        adress.setVoie(VOIES[index % VOIES.length]);
        adress.setCodePostal(String.valueOf(10000 + random.nextInt(90000)));
        adress.setVille(VILLES[index % VILLES.length]);
        adress.setPays("France");

        GraduationDAO grade = new GraduationDAO();
        grade.setProprete(random.nextInt(11));
        grade.setAccueil(random.nextInt(11));
        grade.setEspace(random.nextInt(11));

        GeoPositionDAO position = new GeoPositionDAO();
        position.setLatitude(latitude);
        position.setLongitude(longitude);

        ToiletDAO toilet = new ToiletDAO();
        toilet.setLibelle(TYPES[index % TYPES.length] + " #" + index);
        toilet.setAdress(adress);
        toilet.setGrade(grade);
        toilet.setPosition(position);
        return toilet;
    }
}