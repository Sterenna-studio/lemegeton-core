# LMG-R01, le vrai robot Lemegéton : les programmes

**Rien ici n’a tourné sur une vraie carte, et le robot n’a pas été construit.** Les règles communes passent
leurs essais sur PC, et les deux programmes se compilent en entier pour l’ESP32-S3 (PlatformIO, espressif32
7.0.1, le 2026-12-23) : 23 % de la mémoire programme pour le corps, 21 % pour le visage. Avant de brancher la batterie, faire vérifier le câblage et les fusibles
par quelqu’un de qualifié.

Présentation et modèle 3D : [sterenna.fr/lemegeton/reel](https://sterenna.fr/lemegeton/reel/).

| Dossier | Contenu |
| --- | --- |
| `commun/` | Limites des articulations, ordre des gestes, roues, touches, radio, dessin du visage, couleurs des lumières. Aucune dépendance. |
| `corps/` | ESP32-S3-DevKitC-1 : servos (PCA9685), roues (DRV8833), capteurs de bord, touches, lumières, son. |
| `visage/` | Waveshare ESP32-S3-Touch-LCD-7 (800 × 480) : l’écran. Seul, sans le corps : [`PREMIER_ESSAI.md`](PREMIER_ESSAI.md). |
| [`conception/`](conception/SPECIFICATIONS.md) | Spécifications, guide de montage, assemblage STEP et sources du modèle 3D. |
| `../gallery/reel/fabrication/` | La page du montage animé ; ses données se refont avec `node tools/lemegeton-3d/build-fabrication.mjs`. |
| `essais/` | Essais sur PC et contrôle de types. |
| `outils/` | `visages.mjs` tire les visages du SVG v3 et met à jour la planche de `gallery/reel/` ; `guide.py` écrit le guide de montage. |

**Par où commencer : [le premier essai, son visage tout seul](PREMIER_ESSAI.md).** Un écran, un câble, aucun moteur.

## Ce que le programme s’interdit

- Un seul gros servo à la fois, ou deux petits, et jamais pendant que les roues tournent.
- Tête ±45°, hochement −9 à 14°, épaules −45 à 80°, écart 6 à 110°, coudes 0 à 100°, et épaule + coude ≤ 108°.
- Aucun signal aux servos entre deux gestes, et au plus environ 12 s de courant cumulé par servo avant une pause.
  Ces servos ne disent pas quand ils sont bloqués : le programme ne peut pas le savoir, d’où les fusibles.
  Certains servos numériques gardent leur dernière position quand le signal s’arrête : à vérifier sur les siens.
- Tout droit seulement : 80 mm/s et 300 mm au plus en avant ; 50 mm/s et 60 mm au plus en arrière, et
  seulement sur ce qu’il vient de parcourir.
- Aucun déplacement tant que chaque capteur de bord n’a pas vu le vide une fois depuis l’allumage :
  **le soulever un instant**. Un capteur débranché est lu comme un vide.
- Arrêt si une roue ne tourne pas, s’il est soulevé, si une touche est pressée ou si le visage se tait 1 s.
- Lumières sous 20 %. Aucun réseau Wi-Fi, aucune caméra, aucun micro.

Dans les essais simulés, il s’arrête au plus 8,1 mm après le bord ; sa marge calculée est d’environ 13 mm.
Le vrai chiffre dépend des pneus, de la table et des moteurs.

## Installer

1. Copier `commun/cle.exemple.h` en `commun/cle.h` (ignoré par Git) et y mettre 16 octets au hasard.
2. Interrupteur coupé et fiche 5 V de l’ordinateur du corps débranchée, brancher l’USB, puis :
   `pio run -d robot-reel/corps -t upload`, et `pio run -d robot-reel/visage -t upload`.
   Le premier lancement télécharge les outils ESP32-S3 d’Espressif.

La carte du corps est supposée sans PSRAM octale (version N8). La table des broches est en tête de chaque
`main.cpp` et suit les étapes de câblage du modèle.

## Réglage, avant le premier réveil

Robot calé, roues en l’air, mains loin des articulations. Par USB, à 115200 bauds (`pio device monitor`).
Tant que les huit servos ne sont pas réglés, il refuse de se réveiller.

1. **Servos, un par un**, palonnier pas encore vissé au premier essai : la première impulsion peut faire
   tourner le servo d’un coup. `cran tete 10` le déplace de 10 µs (30 au plus, soit environ 3°).
   Quand l’articulation est à son repos (tête droite, bras le long du corps, écartés de 6°, coudes droits) :
   `zero tete`.
2. **Sens** : après `zero`, un `cran … 30` doit tourner la tête vers sa gauche, lever le menton, lever le bras
   vers l’avant, l’écarter ou plier le coude. Sinon, `sens tete`. Puis `cran … -30` pour revenir.
3. **Roues**, robot en l’air : `tourne g`, puis `tourne d`. Chaque roue doit tourner vers l’avant et le compte
   être positif ; sinon `roue g` ou `codeur g`.
4. **Capteurs de bord** : `etat` donne les tensions. Les lire sur la table, puis en l’air, et choisir un seuil
   entre les deux : `seuil 1600`.
5. `V_A_VIDE` dans `commun/lmg_regles.h` (vitesse à pleine tension) est une estimation à mesurer.

Noms : `tete hoche epaule_g epaule_d ecart_g coude_g ecart_d coude_d`. `stop` coupe tout.

## Touches

| Clavier | | À côté de l’écran | |
| --- | --- | --- | --- |
| Verte | Réveil (trois secondes de lumière orange d’abord), sommeil, ou accord après une panne | 1 | Joie |
| 1 | Saluer | 2 | Surprise |
| 2 | Regarder autour | 3 | Affection |
| 3 | Danser sur place | 4 | Tristesse |
| 4 | Avancer de 15 cm | 5 | Colère |
| 5 | Reculer un peu | 6 | Peur |

N’importe quelle touche du clavier arrête un mouvement en cours.

## Lumières

Par USB, à tout moment ; gardé en mémoire. Endormi, il montre le réglage pendant 20 secondes.

| Commande | Effet |
| --- | --- |
| `clavier etat`, `lettres`, `rvb`, `coeur` ou `visage` | Les 27 touches de lettres, une par une. `etat` : la couleur de l’humeur, partout. |
| `antenne fixe ff3dff` | Mode (`eteinte`, `fixe`, `souffle`, `arc`, `humeur`), puis la couleur si on veut la changer. |
| `lueur 60` | Luminosité de l’antenne, de 0 à 100. |

L’orange du réveil et le rouge de l’arrêt passent avant ces réglages. À 100, la lumière reste sous 20 % de ce
que la LED sait faire. Si le rouge et le vert de l’antenne sont échangés, passer `ANTENNE_RVB` à `true` dans
`corps/src/main.cpp` : cela dépend du fabricant ; l’essayer avant de coller la boule. Les lettres ne s’enfoncent pas : elles sont d’une seule feuille ; `lettres` les éclaire
en bleu, leurs signes restent à marquer dessus (gravure ou autocollants).

## Essais sur PC

Avec n’importe quel compilateur C++17 :

```
clang++ -std=c++17 -O2 robot-reel/essais/essais.cpp -o essais
./essais [dossier où écrire les dix visages en .ppm]
bash robot-reel/essais/syntaxe.sh
```

Les essais jouent au hasard des milliers de gestes et simulent les roues, les codeurs et le bord d’une table
avec plusieurs moteurs et retards. Ils ne disent rien des frottements, de la chaleur ni des chutes.
