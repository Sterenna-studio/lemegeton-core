# Vrai robot : spécifications

> **Projet jamais construit.** Les cotes viennent du modèle 3D ; les forces, l’équilibre et les mouvements ont
> été calculés ou simulés, pas mesurés. Faire vérifier le montage, les fusibles et la batterie par quelqu’un de
> qualifié avant toute construction ou mise sous tension.

État au 24 décembre 2026.

| Fichier | Contenu |
| --- | --- |
| [GUIDE_MONTAGE.md](GUIDE_MONTAGE.md) | Achats, outils et les 56 étapes de montage, de câblage et d’essai |
| [lemegeton-robot.step](lemegeton-robot.step) | Le robot entier, à ouvrir dans un logiciel de CAO (FreeCAD, Fusion…) |
| [projet/](projet/) | Les sources du modèle 3D Builds : une page de texte par pièce, l’assemblage, les essais |
| [../README.md](../README.md) | Les programmes, le réglage et les touches |

## En bref

| | |
| --- | --- |
| Hauteur, antenne comprise | 435 mm |
| Tête | 200 mm de large, 170 mm de haut |
| Masse estimée, pièces imprimées comptées pleines | 3,3 kg |
| Mouvements | 8 servomoteurs : tête (tourner, hocher), et pour chaque bras épaule, écart, coude |
| Déplacement | 2 roues motrices sous les pieds et 2 billes ; tout droit seulement, les jambes ne marchent pas |
| Calcul | 2 cartes ESP32-S3, liées par radio (ESP-NOW), sans Internet |
| Visage | écran 7 pouces, 800 × 480 |
| Commandes | 6 touches au clavier, 6 boutons près de l’écran, un volume |
| Capteurs | 4 capteurs de bord, 2 codeurs de roue. **Ni caméra, ni micro** |
| Énergie | batterie externe USB-C de 10 000 mAh, 9 V |

## Composants

| Nombre | Composant | Rôle |
| --- | --- | --- |
| 1 | Waveshare ESP32-S3-Touch-LCD-7, version sans tactile, 164 × 97 mm | Visage |
| 1 | Espressif ESP32-S3-DevKitC-1 (N8, sans PSRAM octale) | Corps |
| 4 | Servo DS3218MG, 180°, 40 × 20 × 40,5 mm, 25 dents | Tête et épaules |
| 4 | Servo MG90S, 22,8 × 12,2 × 28,5 mm | Écart des bras et coudes |
| 1 | Adafruit 815, PCA9685 | Signaux des servos |
| 2 | Moteur Pololu 100:1 LP 6 V avec codeur 12 CPR | Roues |
| 2 | Roue Pololu 32 × 7 mm | Roues |
| 2 | Bille Pololu 951, 3/8 pouce | Appuis |
| 1 | Adafruit 3297, DRV8833 | Commande des roues |
| 4 | Pololu QTR-1A | Bord de table |
| 1 | Anker Nano Power Bank A1259, 10 000 mAh, 30 W | Énergie |
| 1 | Adafruit 5807, HUSB238, réglée sur 9 V | Entrée USB-C |
| 1 | Pololu D36V50F5, 5 V 5,5 A | Servos et roues |
| 1 | Pololu D36V28F5, 5 V 3,2 A | Cartes, écran, lumières, son |
| 1 | Interrupteur KCD11, 3 A | Marche et arrêt |
| 1 | Rallonge USB-C de façade, 20 cm | Charge |
| 1 | Adafruit 3006, MAX98357A, et haut-parleur Adafruit 1669 | Son |
| 34 | Lumières WS2812B, 60 par mètre (6 + 4 × 7) | Clavier |
| 1 | Lumière WS2812D-F5, 5 mm, laiteuse, 4 pattes | Boule de l’antenne |
| 12 | Touches Omron B3F-4055 | Clavier et boutons |
| 1 | Potentiomètre Alpha 16 mm, 10 kΩ linéaire | Volume |
| 2 + 1 | Roulements 20 × 32 × 7 mm et 4 × 13 × 5 mm | Cou et hochement |
| 4 | Palonniers disques 25 dents, 20 mm, trous M3 sur 14 mm | Gros servos |

Visserie du modèle : M3 à tête bombée × 6 (8), × 8 (34), × 10 (12), × 12 (12), × 20 (4), × 30 (1), × 35 (1) ;
M3 fraisées × 10 (8) ; 2 écrous M3. Le reste est dans le guide.

Pièces imprimées en PETG et PLA, antenne en tube d’aluminium 6 × 1,5 mm (48,5 mm) et boule d’acrylique clair de 25 mm, vitre en acrylique fumé 2 mm découpée au laser, tube du
cou en aluminium 20 × 2 mm (76 mm), quatre lests en acier 30 × 10 × 50 mm.

## Énergie et protections

- Batterie → carte 9 V → fusible 3 A → interrupteur → les deux alimentations 5 V, séparées. Seules les masses
  se rejoignent.
- Un fusible qui se réarme par servo : 0,65 A pour les gros, 0,25 A pour les petits. Il peut mettre environ une
  minute à couper. Valeurs prises dans les fiches des vendeurs ; le guide donne un essai.
