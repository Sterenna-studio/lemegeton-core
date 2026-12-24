// Lit l'aperçu de la CAO du vrai robot et retrouve le nom de chaque pièce. L'aperçu n'a pas de noms,
// et sa numérotation change à chaque retouche : on compare les encombrements à ceux de
// robot-reel/conception/pieces.txt (la liste des pièces placées, en mm).
// Repère rendu : celui de la CAO (x à droite, z en haut, il regarde vers −y), en mm.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";

const base = new URL("../../robot-reel/conception/", import.meta.url);
export const lire = (f) => readFileSync(new URL(f, base), "utf8");
const union = (B) => B.reduce((a, b) => a.map((v, j) => (j % 2 ? Math.max(v, b[j]) : Math.min(v, b[j]))), [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]);
const boite = (W) => union(W.map(([x, y, z]) => [x, x, y, y, z, z]));
// Pièces de plusieurs couleurs : elles arrivent en morceaux.
const COMPOSEES = new Set(["antenna", "antenna_led", "body_computer", "servo_driver", "buck_servo", "buck_5v", "wheel_driver", "sound_amp", "fuse_board", "pd_trigger", "main_switch", "wheel_l", "wheel_r", "knob", "display"]);

/** Rend { copies, corps } : copies dans l'ordre de l'aperçu ({ i, color, T, W, b, nom }), corps par nom ({ nom, b, l }). */
export function lireApercu() {
  const texte = lire("projet/preview.mesh.txt");
  const apercu = JSON.parse(gunzipSync(Buffer.from(texte.slice(texte.indexOf(",") + 1), "base64")));
  const corps = [...lire("pieces.txt").matchAll(/^"([^"]+)": about x ([-\d.]+)\.\.([-\d.]+), y ([-\d.]+)\.\.([-\d.]+), z ([-\d.]+)\.\.([-\d.]+)/gm)].map((m) => ({ nom: m[1], b: m.slice(2).map(Number), l: [] }));
  const copies = [];
  apercu.forEach((p, i) => {
    const x = [0, 0, 0], P = []; let s = 0;
    for (let k = 0; k < p.points.length; k += 3) { for (let j = 0; j < 3; j++) x[j] += p.points[k + j]; P.push([...x]); } // points et sommets en écarts successifs
    const T = p.corners.map((d) => s += d);
    assert.ok(T.every((n) => n >= 0 && n < P.length), "aperçu mal décodé");
    for (const { color, matrix: m } of p.copies) copies.push({ i, color, T, W: P.map((q) => [0, 1, 2].map((j) => m[j] * q[0] + m[4 + j] * q[1] + m[8 + j] * q[2] + m[12 + j])) });
  });
  const A = union(copies.map((c) => boite(c.W))), B = union(corps.map((c) => c.b)), ech = (B[5] - B[4]) / (A[5] - A[4]);
  const dec = [0, 1, 2].map((j) => (B[2 * j] + B[2 * j + 1] - ech * (A[2 * j] + A[2 * j + 1])) / 2);
  const volume = (b) => (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]);
  const reste = [];
  for (const c of copies) {
    c.W = c.W.map((q) => q.map((v, j) => v * ech + dec[j])); c.b = boite(c.W);
    const proche = corps.map((o) => [Math.max(...o.b.map((v, j) => Math.abs(v - c.b[j]))), o]).sort((a, b) => a[0] - b[0])[0];
    if (proche[0] < .6) { assert.equal(proche[1].l.length, 0, `${proche[1].nom} trouvée deux fois`); proche[1].l.push(c); } else reste.push(c);
  }
  // Un morceau va à la plus petite pièce qui le contient.
  for (const c of reste) {
    const o = corps.filter((q) => COMPOSEES.has(q.nom) && q.b.every((v, j) => (j % 2 ? c.b[j] <= v + .5 : c.b[j] >= v - .5))).sort((a, b) => volume(a.b) - volume(b.b))[0];
    assert.ok(o, `morceau sans pièce : ${c.b.map(Math.round)}`); o.l.push(c);
  }
  for (const o of corps) {
    assert.ok(o.l.length, `${o.nom} : aucune forme`);
    const u = boite(o.l.flatMap((c) => c.W)); assert.ok(u.every((v, j) => Math.abs(v - o.b[j]) < .8), `${o.nom} : encombrement`);
    for (const c of o.l) c.nom = o.nom;
  }
  return { copies, corps };
}
