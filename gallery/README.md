# Galerie publique Lemegeton

Site statique publié sous https://sterenna.fr/lemegeton/ par le workflow
`.github/workflows/deploy-gallery.yml`. Le dossier `gallery/` est envoyé vers
`~/www/lemegeton/` sans bundler ni code serveur.

Le site diffuse neuf planches de conception et de référence, plus trois aperçus
WebP aplatis des études de forme. Les images sont dérivées des références et
rendus locaux, converties en WebP (3,58 Mo au total, contre 22,65 Mo pour les
sources sélectionnées). Aucun GLB, USDZ, fichier Blender, archive ou texture
source n’est publié.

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
semaine. Après avoir modifié `eyes.css` à la main, relancer aussi `build-eyes.mjs`.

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
