# LMG-R01 : le premier essai, son visage tout seul

But : voir le vrai visage de Lemegéton vivre sur le vrai écran, avant d’acheter quoi que ce soit d’autre.
Il faut l’écran, un câble et un ordinateur. Ni batterie, ni moteur, ni soudure.

**Pas encore fait.** Le programme se compile pour la carte et sa « vie » passe ses essais sur PC, mais il n’a
jamais tourné sur un vrai écran.

## Ce qu’il faut

- Une carte **Waveshare ESP32-S3-Touch-LCD-7**, 800 × 480, tactile. Attention à la **7B**, qui lui ressemble :
  elle est en 1024 × 600 et ce programme n’est pas fait pour elle.
- Un câble USB-C qui transporte les données, pas seulement la charge.

Fiche de la carte : [documentation Waveshare](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7).

## Les étapes

1. Poser l’écran sur quelque chose de souple et sec, loin de tout objet en métal : le dos de la carte est nu.
2. Brancher l’USB-C sur la prise marquée **UART**. La carte en a deux ; c’est par celle-là que le programme parle.
3. Depuis le dossier du dépôt, installer le programme :

   `pio run -d robot-reel/visage -e seul -t upload`

   Si l’ordinateur ne voit pas la carte : débrancher, tenir le bouton **BOOT**, rebrancher, relâcher, recommencer,
   puis appuyer sur **RESET** une fois l’envoi fini.
4. Lire ce qu’il dit :

   `pio device monitor -b 115200`

L’envoi remplace le programme de démonstration de la carte. Waveshare propose le sien en téléchargement.

## Ce qu’on doit voir

| Moment | À l’écran | Au moniteur |
| --- | --- | --- |
| 4 secondes | Cinq bandes : rouge, vert, bleu, blanc, noir | La mémoire PSRAM (environ 8000 Ko), puis le tactile |
| Ensuite | Deux yeux en pixels qui regardent autour et clignent | « Il vit. » puis un numéro à chaque humeur |
| On pose le doigt | Le regard va vers le doigt | Sa position |
| On laisse le doigt | Il devient affectueux | |
| On tapote quatre fois, puis huit | Il s’amuse, puis se fâche | |
| 90 secondes sans toucher | Il s’endort ; un doigt le réveille, surpris | |

## Si ça ne va pas

| Ce qu’on voit | Ce que ça veut dire |
| --- | --- |
| Écran noir, « Écran ou mémoire en panne » | La PSRAM ou l’écran n’a pas démarré : noter les kilo-octets affichés |
| Écran noir, aucun message | Mauvaise prise USB, ou programme pas envoyé |
| Bandes d’une autre couleur | Des fils de couleur à inverser dans `allume()` |
| Image qui glisse ou qui tremble | Cadence de l’écran à baisser (`pclk_hz` dans `visage/src/main.cpp`) |
| « Tactile : pas de réponse » | Le visage vit quand même ; à regarder ensuite |

Garder le texte du moniteur et une photo de l’écran : c’est ce qui sert à corriger.

## Et après

Le visage validé, l’étape suivante est **un seul servomoteur**, sans robot autour : le corps
(ESP32-S3-DevKitC-1), la carte à servos PCA9685, une alimentation protégée par un fusible et le réglage décrit
dans [README.md](README.md). Le câblage est à faire vérifier par quelqu’un de qualifié avant de brancher
l’alimentation.
