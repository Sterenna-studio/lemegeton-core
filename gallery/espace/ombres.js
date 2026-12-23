// Ombres portées de la pièce v2 : chaque volume (meuble, objet, Lemegéton, ce qu'il porte) est
// projeté depuis une source de lumière sur le sol et sur les murs dessinés. Les pièces du moteur
// sont convexes : leur ombre sur un plan est l'enveloppe convexe de leurs sommets projetés.
// Lumière allumée : le plafonnier. Éteinte : l'écran de Lemegéton (il éclaire devant lui) et le
// clair de lune du hublot. Sans DOM ; piece.js pose les chaînes SVG entre le décor et les objets.
// Limite : une ombre tombe sur le sol et les murs, pas sur un autre objet.

/** Plafonnier : point fixe de la pièce (il ne tourne pas avec la caméra). */
export const PLAFONNIER = [-150, 800, 250];
/** Clair de lune : très haut derrière le hublot, donc des rayons presque parallèles. */
export const LUNE = [-430, 2300, -1900];
/** Centre et portée de la flaque de lune au sol (voir sourcesFixes, lumiere.js). */
export const FLAQUE_LUNE = { x: -180, z: -285, portee: 300 };
export const FORCE = { plafonnier: .34, ecran: .6, lune: .5 };
/** Portée de l'écran du robot (unités de la pièce, pour un écran de portée 1). */
export const PORTEE_ECRAN = 340;

const f1 = (n) => (Math.round(n * 10) / 10).toString();

/** Plans qui reçoivent les ombres : le sol, puis les murs dessinés (vus : mursVisibles). */
export function surfaces(vus, { R, WALL }) {
  const liste = [{ id: "sol", axe: 1, v: 0, coins: [[-R, 0, -R], [R, 0, -R], [R, 0, R], [-R, 0, R]] }];
  const mur = (id, axe, v) => liste.push({
    id, axe, v, coins: axe === 0
      ? [[v, 0, -R], [v, WALL, -R], [v, WALL, R], [v, 0, R]]
      : [[-R, 0, v], [-R, WALL, v], [R, WALL, v], [R, 0, v]],
  });
  if (vus.fond) mur("fond", 2, -R);
  if (vus.gauche) mur("gauche", 0, -R);
  if (vus.droite) mur("droite", 0, R);
  if (vus.devant) mur("devant", 2, R);
  return liste;
}

/** Découpes à l'écran : une ombre ne sort pas de sa surface. */
export const decoupes = (plans, cam) => plans.map((p) => `<clipPath id="esp-ombre-${p.id}"><polygon points="${p.coins.map((c) => cam.proj(c)).map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ")}"/></clipPath>`).join("");

/** Enveloppe convexe de points [x, y], toujours dans le même sens. */
export function enveloppe(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const demi = (liste) => {
    const h = [];
    for (const q of liste) {
      while (h.length > 1) {
        const a = h[h.length - 2], b = h[h.length - 1];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...demi(p), ...demi(p.reverse())];
}

/** Contours d'une pièce : ses faces, ou pour une boule le cercle vu de la lumière. */
function contours(part, L) {
  if (part.kind !== "ball") return part.faces.map((face) => face.pts);
  const d = part.c.map((c, i) => c - L[i]);
  const n = Math.hypot(...d) || 1;
  const [a, b, c] = d.map((v) => v / n);
  // Deux axes perpendiculaires au rayon.
  const h = Math.hypot(a, c);
  const u = h > 1e-6 ? [c / h, 0, -a / h] : [1, 0, 0];
  const w = [b * u[2], c * u[0] - a * u[2], -b * u[0]];
  return [Array.from({ length: 10 }, (_, i) => {
    const t = i * Math.PI / 5;
    return part.c.map((q, k) => q + part.r * (Math.cos(t) * u[k] + Math.sin(t) * w[k]));
  })];
}

/** Points d'une pièce projetés depuis L sur un plan ; ce qui est derrière la lumière est coupé. */
export function projeter(part, L, { axe, v }) {
  const D = v - L[axe];
  const seuil = .03;
  const avance = (p) => (p[axe] - L[axe]) / D; // 0 à la lumière, 1 sur le plan
  const sortie = [];
  const poser = (p) => { const k = 1 / avance(p); sortie.push(L.map((l, i) => l + (p[i] - l) * k)); };
  for (const pts of contours(part, L)) {
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const a = avance(p), b = avance(q);
      if (a >= seuil) poser(p);
      if ((a >= seuil) !== (b >= seuil)) {
        const k = (seuil - a) / (b - a);
        poser(p.map((c, n) => c + (q[n] - c) * k));
      }
    });
  }
  return sortie;
}

/** Tracé (attribut d) des ombres d'une liste de pièces sur un plan. */
export function trace(parts, L, plan, cam) {
  let d = "";
  for (const part of parts) {
    const h = enveloppe(projeter(part, L, plan).map((p) => cam.proj(p)));
    if (h.length > 2) d += `M${h.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L")}Z`;
  }
  return d;
}

/** Un seul tracé par surface : deux ombres de la même lumière ne s'additionnent pas. */
export const dessiner = (plan, d, opacite) => (d && opacite > .005 ? `<path d="${d}" clip-path="url(#esp-ombre-${plan.id})" opacity="${opacite.toFixed(3)}"/>` : "");

const borne = (k) => Math.max(0, Math.min(1, k));
/** Part de lumière de l'écran reçue en (x, z) : devant lui, et de moins en moins au loin. */
export function eclaireParEcran({ x, z, lacet, portee = 1 }, [px, pz]) {
  const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz) || 1;
  const a = lacet * Math.PI / 180;
  const face = (dx * Math.sin(a) + dz * Math.cos(a)) / d;
  return borne((face - .15) / .5) * borne(1.4 * (1 - d / (PORTEE_ECRAN * portee)));
}
/** Part de clair de lune reçue en (x, z). */
export const eclaireParLune = ([x, z]) => borne(1.6 * (1 - Math.hypot(x - FLAQUE_LUNE.x, z - FLAQUE_LUNE.z) / FLAQUE_LUNE.portee));
