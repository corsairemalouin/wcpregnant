# Seed de données « toute la France » et pré-filtre de proximité

> Phase : implémentation backend. Code : `WcPregnantService`.
> Classes : `org.manu.wcpregnant.bdd.seed.FranceToiletSeeder`,
> `org.manu.wcpregnant.service.impl.ToiletteServiceImpl`,
> `org.manu.wcpregnant.bdd.repository.ToiletteRepository`.

## Objectif

Précharger la base de l'**environnement de test** avec un jeu de données
synthétique réparti sur toute la France métropolitaine, à une densité d'environ
**3 toilettes par km²**, afin de tester la recherche de proximité et la carte sur
un volume réaliste. Ce seed est **désactivé par défaut** et ne s'exécute que sur
base vide.

## Composants

### `FranceToiletSeeder`

- Activé par la propriété `wcpregnant.seed.france.enabled=true`
  (`@ConditionalOnProperty`), déclenché sur `ApplicationReadyEvent`.
- Ne s'exécute **que si `repository.count() == 0`** : il ne modifie jamais des
  données déjà présentes (le seed de démonstration `DataSeeder`, profil `dev`,
  reste inchangé).
- Distribue des points aléatoires (graine fixe `42`, donc reproductible) dans des
  cellules de **1 km × 1 km** couvrant la bounding box de la France métropolitaine
  (lat 42.3 → 51.1, lng -4.8 → 8.2). `density-per-km2` (défaut `3.0`) donne le
  nombre de points par cellule, soit ~3 toilettes/km².
- **Insertion par lots** : `saveAllAndFlush` par lots de `chunk-size` (défaut
  5000) puis `entityManager.clear()` pour borner la mémoire. Une copie défensive
  du lot est passée au repository afin que le contexte de persistance soit vidé
  sans aliaser les données déjà persistées.
- Volume attendu : l'ordre du **million de lignes** pour la densité par défaut
  (la bounding box métropolitaine compte ~970 000 km² ; la surface terrestre
  française utile est ~551 000 km²). Le premier démarrage est donc long ; les
  démarrages suivants sautent le seed (base non vide).

### Pré-filtre bounding-box (`ToiletteServiceImpl`)

`getNearestToilets` ne charge plus `findAll()` : il calcule d'abord une boîte
englobante (bounding box) autour de la position de référence à partir de
`app.distance.max`, légèrement élargie (marge 1.05) pour ne jamais exclure un
voisin réel, puis interroge
`ToiletteRepository#findByPositionLatitudeBetweenAndPositionLongitudeBetween`.
Le filtrage exact par distance Haversine, le tri et la limitation restent
identiques : **le résultat métier est inchangé**, seul le volume de lignes chargées
réduit. Des index SQL sur `localisation(latitude)` et `localisation(longitude)`
(`GeoPositionDAO`) accélèrent le pré-filtre sous PostgreSQL.

## Configuration

| Propriété | Défaut | Rôle |
|---|---|---|
| `wcpregnant.seed.france.enabled` | `false` | active le seed massif |
| `wcpregnant.seed.france.density-per-km2` | `3.0` | toilettes par km² (par cellule) |
| `wcpregnant.seed.france.chunk-size` | `5000` | taille des lots d'insertion |
| `wcpregnant.seed.france.min-lat` / `max-lat` | `42.3` / `51.1` | bounding box latitude |
| `wcpregnant.seed.france.min-lng` / `max-lng` | `-4.8` / `8.2` | bounding box longitude |

Surchargeables par les variables d'environnement `WCPREGNANT_SEED_FRANCE_ENABLED`,
`WCPREGNANT_SEED_FRANCE_DENSITY`, `WCPREGNANT_SEED_FRANCE_CHUNK`.

## Mise en œuvre dans l'environnement de test

Le seed massif vise un **PostgreSQL** (volume incompatible avec H2 en mémoire) :

1. Démarrer la base : `docker compose up -d db` (ou `.\start.ps1` qui bascule
   alors `SPRING_DATASOURCE_*` sur PostgreSQL).
2. Lancer l'application avec le seed activé, sur une base **vide** :
   `WCPREGNANT_SEED_FRANCE_ENABLED=true mvn spring-boot:run`
   (ou `java -jar ... --wcpregnant.seed.france.enabled=true`).
3. Le seed s'exécute une fois ; les démarrages suivants le sautent.

> Sous H2 en mémoire (Docker indisponible), le seed massif n'est **pas** viable
> (mémoire) : conserver le seed de démonstration `DataSeeder` (10 toilettes à
> Rennes) ou réduire fortement `density-per-km2` pour un jeu reduced.

## Tests

`FranceToiletSeederTest` (JUnit 5 + Mockito) couvre : skip sur base non vide,
insertion dans la bounding box, mise à l'échelle de la densité (1 vs 3), et
découpage en lots. Le pré-filtre bounding-box est couvert par les tests existants
de `ToiletteServiceImpl` (mocks adaptés à la nouvelle requête repository).