// Trajets de Lemegéton (pièce v2) : le plus court chemin autour des meubles et des objets.
// Un meuble est un rectangle au sol, élargi de l'encombrement du robot : Lemegéton n'est plus
// qu'un point, et le plus court chemin passe par les coins de ces rectangles. Sans dépendance au
// navigateur (tools/check-espace.mjs le teste sous Node).
//
// Repère du sol : { x, z } ; rectangle [x0, x1, z0, z1] ; bornes de la pièce [min, max] en x et z.

/** Écart gardé avec les coins (unités de la pièce). */
export const MARGE = 3;

/** Rectangle élargi de r tout autour. */
export const elargir = ([x0, x1, z0, z1], r) => [x0 - r, x1 + r, z0 - r, z1 + r];
const dans = (p, [x0, x1, z0, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
const ecart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Le segment ab passe-t-il à l'écart de tous les rectangles ? (longer un bord est permis) */
export function libre(a, b, rects) {
  return !rects.some((r) => {
    const [x0, x1, z0, z1] = elargir(r, -.5);
    let t0 = 0, t1 = 1;
    for (const [p, d, min, max] of [[a.x, b.x - a.x, x0, x1], [a.z, b.z - a.z, z0, z1]]) {
      if (Math.abs(d) < 1e-9) { if (p <= min || p >= max) return false; continue; }
      const u = (min - p) / d, v = (max - p) / d;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
    }
    return t0 < t1;
  });
}

/**
 * Points à rejoindre l'un après l'autre de depart à but, le dernier étant l'arrivée. Si le but est
 * dans un meuble ou enfermé, l'arrivée est l'endroit accessible le plus proche de lui ; liste
 * vide : Lemegéton y est déjà, ou ne peut pas bouger.
 */
export function trajet(depart, but, rects, [min, max]) {
  const permis = (p) => p.x >= min && p.x <= max && p.z >= min && p.z <= max && !rects.some((r) => dans(p, r));
  if (permis(but) && libre(depart, but, rects)) return [{ ...but }];
  const coins = rects.flatMap((r) => {
    const [x0, x1, z0, z1] = elargir(r, MARGE);
    return [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
  }).filter(permis);
  // But dans un meuble : ses projections sur les bords sont les arrivées les plus proches.
  const bords = rects.filter((r) => dans(but, r)).flatMap((r) => {
    const [x0, x1, z0, z1] = elargir(r, MARGE);
    return [{ x: x0, z: but.z }, { x: x1, z: but.z }, { x: but.x, z: z0 }, { x: but.x, z: z1 }];
  });
  const noeuds = [{ ...depart }, ...[{ ...but }, ...bords].filter(permis), ...coins];
  // Dijkstra depuis le départ (quelques dizaines de points).
  const cout = noeuds.map((_, i) => (i ? Infinity : 0)), avant = noeuds.map(() => -1), vus = new Set();
  for (;;) {
    let i = -1;
    for (let k = 0; k < noeuds.length; k++) if (!vus.has(k) && cout[k] < Infinity && (i < 0 || cout[k] < cout[i])) i = k;
    if (i < 0) break;
    vus.add(i);
    for (let k = 0; k < noeuds.length; k++) {
      if (vus.has(k)) continue;
      const c = cout[i] + ecart(noeuds[i], noeuds[k]);
      if (c < cout[k] && libre(noeuds[i], noeuds[k], rects)) { cout[k] = c; avant[k] = i; }
    }
  }
  // L'accessible le plus proche du but (le but lui-même s'il l'est), puis le chemin à rebours.
  let fin = 0;
  for (const k of vus) if (ecart(noeuds[k], but) < ecart(noeuds[fin], but) - 1e-6) fin = k;
  const points = [];
  for (let k = fin; k > 0; k = avant[k]) points.unshift(noeuds[k]);
  return points;
}

/** Longueur de position à la fin du trajet. */
export const longueur = (position, points) => points.reduce((l, p, i) => l + ecart(i ? points[i - 1] : position, p), 0);
