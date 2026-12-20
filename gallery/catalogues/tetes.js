// Garde-robe de têtes de Lemegéton (lot 12 de FEUILLE_DE_ROUTE_GALERIE.md, I-10) : des données
// seulement. Une tête par type d'écran (catalogues/ecrans.js) ; le dessin du meuble et la levée de
// la tête sont dans gallery/espace/tetes.js, la mise en scène dans gallery/espace/piece.js.
//
// - meuble : la place du meuble contre le mur de gauche (x0 à x1, z0 à z1, en unités de la pièce),
//   sa hauteur, et la grille de ses cases (colonnes × rangées, une tête par case) ;
// - devant : où Lemegéton se place pour se changer ; cap : face au meuble ; retour : le cap où il
//   se retourne ensuite (vers vous) ;
// - geste : le changement lui-même, en images clés comme une emote (catalogues/emotes.js), plus
//   levee : [dx, dy, dz], la tête déplacée dans le repère du robot (+y en haut, +z devant) ;
//   echange : l'instant (secondes) où la tête posée devient la nouvelle.

export const GARDE_ROBE = {
  meuble: { x0: -420, x1: -320, z0: 10, z1: 230, hauteur: 300, colonnes: 2, rangees: 3 },
  devant: { x: -258, z: 120 },
  cap: -90,
  retour: 40,
  geste: {
    duree: 3.4,
    echange: 1.7,
    cles: [
      { t: 0 },
      // Les bras montent par l'avant et prennent la tête par-dessous.
      { t: .6, droit: { pitch: 150, stretch: .2 }, gauche: { pitch: 150, stretch: .2 } },
      // Il la soulève…
      { t: 1.1, droit: { pitch: 178, stretch: .7 }, gauche: { pitch: 178, stretch: .7 }, levee: [0, 80, 0] },
      // … la pose dans sa case et en prend une autre.
      { t: 1.7, droit: { pitch: 150, stretch: 1 }, gauche: { pitch: 150, stretch: 1 }, levee: [0, 75, 110] },
      { t: 2.3, droit: { pitch: 178, stretch: .7 }, gauche: { pitch: 178, stretch: .7 }, levee: [0, 80, 0] },
      // … et la remet sur son cou.
      { t: 2.8, droit: { pitch: 150, stretch: .2 }, gauche: { pitch: 150, stretch: .2 } },
      { t: 3.4 },
    ],
  },
};
