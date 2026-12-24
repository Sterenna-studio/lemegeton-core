// La finesse du rendu, réglée sur ce que l'appareil sait faire. Sans navigateur (check-espace.mjs).
//
// Chaque palier garde ce que le précédent a retiré. On descend si les images prennent trop de temps ;
// on ne remonte pas, pour ne pas faire l'aller-retour sous les yeux du visiteur.
// ombres : une mise à jour toutes les n images ; carte : finesse des ombres ; pixels : part de la finesse
// de départ ; lampes : faux quand les petites lampes d'ambiance s'éteignent ;
// details : l'ombre des touches et des têtes rangées.
export const PALIERS = [
  { ombres: 2, carte: 2048, pixels: 1, lampes: true, details: true },
  { ombres: 3, carte: 1024, pixels: .85, lampes: true, details: false },
  { ombres: 4, carte: 1024, pixels: .68, lampes: true, details: false },
  { ombres: 6, carte: 512, pixels: .55, lampes: false, details: false },
];
/** Un appareil qu'on touche du doigt part un cran plus bas : son écran est petit et très fin. */
export const depart = ({ doigt = false, ratio = 1 } = {}) => ({ palier: doigt ? 1 : 0, finesse: Math.min(ratio, 1.75) });

const FENETRE = 60, LENT = 24, REPOS = 30; // images mesurées, ms par image, images ignorées après un changement
/** Rend mesurer(ms) : vrai quand il faut appliquer le palier suivant (etat.palier). */
export function suivreAllure(etat) {
  let temps = [], saut = REPOS;
  return (ms) => {
    if (saut > 0) { saut -= 1; return false; }
    temps.push(ms);
    if (temps.length < FENETRE) return false;
    // La médiane : un accroc isolé (chargement, autre onglet) ne compte pas.
    etat.ms = temps.sort((a, b) => a - b)[FENETRE >> 1]; temps = [];
    if (etat.ms <= LENT || etat.palier >= PALIERS.length - 1) return false;
    etat.palier += 1; saut = REPOS;
    return true;
  };
}
