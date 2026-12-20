// Moteur commun des pseudo-modèles 3D de Lemegéton : vecteurs et volumes.
// Sorti de gallery/lemegeton-v3.js au lot 0 de FEUILLE_DE_ROUTE_GALERIE.md, à l'identique ;
// la v3 garde sa propre copie, figée. Les robots (gallery/robots/, gallery/lemegeton-v4.js)
// et les pièces (gallery/espace/piece.js) s'appuient sur ce module et sur rendu.js.
//
// Repère : x vers la droite du robot, y vers le haut, z vers l'avant (vers l'observateur de face).

export const DEG = Math.PI / 180;
/** Bois du personnage : seules ses faces prennent le fil du bois si l'on ne dit rien. */
export const BOIS = "#b0743b";

// --- vecteurs ---
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
/** Nombre arrondi au dixième, écrit court (coordonnées SVG). */
export const f1 = (n) => (Math.round(n * 10) / 10).toString();
/** Nombre arrondi au millième (coefficients de matrix()). */
export const f3 = (n) => (Math.round(n * 1000) / 1000).toString();

// --- volumes ---
/**
 * Prisme : un profil convexe [[z, y], …] tiré le long de x, de x0 à x1. Faces : "x0", "x1"
 * (les flancs) et "e0", "e1", … : la bande de l'arête qui part du point i du profil.
 */
export function prism(profile, x0, x1, fill, decor = {}, { grain = fill === BOIS } = {}) {
  const faces = [
    { key: "x0", pts: profile.map(([z, y]) => [x0, y, z]) },
    { key: "x1", pts: profile.map(([z, y]) => [x1, y, z]) },
    ...profile.map(([z, y], i) => {
      const [z2, y2] = profile[(i + 1) % profile.length];
      return { key: `e${i}`, pts: [[x0, y, z], [x1, y, z], [x1, y2, z2], [x0, y2, z2]] };
    }),
  ];
  for (const face of faces) {
    face.fill = fill;
    face.grain = grain;
    const fr = decor[face.key];
    if (!fr) continue;
    // Un décor doit être dans le plan de sa face (sinon la face se dessine de travers).
    const n = cross(fr.u, fr.v);
    if (face.pts.some((p) => Math.abs(dot(sub(p, fr.o), n)) > 1e-6)) throw new Error(`Décor hors du plan de la face ${face.key}`);
    face.decor = fr;
  }
  return { kind: "poly", faces };
}
/** Pavé : arêtes e0 avant (z1), e1 dessus, e2 arrière, e3 dessous. */
export const box = (x0, x1, y0, y1, z0, z1, fill, decor, options) => prism([[z1, y0], [z1, y1], [z0, y1], [z0, y0]], x0, x1, fill, decor, options);
/** Boule (articulation) ; extra nomme un rendu particulier (« antenna »). */
export const ball = (c, r, extra = "") => ({ kind: "ball", c, r, extra });
/** Repère d'un décor : origine o (coin haut gauche), u vers la droite, v vers le bas. */
export const frame = (o, u, v, svg) => ({ o, u: unit(u), v: unit(v), svg });

/** Applique une transformation de points à une pièce (et aux repères de ses décors). */
export function transform(part, fn) {
  const vec = (o, d) => sub(fn(add(o, d)), fn(o));
  if (part.kind === "ball") return { ...part, c: fn(part.c) };
  return {
    ...part,
    faces: part.faces.map((face) => ({
      ...face,
      pts: face.pts.map(fn),
      decor: face.decor && { ...face.decor, o: fn(face.decor.o), u: vec(face.decor.o, face.decor.u), v: vec(face.decor.o, face.decor.v) },
    })),
  };
}
export const rotX = (pivot, a) => (p) => {
  const [x, y, z] = sub(p, pivot);
  return add(pivot, [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]);
};
/** Rotation autour de l'axe vertical, dans le sens du cap : l'avant (0, 0, 1) va vers +x. */
export const rotY = (pivot, a) => (p) => {
  const [x, y, z] = sub(p, pivot);
  return add(pivot, [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]);
};
export const rotZ = (pivot, a) => (p) => {
  const [x, y, z] = sub(p, pivot);
  return add(pivot, [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]);
};
export const shift = (d) => (p) => add(p, d);

/** Normale d'un polygone (méthode de Newell), unitaire. */
export function newell(pts) {
  const n = [0, 0, 0];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  return unit(n);
}
export const centroid = (pts) => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
/** Tous les points d'une liste de pièces (sommets des faces, centres des boules). */
export const pointsOf = (parts) => parts.flatMap((part) => (part.kind === "ball" ? [part.c] : part.faces.flatMap((face) => face.pts)));
