# Galerie publique Lemegeton

Site statique publié sous https://sterenna.fr/lemegeton/ par le workflow
`.github/workflows/deploy-gallery.yml`. Le dossier `gallery/` est envoyé vers
`~/www/lemegeton/` sans bundler ni code serveur.

Le site diffuse neuf planches de conception et de référence, plus trois aperçus
WebP aplatis des études de forme. Les images sont dérivées des références et
rendus locaux, converties en WebP (3,58 Mo au total, contre 22,65 Mo pour les
sources sélectionnées). Aucun fichier Blender, archive, USDZ ou texture source n’est publié ;
seuls des GLB allégés pour le Web le sont, dans `modeles/` (voir plus bas).

La galerie présente explicitement les modèles comme expérimentaux. Les modèles
sources restent locaux ou dans leur emplacement de travail; les aperçus sont
uniquement des images. Pour ajouter une image, produire un dérivé optimisé dans
`gallery/assets/`, ajouter sa notice dans `app.js`, puis vérifier la page avec
`node tools/check-gallery.mjs`.

## Aperçu des yeux

`eyes/` (https://sterenna.fr/lemegeton/eyes/) montre côte à côte les moteurs
d'yeux de Lemegeton, pilotés par les émotions de `canon/emotions.json`. Les
moteurs ne sont pas recopiés : `eyes/eyes.js` est généré par
`node tools/build-eyes.mjs` depuis le dépôt `minitel-musee` voisin (mosaïques
Vidéotex et rendu lisse) et le canon, et `eyes/vendor/` reprend tel quel
web-eye-animation (MIT, CyberAgentAILab) et GSAP depuis `nitro-clicker`.
Relancer le script après un changement des yeux ou du canon, puis commiter le
résultat.

Cloudflare garde `eyes.js` 7 jours et `eyes.css` 30 jours, alors que la page n'est pas
mise en cache : leurs adresses portent donc une empreinte du contenu (`eyes.js?v=…`),
mise à jour par `build-eyes.mjs` (fins de ligne ignorées) et vérifiée par
`check-gallery.mjs`. Sans elle, un correctif déployé reste invisible jusqu'à une
semaine. Après avoir modifié `eyes.css` ou `bouches.js` à la main, relancer
`node tools/build-lemegeton-svg-v5.mjs`, qui met à jour les empreintes de toutes les pages.

Sous les yeux, la section « Et quand il parle ? » (`eyes/bouches.js`, écrit à la main) montre les
quatre styles de bouche sur la même phrase, avec un curseur d’ouverture, l’écran moderne ou rétro
de Sigil et la lecture de la phrase lettre par lettre. Dessin et parole viennent de
`bouche-styles.js` et `bouche.js`, sans copie. Rien ne parle sans un geste du visiteur.

La page est en HTML/CSS/JavaScript natifs pour rester légère et éviter de rendre
les dépendances ou les formats de travail du projet nécessaires au site public.

## Lemegéton animé

`lemegeton.svg`, en haut de la page, est généré par `node tools/build-lemegeton-svg.mjs`
d'après la fiche technique « concept 04 » (palette, proportions) et la pose du salut :
bras qui salue, antenne qui émet, balancement, balayage de l'écran et un visage en
pixels pour chacune des 10 émotions de `canon/emotions.json`. Les yeux sont écrits en
grilles de texte dans le script (œil gauche, droit calculé en miroir) ; le script refuse
une ligne vide au milieu d'un œil et une émotion du canon sans visage.

Ouvert seul ou dans une balise `<img>`, le SVG fait défiler ses humeurs en CSS. La page
l'insère dans un bouton (`app.js`) : les yeux suivent le pointeur, bornés à un pixel d'œil
pour rester dans l'écran, clignent, et un clic passe à l'émotion suivante (retour à la
joie après 8 s). Avec « réduire les animations », tout s'arrête sur la joie.

Le script met aussi à jour les adresses versionnées de `index.html` (`lemegeton.svg`,
`styles.css`, `app.js` : `?v=<empreinte>`) ; `check-gallery.mjs` les vérifie. Après une
retouche de `styles.css` ou `app.js`, relancer le script avant de commiter.

## Pages

- `index.html` : l’accueil. En haut, la boucle des versions (`accueil/`) : v0 (illustration
  détourée par `tools/accueil/detourer_v0.py`), v1, v2, v3, le personnage en vraie 3D, puis le vrai
  robot. Chaque version arrive en sept grandes parties (`mouvement.js`), et repart en explosant en
  petits éléments. Un bouton par version arrête la boucle ; elle attend quand on manipule le robot,
  et ne joue pas avec le mouvement réduit. Les modèles 3D ne se chargent qu’à l’approche de leur
  tour. En dessous : la présentation du projet.
- `carnet/` : les 12 images de travail avec leurs filtres, et la rotation en 13 images (`app.js`).
- `svg/` : les cinq versions SVG (v1 de face, v2 en quatre vues, v3 en volume, v4 à l’écran
  bombé, v5 en relief aux pièces séparables), avec « True screen ». La page est une galerie
  (`svg/galerie.js`) : une rangée de vignettes, et la version choisie s’affiche en grand en
  dessous (vivante, avec ses boutons) ; le choix se garde dans l’adresse (`#v1` à `#v5`, la v5
  par défaut). Sur téléphone, la rangée défile ; sans JavaScript, les cinq cartes restent en
  grille.
- `espace/` : l’atelier, une petite pièce en pseudo-3D où la v3 marche.
- `modeles/` : les modèles 3D dans une visionneuse (model-viewer), chargés à la demande.
- `reel/` : le projet de vrai robot à servomoteurs (gestes, coque transparente, vue éclatée). Son
  modèle `modeles/lemegeton-reel.glb` vient de `tools/lemegeton-3d/build-reel.mjs`, sa planche de
  visages de `robot-reel/outils/visages.mjs` ; ses programmes sont dans `robot-reel/`.
- `reel/fabrication/` : son montage en 56 étapes animées, ses pièces par procédé et l’essai des
  articulations, et un bureau où il salue, hoche la tête et roule. `sons.js` joue de vrais moteurs CC0 (`sons/`, tirés de `tools/sons/`). `montage.glb` et `donnees.js` viennent de `tools/lemegeton-3d/build-fabrication.mjs`.
- `eyes/` : l’aperçu des moteurs d’yeux.

## Rotation

`rotation/frame-01..13.webp` vient de `01_REFERENCES/lemegeton_rotation_corrigee_13_frames.zip`
(PNG convertis en WebP qualité 84, 134 Kio en tout). `app.js` la joue à 4 images/s ; on la
tourne aussi au curseur ou en glissant sur l’image.

## Lemegéton v2 et True screen

`lemegeton-v2.svg` est généré par `node tools/build-lemegeton-svg-v2.mjs` : quatre vues
orthographiques (face, profil droit, dos, profil gauche) aux proportions de la fiche technique,
pour travailler la profondeur, avec des jambes reprises du modèle texturé (hanche, tibia,
disque de cheville, botte). Les yeux pixel et la palette sont partagés avec la v1 dans
`tools/lemegeton/common.mjs` ; la v1 sort identique. Toutes les règles CSS de la v2 sont
préfixées `.lmg2`, pour que les deux SVG cohabitent dans une page.

`robot.js` pilote tout `[data-robot]` d’une page (yeux, humeurs, vues de la v2). Le bouton
« True screen » insère dans l’écran du SVG un canvas où tourne le vrai visage de Lemegeton :
`truescreen.js`, généré par `node tools/build-truescreen.mjs` depuis le moteur de
`minitel-musee` (le même que sur le Minitel et dans `eyes/`). Les yeux y prennent tout l’écran :
taille maximale du moteur, ligne « HUMEUR : … » effacée, image recadrée autour des yeux au format
de l’écran du SVG ; l’humeur n’est plus écrite sous le dessin.

## Lemegéton v3, pseudo-modèle 3D

`lemegeton-v3.js` décrit le robot en volumes simples (prismes à profil convexe et boules) et le
projette en orthographique : une face plane se projette par une transformation affine, donc ses
décors (clavier, écran, grille, plaque, texte) sont dessinés à plat puis posés avec `matrix()`,
et le visage comme le true screen suivent l’écran. Ordre de dessin fixe par groupes (jambes, bras
de derrière, corps, bras de devant, tête, antenne), la caméra restant au-dessus du robot.
`node tools/build-lemegeton-svg-v3.mjs` en tire `lemegeton-v3.svg` (trois quarts avant, qui
respire et change d’humeur seul) ; dans `svg/`, `robot.js` charge le module
(`data-robot-volume`, adresse versionnée) : rotation lente, glisser pour tourner sur 360° et
incliner, flèches, boutons de vue.

Revu d’après la fiche « concept 04 V2 » (tête presque cubique, bordure verte d’écran, boutons à
droite, corps clavier incliné, bras sur boules, pieds solides, grille et plaque au dos) et le vrai
Minitel 1 (`minitel-musee/public/documentation/vues/minitel-1-*.jpg` : arrière biseauté, poignée
creusée sur le dessus, ouïes d’aération sur les flancs, prises au dos).

## Lemegéton v4, écran bombé

`lemegeton-v4.js` et `tools/build-lemegeton-svg-v4.mjs` sont des copies de la v3, qui reste
figée (classes et identifiants en `lmg4-`, pour que les deux puissent vivre dans la même page) ;
le moteur commun sera sorti au lot 0 de `FEUILLE_DE_ROUTE_GALERIE.md`. Seul l’écran change :
une vitre en volume (prisme dont le profil suit un arc, 6 unités devant la face avant, visible de
profil et de trois quarts, montrée seulement quand l’écran ne tourne pas le dos), un contour en
tonneau (bords bombés, coins rentrés), des bords assombris et un reflet calculé comme sur une
sphère, qui glisse quand le robot tourne ou s’incline. Les yeux, le true screen et la bouche sont
découpés par la vitre en tonneau. La diffusion reste celle de la v3 : les types d’écran
(monochrome, Vidéotex couleur, OLED, lampe) sont un autre lot.

Texture bombée : l’écran (fond, yeux, lignes, balayage, true screen) n’est plus posé à plat
devant la vitre mais plaqué dessus. Un filtre (`#lmg4-texture`, feDisplacementMap sur une carte
de la bosse en sin(π t), le profil du prisme de la vitre) pousse chaque point de la hauteur de la
bosse à cet endroit, le long de la normale vue par la caméra ; `render()` en calcule les
coefficients à chaque image (`bombe`, `matriceTexture`). Tout reste un seul dessin : le regard,
les humeurs et le true screen marchent comme avant.

Touches en relief : chaque touche du clavier est un petit pavé de 3,2 unités posé sur la pente
(la face du clavier n’en garde que l’ombre), dessiné seulement quand le clavier est tourné vers la
caméra ; la touche verte garde son flash sur le dessus.

## Lemegéton v5, relief et parties séparées

`lemegeton-v5.js` et `tools/build-lemegeton-svg-v5.mjs` sont des copies de la v4, qui reste en
place (classes en `lmg5-`). Deux changements :

- **Plus de relief**, partout où la forme le permet : cadre métal et liseré vert autour de la
  vitre, six boutons du flanc de l’écran (le rouge porte son voyant), molette octogonale sur le
  flanc droit, plaque à grille au dos de la tête, plaque LEMEGETON et bloc de prises au dos du
  corps, voyants orange de l’avant, plaque MINITEL et voyant sur la pente du clavier (en plus
  des touches de la v4). Chaque pièce en relief nomme sa face extérieure (`relief`) et n’est
  dessinée que quand cette face regarde la caméra : de dos, rien ne traverse la tête ni le corps.
  Les poignée, ouïes et grilles restent des creux dessinés.
- **Sept parties séparées** : `PARTIES` donne pour la tête, l’antenne, le corps, les deux bras
  et les deux jambes leur parent, leur point d’attache (cou, base de l’antenne, épaules,
  hanches) et leur direction d’écart. Le SVG range chaque partie dans
  `<g class="lmg5-partie" data-partie="…">` ; `render({ eclate })` les écarte (0 à 1, le robot
  rapetisse un peu pour tenir dans le cadre) et relie les attaches en pointillé. Sur `svg/`, le
  bouton « Pièces séparées » les écarte et les rassemble en douceur (d’un coup avec le mouvement
  réduit). L’écran, le true screen et la bouche suivent la tête.

## Modèles 3D

Références : **LMG-A02** (animé, `lemegeton-a02.glb`), **LMG-A01** (sa première version, `lemegeton-rig.glb`), **LMG-R01** (réel, `lemegeton-reel.glb`) et
**LMG-C03** (« carton » : `robots/v3bis.js`, pièce v2, studio, atelier). Chacun la porte dans le dos.
Voir [canon/IDENTITE.md](../canon/IDENTITE.md).

`modeles/*.glb` sont des copies allégées produites par `node tools/build-models.mjs`
(glTF-Transform : maillage simplifié, positions quantifiées, textures WebP 1024 px ; moins de
5 Mo chacune, vérifié par `check-gallery.mjs`). Publiés : le modèle texturé (et, sans ses
textures, le maillage maître, de même géométrie) et la génération du 4 octobre. L’étude du
salut (Atelier V4) a été retirée le 2026-12-20 à la demande. Les modèles de `06_MODEL/` ne
sont pas publiés : leur provenance et
leur licence restent à confirmer. La visionneuse `modeles/vendor/model-viewer.min.js`
(Google, Apache-2.0) est copiée depuis npm par le même script.

## Hublot et secousses (pièce v2)

Lemegéton vit dans un vaisseau inconnu : la fenêtre du mur du fond est devenue un hublot riveté
(`espace/hublot.js`, même cadre de 250 × 200) qui donne sur l’espace : deux couches d’étoiles qui
défilent (la plus proche plus vite), une nébuleuse, une planète à anneau et une petite planète
bleue qui passent de temps en temps, une étoile filante. De temps en temps aussi (toutes les 35 à
80 s, `SECOUSSES`), le vaisseau est secoué : toute la pièce tremble, Leme sursaute (visage
surpris) et le dit. Avec le mouvement réduit, le ciel est figé et rien ne tremble. Sol et murs
sont maintenant dans leur propre couche (`esp-fond`), réécrite seulement quand le décor change,
pour que ces animations ne repartent pas de zéro à chaque image.

## Élan du saut (pièce v2)

Avant de décoller, Leme fléchit les genoux pendant `ELAN` (0,16 s) : l’accroupi monte en quart de
sinus, puis il part (inertie). Avec le mouvement réduit, il saute aussitôt.

## Rotation de la pièce v2

Les boutons « ⟲ Tourner » et « Tourner ⟳ » (ou les touches [ et ]) font tourner la caméra d’un
quart de tour autour de la pièce, en 0,7 s. Les quatre murs existent (`scene(robot, decor,
porte, yaw)`) mais seuls les deux du fond, vus de l’intérieur, sont dessinés (`mursVisibles`),
comme une maison de poupée ; le sol s’étend sous eux. Les nouveaux murs portent une écoutille et
la consigne du « PONT ??? ». Le hublot et l’écoutille ont un cadre de métal en saillie (14 d’épaisseur), la vitre et la porte restent en retrait dans le plan du mur. La marche au clavier, le clic au sol, le regard et la nuit suivent
la caméra ; le hublot n’éclaire la nuit que s’il se voit. La direction n’est pas enregistrée.

## La salle en vraie 3D (espace/3d/)

La pièce refaite en volumes éclairés en temps réel (WebGL, three.js servi par le site dans
`vendor/three/`, licence MIT), et une nouvelle scène derrière la porte : le **pont d’observation**
(verrière, sol à anneau de verre, planète à anneaux, télescope, table holographique et son pupitre, banquette). Les pièces v1 et v2, le studio et
l’atelier des animations ne changent pas.

- **Mêmes données que la v2** : décors, objets, écrans, gestes et trajets viennent de `catalogues/`
  et de `espace/`. La page lit la pièce enregistrée par la v2 et **n’y écrit rien** : un décor choisi
  ici ne vaut que pour la visite. Un nouvel objet du catalogue y apparaît seul (pavés à motifs) ;
  étagère, lampadaire, pouf, tabouret et plante ont un volume à eux (`VOLUMES`, `salle3d/salle.js`).
- **`modeles/lemegeton-rig.glb`** : Lemegéton articulé, 29 os (un nœud par articulation, l’axe et les
  butées dans ses `extras`), deux animations d’exemple. Construit par
  `node tools/lemegeton-3d/build-rig.mjs <dossier des STL>` ; les STL du modèle CAO restent hors du dépôt.
- **`salle3d/`** : `modeles3d.js` (les autres corps au choix : LMG-A01, `?robot=personnage`, et le vrai robot, `?robot=vrai`), `butees.js` (limites du vrai robot), `plan.js` (mesures, meubles fixes, endroits) et `pose.js` (foulée, butées) sans
  navigateur, vérifiés par `tools/check-espace.mjs` ; `robot3d.js` (visage sur la vitre, pose),
  `salle.js`, `pont.js` (et le ciel), `textures.js`, `monde.js` (lumières, commandes, boucle).
- Les bras de LMG-A02 (`salle3d/pose.js`, `robot3d.js`) bougent en deux temps : le tuyau rentre, l’épaule se
  place, puis seulement l’avant-bras s’étend (`enDeuxTemps`). Son torse et sa tête sont deux coffres
  (`TORSE`, `TETE`, relevés sur le modèle) : `placerEpaule` cherche l’épaule la plus naturelle d’où la main
  atteint son but sans rien traverser, en écartant le coude si besoin. Une pose de geste qui entrerait dans
  le corps est repoussée devant ; `contact: true` sur un geste (le bouton du visage) autorise le contact.
  LMG-A01 garde ses poses d’origine.
- **LMG-A02** (`node tools/lemegeton-3d/build-a02.mjs`) part du GLB de LMG-A01, qui ne change pas, et y ajoute les
  mains, l’écart des hanches et ce qu’il a sous les pieds. `salle3d/mains3d.js` pose les mains
  (`catalogues/mains.js`), `salle3d/pieds3d.js` sort roulettes, patins et réacteurs (vitesses de
  `catalogues/pieds.js`), `salle3d/manip.js` s’occupe des tâches : porter et poser un objet
  (`catalogues/prises.js`), le lampadaire, le ballon, le changement de tête à la garde-robe. Les bras sont
  calculés par `atteindre()` (`salle3d/pose.js`). P change de pieds, E change de tête.
- **Mémoire** (`salle3d/memoire.js`) : décor, tête, objets déplacés, ballon, lumière, clavier, antenne, pieds,
  humeur et place sont gardés dans le navigateur (clé `lemegeton.salle3d`), à part de la pièce v2, qui n’est
  jamais écrite. Un choix fait ensuite dans la v2 l’emporte. Ni la batterie ni le modèle (il est dans
  l’adresse, `?robot=`) n’y sont. « Tout remettre comme au départ » (Ambiance) l’efface.
- **Fluidité** : `salle3d/fusion.js` réunit au chargement ce qui ne bouge pas et partage la même matière ;
  tout objet animé ou caché à part doit être donné dans `mobiles`. `salle3d/allure.js` tient les paliers de
  finesse (ombres, définition, petites lampes) : un appareil lent descend tout seul, un écran tactile part
  du palier 1. `?mesure` dans l’adresse affiche les images par seconde, le palier et le nombre de dessins.
- **Sa vie** (`salle3d/vie.js`) : trois besoins et sa batterie ; il choisit ses envies (`ENVIES`), et `agir()`
  dans `monde.js` les exécute avec les gestes des boutons. Le visiteur passe toujours avant. De lui-même, il ne
  déplace pas les objets et ne change ni la tête, ni le décor, ni la lumière. Coupée au départ si le mouvement réduit est demandé.
- **Panneau « i »** (`salle3d/panneau.js`, contenu dans `espace/3d/index.html`) : simple (ses besoins, quelques
  demandes) ou avancé (tous les réglages, un onglet par `data-page`). À droite, ou en bas sur téléphone debout.
- **Ce que montrent les écrans** (`catalogues/programmes.js` pour les programmes, `salle3d/ecran.js` pour le
  lecteur) : ajouter un programme = ajouter une entrée (`dessiner()` ou `images`). Le lecteur peint sur toute toile :
  son écran, le petit Minitel, le pupitre du pont (`SUR` ; `format` si l’écran n’est pas en 4/3). Une seule source à la fois, 24 images par
  seconde au plus, et rien n’avance sur un écran qu’on ne voit pas (`salle3d/regard3d.js`, qui tient aussi « Voir de près »). Quand il est au pupitre, le menu de la table revient. Dès que Lemegéton réagit, parle ou dort, son visage revient (`partageEcran`). Une image ou une
  vidéo choisie par le visiteur reste dans son navigateur et n’est jamais gardée ; une vidéo démarre muette. Pas de
  site extérieur : un navigateur ne laisse pas le peindre sur une toile.
- **Amitié et missions** (`catalogues/missions.js` pour les données, `salle3d/jeu.js` pour les règles) : ajouter une
  mission = ajouter une entrée ; `monde.js` signale ce qui se passe par `noter("…")`, et seul ce que le visiteur a
  demandé compte. L’amitié ne baisse jamais ; elle est gardée à part (clé `lemegeton.amitie`), même après une remise à
  zéro de la salle. Les objets gagnés vont dans l’inventaire de la pièce v2 et apparaissent dans la salle.
- **Panier** (`salle3d/panier.js` : tir, jauge et rebonds, sans three.js ; `panier3d.js` : le dessin), sur la garde-robe.
- **Gwen Ha Star** (`vaisseau/`, page à part) : `plan.js` pour les mesures, `regles.js` pour les corps, l’énergie,
  les pannes et la mémoire (clé `lemegeton.vaisseau`), sans navigateur. **Une pièce = un fichier** (`couloir.js`,
  `baie.js`, `machines.js`, `jardin.js`, `passerelle.js`, `soute.js`) qui rend ses murs, ses lampes et son `animer()` ; `navire.js` les assemble. Ajouter une
  panne = une entrée dans `PANNES`, un poste dans `plan.js`, un geste dans `navire.js`.
- **La passerelle** (`vaisseau/passerelle.js`) : la barre, la table des étoiles (un clic sur un point = cap dessus), le
  fauteuil. Pendant un voyage, tenir la barre (B, ou le bouton) montre ce que voit Lemegéton ; flèches, souris ou doigt
  suivent les anneaux (`ANNEAUX`, `barrer()` dans `regles.js`) : chacun rend 0,2 bonbonne et le vaisseau va jusqu’à
  35 % plus vite. Un anneau raté ne coûte rien. La pièce est branchée sur le réseau du couloir (`reseauDe`).
- **La soute** (`vaisseau/soute.js`) : chaque escale nouvelle laisse une caisse au monte-charge (`enAttente` dans
  `regles.js`) ; LMG-A02 la prend à deux mains, la porte à son casier, elle s’ouvre, et le souvenir y reste (`souvenirs`,
  gardés avec le vaisseau). Une caisse à la fois ; tant qu’il la porte, il ne change pas de corps et ne prend pas la barre.
  Le levier coupe la pesanteur de la pièce (pas retenu d’une visite à l’autre). Branchée sur le réseau du couloir.
  Ajouter un souvenir = le champ `souvenir` d’une escale (`chroniques.js`), un dessin dans `SOUVENIRS` et un casier (`plan.js`).
- **Sa vie à bord** (`vaisseau/vie.js`) : après 25 s sans geste du visiteur, il choisit seul une envie (`envies`, avec un
  poids) : jardin, Mini-Titan, souvenirs, traces déjà vues, lieux, danse, autre corps, socle s’il est fatigué ; une panne
  que personne ne prend, il la répare au bout de 40 s. Il ne touche ni à l’énergie, ni au cap, ni à la pesanteur, n’ouvre
  pas les caisses, et rien de ce qu’il fait seul ne compte pour l’amitié. « Vivre sa vie à bord » l’arrête (retenu) ;
  éteint d’office si l’appareil demande moins de mouvement.
- **Le jardin** (`vaisseau/jardin.js`, `titan.js`) : quatre bacs à arroser et à récolter. Une plante mûrit en 200 s de
  lumière et d’eau (`MURIR`), un arrosage dure 110 s, une récolte rend 1,5 bonbonne, rien ne meurt et rien ne pousse
  page fermée. Le drone arrose mais ne récolte pas. Son réseau coûte 1 ; éteint, le jardin et Mini-Titan dorment.
  Ajouter une plante = une entrée dans `BACS` (`plan.js`) et un dessin dans `PLANTES` (`jardin.js`).
- **L’équipage et les Chronicles, à bord** : `vaisseau/chroniques.js` tient les textes (neuf traces de l’équipage,
  huit escales et le large, chacune avec le numéro de sa carte), `traces.js` dessine les objets, `dehors.js` la coque
  refermée et les lieux. Ajouter une escale = une entrée dans `ESCALES` et une fonction du même nom dans `dehors.js`.
  Les sources et ce qui a été tranché : `canon/CHRONIQUES.md`.
- **Table holographique** (`salle3d/holo.js`, textes et points à cliquer dans `catalogues/hologrammes.js`) : six images, à
  la table ou en grand format. Ajouter un hologramme = une entrée dans le catalogue, une fonction du même nom dans `FAIRE`
  et sa place dans `PLACES` ; il est construit la première fois qu’on l’allume. Le vaisseau vient de la vraie coque
  (`vaisseau/coque.js`), la carte lit l’escale enregistrée par `vaisseau/` sans rien y écrire. Commandes en bas de l’image
  quand Lemegéton est sur le pont, ou panneau « Pièce ». De lui-même, il peut changer d’hologramme au pupitre.
- **Clavier du torse** (`salle3d/clavier3d.js`) : les modes de la pièce v2 (lettres, RVB, pixel art, votre
  clavier, auto) sur les 27 touches de lettres et les 5 de fonction des deux corps, un maillage par touche
  (`touche_lettres_0`…). Un clic sur une touche l’enfonce ; les lettres de LMG-R01 s’allument sans bouger.
- **Antenne** (`catalogues/antennes.js`, `salle3d/antenne.js`, `salle3d/antenne3d.js`) : une tige et une boule
  de verre éclairée de l’intérieur. Mode, couleur et luminosité ; rien n’est enregistré. Matières des GLB :
  `antenne_verre` et `antenne_coeur`.
- **Butées** : `permise()` ramène chaque geste à ce que le modèle peut faire sans que ses bras
  traversent sa tête ; appuyer sur son bouton a donc son propre chemin, tête tournée de 30° (`BOUTON`, `pose.js`).
- La finesse de l’image baisse seule si l’appareil ne suit pas ; hors de l’écran, tout s’arrête.

## L’atelier des animations (espace/atelier/)

Une page pour tester, comparer et montrer les animations de la version en volume.
- **Banc d’essai** : deux postes, A et B, côte à côte, chacun avec son animation (liste par
  famille). Une commande commune : lecture/pause, curseur de temps (en secondes : la plus
  courte attend au repos), vitesse ×0,25, ×0,5, ×1, vues face, trois-quarts, profil, dos, et
  « Échanger A et B ». Sous le curseur, des repères marquent les clés de A (vert) et de B (bleu).
  Chaque poste donne sa durée, sa touche, ses clés (un clic sur une clé y amène les deux
  postes), sa source dans le dépôt et le nombre d’instants où un bras entrerait dans la tête,
  que le rendu corrige (`degager`). L’adresse garde le choix (`?a=bouton&b=salut`).
- **Bibliothèque** : une vignette animée par animation, rangées par famille (gestes, livre,
  garde-robe, mouvements) ; « Voir en A » ou « Voir en B » la met sur le banc. Seules les
  vignettes à l’écran bougent ; avec le mouvement réduit, elles restent à mi-geste.

Les données sont dans `espace/animations.js` (sans DOM : `BIBLIOTHEQUE`, `poseA`,
`collisions`), la page dans `espace/atelier.js`, qui peint la v3bis dans des copies de
`lemegeton-v3.svg` (son écran et ses visages). Les mouvements (marche, course, accroupi, saut
avec élan) reprennent les réglages de la pièce v2. Une nouvelle emote du catalogue y apparaît
seule.

## Appuyer sur son bouton (geste 8)

Le bras de la v3bis a maintenant un coude (`coude`, en degrés, 0 par défaut : toutes les poses
d’avant restent les mêmes). Un bras droit, partant de l’épaule sous la tête, ne peut pas
atteindre la face sans la traverser ; plié, si : le bras gauche part devant lui, le tuyau
s’allonge un peu, l’avant-bras remonte et le doigt appuie sur le bouton rouge de sa face. Pendant
l’appui (`appui: [début, fin]` dans le catalogue), le bouton s’enfonce et sa LED s’allume
(classe `lmg3-appui`). Le contrôle des collisions suit le bras plié ; seul le bout des doigts
peut toucher la tête. Le geste est dans la pièce v2 (touche 8) et le studio.

## Trajets (pièce v2)

`espace/trajet.js` calcule le plus court chemin autour des meubles et des objets, à pied, sur roues
comme en vol : chaque meuble est un rectangle élargi de l’encombrement du robot, et le chemin passe
par ses coins. Un point visé dans un meuble, ou enfermé, devient l’endroit accessible le plus proche
(l’anneau bleu s’y place). Le trajet est refait si un objet bouge ou si l’élan écarte Lemegéton de
sa route. Au clavier, rien ne change : il va où on le mène.

## Roulettes (pièce v2, issue #48)

« Roulettes » (ou **P**, qui passe aux pieds suivants) : les roulettes sortent sous les semelles, puis les jambes se rétractent
(et retour). Le choix est gardé avec la pièce (`robot.pieds`, état version 8). Sur roulettes,
Lemegéton ne marche plus : il prend de l’élan, tourne en roulant, freine à temps pour s’arrêter
sur le point visé et glisse un peu quand on lâche les touches ; le buste accompagne. Il va 1,6 fois
plus vite qu’à pied et dépense moitié moins. Devant la garde-robe, il se remet sur ses jambes le
temps de changer de tête. Studio : tuile « Roulettes » (P) ; atelier des animations : « Passer sur
roulettes » et « Rouler ».

Réglages dans `catalogues/pieds.js` ; rendu par `roues`, `roule` et `penche` de la v3bis (à 0, le
robot d’avant, à l’identique).

## Patins (pièce v2, issue #48)

« Patins » (ou **P**) : un patin à quatre roues sort sous chaque semelle et Lemegéton garde ses
jambes. Il patine : un pied pousse sur le côté et vers l’arrière, à plat, puis revient levé, pendant
que l’autre porte le corps, qui penche au-dessus de lui ; bras en opposition, genoux souples. Quand
il freine ou lâche la direction, il finit en glissant sur ses deux pieds.

- Conduite dans `catalogues/pieds.js` (`patins`) : 1,75 fois la marche, départ plus lent et arrêt
  plus long que les roulettes, et plus d’énergie dépensée (il pousse).
- Dans `robots/v3bis.js` : `motion.patins` (0 à 1) et `motion.foulee` (0 à 1), au rythme de `phase`.
  À 0, le robot est exactement celui d’avant.

Studio : tuile « Patins » ; atelier des animations : « Chausser ses patins » et « Patiner ».

## Rétroréacteurs (pièce v2, issue #48)

« Rétroréacteurs » (ou **P**) : une tuyère sort sous chaque semelle, les flammes s’allument et
Lemegéton décolle en vol bas. Il va presque deux fois plus vite qu’à pied, vire large, se penche
pour avancer et se redresse pour freiner. **Espace** donne un coup de gaz, **C** le fait voler plus
bas. Il ne passe pas au-dessus des meubles. Il se pose au bout de 8 secondes sans rien faire, sur le
socle, et pour prendre ou poser un objet ; devant la garde-robe, il rentre aussi ses tuyères.
Le vol use la batterie (`ENERGIE.vol`) : à vide, c’est la panne sèche, il retombe et finit à pied ;
les moteurs repartent à 12 %. La nuit, les flammes éclairent le sol.

Réglages dans `catalogues/pieds.js` (`glisse`, `vol`) ; rendu par `jets` et `poussee` de la v3bis.
Studio : tuile « Rétroréacteurs » ; atelier des animations : « Décoller et se poser » et « Voler ».

## Ombres portées (pièce v2)

`espace/ombres.js` projette les vrais volumes (meubles, objets, Lemegéton, ce qu’il porte ou lit)
sur le sol et sur les murs visibles, depuis la lumière du moment :
- **allumée** : un plafonnier fixe (`PLAFONNIER`) ; les ombres tournent avec la pièce, celle de
  Lemegéton suit ses gestes et se détache quand il saute ou flotte ;
- **éteinte** : l’écran de Lemegéton éclaire devant lui, les objets y font une ombre à l’opposé
  (plus loin avec la tête « Lampe ») ; près du hublot, le clair de lune prend le relais.

Dans une même lumière, les ombres d’une surface forment un seul tracé : elles ne s’additionnent
pas. Celles des meubles au plafonnier sont gardées tant que rien ne bouge. Limites : une ombre ne
tombe pas sur un autre objet, et le Minitel du bureau, le socle et le lampadaire n’en font pas.

## Énergie (pièce v2)

Une jauge de batterie en haut à gauche (`espace/energie.js`) : elle baisse doucement au repos,
plus vite quand Leme marche, court ou fait une emote, et d’un coup à chaque saut ; elle remonte
sur le socle « RECHARGE » (un éclair s’y allume ; « Aller se recharger » l’y emmène). Sous 20 %,
elle passe au rouge et clignote, Leme le dit et ralentit ; vide, il ne court ni ne saute plus.
Elle est gardée dans le navigateur avec l’heure (clé à part, l’état de la pièce ne change pas) :
en revenant plus tard, elle a un peu baissé, sans descendre sous 20 % par la seule absence.

## Objet de base (pièce v2)

La pièce de départ n’est plus vide : un pouf est posé à gauche devant Lemegéton
(`OBJETS_DEPART` dans `espace/etat.js`, version 7 de l’état). Une pièce déjà enregistrée encore
vide le reçoit aussi (migration 6 → 7) ; une pièce qui a des objets garde les siens. On peut le
déplacer, le ranger ou le faire porter à Lemegéton comme les autres.

## Porter un objet (pièce v2)

Un objet posé d’une case (caisse, tabouret, Minitel, pouf…) se choisit d’un clic, puis « Lemegéton
le porte » et un clic sur la place voulue (vérifiée comme pour « Déplacer »). Leme va le chercher
(il s’arrête à `PORTER.approche` de son centre), se tourne vers lui, se baisse et le soulève
(1 s), le porte devant lui bras tendus (l’objet tourne avec lui et se dessine devant ou derrière
selon la vue), puis se tourne vers la place et le repose (1 s). Les objets plus grands sont « trop
lourds pour lui ». Une touche, un clic au sol ou une autre commande l’interrompt : l’objet revient
à sa place (ou est posé, s’il était en train de le poser). Pendant le transport, pas de lecture,
pas d’apesanteur, pas de redécoration.

## Le livre en volume

Le livre « +18 » n’est plus une image plate : `espace/livre-volume.js` en fait un vrai petit
modèle (deux moitiés avec couverture et bloc de pages, et une feuille qui tourne autour du dos).
Quand il s’ennuie, Leme le sort fermé (couverture « +18 » vers vous), l’ouvre en V devant lui et
le feuillette : trois doubles pages de réclames d’informatique « 1987 », toutes inventées pour
l’atelier (Orbix 512, disquettes Magna, modem Téléstar, manette Furia, moniteur Chroma ; aucune
vraie publicité reprise), puis le referme. Les pièces sont triées en profondeur : de face on voit
les couvertures, de profil ou de dos les pages. Un clic pendant sa lecture (sur lui ou n’importe où dans la pièce) fait jaillir la double page
qu’il lisait vers vous, en grand au milieu de l’image sur un voile sombre : Lemegéton se tourne
vers l’écran, lance ses bras grands ouverts et les rattrape (emote `PAGES_VOLEES`, quatrième
mur ; `pagesEnGrand` dans livre-volume.js). L’évènement `lmg-emote` `{ id }` envoyé au SVG joue
un geste par son nom (« lecture », puis « pages-volees »), pour la future page d’atelier.
Un livre est `{ couverture, quatrieme, pages, tranche }` : d’autres viendront pour une
bibliothèque. Le studio a aussi le geste « Lire ».

## Apesanteur (pièce v2)

Une secousse sur trois environ (`APESANTEUR.chance`) est longue : le vaisseau vibre 2,2 s (Leme a
peur), puis la gravité disparaît 11 s. Leme monte doucement jusqu’à 90 et flotte en se balançant
(il peut encore se déplacer, pas sauter), chaque objet de la pièce lévite à sa hauteur et à son
rythme ; puis la gravité revient, une petite secousse, et tout retombe (Leme se tasse en
atterrissant). L’évènement `lmg-secousse` `{ longue }` envoyé au SVG en déclenche une tout de
suite (pour la future page d’atelier). Rien avec le mouvement réduit.

## Collisions des bras

`robots/v3bis.js` empêche un bras posé de traverser la tête : `brasDansTete` suit l’axe du bras
de l’épaule à la main dans le repère de la tête (qui tourne et s’incline), élargie de l’épaisseur
du bras ; `degager` cherche alors l’écart le plus proche de celui demandé qui passe à côté (par
pas de 2°), sinon avance le bras. « S’étirer » lève ainsi les bras en V, « Saluer » et « Danser »
passent à côté de la tête. Sans pose de bras, l’image reste celle de la v3 ; quand Leme porte sa
tête à la main (garde-robe), rien n’est corrigé. Vérifié pour toutes les emotes par
`check-gallery.mjs`.

## Studio (espace/studio/)

Lemegéton seul, en gros plan (v3bis sur `lemegeton-v3.svg`, cadre de 400 × 560), pour une
démonstration simple : `espace/studio.js` (chargé par robot.js). On le tourne en glissant, aux
flèches ou par les vues (Face, Trois-quarts, Profil, Dos, « Tourner seul ») ; un panneau à cinq
onglets joue ses effets en tuiles : Humeur (les dix visages du canon, et la bouche en test),
Gestes (les emotes du catalogue, touches 1 à 7, avec leurs effets), Écran (les types d’écran,
true screen), Clavier (les modes du clavier du torse, dont « Votre clavier »), Antenne et Ambiance
(lumière ou pénombre, où seul l’écran et le clavier éclairent ; sauter, Espace ; s’accroupir, C).
Mêmes catalogues et modules que la pièce v2 ; rien n’est enregistré.

Les trois espaces (pièce v1, pièce v2, studio) se rejoignent par un sélecteur en tête de chaque
page (`.espaces`).

## L’atelier (espace/)

`espace/espace.js` construit une petite pièce avec les mêmes outils que la v3 (prismes, décors
posés par `matrix()`, ombrage et trait) : plateau de bois, deux murs du fond (lambris, fenêtre,
affiche 3615, fiche technique), bureau avec un Minitel 1 beige, caisses, plante, tapis et socle
de recharge. La caméra est fixe : sol, murs et meubles sont dessinés une fois ; à chaque image,
le robot est rendu à 75 % (position, cap, cycle de marche de `lemegeton-v3.js`) et chaque meuble
passe devant ou derrière lui selon sa profondeur. Flèches ou ZQSD (par rapport à l’écran), clic
sur le sol (projection inverse sur y = 0), collisions avec les murs et les meubles ; un clic sur
le robot change son humeur (`robot.js`), « True screen » marche aussi. La page charge la scène
par `data-robot-volume` et le module du robot par `data-robot-model`, tous deux versionnés.

## Fondations : moteur commun, v3bis, pièce v2 (lot 0)

- `moteur/geometrie.js` (vecteurs, prismes, boules, transformations) et `moteur/rendu.js`
  (caméra orthographique, dessin d’une pièce, pose dans une scène, plateau tournant) sont sortis
  de `lemegeton-v3.js`, à l’identique. Chaque robot passe à `dessinerPiece` le préfixe de ses
  définitions SVG (`lmg3`, `lmg4`) et ses couleurs.
- Figés : `lemegeton-v3.js`, `lemegeton-v3.svg` et la pièce v1 (`espace/espace.js`) gardent
  leur copie. `check-gallery.mjs` vérifie leur empreinte.
- `robots/v3bis.js` est la v3 posée sur le moteur, avec la même image au caractère près. Elle
  se dessine dans le SVG de la v3. C’est elle qui évoluera (tête, bras, saut…).
- `lemegeton-v4.js` s’appuie aussi sur le moteur, et son SVG n’a pas changé.
- Pièce v2 (`espace/v2/`) : la pièce v1 reprise dans `espace/piece.js` (construction et
  boucle), `espace/controles.js` (clavier, clic au sol) et `espace/etat.js`.
  - L’état est un objet JSON versionné, enregistré dans le navigateur (`localStorage`, clé
    `lemegeton.espace`) quand le robot s’arrête et quand on quitte la page.
  - `migrer()` fait passer une ancienne sauvegarde d’étape en étape jusqu’à la version
    courante.
  - Une sauvegarde plus récente n’est ni lue ni écrasée.
  - « Oublier sa place » efface la sauvegarde.
- Les imports entre modules portent aussi leur empreinte (`?v=`) : `versionModules()` de
  `tools/lemegeton/common.mjs` les réécrit, des feuilles vers les pages, à chaque builder.

## Mouvements (lot 1)

Dans la pièce v2 seulement (la v3 et la pièce v1 restent figées) :
- **Maj** (maintenu) : courir, 1,9 fois plus vite. La foulée et le rebond sont plus amples, et
  le buste penche en avant.
- **C** (bascule), ou **Ctrl** (maintenu) : s'accroupir, deux fois moins vite. Les jambes se
  tassent, le haut descend de 30 unités, et les bras se portent en avant.
- **Espace** : sauter, 110 unités de haut et 0,62 s en l'air. Les bras se lèvent, l'ombre
  reste au sol en rétrécissant, et le robot se tasse un instant à l'atterrissage.

Boutons « Sauter » et « S'accroupir » pour le tactile. Les collisions ne changent pas : en
courant ou en l'air, il ne traverse pas les meubles et ne saute pas par-dessus. La v3bis prend
ces mouvements dans `motion` (`run`, `crouch`, `jump`, `air`) ; à 0, son image reste celle de
la v3 au caractère près. Ctrl + une lettre reste un raccourci du navigateur (Ctrl + W ferme
l'onglet) : pour marcher accroupi, C ou les flèches valent mieux.

## Tête, yeux, suivi du regard (lot 2)

Dans la pièce v2 seulement. La tête de la v3bis tourne sur son cou (`motion.headYaw` et
`motion.headPitch`, en degrés ; à 0, l'image reste celle de la v3), et l'écran et l'antenne la
suivent. Le regard est une cascade (`gallery/espace/regard.js`, sans DOM) :
- les yeux bougent d'abord, d'un pixel d'œil au plus (15° de côté, 12° en hauteur) ;
- la tête prend le reste : 60° de chaque côté, 25° vers le haut, 20° vers le bas ;
- au-delà, le corps pivote, seulement à l'arrêt, jusqu'à avoir la cible à moins de 25° devant lui.

Ce qu'il vise : le point de la pièce sous le pointeur (le sol ou un mur, le plus proche de la
caméra). Sur Leme lui-même, il regarde devant lui vers la caméra : il vous regarde.

Trois états :
- **libre** (au départ) : les yeux regardent devant, et la tête devance les virages ;
- **suivi actif** : bouton « Suivre du regard » ou R, jusqu'au clic suivant, R ou Échap ;
- **curiosité** : après 20 s sans bouger, le pointeur étant sur la pièce, il le suit de lui-même,
  et revient à l'état libre dès qu'il bouge (marche, saut, accroupi).

Dans cette pièce, `robot.js` ne fait plus suivre le pointeur aux yeux : la pièce pose
`data-regard="piece"` sur le SVG et envoie l'événement `lmg-regard` (`{ x, y }`, de −1 à 1),
qui sert aussi au true screen. Les autres pages ne changent pas.

## Lumière de la pièce (lot 5)

Dans la pièce v2, le bouton « Éteindre la lumière » (ou L) plonge l'atelier dans le noir, et
le choix est enregistré avec le reste de l'état (`etat.js`, version 2 : une sauvegarde de la
version 1 passe à la 2 avec la lumière allumée). Lumière allumée, rien n'est ajouté : la pièce
reste exactement la même.

Dans le noir (`gallery/espace/lumiere.js`), un voile couvre l'image, percé par un masque là où
une source éclaire, avec une lueur colorée par-dessus :
- l'écran du robot : sa vitre est découpée exactement dans le voile, donc il reste lisible, avec
  un halo autour et une flaque de lumière au sol dans la direction où il regarde ;
- l'antenne, à sa couleur et à sa luminosité ;
- le socle de recharge, la fenêtre (le clair de lune tombe sur le sol) et l'écran du Minitel du
  bureau.

Le voile s'installe et s'en va en 0,4 s (d'un coup avec `prefers-reduced-motion`).

## Bras extensibles et emotes (lot 8)

Dans la pièce v2, sept emotes, par les boutons sous la pièce ou les chiffres 1 à 7 :
- **1. Saluer** ;
- **2. Danser** (notes) ;
- **3. Hausser les épaules** (points d'interrogation) ;
- **4. Faire un cœur** (cœurs) ;
- **5. Ta-da !** (étincelles, bras déployés) ;
- **6. S'étirer** (bras allongés vers le haut) ;
- **7. Attraper au loin** (un bras tendu très loin).

Marcher, sauter, s'accroupir ou cliquer le sol interrompt l'emote ; les bras reviennent en douceur.

- Catalogue : `gallery/catalogues/emotes.js`, des données seulement (visage du canon, effet,
  durée, images clés des bras, de la tête, de l'accroupi et du saut). Ajouter une emote = ajouter
  une entrée.
- Lecteur : `gallery/espace/emotes.js` (pose à l'instant t, effets en carrés de pixels, sans
  hasard).
- La v3bis prend `motion.antenne` = `{ c, k }` (couleur, force de 0 à 1 ; magenta par défaut) : une tige et
  une boule de verre, réglées dans la pièce v2 (enregistré, version 9 de l'état) et dans l'onglet
  « Antenne » du studio (`espace/antenne-reglages.js`, mêmes modes que la salle 3D).
- La v3bis prend `motion.armPoses` = `[droit, gauche]`, chacun `{ roll, pitch, stretch }` :
  écarter, lever devant, allonger.
- **Bras extensible** : variante « tuyau spiralé » de la fiche technique, avec la même rotule.
  L'avant-bras et la main descendent jusqu'à 110 unités, et une hélice de boules noires comble
  l'écart. Sans pose, les bras restent ceux de la v3.
- Le visage passe par l'événement `lmg-humeur` (`{ emotion, duree }`) de `robot.js`.

## Objets (lot 11)

Sous la pièce v2, la rangée « Objets » est l'inventaire : un bouton par objet du catalogue
(`catalogues/objets.js`). Les objets de base sont libres ; ceux marqués « à gagner » sont
verrouillés tant qu'on ne les a pas obtenus.

- **Poser** : choisir un objet, puis cliquer sur le sol. Un aperçu suit le pointeur, vert si la
  place est libre, rouge sinon (hors de la pièce, sur un meuble, ou trop près de Lemegéton, du
  socle, de la garde-robe ou du centre). T tourne l'objet d'un quart de tour, Échap annule.
- **Choisir un objet posé** (clic dessus) : Déplacer, Tourner (T), Ranger. « Tout ranger » vide la
  pièce.
- Les objets suivent une grille de cases de 60 unités (14 × 14), bloquent Lemegéton comme les
  meubles, et sont enregistrés avec la pièce (`etat.js`, version 6, `objets`). Le code pièce les
  transporte.

### Ajouter un meuble ou une déco

Une entrée dans `catalogues/objets.js`, sans code : un `id`, un `label`, une `categorie` (meuble ou
deco), une `origine` (`base` ou `a-gagner`), une `taille` en cases, et des `blocs` (des pavés en
unités, chacun avec une `couleur` et des motifs pour sa `face` avant, ses `cotes` et son `dessus`,
pris dans `MOTIFS` de `espace/objets.js`). `node tools/check-espace.mjs` vérifie chaque entrée
(emprise, motifs, dessin dans les quatre sens). Un nouveau motif = une fonction dans `MOTIFS`.

### Gagner un objet

Ce qui est gagné est gardé à part de la pièce (`espace/inventaire.js`, clé
`lemegeton.inventaire`) : « Oublier sa place » ou ouvrir une pièce reçue n'y touche pas, et un
code de partage ne le transmet pas. Une page ou un jeu donne un objet par :

```js
dispatchEvent(new CustomEvent("lmg-gagner", { detail: { id: "trophee" } }));
```

Aucune règle de gain n'existe encore : le trophée et la borne d'arcade attendent la leur.

### Le livre « +18 »

Quand Lemegéton reste 30 s sans rien faire, il sort discrètement un livre « +18 » et le feuillette
(`LECTURE` dans `catalogues/emotes.js`, dessin dans `espace/livre.js`). Cliquer sur lui pendant ce
temps le prend sur le fait : il cache le livre dans son dos, gêné (`GENE`), et l'on voit que ce
n'était qu'un catalogue de cartes graphiques et de cartes mères. Le même livre existe aussi comme
objet à poser.

## Garde-robe de têtes (lot 12)

Contre le mur de gauche de la pièce v2, un meuble range une tête par type d'écran (lot 6) ; la
case de la tête portée reste vide (`catalogues/tetes.js` pour les données, `espace/tetes.js` pour
le dessin du meuble et la levée de la tête).

Choisir un écran (boutons, ou E) envoie Lemegéton à la garde-robe :

1. il marche jusqu'au meuble et se tourne vers lui ;
2. ses bras montent par l'avant, soulèvent sa tête et la posent dans sa case ;
3. il en prend une autre (l'écran change, la case de l'ancienne se remplit) et la remet sur son cou ;
4. il se retourne vers vous.

La tête est enregistrée au moment de l'échange. Bouger, cliquer le sol, jouer une emote ou ouvrir
une pièce annule le changement tant que la tête n'est pas changée ; un autre choix en route change
la tête qu'il ira prendre. Avec le mouvement réduit, il change de tête sur place.

La tête se déplace par `headLift` (`robots/v3bis.js`) ; absent, l'image reste celle de la v3. Une
pièce ouverte par un lien ou un code met la tête tout de suite, sans aller au meuble.

## Partage (lot 10)

Sous la pièce v2, la rangée « Partage » propose :

- **Copier le lien** : l'adresse de l'atelier, avec la pièce dans l'ancre (`#piece=LMGP5-…`).
- **Copier le code pièce** : l'état complet (décor, lumière, écran et clavier de Lemegéton, sa
  place), en JSON puis base64url, préfixé de sa version et d'une somme de contrôle :
  `LMGP5-R84A-eyJw…`.
- **Copier la graine** : quand la pièce vient d'une graine, `LMG-7K3Q-9XPA`, qui ne redonne que
  le décor.
- **Coller un code** : le champ accepte un code pièce, une graine, une ancre ou un lien entier.

Ouvrir une pièce (code collé ou lien) met d'abord la vôtre de côté (`lemegeton.espace.avant`).
« Revenir à ma pièce » la rend, « Garder cette pièce » l'oublie. Un nouveau visiteur n'a rien de
côté.

Après l'ouverture d'un lien, l'ancre est retirée de l'adresse, pour qu'un rechargement ne rouvre
pas la pièce. L'ancre ne quitte jamais le navigateur : rien ne part sur un serveur.

Un code d'une ancienne version passe par les migrations de `etat.js` et marche toujours. Un code
abîmé (somme de contrôle) ou venu d'une version plus récente est refusé avec une phrase claire.

Tests de l'état sous Node : `node tools/check-espace.mjs` (aller-retour, migrations, codes,
graine, pièce mise de côté).

## Décor et graine (lot 9)

Dans la pièce v2, le décor se choisit sous la pièce, et le choix est enregistré (`etat.js`,
version 5).

- **Sol** : lames (d'origine), chevrons, damier, moquette.
- **Murs** : vert sombre rayé (d'origine), bleu nuit à pois, bordeaux à losanges, crème rayé ; le
  lambris reste en bois.
- **Tapis** : losanges (d'origine), Vidéotex, rayures, sans tapis.
- **Graine** : un code comme `LMG-7K3Q-9XPA` tire un sol, des murs et un tapis. La même graine
  redonne toujours la même pièce, sur n'importe quel navigateur.
  - Le tirage passe par un générateur à graine (FNV-1a puis mulberry32, `espace/graine.js`).
  - L'alphabet n'a ni 0, ni O, ni 1, ni I, ni L, ni U, pour se recopier sans erreur.
  - « Au hasard » crée une graine neuve.
  - Un choix fait à la main efface la graine : la pièce n'en vient plus.
- **Leme décore** (coupé par défaut) : à l'arrêt, toutes les 45 à 90 s, Lemegéton tire une graine
  neuve et fête son nouveau décor par un « Ta-da ! ».
- **Pièce d'origine** : la redessine au caractère près.

Catalogue : `gallery/catalogues/decors.js` ; rendu : `gallery/espace/decors.js`. Les codes de
partage et l'ancre d'URL viendront au lot 10.

## Clavier actif (lot 7)

Dans la pièce v2, le clavier du torse s'allume (boutons sous la pièce). Le choix est enregistré
(`etat.js`, version 4).

| Mode | Ce qu'il fait |
| --- | --- |
| Clavier éteint | le clavier d'origine |
| Lettres | des lettres cyan s'allument sur les touches |
| RVB | un arc-en-ciel défile en diagonale |
| Pixel art | un cœur vert bat, les touches servent de pixels |
| Pixel art couleur | une courte animation en couleurs (le visage, une étoile filante, un arc-en-ciel) |
| Votre clavier | les touches que vous tapez sur la page enfoncent celles du torse ; Envoi (Entrée), Correction (Retour arrière), Annulation (Échap), Retour et Suite (flèches haut et bas) enfoncent les touches de fonction |
| Auto | Lemegéton change de mode seul toutes les 14 à 26 s ; un mode que vous choisissez est respecté 60 s |

- Les 27 touches de lettres s'adressent une à une ; les 5 touches de fonction colorées restent à
  part (elles ne prennent jamais les couleurs d'un mode).
- La rangée du bas et la barre d'espace ne changent jamais.
- En mode « Votre clavier », rien n'est gardé de ce que vous tapez : seulement quelle touche
  allumer, le temps de l'animation.
- Dans la pièce éteinte, le clavier allumé éclaire un peu le torse.
- Catalogue : `gallery/catalogues/claviers.js` ; rendu : `gallery/espace/claviers.js` et
  `motion.keys` de la v3bis (absent, le clavier de la v3).

## Types d'écran (lot 6)

Dans la pièce v2, l'écran du robot change de type (boutons sous la pièce, ou E). Le choix est
enregistré (`etat.js`, version 3, avec la migration depuis les versions 1 et 2).

| Type | Ce qui le distingue | Lumière dans le noir |
| --- | --- | --- |
| Cathodique | l'écran d'origine : dégradé, yeux cyan, lignes, bande qui défile | flaque cyan |
| Minitel 1B | monochrome gris-blanc, lignes de balayage marquées | flaque blanche |
| Vidéotex couleur | fond noir, huit couleurs (une par émotion), mosaïque des caractères G1, bandeau « 3615 LEMEGETON » | flaque jaune |
| OLED | noir profond, yeux nets, ni lignes, ni bande, ni reflet | faible |
| Lampe | vitre claire et yeux sombres | grande flaque, et toute la pièce s'éclaircit |

- Catalogue : `gallery/catalogues/ecrans.js`, des données seulement.
- Rendu : `gallery/espace/ecrans.js`, une feuille de style et quelques éléments ajoutés à la
  vitre.
- Le SVG de la v3 reste figé : la pièce pose `data-ecran` sur sa copie vivante.
- Le type « Cathodique » n'ajoute aucune règle : l'écran reste celui de la v3.

## La bouche (mode test)

Le canon n’a que des yeux : la bouche est un essai, coupé par défaut, sur les trois modèles de
`svg/` et dans l’atelier (bouton « Bouche (test) » des figures qui portent `data-robot-bouche`).
`bouche-styles.js` est la bibliothèque de Sigil (page `/reglages-visage`) copiée telle quelle :
égaliseur, onde, mosaïque, lueur des yeux ; une correction se fait dans Sigil, puis se recopie.
`bouche.js` porte la parole simulée de Sigil (`segments_parole()` : voyelles ouvertes, M/B/P
fermées, pauses), la dessine dans un canvas posé sur l’écran du robot (`foreignObject`, comme le
true screen) et, pendant la parole, réduit les yeux et les remonte pour lui faire de la place. Au
repos, rien n’est dessiné ; en true screen, la bouche se tait.
