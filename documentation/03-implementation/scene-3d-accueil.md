# Scène 3D d'accueil — illustration générée avec Sculta

## Objectif

La page d'accueil (`HomeComponent`) affiche une **illustration 3D** racontant la promesse de
l'application : une femme enceinte saisie par une **envie soudaine** d'aller aux toilettes, après
que son **bébé a joué au foot**, et **sauvée par l'application** sur son **smartphone**. Le style
recherché est celui du **dessin animé** (formes simples, couleurs plates, personnages chibi).

## Outillage : Sculta (modélisation statique)

La scène est construite avec [Sculta](https://github.com/wrong-nebula/sculta) (`sculta-3d`, moteur
de modélisation 3D pur Rust, CLI + WASM), installé globalement via npm :

```bash
npm install -g sculta-3d        # binaire `sculta` (ou `npx sculta-3d`)
sculta eval --strict --scene --out hero-scene.glb --render hero.png --view back hero-scene.sculta
```

> **Limitation assumée :** Sculta est un moteur de **modélisation** (solides watertight), pas un
> moteur d'**animation**. Il produit donc un **modèle 3D statique** exporté en `.glb` et un **rendu
> PNG** par vue. La « animation » demandée est ici matérialisée par une **scène narrative figée**
> (moments : bébé + ballon, envie « ! », smartphone éclairé). Le style est **low-poly / CAD**,
> proche du dessin animé géométrique.

## Scène (Sculta-Pipe)

Le script source `hero-scene.sculta` assemble, en unités mètres et axe Z vers le haut :

| Morceau (`part`) | Primitive(s) | Rôle narratif |
|---|---|---|
| `ground` | `cyl` (disque) | pelouse du parc |
| `robe` | `cone` + `sphere` (ventre) + `cyl` (buste) | maman enceinte, ventre saillant |
| `peau` | `sphere` (tête) + `cyl` (bras) + `sphere` (pieds) | tête/bras/jambes |
| `yeux` | 2 × `sphere` | visage (regard) |
| `cheveux` | `sphere` **minus** `cut(box)` | calotte dégageant le visage |
| `exclam` | `box` + `sphere` | panonceau « ! » (envie soudaine) |
| `bebe_vet` / `bebe_peau` | `cone` + `sphere` | bébé qui joue au foot |
| `ballon` | `icosphere` | ballon de foot |
| `tel` / `ecran` | `box` + `box` **emissive** | smartphone / appli qui sauve |

Chaque morceau est étanche (`WT=ok NM=0`) et reçoit un matériau (`mat`) distinct.

## Assets livrés

- `WcPregnantApp/public/hero-scene.png` — rendu hero (vue `back`, face visible) affiché sur la page d'accueil.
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