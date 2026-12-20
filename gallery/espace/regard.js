// Corps, tête, yeux : qui regarde où (§2.3 de FEUILLE_DE_ROUTE_GALERIE.md, lot 2).
// Trois orientations emboîtées, chacune bornée, chacune avec sa vitesse :
// - les yeux, sur l'écran, bornés à un pixel d'œil, immédiats ;
// - la tête, par rapport au corps, ±60° de lacet, −20° / +25° de tangage, amortie ;
// - le corps (cap), lent, et seulement à l'arrêt.
// Pour viser un point, les yeux bougent d'abord ; si la cible sort de leur borne, la tête tourne ;
// si elle sort de celle de la tête, le corps pivote (à l'arrêt seulement).
// Sans DOM : la pièce (piece.js) l'appelle à chaque image, les essais aussi.

/** Bornes de la tête par rapport au corps (degrés). */
export const TETE = { lacet: 60, haut: 25, bas: 20 };
/** Angle couvert par les yeux à leur borne (un pixel d'œil sur l'écran). */
export const YEUX = { lacet: 15, tangage: 12 };
/** Vitesses : tête amortie (par seconde), corps en degrés par seconde. */
export const VITESSE = { tete: 7, corps: 150 };
/** Le corps se met à pivoter au-delà de la tête et des yeux, et s'arrête une fois la cible à moins de 25° devant lui. */
const PIVOT = { debut: TETE.lacet + YEUX.lacet, fin: 25 };

const borne = (valeur, min, max) => Math.max(min, Math.min(max, valeur));
/** Écart d'angle ramené entre −180° et 180°. */
export const ecart = (a) => ((a % 360) + 540) % 360 - 180;
const DEG = Math.PI / 180;

/** Direction d'un point vu depuis un autre : lacet (sens du cap, 0 = +z) et tangage (degrés). */
export function direction(depuis, cible) {
  const dx = cible[0] - depuis[0], dy = cible[1] - depuis[1], dz = cible[2] - depuis[2];
  return { lacet: Math.atan2(dx, dz) / DEG, tangage: Math.atan2(dy, Math.hypot(dx, dz)) / DEG };
}

/** Regard au repos : tête droite, yeux au centre. */
export const regardInitial = () => ({ tete: { lacet: 0, tangage: 0 }, yeux: { x: 0, y: 0 }, pivote: false });

/**
 * Un pas de la cascade. regard (modifié en place) : { tete: { lacet, tangage }, yeux: { x, y }, pivote }.
 * - cap : cap du corps (degrés) ;
 * - vise : { lacet, tangage } absolus (direction()), ou null pour regarder devant ;
 * - devant : sans cible, lacet relatif où regarder (la tête devance un virage) ;
 * - peutPivoter : le corps est à l'arrêt et libre de tourner ;
 * - immediat : sans amortissement (prefers-reduced-motion).
 * Rend le nouveau cap. yeux.x et yeux.y vont de −1 à 1 (x vers la droite de l'écran, y vers le bas).
 */
export function suivre(regard, { cap, vise = null, devant = 0, dt, peutPivoter = false, immediat = false }) {
  let rel = vise ? ecart(vise.lacet - cap) : devant;
  const tangage = vise ? vise.tangage : 0;
  // Corps : il pivote à l'arrêt quand la cible sort de la tête et des yeux, jusqu'à l'avoir devant lui.
  if (!vise || !peutPivoter) regard.pivote = false;
  else if (Math.abs(rel) > PIVOT.debut) regard.pivote = true;
  else if (Math.abs(rel) < PIVOT.fin) regard.pivote = false;
  if (regard.pivote) {
    const pas = Math.sign(rel) * Math.min(Math.abs(rel), (immediat ? Infinity : VITESSE.corps * dt));
    cap += pas;
    rel -= pas;
  }
  // Tête : ce que les yeux ne couvrent pas, dans ses bornes.
  const voulu = {
    lacet: borne(rel - borne(rel, -YEUX.lacet, YEUX.lacet), -TETE.lacet, TETE.lacet),
    tangage: borne(tangage - borne(tangage, -YEUX.tangage, YEUX.tangage), -TETE.bas, TETE.haut),
  };
  const k = immediat ? 1 : Math.min(1, dt * VITESSE.tete);
  regard.tete.lacet += (voulu.lacet - regard.tete.lacet) * k;
  regard.tete.tangage += (voulu.tangage - regard.tete.tangage) * k;
  // Yeux : le reste, immédiatement, à leur borne au plus.
  regard.yeux.x = borne((rel - regard.tete.lacet) / YEUX.lacet, -1, 1);
  regard.yeux.y = -borne((tangage - regard.tete.tangage) / YEUX.tangage, -1, 1);
  return cap;
}

/** Direction où regarde Leme (cap + tête + yeux), pour les vérifications. */
export function regardEffectif(regard, cap) {
  return {
    lacet: ecart(cap + regard.tete.lacet + regard.yeux.x * YEUX.lacet),
    tangage: regard.tete.tangage - regard.yeux.y * YEUX.tangage,
  };
}

/** États du suivi : libre (par défaut), actif (clic ou R, jusqu'au clic suivant ou Échap), curiosité. */
export const ETATS = { libre: "libre", actif: "actif", curiosite: "curiosite" };
/** Immobilité (secondes) après laquelle Leme suit le pointeur de lui-même. */
export const CURIOSITE = 20;

/** État du suivi après une image : l'actif ne change que par l'utilisateur ; la curiosité naît de l'immobilité et cesse au moindre mouvement. */
export function etatSuivi(etat, { immobile, pointeur }) {
  if (etat === ETATS.actif) return etat;
  if (immobile >= CURIOSITE && pointeur) return ETATS.curiosite;
  if (etat === ETATS.curiosite && immobile >= CURIOSITE) return etat;
  return ETATS.libre;
}
