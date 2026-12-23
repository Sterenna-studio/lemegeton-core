# Feuille de route : Lemegéton animé et l'atelier (galerie)

Recensement des idées du 2026-12-20, puis un guide pour les réaliser par lots. Concerne
`gallery/` (sterenna.fr/lemegeton) : les modèles SVG du robot et la page `espace/`.
État de départ : v1 (face), v2 (quatre vues), v3 (pseudo-3D, `lemegeton-v3.js`), atelier
`espace/` où la v3 marche (PR #26).

Rien de ceci n'est fait. Chaque idée porte un numéro (I-xx) repris dans les lots.

---

## 1. Recensement des idées

### Le robot : orientation et mouvements

| N° | Idée | Remarques |
| --- | --- | --- |
| I-01 | **Tête séparée du corps** : la tête (donc l'écran) s'oriente indépendamment du corps. | Trois niveaux à bien séparer, voir §2.3 : corps (cap), tête (lacet et tangage bornés par rapport au corps), yeux (regard sur l'écran, borné à l'écran). |
| I-02 | **Suivi du pointeur à la demande** : le suivi s'active d'un clic. Il est coupé le reste du temps, sauf quand Leme est resté immobile longtemps. | Aujourd'hui les yeux suivent toujours le pointeur : à remplacer par une règle explicite (§2.3). |
| I-03 | **Saut.** | Accroupi bref, détente, phase en l'air, réception. Ne traverse pas les meubles. |
| I-04 | **Bras extensibles** (tuyau spiralé de la fiche « concept 04 »). | La fiche les donne comme variante du bras standard, même rotule. Sert aux emotes et pour attraper des objets (I-14). |
| I-05 | **Courir avec Maj, s'accroupir avec Ctrl.** | Ctrl combiné à une lettre déclenche des raccourcis du navigateur (Ctrl+W ferme l'onglet) : n'utiliser que Ctrl seul, avec une touche de secours (C). |
| I-06 | **Emotes** : poses et effets (salut, danse, haussement, cœur, étincelles…). | Catalogue de données : pose des membres + visage + effet + durée. |

### Le robot : visage et écran

| N° | Idée | Remarques |
| --- | --- | --- |
| I-07 | **Bouche, en mode test, pour faire « parler » Lemegéton**, avec une bascule simple entre yeux seuls et yeux + bouche. | **À reprendre de Sigil** (`/reglages-visage`), pas à inventer : voir §2.6. Sigil règle déjà la question du canon : à ouverture nulle rien n'est dessiné, la bouche n'existe que quand il parle, et le style « lueur » n'a pas de bouche du tout (les yeux s'illuminent). Reste en mode test jusqu'à ce que `canon/IDENTITE.md` en parle. |
| I-08 | **v4 : écran bombé** comme une vraie télévision cathodique, au lieu d'un rectangle plat. | Étape simple : forme seulement (verre courbe, reflet, bords arrondis), même diffusion qu'en v3. |
| I-09 | **Vraie diffusion sur l'écran**, selon la technologie ou le modèle de référence : Minitel 1B monochrome, Minitel couleur (style Vidéotex), OLED, et un mode « lampe » si lumineux qu'il éclaire la pièce. | Gros chantier, à séparer de I-08. Chaque type d'écran = une fiche de données (couleurs, grain, rémanence, lignes, halo) + un rendu. Le mode lampe dépend de l'éclairage de la pièce (I-12). |
| I-10 | **Changer de tête** pour changer de mode d'écran, dans un coin « garde-robe » de l'atelier. | Mise en scène de I-09 : Leme va au meuble, pose sa tête, en prend une autre. |

### Le robot : clavier du torse

| N° | Idée | Remarques |
| --- | --- | --- |
| I-11 | **Clavier utilisable** avec plusieurs modes d'éclairage : base (lettres projetées sur les touches), RVB, animation pixel art (monochrome ou couleur). Un mode auto (Leme choisit selon son envie, ou respecte un temps la demande de l'utilisateur) et un mode qui **simule le clavier de l'utilisateur** (touches qui s'enfoncent, effets RVB déclenchés). | Touches colorées (fonction) : comportement à part, jamais mêlé au reste. **La barre d'espace reste une barre d'espace** (ni écran, ni touche de couleur). La simulation n'écoute que les touches tapées sur la page, quand elle a le focus, et ne garde aucun texte. |

### La pièce

