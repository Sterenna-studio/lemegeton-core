// Le panier de la salle 3D, posé sur la garde-robe : ses mesures, les rebonds du ballon et le tir.
// Sans three.js : le dessin est dans panier3d.js, et tools/check-espace.mjs essaie des milliers de tirs.
export const PANIER = { x: -288, y: 356, z: 120, rayon: 29, planche: { x: -326, y0: 322, y1: 436, demi: 62 } };
export const G = 1400;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));

/** La vitesse à donner au ballon parti de p pour retomber au milieu du cercle ; ecart : trop court (-) ou trop long (+). */
export function vitesseTir(p, ecart = 0) {
  const dx = PANIER.x - p.x, dz = PANIER.z - p.z, d = Math.hypot(dx, dz) || 1, T = borne(.82 + d / 1900, .9, 1.25), k = (d + ecart) / d / T;
  return { x: dx * k, y: (PANIER.y - p.y) / T + G / 2 * T, z: dz * k };
}
/** Demi-largeur du vert de la jauge (elle va de -1 à 1), plus étroite de loin. */
export const vert = (d) => borne(.34 - d / 2600, .11, .26);
/** L'écart du tir d'après la jauge ; dans le vert, il rentre. */
export const ecartDe = (g, d) => { const z = vert(d), a = Math.abs(g); return Math.sign(g) * (a <= z ? a / z * 6 : 26 + (a - z) * 150); };
/** La jauge à l'instant t (secondes) ; un peu plus vive à chaque panier de la série. */
export const jauge = (t, serie = 0) => Math.sin(t * (2.5 + .22 * Math.min(serie, 9)));

/** Après un pas du ballon (de a à p) : rebonds sur la planche et le cercle. Rend vrai s'il vient de passer dedans. */
export function passerPanier(a, p, v, r) {
  const b = PANIER.planche;
  if (p.x < b.x + r && a.x >= b.x + r - 1 && p.y > b.y0 - r && p.y < b.y1 + r && Math.abs(p.z - PANIER.z) < b.demi + r * .6) { p.x = b.x + r; v.x = Math.abs(v.x) * .55; }
  const dx = p.x - PANIER.x, dz = p.z - PANIER.z, d = Math.hypot(dx, dz);
  const dedans = a.y >= PANIER.y && p.y < PANIER.y && d < PANIER.rayon - 6;
  if (d > .01) {
    const n = { x: p.x - (PANIER.x + dx / d * PANIER.rayon), y: p.y - PANIER.y, z: p.z - (PANIER.z + dz / d * PANIER.rayon) }, l = Math.hypot(n.x, n.y, n.z), min = r + 1.6;
    if (l < min && l > .01) {
      n.x /= l; n.y /= l; n.z /= l;
      const s = v.x * n.x + v.y * n.y + v.z * n.z;
      p.x += n.x * (min - l); p.y += n.y * (min - l); p.z += n.z * (min - l);
      if (s < 0) { v.x -= 1.5 * s * n.x; v.y -= 1.5 * s * n.y; v.z -= 1.5 * s * n.z; }
    }
  }
  return dedans;
}
