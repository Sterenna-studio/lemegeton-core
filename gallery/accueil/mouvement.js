// Accueil : les deux mouvements communs à toutes les versions de Lemegéton.
// L'arrivée assemble sept grandes parties (jambes, corps, bras, tête, antenne) ; le départ
// fait exploser tous les éléments. Unités : celles des SVG (robot d'environ 440 de haut), y en bas.

/** D'où vient chaque partie (dx, dy), de combien elle tourne (degrés), et quand elle part (ms). */
export const ASSEMBLAGE = {
  "jambe-gauche": { dx: -70, dy: 130, r: -28, debut: 0 },
  "jambe-droite": { dx: 70, dy: 130, r: 28, debut: 130 },
  corps: { dx: 0, dy: -170, r: 0, debut: 380 },
  "bras-gauche": { dx: -170, dy: 10, r: 55, debut: 760 },
  "bras-droit": { dx: 170, dy: 10, r: -55, debut: 900 },
  tete: { dx: 0, dy: -190, r: 14, debut: 1220 },
  antenne: { dx: 40, dy: -150, r: 60, debut: 1640 },
};
export const PARTIES = Object.keys(ASSEMBLAGE);
const DUREE = 560;
export const DUREE_ASSEMBLAGE = Math.max(...Object.values(ASSEMBLAGE).map((p) => p.debut)) + DUREE;

const borne = (t) => Math.max(0, Math.min(1, t));
/** Écart d'une partie à l'instant ms : k = 1 au loin, 0 en place, avec un léger dépassement. */
export function ecart(nom, ms) {
  const p = ASSEMBLAGE[nom], t = borne((ms - p.debut) / DUREE), u = t - 1;
  const k = 1 - (1 + 2.2 * u * u * u + 1.2 * u * u);
  return { x: p.dx * k, y: p.dy * k, r: p.r * k, alpha: borne(t * 3.5) };
}

/** Éclat d'un élément centré en (x, y) autour du milieu (cx, cy) : la mécanique d'origine. */
export function eclat(x, y, cx, cy) {
  const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1, force = 140 + Math.random() * 160;
  return { x: dx / l * force + (Math.random() - .5) * 80, y: dy / l * force + (Math.random() - .5) * 80 - 40, r: (Math.random() - .5) * 220 };
}
export const DUREE_ECLAT = 900;
export const sortie = (ms) => 1 - Math.pow(1 - borne(ms / DUREE_ECLAT), 3);
export const alphaEclat = (k) => borne((1 - k) * 2.2);

/** Appelle peindre(ms) à chaque image jusqu'à la durée voulue. */
export function animer(duree, peindre) {
  peindre(0);
  return new Promise((fin) => {
    const depart = performance.now();
    const pas = (now) => {
      const ms = Math.max(0, now - depart);
      peindre(Math.min(ms, duree));
      if (ms >= duree) fin(); else requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });
}
