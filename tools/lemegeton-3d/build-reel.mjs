// Construit gallery/modeles/lemegeton-reel.glb : le vrai robot (servos et électronique), à partir du
// maillage d'aperçu de son modèle CAO (robot-reel/conception/projet/preview.mesh.txt).
// Usage : node tools/lemegeton-3d/build-reel.mjs [preview.mesh.txt]
//
// Une pièce = un numéro dans l'aperçu ; les tables ci-dessous disent à quelle articulation elle tient et
// de quel côté elle part dans la vue éclatée. Si la CAO change, l'aperçu peut se renuméroter : les
// contrôles de la fin (dimensions, pièces des bras) le signalent.
// CAO : x à droite, y vers l'arrière, z en haut (mm). GLB : x à droite, y en haut, z vers l'avant.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";

const texte = readFileSync(process.argv[2] ?? new URL("../../robot-reel/conception/projet/preview.mesh.txt", import.meta.url), "utf8");
const pieces = JSON.parse(gunzipSync(Buffer.from(texte.slice(texte.indexOf(",") + 1), "base64")));

// --- décodage : points en écarts successifs, en unités de l'aperçu ---
const copies = [];
pieces.forEach((p, i) => {
  const x = [0, 0, 0], P = [];
  for (let k = 0; k < p.points.length; k += 3) { for (let j = 0; j < 3; j++) x[j] += p.points[k + j]; P.push([...x]); }
  let sommet = 0; const T = p.corners.map((d) => sommet += d); // les sommets aussi sont en écarts
  assert.ok(T.every((n) => n >= 0 && n < P.length), "aperçu mal décodé");
  for (const { color, matrix: m } of p.copies) copies.push({ i, color, T, W: P.map((q) => [0, 1, 2].map((j) => m[j] * q[0] + m[4 + j] * q[1] + m[8 + j] * q[2] + m[12 + j])) });
});
const bornes = (W) => [0, 1, 2].map((j) => W.reduce(([a, b], q) => [Math.min(a, q[j]), Math.max(b, q[j])], [Infinity, -Infinity]));
const tout = bornes(copies.flatMap((c) => c.W));
const ech = 435 / tout[2][1], x0 = (tout[0][0] + tout[0][1]) / 2; // 435 mm du sol à l'antenne
for (const c of copies) {
  c.W = c.W.map(([x, y, z]) => [(x - x0) * ech, z * ech, 75.4 - y * ech]); // déjà en GLB ; l'axe du cou est à z = −5
  c.b = bornes(c.W); c.c = c.b.map(([a, b]) => (a + b) / 2); c.t = Math.max(...c.b.map(([a, b]) => b - a));
}

// --- squelette ---
const os = [{ nom: "torse", pivot: [0, 0, 0] }, { nom: "cou", parent: "torse", pivot: [0, 206, -5] }, { nom: "tete", parent: "cou", pivot: [0, 240, -5] }];
for (const [s, k] of [["g", 1], ["d", -1]]) os.push(
  { nom: `epaule_${s}`, parent: "torse", pivot: [k * 78.5, 170, -5] },
  { nom: `bras_${s}`, parent: `epaule_${s}`, pivot: [k * 102, 170, -5] },
  { nom: `avantbras_${s}`, parent: `bras_${s}`, pivot: [k * 96.26, 124.15, -5] });
const pivot = Object.fromEntries(os.map((o) => [o.nom, o.pivot]));