- Les moteurs des roues n’ont pas de fusible à eux ; leur commande limite le courant à environ 1 A.
- La borne V+ du PCA9685 reste vide : l’y alimenter contournerait les fusibles.
- Les vis du bac de la batterie sont dans des logements fermés, à 11 mm d’elle. Jeux : 8,2 mm avec le servo de la
  tête, 4,2 mm libres derrière pour un gonflement, 3,7 mm avec la carte des fusibles, 2,9 mm avec la platine.
- Charger robot éteint, sous surveillance. Ne jamais ouvrir, percer ni serrer la batterie.

## Broches

| Corps (DevKitC-1) | GPIO |
| --- | --- |
| Capteurs de bord : pointe g., talon g., pointe d., talon d. | 1, 2, 4, 5 |
| Volume ; boutons de la tête ; touches du clavier | 6 ; 7 ; 10 |
| PCA9685 : SDA, SCL, OE | 8, 9, 47 |
| Roues : AIN1, AIN2, BIN1, BIN2, SLP | 11, 12, 13, 14, 21 |
| Codeurs : gauche, droite | 15 et 16, 17 et 18 |
| Son : BCLK, LRC, DIN | 39, 40, 41 |
| Lumières du clavier, par un 74AHCT125 et 330 Ω | 42 |
| Lumière de l’antenne, par une deuxième porte du 74AHCT125 et 330 Ω | 48 |

| Visage (Waveshare) | GPIO |
| --- | --- |
| HSYNC, VSYNC, DE, PCLK | 46, 3, 5, 7 |
| Bleu 3 à 7 | 14, 38, 18, 17, 10 |
| Vert 2 à 7 | 39, 0, 45, 48, 47, 21 |
| Rouge 3 à 7 | 1, 2, 42, 41, 40 |

Sorties du PCA9685 : 0 tête, 1 hochement, 2 épaule gauche, 3 épaule droite, 4 écart gauche, 5 coude gauche,
6 écart droit, 7 coude droit. « Gauche » est toujours **sa** gauche.

## Mouvements

| Articulation | Limite du programme | Butée imprimée (environ) |
| --- | --- | --- |
| Tête, tourner | ±45° | 48 à 49,5° |
| Tête, hocher | −9 à 14° | −11 et 16° |
| Épaule | −45 à 80° | −50 et 85° |
| Écart du bras | 6 à 110° | 115° ; aucune vers le corps |
| Coude | 0 à 100° | 105° ; aucune vers l’arrière |
| Épaule + coude | 108° au plus | aucune : le programme seul empêche la main de toucher la tête |

Un gros servo à la fois, ou deux petits, jamais avec les roues. Roues : 80 mm/s et 300 mm au plus en avant,
50 mm/s et 60 mm en arrière ; accélération 0,5 m/s², freinage 0,8 m/s².

## Ce qui a été vérifié

- Aucune pièce n’en traverse une autre au repos (calcul exact). Chaque articulation bougée seule reste libre
  (contrôle rapide). Toutes les articulations ensemble : **pas contrôlé**.
- Sept essais de solidité calculés, tous au-dessus de leur objectif : cadre du cou poussé, tête poussée, robot
  soulevé par la tête, jambe cognée, bras tiré (marges de 3,5 à 6,9 pour un objectif de 3), tête et bras contre
  leur butée (4,2 et 5,2 pour un objectif de 2). Valeurs pour du PETG plein, sans fatigue.
- Règles du programme : plus de 43 millions de vérifications sur PC. Au bord simulé, arrêt au plus 8,1 mm après
  la pointe, pour une marge calculée d’environ 13 mm. Les deux programmes se compilent en entier.

## Ce qui ne l’a pas été

- Les sept essais de solidité n’ont pas été refaits depuis la nouvelle antenne (environ 23 g, elle n’y porte rien).
- Rien de réel : ni pièce imprimée, ni carte, ni moteur, ni batterie.
- Chocs répétés sur les butées, tenue des vis et des inserts, chaleur d’un fusible déclenché ou d’un servo.
- Dans la simulation, le moteur du hochement signale encore un blocage : à surveiller au premier essai.
- La table noire ou brillante, qui peut tromper les capteurs de bord.
- Les réglages d’image de l’écran (horloge, marges de balayage) : pris en partie dans une source secondaire.
- `V_A_VIDE` et les microsecondes par degré des servos : supposés, à mesurer.

## Risques qui restent

- Se pincer les doigts aux épaules, aux coudes et sous la tête.
- Chute d’une table : le premier essai se fait au sol, et jamais sans surveillance.
- La boule de l’antenne peut étouffer un petit enfant si elle se détache. Elle est vissée et collée pour tenir, mais
  aucun essai de traction n’a été fait : tirer dessus de temps en temps, ne plus s’en servir si elle bouge.
- L’antenne est rigide : on peut s’y cogner, et un fil abîmé peut toucher sa tige en métal.
- Une boule claire peut concentrer le soleil : pas de plein soleil près d’un rideau ou de papier.
- Une batterie au lithium abîmée peut prendre feu.
