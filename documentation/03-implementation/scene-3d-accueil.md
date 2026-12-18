# Scène 3D d'accueil — illustration générée avec Sculta

## Objectif

La page d'accueil (`HomeComponent`) affiche une **illustration 3D** racontant la promesse de
l'application : une **femme enceinte** saisie par une **envie soudaine** se retrouve au milieu d'une
**ville où toutes les portes sont fermées** ; seule **une porte cachée** est **ouverte par
l'application** (embrasure éclairée + marqueur lumineux), lui donnant accès à des toilettes
adaptées. Le style recherché est celui du **dessin animé** (formes simples, couleurs plates,
personnage chibi).

## Outillage : Sculta (modélisation statique)

La scène est construite avec [Sculta](https://github.com/wrong-nebula/sculta) (`sculta-3d`, moteur
de modélisation 3D pur Rust, CLI + WASM), installé globalement via npm :

```bash
npm install -g sculta-3d        # binaire `sculta` (ou `npx sculta-3d`)
sculta eval --strict --scene --out hero-scene.glb --render hero-scene.png --view back --size 1024 hero-scene.sculta
```

> **Limitation assumée :** Sculta est un moteur de **modélisation** (solides watertight), pas un
> moteur d'**animation**. Il produit donc un **modèle 3D statique** exporté en `.glb` et un **rendu
> PNG** par vue. La « animation » demandée est ici matérialisée par une **scène narrative figée**
> (moments : ville aux portes fermées, porte cachée ouverte et éclairée, panonceau « ! », marqueur
> de l'appli). Le style est **low-poly / CAD**, proche du dessin animé géométrique.

## Scène (Sculta-Pipe)

Le script source `hero-scene.sculta` assemble, en unités mètres et axe Z vers le haut :

| Morceau (`part`) | Primitive(s) | Rôle narratif |
|---|---|---|
| `ground` / `trot` | `box` | place asphaltée + trottoir de la ville |
| `mur` | `box` **minus** `cut(box)` | façade arrière ; **embrasure creusée** pour la porte cachée |
| `portes` / `poignees` | 3 × `box` + 3 × `sphere` | portes **FERMÉES** (pas d'accès), à poignées |
| `lueur` | `box` **emissive** | lumière chaude dans l'embrasure (porte ouverte) |
| `cadre` / `vantail` | `box` | encadrement + vantail entrouvert de la porte cachée |
| `marker` | `sphere` **emissive** | marqueur cyan de **l'appli** au-dessus de la porte ouverte |
| `batg` / `batd`, `pg` / `pdd`, `wf*` / `wbg` / `wbd` | `box` | bâtiments latéraux, leurs portes fermées et fenêtres (dont allumées) |
| `robe` | `cone` + `sphere` (ventre) + `cyl` (buste) | maman enceinte, ventre saillant |
| `peau` | `sphere` (tête) + `sphere`/`cyl` (bras, main) | tête et bras |
| `yeux` | 2 × `sphere` | visage (regard) |
| `cheveux` | `sphere` **minus** `cut(box)` | calotte dégageant le visage |
| `shoes` | 2 × `box` | pieds |
| `exclam` | `box` + `sphere` | panonceau « ! » (envie soudaine) |

Chaque morceau est étanche (`WT=ok NM=0`) et reçoit un matériau (`mat`) distinct.

> **Note de lisibilité :** le smartphone n'est pas modelé dans la scène hero (trop petit pour être
> lu à cette échelle) ; **l'application est symbolisée** par le marqueur lumineux au-dessus de la
> porte ouverte et par l'embrasure éclairée qu'elle « ouvre ».

## Format smartphone (bannière recadrée)

Le rendu Sculta brut est **carré** (1024×1024) avec de grandes marges studio ; sur téléphone en
portrait, la scène y devenir une fine bande illisible. Le PNG livré est donc **recadré** en bannière
horizontale (~2,7:1) autour de la zone de contenu via
`WcPregnantApp/scripts/crop-hero.ps1` (bbox des pixels différents du fond, marges ignorées en haut/
bas/gauche/droite pour exclure le label de vue gravé par Sculta) :

```powershell
powershell -File WcPregnantApp/scripts/crop-hero.ps1 -Src rendu-carre.png -Dst hero-scene.png
```

La page d'accueil affiche cette bannière en `width: 100%` : sur smartphone elle occupe toute la
largeur avec une hauteur réduite, donc **lisible** ; un media query `≤ 480 px` resserre paddings,
polices et rend les champs pleine largeur.

## Assets livrés

- `WcPregnantApp/public/hero-scene.png` — bannière hero **recadrée** (vue `back`, ~909×341) affichée sur la page d'accueil.
- `WcPregnantApp/public/hero-scene.glb` — modèle 3D statique (glTF 2.0), réutilisable (visualiseur, impression 3D).
- `WcPregnantApp/public/hero-scene.sculta` — script source (reproductibilité / itération).

## Intégration Angular

- `home.html` : section `hero-scene` (bandeau en haut de la page d'accueil) avec `<img src="/hero-scene.png">`
  et un `alt` descriptif en français (accessibilité), plus une légende `hero-caption`.
- `home.css` : règles `.hero-scene` / `.hero-scene img` / `.hero-caption` (carte arrondie, ombre,
  responsive via `@media`).
- Les assets sont servis depuis `public/` (référencé par `angular.json`), donc l'URL `/hero-scene.png`
  est résolue sans codage en dur d'origine distante.

## Validation

- `npm run build` : bundle généré (warnings préexistants de budget/leaflet uniquement).
- `npm test` : **123 tests SUCCESS** (le spec de `HomeComponent` instancie le composant sans rendre
  le template ; l'ajout d'image ne le casse pas).