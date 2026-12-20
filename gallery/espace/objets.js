// Objets de l'atelier (lot 11 de FEUILLE_DE_ROUTE_GALERIE.md) : le catalogue est
// gallery/catalogues/objets.js. Sans DOM, testable sous Node : emprise sur la grille, collisions,
// pièces à dessiner (des pavés du moteur), motifs des faces.
//
// Une place : { id, x, z, r } : x et z sont les indices de la case du coin de l'emprise (0 à
// CASES - 1, depuis le coin -R, -R de la pièce), r le nombre de quarts de tour (0 à 3).

import { CASE } from "../catalogues/objets.js?v=b9e9aab0da";

/** Nombre de cases par côté de la pièce (demi-côté R). */
export const cases = (R) => Math.floor((2 * R) / CASE);

/** Emprise d'un objet à sa place, en cases (largeur, profondeur) : elles s'échangent au quart de tour. */
export const tailleTournee = (objet, r) => (r % 2 ? [objet.taille[1], objet.taille[0]] : [...objet.taille]);

/** Rectangle occupé au sol, en unités de la pièce : [x0, x1, z0, z1]. */
export function emprise(objet, place, R) {
  const [l, p] = tailleTournee(objet, place.r);
  const x0 = -R + place.x * CASE, z0 = -R + place.z * CASE;
  return [x0, x0 + l * CASE, z0, z0 + p * CASE];
}

/** Deux rectangles se chevauchent-ils (bords qui se touchent : non) ? */
export const chevauche = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];

/**
 * Une place est-elle libre ? Dans la pièce, hors des rectangles occupés (meubles fixes, autres
 * objets, zones réservées), et loin des cercles réservés ({ x, z, r } : le robot, ses places).
 * Rend { ok, raison } : raison « dehors », « meuble » ou « passage ».
 */
export function libre(rect, { R, occupes = [], cercles = [] }) {
  if (rect[0] < -R || rect[1] > R || rect[2] < -R || rect[3] > R) return { ok: false, raison: "dehors" };
  if (occupes.some((o) => chevauche(rect, o))) return { ok: false, raison: "meuble" };
  const proche = ({ x, z, r }) => {
    const dx = Math.max(rect[0] - x, 0, x - rect[1]), dz = Math.max(rect[2] - z, 0, z - rect[3]);
    return Math.hypot(dx, dz) < r;
  };
  if (cercles.some(proche)) return { ok: false, raison: "passage" };
  return { ok: true, raison: null };
}

/** La case sous un point du sol (unités), ou null hors de la pièce. */
export function caseDe(x, z, R) {
  const n = cases(R);
  const i = Math.floor((x + R) / CASE), j = Math.floor((z + R) / CASE);
  return i >= 0 && j >= 0 && i < n && j < n ? { x: i, z: j } : null;
}

/** Place pour poser un objet « centré » sur un point du sol : son emprise autour de la case visée. */
export function placeVers(objet, x, z, r, R) {
  const [l, p] = tailleTournee(objet, r);
  const n = cases(R);
  const i = Math.round((x + R) / CASE - l / 2), j = Math.round((z + R) / CASE - p / 2);
  return { id: objet.id, x: Math.max(0, Math.min(n - l, i)), z: Math.max(0, Math.min(n - p, j)), r };
}

// --- dessin ---