| N° | Idée | Remarques |
| --- | --- | --- |
| I-12 | **Allumer et éteindre la lumière de la pièce.** | Pièce dans le noir : seules les sources lumineuses éclairent (écran, mode lampe I-09, socle, fenêtre). |
| I-13 | **Personnalisation** : motifs du tapis, du sol, couleurs des murs, etc. | Catalogues de motifs ; tout passe par l'état de la pièce (I-16). |
| I-14 | **Objets à obtenir et à placer dans la pièce.** | Inventaire, placement sur une grille au sol, collisions comme les meubles. À trancher : comment on les obtient (§3). |
| I-15 | **Graine (seed) aléatoire**, ou Leme qui change la pièce à son gré. | Un générateur pseudo-aléatoire à graine (même graine = même pièce), et un « Leme décorateur » qui tire de temps en temps une variation. |
| I-16 | **Sauvegarde locale** de la pièce, avec un **code de partage** (de la graine ou de la pièce entière), facile à maintenir. | Format versionné avec migrations (§2.4). |
| I-17 | **Garder la pièce v1** telle quelle, visitable plus tard, et faire les suivantes à côté. | Même principe que v1, v2 et v3 : on ne remplace pas, on ajoute. |

### Versions et méthode

| N° | Idée | Remarques |
| --- | --- | --- |
| I-18 | **v3bis et v4** à côté de la v3, qui reste telle quelle. | Proposition : v3bis = v3 + tête articulée, bouche, bras extensibles, clavier actif, saut et emotes ; v4 = v3bis + écran bombé et diffusion. À confirmer (§3). |
| I-19 | **Séparer les travaux et avancer efficacement** : une étape simple (écran bombé) ne doit pas attendre une grosse (tous les types d'écran). | D'où le découpage en lots ci-dessous. |

---

## 2. Guide

### 2.1 Principes

1. **Un lot = une PR**, vérifiée puis fusionnée. Les petits lots passent avant les gros quand rien ne les bloque.
2. **On n'écrase aucune version** : v1, v2, v3 et la pièce v1 restent servies et figées. Une nouvelle version est un nouveau fichier.
3. **Les catalogues sont des données**, pas du code : écrans, modes de clavier, motifs, objets, emotes et têtes sont décrits dans des tables. Ajouter un motif = ajouter une ligne.
4. **Un seul état** décrit la pièce et le robot (§2.4). L'interface le modifie, le rendu le lit, la sauvegarde le sérialise.
5. **Le moteur de rendu est partagé** : projection, prismes, décors et ombrage sortent de `lemegeton-v3.js` dans un module commun. La v3 garde sa copie figée.
6. **Accessibilité et sobriété** : tout se fait au clavier, `prefers-reduced-motion` coupe les animations automatiques, et le rendu est suspendu hors de l'écran.
7. **Canon** : toute nouvelle forme Vidéotex suit `canon/VIDEOTEX.md`. Ce qui sort du canon (bouche) est marqué « test » et désactivé par défaut.

### 2.2 Architecture cible

```
gallery/
  moteur/           rendu commun : vecteurs, prismes, décors, caméra, ombrage, tri
    geometrie.js
    rendu.js
  robots/           un fichier par version, chacun s'appuie sur moteur/
    v3bis.js        (la v3 reste gallery/lemegeton-v3.js, figée)
    v4.js
  catalogues/       données seulement
    ecrans.js  claviers.js  motifs.js  objets.js  emotes.js  tetes.js
  espace/
    index.html      pièce v1 (figée)
    espace.js       pièce v1 (figée)
    v2/index.html   nouvelle pièce
    piece.js        construction de la pièce depuis l'état
    controles.js    clavier, souris, rayon du pointeur
    regard.js       cascade yeux → tête → corps et états du suivi (§2.3)
    etat.js         état, graine, sauvegarde, code de partage, migrations
    lumiere.js      nuit : voile, masque et lueurs des sources (lot 5)
    emotes.js       lecteur du catalogue des emotes (lot 8)
    ecrans.js       rendu des types d'écran (lot 6)
    claviers.js     modes du clavier du torse (lot 7)
    decors.js       sol, murs et tapis (lot 9)
```

Lot 8 (#35) : `catalogues/` est né avec `emotes.js` (données seulement), son lecteur est
`espace/emotes.js`. Sept emotes ; la pose d'un bras écarte (roll) puis lève (pitch), pour que
des mains puissent se rejoindre devant la poitrine.

Lot 6 (#36) : `catalogues/ecrans.js` (cinq types : cathodique, Minitel 1B, Vidéotex couleur, OLED,
lampe) et son rendu `espace/ecrans.js`, appliqué à la copie vivante du SVG de la v3 par une
feuille de style (`data-ecran`), sans toucher aux fichiers figés. La v4 (écran bombé) ne les a
pas encore : ce sera avec I-10 (changer de tête) ou quand la v4 entrera dans la pièce.

Lot 7 (#37) : `catalogues/claviers.js` (repos, lettres, RVB, pixel art monochrome et couleur,
simulation du clavier de l'utilisateur, et mode auto qui respecte un choix 60 s) et son rendu
`espace/claviers.js` ; la v3bis reçoit l'état des touches par `motion.keys`. Point 4 du §3 (Leme
décide seul) tranché pour le clavier seulement : le mode auto est l'interrupteur, coupé par défaut.

Lot 9 (#38) : `catalogues/decors.js` (4 sols, 4 murs, 4 tapis), rendu `espace/decors.js` et graine
`espace/graine.js` (FNV-1a + mulberry32, `LMG-XXXX-XXXX`). Le décor d'origine se redessine au caractère
près. Un champ « Graine » permet déjà de semer une graine tapée ; les codes de partage, le champ
« Coller un code » et l'ancre d'URL restent au lot 10. « Leme décore » est l'interrupteur du point 4
du §3 pour le décor (coupé par défaut, 45 à 90 s, à l'arrêt seulement).

Lot 10 (#39) : `espace/partage.js` (code pièce `LMGP<version>-<contrôle>-<base64url>`, lecture d'un code,
d'une ancre ou d'un lien) ; la pièce d'avant est mise de côté (`etat.js`, `lemegeton.espace.avant`) ;
`tools/check-espace.mjs` (§2.7). Point 5 du §3 tranché : les deux codes existent dès maintenant, le
code pièce portera aussi les objets (lot 11) puisqu'il porte l'état entier.

Fait au lot 0 (#31), avec trois écarts :
- le plateau tournant est dans `moteur/rendu.js` ;
- la v4 reste à `gallery/lemegeton-v4.js`, mais s’appuie sur le moteur ;
- `espace/v2/` n’est pas vide : c’est la pièce v1 reprise, pour vérifier le moteur et la sauvegarde.

La v3bis se dessine pour l’instant dans le SVG de la v3 (préfixe `lmg3`). Il lui faudra le
sien quand son écran ou ses définitions changeront.

Les adresses restent versionnées (`?v=`) : chaque nouvel attribut de chargement s'ajoute à
`versionPages()` (`tools/lemegeton/common.mjs`) et à `tools/check-gallery.mjs`.

### 2.3 Corps, tête, yeux : qui regarde où

Trois orientations emboîtées, chacune bornée, chacune avec son propre amortissement :

| Niveau | Ce qu'il porte | Bornes proposées | Vitesse |
| --- | --- | --- | --- |
| Corps | cap de marche | 360° | lente (tourne avant d'avancer) |
| Tête | lacet et tangage par rapport au corps | ±60° lacet, −20° / +25° tangage | moyenne |
| Yeux | décalage du regard sur l'écran | un pixel d'œil (règle 11 de `VIDEOTEX.md`) | immédiate |

Pour viser un point, les yeux bougent d'abord. Si la cible sort de leur borne, la tête tourne.
Si elle sort de la borne de la tête, le corps pivote, à l'arrêt seulement.

États du suivi :
- **libre** (par défaut) : la tête suit la marche et les yeux regardent devant ;
- **suivi actif** : activé par un clic (bouton ou touche), il suit le pointeur et se coupe au clic suivant ou avec Échap ;
- **curiosité** : après une longue immobilité (proposition : 20 s), Leme suit de lui-même le pointeur, et il revient à l'état libre dès qu'il bouge.

Fait au lot 2 (#33), dans `espace/regard.js` (le suivi devait aller dans `controles.js` ; une
cascade sans DOM se vérifie mieux à part). Choix pris pendant le lot :
- les yeux couvrent 15° de lacet et 12° de tangage à leur borne ;
- le corps pivote au-delà de 75°, et s'arrête quand la cible est à moins de 25° devant lui ;
- le suivi actif se coupe au clic suivant **sur le même bouton** (ou R, ou Échap) : un clic sur
  le sol garde son sens (y envoyer Leme), sans couper le suivi ;
- Leme vise le point de la pièce sous le pointeur ; sur lui-même, il regarde vers la caméra.

### 2.4 État, graine et partage

- L'état est un objet JSON unique et versionné, par exemple
  `{ v: 1, piece: "v2", graine, sol, murs, tapis, lumiere, objets: [...], robot: { version, tete, ecran, clavier, bouche } }`.
- Il est enregistré en `localStorage` sous la clé `lemegeton.espace` et rechargé à la visite.
- Un `migrer(etat)` fait passer chaque ancienne version à la suivante : jamais de sauvegarde perdue.
- Deux codes de partage :
  - **graine** : court, par exemple `LMG-7K3Q-9XPA`, régénère la même pièce ;
  - **pièce** : l'état complet compacté (JSON → base64url), préfixé de sa version et d'une somme de contrôle, par exemple `LMGP1-…`.
- Les deux codes passent par un champ « Coller un code » et par l'ancre d'URL (`#graine=…`). L'ancre ne quitte pas le navigateur : rien ne part sur un serveur.
- Hasard : un générateur à graine (mulberry32 ou équivalent), jamais `Math.random()` pour ce qui doit se rejouer.

### 2.5 Les lots, dans l'ordre

Taille : S (une session courte), M (une session), L (plusieurs sessions).

| Lot | Contenu | Idées | Dépend de | Taille | Fini quand |
| --- | --- | --- | --- | --- | --- |
| **0. Fondations** ✅ fait (#31)| Extraire `moteur/` de la v3 (la v3 reste figée), créer `robots/v3bis.js` identique, figer la pièce v1, poser `espace/v2/` vide et `etat.js` (état + localStorage + migrations). | I-17, I-18, I-19 | — | M | v3, pièce v1 et v3bis s'affichent à l'identique ; l'état se sauve et se recharge. |
| **1. Mouvements simples** ✅ fait (#32) | Course (Maj), accroupi (Ctrl ou C), saut. | I-03, I-05 | 0 | S | Les trois marchent au clavier, sans traverser les meubles. |
| **2. Tête, yeux, suivi** ✅ fait (#33) | Tête articulée sur le cou, la cascade de §2.3, les trois états du suivi. | I-01, I-02 | 0 | M | Le regard vise juste dans tous les cas, et le suivi ne démarre qu'au clic ou après l'immobilité. |
| **3. Bouche (test)** ✅ fait (#29) | Reprise de la bibliothèque de Sigil (§2.6) : les quatre styles, la parole simulée d'une phrase tapée, une bascule yeux seuls / yeux + bouche. Désactivée par défaut. | I-07 | 0 | S | Les quatre styles se choisissent, une phrase tapée fait parler Leme, et le mode est marqué « test » à l'écran. |
| **4. v4 : écran bombé** ✅ fait (#30) | Verre courbe, reflet, coins arrondis ; même diffusion que la v3. | I-08 | 0 | S | La v4 tourne comme la v3, son écran paraît bombé sous tous les angles. |
| **5. Lumière de la pièce** ✅ fait (#34) | Interrupteur ; pièce sombre, sources lumineuses (écran, socle, fenêtre). | I-12 | 0 | M | Allumer et éteindre change tout l'éclairage, et l'écran reste lisible dans le noir. |
| **6. Types d'écran** ✅ fait (#36) | Catalogue `ecrans.js` et rendu : Minitel 1B monochrome, Minitel couleur Vidéotex, OLED, mode lampe (éclaire la pièce, lot 5). | I-09 | 4, 5 | L | Chaque type se choisit et se reconnaît au premier coup d'œil. |
| **7. Clavier actif** ✅ fait (#37) | Touches adressables une à une ; modes base (lettres), RVB, pixel art, auto, simulation du clavier de l'utilisateur ; touches de fonction à part, barre d'espace intouchable. | I-11 | 0 | L | Chaque mode se choisit, le mode auto respecte un choix de l'utilisateur pendant un temps, et la simulation suit les touches tapées sur la page. |
| **8. Bras extensibles et emotes** ✅ fait (#35) | Bras en tuyau spiralé (variante de la fiche) ; catalogue `emotes.js` (pose, visage, effet, durée) et un menu. | I-04, I-06 | 1, 2 | M | Au moins cinq emotes jouables, et les bras s'allongent et reviennent. |
| **9. Personnalisation et graine** ✅ fait (#38) | Catalogues de motifs (sol, tapis, murs) ; générateur à graine ; Leme décorateur. | I-13, I-15 | 0 | M | Une même graine donne la même pièce, et Leme sait en changer seul si on le lui permet. |
| **10. Sauvegarde et partage** ✅ fait (#39) | Codes graine et pièce, champ « Coller un code », ancre d'URL. | I-16 | 9 | S | Un code collé sur un autre navigateur rend la même pièce. |
| **11. Objets** ✅ fait | Catalogue `objets.js`, inventaire, placement sur grille, collisions, sauvegarde. | I-14 | 9, 10 | L | On obtient, place, déplace et retire un objet, et il reste au rechargement. |
| **12. Garde-robe de têtes** ✅ fait | Meuble de l'atelier ; Leme y va et change de tête (donc de type d'écran). | I-10 | 6, 2 | M | Le changement est animé et sauvegardé. |

Ordre conseillé : 0, puis les petits lots indépendants (1, 3, 4), puis 2 et 5, ensuite 7 et 9 / 10,
enfin 6, 8, 11 et 12. Les lots 1, 3 et 4 peuvent avancer en parallèle une fois le 0 fusionné.

### 2.6 La bouche reprise de Sigil

Sigil (dépôt privé `MutenRock/sigil`) a déjà la bouche de Leme, réglée sur `/reglages-visage` :

- `src/sigil_core/webui_static/bouche-styles.js` : la bibliothèque des styles, partagée par la
  page de réglages et tous les visages de Sigil. Quatre styles :
  - **égaliseur** : barres de VU-mètre ;
  - **onde** : ligne d'oscilloscope ;
  - **mosaïque** : gros pixels en quatre crans, les mêmes seuils que le firmware Minitel_Sigil ;
  - **lueur** : pas de bouche, les yeux s'illuminent.

  On y trouve aussi le lissage (ouverture rapide, fermeture douce) et l'écart entre yeux et
  bouche (0,42 hauteur d'œil), pour qu'une bouche collée aux yeux ne se lise pas comme un troisième œil.
- `src/sigil_core/bouche.py`, `segments_parole()` : la parole simulée. Une phrase devient une
  suite (durée, ouverture) : voyelles ouvertes, M/B/P fermées, pauses aux espaces et à la
  ponctuation, environ 15 lettres par seconde, déterministe pour une graine.

Reprise prévue :

- Copier `bouche-styles.js` tel quel dans `gallery/` : du dessin seul, sans adresse, jeton ni
  nom de machine. Noter en tête du fichier sa source et le commit de Sigil (1307f82).
- Porter `segments_parole()` en JavaScript, avec le même résultat pour une même graine.
- Dessiner la bouche dans un canvas posé sur l'écran du robot (`foreignObject`, comme le true
  screen), au-dessus des yeux : rendu identique à Sigil, en perspective avec la tête.
- Résolu au moment du lot, en regardant le résultat : sur l'écran de la v3, les yeux descendent
  trop bas pour loger une bouche à l'écart prévu (yeux de 54 unités sur un écran de 112). Pendant
  la parole, il faudra donc remonter un peu les yeux ou les réduire.
- Une correction de dessin se fait dans Sigil puis se recopie : une seule source.

Le dépôt lemegeton-core est public, Sigil est privé. Seuls ces deux morceaux de dessin et de
calcul passent ; rien de l'API de Sigil (micro, webcam, régie, jetons) n'est repris.

### 2.7 Vérifications à ajouter au fil des lots

- `check-gallery.mjs` : chaque nouvelle page et chaque module chargé, versionnés ; v3 et pièce v1 inchangées (empreinte figée).
- Tests de l'état, à lancer sous Node (`tools/check-espace.mjs`) : aller-retour d'une sauvegarde, migration de chaque version, décodage des deux codes, même graine = même pièce.
- Formes Vidéotex (bouche, modes de clavier pixel art) : une vérification par forme, comme pour les yeux.

---

## 3. Points à trancher

1. **Bouche et canon** : Sigil la dessine déjà sans trahir le canon (rien au repos, « lueur » sans bouche). Faut-il l'écrire dans `canon/IDENTITE.md` et `canon/VISAGE.md`, ou garder le mode test dans la galerie ?
2. **v3bis** : est-ce bien « v3 + tête articulée, bouche, bras, clavier, saut, emotes », la v4 ajoutant l'écran bombé ?
3. **Objets** : comment les obtient-on ? Catalogue libre, objets trouvés dans la pièce, récompenses (temps passé, emotes découvertes) ? → **Tranché (lot 11)** : les objets de base sont libres ; les autres (`origine: "a-gagner"`) se gagnent par l'évènement `lmg-gagner`, sans règle de gain pour l'instant (à décider plus tard : trouvés, récompenses…). Un nouvel objet = une entrée de données (pavés et motifs).
4. **Leme décide seul** (décor, mode de clavier, emotes) : à quelle fréquence, et faut-il un interrupteur pour l'en empêcher ?
5. **Code de partage** : la graine seule suffit-elle au début, le code « pièce entière » venant avec les objets ?
