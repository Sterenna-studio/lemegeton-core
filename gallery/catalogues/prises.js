// Ce que LMG-A02 sait prendre dans la salle 3D : des données seulement (le reste est dans
// salle3d/manip.js). Un objet du catalogue objets.js peut être porté s'il a une entrée ici :
// - cote : demi-largeur là où ses mains le tiennent ; y : hauteur de cette prise (unités de la pièce) ;
// - main : la pose de ses mains (catalogues/mains.js).
export const PRISES = {
  caisse: { cote: 27, y: 28, main: "plate" },
  tabouret: { cote: 23, y: 55, main: "saisie" },
  pouf: { cote: 28, y: 18, main: "plate" },
  minitel: { cote: 23, y: 26, main: "plate" },
  "plante-haute": { cote: 29, y: 30, main: "plate" },
  lampadaire: { cote: 4, y: 84, main: "poing" },
  "livre-18": { cote: 17, y: 5, main: "saisie" },
  trophee: { cote: 20, y: 34, main: "plate" },
};
/** Le ballon posé dans la pièce : rayon, place de départ. */
export const BALLON = { rayon: 15, x: 90, z: 262 };