/** Couleurs nommées du catalogue. */
export function couleur(nom, K) {
  const noms = { bois: K.wood, sombre: K.dark, beige: "#cfc2a3", cyan: "#00e5ff", magenta: K.magenta, jaune: "#ffd400", vert: "#3f7a3a", rouge: K.red, or: "#e0b341" };
  return noms[nom] ?? (typeof nom === "string" && /^#[0-9a-f]{6}$/i.test(nom) ? nom : K.wood);
}

/** Motifs des faces : (largeur, hauteur, K) → SVG, dans le repère de la face (unités). */
export const MOTIFS = {
  tiroirs: (w, h, K) => {
    const n = Math.max(2, Math.round(h / 34));
    const hh = (h - 8) / n;
    return Array.from({ length: n }, (_, i) => `<rect x="6" y="${(4 + i * hh + 2).toFixed(1)}" width="${w - 12}" height="${(hh - 4).toFixed(1)}" rx="2" fill="none" stroke="${K.line}" stroke-width="2"/><rect x="${w / 2 - 8}" y="${(4 + i * hh + hh / 2 - 2).toFixed(1)}" width="16" height="4" rx="2" fill="${K.dark}"/>`).join("");
  },
  livres: (w, h, K) => {
    const rayons = Math.max(2, Math.round(h / 55));
    const rh = h / rayons;
    const teintes = [K.red, "#2f6fb0", "#e0b341", "#3f7a3a", K.magenta, "#efe8d6"];
    let svg = "";
    for (let r = 0; r < rayons; r += 1) {
      const bas = (r + 1) * rh - 4;
      let x = 6, k = r * 3;
      while (x < w - 14) {
        const lb = 6 + ((k * 7) % 5) * 2, hb = rh * (.55 + ((k * 5) % 4) * .08);
        svg += `<rect x="${x}" y="${(bas - hb).toFixed(1)}" width="${lb}" height="${hb.toFixed(1)}" fill="${teintes[k % teintes.length]}" stroke="${K.line}" stroke-width="1"/>`;
        x += lb + 1;
        k += 1;
      }
      svg += `<rect x="0" y="${(bas).toFixed(1)}" width="${w}" height="4" fill="${K.line}"/>`;
    }
    return svg;
  },
  planches: (w, h, K) => Array.from({ length: Math.max(1, Math.floor(w / 24)) }, (_, i) => `<path d="M${((i + 1) * w / (Math.floor(w / 24) + 1)).toFixed(1)} 3v${h - 6}" stroke="${K.line}" stroke-opacity=".35" stroke-width="2"/>`).join(""),
  porte: (w, h, K) => `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="3" fill="none" stroke="${K.line}" stroke-width="2"/><circle cx="${w - 14}" cy="${h / 2}" r="3" fill="${K.dark}"/>`,
  caisse: (w, h) => `<g stroke="#5a3b1f" stroke-width="3" fill="none"><rect x="4" y="4" width="${w - 8}" height="${h - 8}"/><path d="M4 4L${w - 4} ${h - 4}"/></g>`,
  ecran: (w, h, K) => `<rect x="5" y="5" width="${w - 10}" height="${h * .62}" rx="4" fill="#2b2620" stroke="${K.line}" stroke-width="1.5"/><rect x="9" y="9" width="${w - 18}" height="${h * .62 - 8}" rx="3" fill="#041012"/><text x="13" y="${(9 + h * .22).toFixed(1)}" font-family="Courier New, monospace" font-size="8" font-weight="700" fill="#00e5ff">3615</text>`,
  borne: (w, h) => `<rect x="6" y="14" width="${w - 12}" height="${h * .3}" rx="3" fill="#041012" stroke="#ff3dff" stroke-width="2"/><g fill="#ffd400">${[0, 1, 2].map((i) => `<rect x="${12 + i * 10}" y="${(20 + i * 8).toFixed(1)}" width="6" height="6"/>`).join("")}</g>
<rect x="4" y="${(h * .45).toFixed(1)}" width="${w - 8}" height="16" fill="#3b3936"/><circle cx="${w * .35}" cy="${(h * .45 + 8).toFixed(1)}" r="4" fill="#e53935"/><circle cx="${w * .65}" cy="${(h * .45 + 8).toFixed(1)}" r="4" fill="#00e5ff"/>
<text x="${w / 2}" y="${(h * .72).toFixed(1)}" font-family="Courier New, monospace" font-size="9" font-weight="700" fill="#ffd400" text-anchor="middle">LMG</text>`,
  cadran: (w, h, K) => `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 2 - 4}" fill="#efe8d6" stroke="${K.line}" stroke-width="2"/><path d="M${w / 2} ${h / 2}v-${Math.min(w, h) / 3}M${w / 2} ${h / 2}h${Math.min(w, h) / 4}" stroke="${K.line}" stroke-width="2"/>`,
  plateau: (w, h, K) => `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" fill="none" stroke="${K.line}" stroke-opacity=".5" stroke-width="2"/>`,
  terre: (w, h) => `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" fill="#2b2017"/>`,
  coussin: (w, h) => `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="10" fill="#ffffff" fill-opacity=".18"/><circle cx="${w / 2}" cy="${h / 2}" r="3" fill="#000" fill-opacity=".25"/>`,
  // Le livre « +18 » posé à plat (le même que celui que Leme lit en cachette : espace/livre.js).
  couverture18: (w, h) => `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 3}" fill="none" stroke="#ffd400" stroke-width="2"/><text x="${w / 2}" y="${h / 2 + 3}" font-family="Verdana, sans-serif" font-size="8" font-weight="700" fill="#ffd400" text-anchor="middle">+18</text>`,
  coupe: (w, h) => `<path d="M6 4h${w - 12}c0 ${h * .45} -8 ${h * .55} -${(w - 12) / 2} ${h * .6}c-${(w - 12) / 2 - 8} -${h * .05} -${(w - 12) / 2} -${h * .15} -${(w - 12) / 2} -${h * .6}z" fill="#ffe680" fill-opacity=".55"/><text x="${w / 2}" y="${(h * .4).toFixed(1)}" font-family="Verdana, sans-serif" font-size="10" font-weight="700" fill="#7a5a10" text-anchor="middle">1</text>`,
};

/**
 * Pièces d'un objet à sa place (pavés du moteur), avec ses motifs. outils : { box, frame, K }.
 * Le quart de tour se fait autour de l'emprise : le devant (+z) va vers +x, puis −z, puis −x.
 */
export function pieces(objet, place, R, { box, frame, K }) {
  const [x0, , z0] = emprise(objet, place, R);
  const L = objet.taille[0] * CASE, P = objet.taille[1] * CASE;
  const r = ((place.r % 4) + 4) % 4;
  // Un point local (x, z) de l'emprise d'origine → un point de la pièce.
  const tourne = (x, z) => [[x, z], [z, L - x], [L - x, P - z], [P - z, x]][r];
  return objet.blocs.map((b) => {
    const [a0, a1] = [tourne(b.de[0], b.de[2]), tourne(b.a[0], b.a[2])];
    const bx0 = x0 + Math.min(a0[0], a1[0]), bx1 = x0 + Math.max(a0[0], a1[0]);
    const bz0 = z0 + Math.min(a0[1], a1[1]), bz1 = z0 + Math.max(a0[1], a1[1]);
    const y0 = b.de[1], y1 = b.a[1], h = y1 - y0;
    // Les quatre côtés dans la pièce : clé du pavé, repère (coin haut gauche, vers la droite).
    const cotes = {
      e0: [[bx0, y1, bz1], [1, 0, 0], bx1 - bx0],
      x1: [[bx1, y1, bz1], [0, 0, -1], bz1 - bz0],
      e2: [[bx1, y1, bz0], [-1, 0, 0], bx1 - bx0],
      x0: [[bx0, y1, bz0], [0, 0, 1], bz1 - bz0],
    };
    // Le devant d'origine (+z) est, après r quarts de tour : e0, x1, e2, x0.
    const devant = ["e0", "x1", "e2", "x0"][r];
    const decor = {};
    for (const [cle, [o, u, w]] of Object.entries(cotes)) {
      const nom = cle === devant ? b.face : b.cotes;
      if (nom && MOTIFS[nom]) decor[cle] = frame(o, u, [0, -1, 0], MOTIFS[nom](w, h, K));
    }
    if (b.dessus && MOTIFS[b.dessus]) decor.e1 = frame([bx0, y1, bz0], [1, 0, 0], [0, 0, 1], MOTIFS[b.dessus](bx1 - bx0, bz1 - bz0, K));
    return box(bx0, bx1, y0, y1, bz0, bz1, couleur(b.couleur, K), decor);
  });
}

/** Vérifie une entrée du catalogue ; rend la liste des problèmes (vide si elle est bonne). */
export function verifier(objet) {
  const p = [];
  if (!/^[a-z0-9-]{1,32}$/.test(objet.id ?? "")) p.push("id");
  if (!["base", "a-gagner"].includes(objet.origine)) p.push("origine");
  if (!["meuble", "deco"].includes(objet.categorie)) p.push("categorie");
  const [l, pr] = objet.taille ?? [];
  if (!(Number.isInteger(l) && Number.isInteger(pr) && l >= 1 && pr >= 1 && l <= 4 && pr <= 4)) p.push("taille");
  for (const b of objet.blocs ?? []) {
    const ok = b.de.every((v, i) => v >= 0 && v < b.a[i]) && b.a[0] <= l * CASE && b.a[2] <= pr * CASE && b.a[1] <= 400;
    if (!ok) p.push(`bloc ${JSON.stringify(b.de)}`);
    for (const m of [b.face, b.cotes, b.dessus]) if (m && !MOTIFS[m]) p.push(`motif ${m}`);
  }
  if (!objet.blocs?.length) p.push("blocs");
  return p;
}