// --- rangement : [os, groupe d'éclatement] ---
const dans = (n, ...l) => l.includes(n);
function ranger({ i, c: [x, y, z] }) {
  const s = x > 0 ? "g" : "d", a = Math.abs(x);
  if (y > 205 || (y > 200 && dans(i, 76, 111))) {
    if (dans(i, 25, 40, 76, 111)) return ["cou", "cou"];
    if (dans(i, 0, 33, 34)) return ["tete", "crane"];
    if (dans(i, 74, 79)) return ["tete", "volume"];
    if (dans(i, 1, 4, 7, 95)) return ["tete", "facade"];
    if (dans(i, 2, 5, 8, 9, 24)) return ["tete", "ecran"];
    if (z > 30) return ["tete", a > 70 && i !== 100 ? "boutons" : "facade"];
    return ["tete", "nuque"];
  }
  if (a > 88 && y > 60) {
    if (dans(i, 28, 29, 30, 31, 60, 63)) return [`bras_${s}`, `bras_${s}`];
    if (dans(i, 41, 42) || y > 160) return [`epaule_${s}`, `bras_${s}`];
    if (dans(i, 45, 46, 49, 50, 80, 81, 101, 106) || y < 130) return [`avantbras_${s}`, `bras_${s}`];
    return [`bras_${s}`, `bras_${s}`];
  }
  if (dans(i, 51, 52)) return [`epaule_${s}`, `bras_${s}`];
  if (y < 34) return ["torse", "pieds"];
  if (dans(i, 47, 48, 54, 55, 56, 57) || y < 44) return ["torse", "jambes"];
  if (dans(i, 6, 27, 36, 87, 98) || (z < -34 && a > 60)) return ["torse", "dos"];
  if (dans(i, 58, 59, 61, 62) || (z < -24 && y > 145 && x < -25)) return ["torse", "fusibles"];
  if (dans(i, 15, 22)) return ["torse", "batterie"];
  if (dans(i, 10, 16, 71, 93, 97)) return ["torse", "clavier"];
  if (dans(i, 12, 23, 26, 37, 38, 39, 43, 44, 72, 73, 82, 88, 91, 103)) return ["torse", "cartes"];
  if (dans(i, 3, 13, 35)) return ["torse", "coque"];
  if (z > 14 && y > 105) return ["torse", "cartes"];
  return ["torse", "coeur"];
}
const ECARTS = {
  coeur: [0, 0, 0], coque: [0, 0, 70], cartes: [0, 0, 135], clavier: [0, 0, 205], batterie: [0, -10, -70], fusibles: [0, 25, -70], dos: [0, 0, -140],
  jambes: [0, -30, 0], pieds: [0, -70, 0], bras_g: [60, 0, 0], bras_d: [-60, 0, 0], cou: [0, 25, 0], nuque: [0, 60, 0], crane: [0, 150, -20],
  volume: [45, 150, -20], ecran: [0, 60, 75], facade: [0, 60, 150], boutons: [0, 60, 110],
};
for (const c of copies) [c.os, c.groupe] = ranger(c);

// --- glTF ---
const gltf = { asset: { version: "2.0", generator: "lemegeton-core/tools/lemegeton-3d/build-reel.mjs" }, extensionsUsed: ["KHR_mesh_quantization"], extensionsRequired: ["KHR_mesh_quantization"], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [], animations: [] };
const blocs = []; let taille = 0;
function vue(buf, cible, pas) {
  const reste = (4 - taille % 4) % 4; if (reste) { blocs.push(Buffer.alloc(reste)); taille += reste; }
  gltf.bufferViews.push({ buffer: 0, byteOffset: taille, byteLength: buf.length, ...(cible && { target: cible }), ...(pas && { byteStride: pas }) });
  blocs.push(buf); taille += buf.length;
  return gltf.bufferViews.length - 1;
}
const BOIS = 0xb0743b, SOLIDE = new Set([BOIS]);
const metal = new Set([0xb9bdc4, 0x8f949c, 0xa9adb3, 0x9aa0a8, 0x8a8f98]);
const lin = (v) => { v /= 255; return +(v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).toFixed(4); };
const matieres = new Map();
function matiere(c) {
  if (!matieres.has(c)) {
    const f = [c >> 16 & 255, c >> 8 & 255, c & 255].map(lin), m = metal.has(c);
    gltf.materials.push({ name: SOLIDE.has(c) ? "coque" : `c${c.toString(16).padStart(6, "0")}`, pbrMetallicRoughness: { baseColorFactor: [...f, 1], metallicFactor: m ? .7 : 0, roughnessFactor: m ? .38 : .62 }, ...(c === 0x00e5ff && { emissiveFactor: f }), doubleSided: true });
    matieres.set(c, gltf.materials.length - 1);
  }
  return matieres.get(c);
}

const PLI = Math.cos(35 * Math.PI / 180), DEMI = 220; // étendue d'un maillage autour de son pivot, mm
function primitive(liste, couleur, o) {
  const pos = [], nor = [], idx = []; const vus = new Map();
  for (const { W, T } of liste) {
    const F = [], autour = new Map();
    for (let k = 0; k < T.length; k += 3) {
      const [a, b, c] = [T[k], T[k + 1], T[k + 2]].map((n) => W[n]), u = b.map((v, j) => v - a[j]), v = c.map((q, j) => q - a[j]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      if (l < 1e-9) continue;
      const f = { s: [T[k], T[k + 1], T[k + 2]], n, u: n.map((q) => q / l) }; F.push(f);
      for (const q of f.s) (autour.get(q) ?? autour.set(q, []).get(q)).push(f);
    }
    for (const f of F) for (const q of f.s) {
      const n = [0, 0, 0];
      for (const g of autour.get(q)) if (g.u[0] * f.u[0] + g.u[1] * f.u[1] + g.u[2] * f.u[2] > PLI) for (let j = 0; j < 3; j++) n[j] += g.n[j];
      const l = Math.hypot(...n) || 1;
      const p16 = W[q].map((v, j) => Math.round((v - o[j]) / DEMI * 32767)), n8 = n.map((v) => Math.round(v / l * 127));
      assert.ok(p16.every((v) => Math.abs(v) <= 32767), `pièce trop loin de son pivot : ${W[q].map(Math.round)} pour ${o}`);
      const cle = [...p16, ...n8].join();
      if (!vus.has(cle)) { vus.set(cle, pos.length / 3); pos.push(...p16); nor.push(...n8); }
      idx.push(vus.get(cle));
    }
  }
  const N = pos.length / 3, B = Buffer.alloc(N * 12);
  const min = [1, 1, 1].map(() => 32767), max = min.map(() => -32767);
  for (let n = 0; n < N; n++) for (let j = 0; j < 3; j++) {
    const v = pos[3 * n + j]; B.writeInt16LE(v, n * 12 + 2 * j); B.writeInt8(nor[3 * n + j], n * 12 + 8 + j);
    min[j] = Math.min(min[j], v); max[j] = Math.max(max[j], v);
  }
  const bv = vue(B, 34962, 12), grand = N > 65535, I = Buffer.alloc(idx.length * (grand ? 4 : 2));
  idx.forEach((v, n) => (grand ? I.writeUInt32LE(v, n * 4) : I.writeUInt16LE(v, n * 2)));
  gltf.accessors.push({ bufferView: bv, componentType: 5122, normalized: true, count: N, type: "VEC3", min: min.map((v) => v / 32767), max: max.map((v) => v / 32767) });
  // glTF veut min et max dans le type stocké : entiers.
  Object.assign(gltf.accessors.at(-1), { min, max });
  gltf.accessors.push({ bufferView: bv, byteOffset: 8, componentType: 5120, normalized: true, count: N, type: "VEC3" });
  gltf.accessors.push({ bufferView: vue(I, 34963), componentType: grand ? 5125 : 5123, count: idx.length, type: "SCALAR" });
  const n = gltf.accessors.length;
  return { attributes: { POSITION: n - 3, NORMAL: n - 2 }, indices: n - 1, material: matiere(couleur) };
}

const noeud = {}, UN = .001; // mètres
for (const o of os) {
  const p = o.parent ? pivot[o.parent] : [0, 0, 0];
  gltf.nodes.push({ name: o.nom, translation: o.pivot.map((v, j) => +((v - p[j]) * UN).toFixed(6)), children: [] });
  noeud[o.nom] = gltf.nodes.length - 1;
  (o.parent ? gltf.nodes[noeud[o.parent]].children : gltf.scenes[0].nodes).push(noeud[o.nom]);
}
const eclats = [];
for (const o of os) for (const g of Object.keys(ECARTS)) {
  const l = copies.filter((c) => c.os === o.nom && c.groupe === g); if (!l.length) continue;
  const couleurs = [...new Set(l.map((c) => c.color))];
  gltf.meshes.push({ name: `${o.nom}.${g}`, primitives: couleurs.map((c) => primitive(l.filter((p) => p.color === c), c, o.pivot)) });
  gltf.nodes.push({ name: `m.${o.nom}.${g}`, mesh: gltf.meshes.length - 1, scale: [DEMI * UN, DEMI * UN, DEMI * UN] });
  gltf.nodes.push({ name: `e.${o.nom}.${g}`, translation: [0, 0, 0], children: [gltf.nodes.length - 1] });
  gltf.nodes[noeud[o.nom]].children.push(gltf.nodes.length - 1);
  // Les os d'un même bras partent ensemble : seul le premier compte, les autres le suivent par leur parent.
  eclats.push([gltf.nodes.length - 1, ECARTS[g]]);
}

// --- animations ---
function flottants(v, type, bornesTemps) {
  gltf.accessors.push({ bufferView: vue(Buffer.from(new Float32Array(v.flat()).buffer)), componentType: 5126, count: v.length, type, ...(bornesTemps && { min: [v[0]], max: [v.at(-1)] }) });
  return gltf.accessors.length - 1;
}
function animer(name, pistes) {
  const a = { name, samplers: [], channels: [] };
  for (const { n, path, t, v } of pistes) {
    a.samplers.push({ input: flottants(t, "SCALAR", true), output: flottants(v, path === "rotation" ? "VEC4" : "VEC3"), interpolation: "LINEAR" });
    a.channels.push({ sampler: a.samplers.length - 1, target: { node: n, path } });
  }
  gltf.animations.push(a);
}
const quat = (axe, deg) => { const h = deg * Math.PI / 360; return [...axe.map((v) => v * Math.sin(h)), Math.cos(h)]; };
const AXES = { tete: ["cou", [0, 1, 0], 1, 0, 40], hoche: ["tete", [1, 0, 0], -1, 0, 25] };
for (const [s, k] of [["g", 1], ["d", -1]]) Object.assign(AXES, {
  [`epaule_${s}`]: [`epaule_${s}`, [1, 0, 0], -1, 0, 40], [`ecart_${s}`]: [`bras_${s}`, [0, 0, 1], k, 6, 90],
  [`coude_${s}`]: [`avantbras_${s}`, [Math.cos(Math.PI / 30), k * Math.sin(Math.PI / 30), 0], -1, 0, 90],
});
/** Joue une suite de gestes comme le programme du robot : l'un après l'autre, à sa vitesse. */
function gestes(name, suite, fin = 1) {
  const pistes = {}; let t = .5;
  const etat = Object.fromEntries(Object.entries(AXES).map(([a, d]) => [a, d[3]]));
  for (const pas of suite) {
    const but = Object.entries(pas).filter(([a]) => a !== "pause"), duree = Math.max(...but.map(([a, v]) => 1.5 * Math.abs(v - etat[a]) / AXES[a][4]));
    for (const [a, v] of but) {
      const p = pistes[a] ??= [[0, etat[a]]];
      for (let u = 0; u <= 1.0001; u += .125) p.push([t + u * duree + (u === 0 ? 1e-3 : 0), etat[a] + (v - etat[a]) * u * u * (3 - 2 * u)]);
      etat[a] = v;
    }
    t += duree + .25 + (pas.pause ?? 0);
  }
  for (const [a, p] of Object.entries(pistes)) p.push([t + fin, etat[a]]);
  animer(name, Object.entries(pistes).map(([a, p]) => { const [o, axe, sens, repos] = AXES[a]; return { n: noeud[o], path: "rotation", t: p.map((q) => +q[0].toFixed(4)), v: p.map((q) => quat(axe, sens * (q[1] - repos))) }; }));
}
// Les mêmes gestes, dans le même ordre, que robot-reel/corps/src/main.cpp.
gestes("salut", [{ ecart_g: 100 }, { coude_g: 75 }, { coude_g: 30 }, { coude_g: 75 }, { coude_g: 30 }, { coude_g: 75 }, { coude_g: 0, ecart_g: 6 }]);
gestes("regarde", [{ tete: 35, pause: .6 }, { hoche: 8, pause: .5 }, { tete: -35, pause: .6 }, { hoche: 0 }, { tete: 0 }]);
gestes("danse", [{ ecart_g: 60, ecart_d: 60 }, { coude_g: 80, coude_d: 10 }, { coude_g: 10, coude_d: 80 }, { coude_g: 80, coude_d: 10 }, { hoche: 10 }, { hoche: 0 }, { coude_g: 0, coude_d: 0 }, { ecart_g: 6, ecart_d: 6 }]);
animer("eclate", eclats.filter(([, e]) => e.some(Boolean)).map(([n, e]) => ({ n, path: "translation", t: [0, 1], v: [[0, 0, 0], e.map((v) => v * UN)] })));

// --- écriture et contrôles ---
gltf.buffers.push({ byteLength: 0 });
const bin = Buffer.concat([...blocs, Buffer.alloc((4 - taille % 4) % 4)]); gltf.buffers[0].byteLength = bin.length;
const js = Buffer.from(JSON.stringify(gltf)), json = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
const tete = Buffer.alloc(20); tete.write("glTF", 0); tete.writeUInt32LE(2, 4); tete.writeUInt32LE(28 + json.length + bin.length, 8); tete.writeUInt32LE(json.length, 12); tete.write("JSON", 16);
const tb = Buffer.alloc(8); tb.writeUInt32LE(bin.length, 0); tb.write("BIN\0", 4);
const large = (tout[0][1] - tout[0][0]) * ech;
assert.ok(large > 255 && large < 272, `largeur inattendue : ${large.toFixed(0)} mm`);
for (const s of ["g", "d"]) for (const o of ["epaule", "bras", "avantbras"]) assert.ok(copies.some((c) => c.os === `${o}_${s}` && c.t > 25), `${o}_${s} : aucune grande pièce`);
const roue = copies.find((c) => c.i === 66); assert.ok(Math.abs(roue.c[1] - 16) < 1 && Math.abs(roue.c[2] + 31) < 1, "les roues ne sont pas où on les attend");
writeFileSync(new URL("../../gallery/modeles/lemegeton-reel.glb", import.meta.url), Buffer.concat([tete, json, tb, bin]));
console.log(`lemegeton-reel.glb : ${copies.length} pièces, ${copies.reduce((n, c) => n + c.T.length / 3, 0)} triangles, ${((28 + json.length + bin.length) / 1e6).toFixed(2)} Mo`);
