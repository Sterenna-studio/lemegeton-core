// Construit la page Fabrication du vrai robot (gallery/reel/fabrication/) à partir de sa CAO :
//   montage.glb   une pièce = un nœud qui porte son nom d'assemblage, centré sur elle ;
//   donnees.js    les pièces (modèle, procédé, matière) et les mouvements des 56 étapes.
// Usage : node tools/lemegeton-3d/build-fabrication.mjs, puis node tools/build-lemegeton-svg-v5.mjs (empreintes).
// Les textes français des étapes sont écrits à la main dans gallery/reel/fabrication/etapes.js.
//
// Les noms des pièces viennent de apercu-robot.mjs. GLB : y en haut, vers +z.
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { lire, lireApercu } from "./apercu-robot.mjs";

const sortie = new URL("../../gallery/reel/fabrication/", import.meta.url);
const { corps } = lireApercu();

// --- GLB ---
const g = { asset: { version: "2.0", generator: "lemegeton-core/tools/lemegeton-3d/build-fabrication.mjs" }, extensionsUsed: ["KHR_mesh_quantization"], extensionsRequired: ["KHR_mesh_quantization"], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] };
const blocs = []; let taille = 0;
function vue(buf, cible, pas) {
  const r = (4 - taille % 4) % 4; if (r) { blocs.push(Buffer.alloc(r)); taille += r; }
  g.bufferViews.push({ buffer: 0, byteOffset: taille, byteLength: buf.length, target: cible, ...(pas && { byteStride: pas }) });
  blocs.push(buf); taille += buf.length; return g.bufferViews.length - 1;
}
const metal = new Set([0xb9bdc4, 0x8f949c, 0xa9adb3, 0x9aa0a8, 0x8a8f98]), matieres = new Map();
const lin = (v) => { v /= 255; return +(v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).toFixed(4); };
function matiere(c, verre) {
  if (verre) { // la boule de l'antenne laisse voir sa lumière
    if (!matieres.has("verre")) matieres.set("verre", g.materials.push({ name: "antenne_verre", pbrMetallicRoughness: { baseColorFactor: [...[c >> 16 & 255, c >> 8 & 255, c & 255].map(lin), .35], metallicFactor: 0, roughnessFactor: .08 }, alphaMode: "BLEND" }) - 1);
    return matieres.get("verre");
  }
  if (!matieres.has(c)) {
    const m = metal.has(c), f = [c >> 16 & 255, c >> 8 & 255, c & 255].map(lin);
    matieres.set(c, g.materials.push({ name: `c${c.toString(16).padStart(6, "0")}`, pbrMetallicRoughness: { baseColorFactor: [...f, 1], metallicFactor: m ? .7 : 0, roughnessFactor: m ? .38 : .62 }, ...(c === 0x00e5ff && { emissiveFactor: f }), doubleSided: true }) - 1);
  }
  return matieres.get(c);
}
const PLI = Math.cos(35 * Math.PI / 180), rond = (v) => +v.toFixed(2);
const versGlb = ([x, y, z]) => [x, z, -y];
for (const o of corps) {
  const c0 = versGlb([0, 2, 4].map((j) => (o.b[j] + o.b[j + 1]) / 2)), demi = Math.max(...[0, 2, 4].map((j) => o.b[j + 1] - o.b[j])) / 2 + 1;
  const primitives = o.l.map(({ W, T, color }) => {
    const Q = W.map(versGlb), F = [], autour = new Map(), vus = new Map(), pos = [], nor = [], idx = [];
    for (let k = 0; k < T.length; k += 3) {
      const [a, b, c] = [Q[T[k]], Q[T[k + 1]], Q[T[k + 2]]], u = b.map((v, j) => v - a[j]), v = c.map((q, j) => q - a[j]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      if (l < 1e-9) continue;
      const f = { s: [T[k], T[k + 1], T[k + 2]], n, u: n.map((q) => q / l) }; F.push(f);
      for (const q of f.s) (autour.get(q) ?? autour.set(q, []).get(q)).push(f);
    }
    for (const f of F) for (const q of f.s) {
      const n = [0, 0, 0];
      for (const h of autour.get(q)) if (h.u[0] * f.u[0] + h.u[1] * f.u[1] + h.u[2] * f.u[2] > PLI) for (let j = 0; j < 3; j++) n[j] += h.n[j];
      const l = Math.hypot(...n) || 1, e = [...Q[q].map((v, j) => Math.max(-32767, Math.min(32767, Math.round((v - c0[j]) / demi * 32767)))), ...n.map((v) => Math.round(v / l * 127))], cle = e.join();
      if (!vus.has(cle)) { vus.set(cle, pos.length / 3); pos.push(...e.slice(0, 3)); nor.push(...e.slice(3)); }
      idx.push(vus.get(cle));
    }
    const N = pos.length / 3, tampon = Buffer.alloc(N * 12), min = [32767, 32767, 32767], max = [-32767, -32767, -32767];
    assert.ok(N < 65536);
    for (let n = 0; n < N; n++) for (let j = 0; j < 3; j++) {
      const v = pos[3 * n + j]; tampon.writeInt16LE(v, n * 12 + 2 * j); tampon.writeInt8(nor[3 * n + j], n * 12 + 8 + j);
      min[j] = Math.min(min[j], v); max[j] = Math.max(max[j], v);
    }
    const I = Buffer.alloc(idx.length * 2); idx.forEach((v, n) => I.writeUInt16LE(v, n * 2));
    const bv = vue(tampon, 34962, 12), n = g.accessors.length;
    g.accessors.push({ bufferView: bv, componentType: 5122, normalized: true, count: N, type: "VEC3", min, max }, { bufferView: bv, byteOffset: 8, componentType: 5120, normalized: true, count: N, type: "VEC3" }, { bufferView: vue(I, 34963), componentType: 5123, count: idx.length, type: "SCALAR" });
    return { attributes: { POSITION: n, NORMAL: n + 1 }, indices: n + 2, material: matiere(color, o.nom === "antenna_globe") };
  });
  g.meshes.push({ name: o.nom, primitives });
  g.nodes.push({ name: `f.${o.nom}`, mesh: g.meshes.length - 1, scale: [demi, demi, demi] });
  g.scenes[0].nodes.push(g.nodes.push({ name: o.nom, translation: c0.map(rond), children: [g.nodes.length - 1] }) - 1);
  Object.assign(o, { c0: c0.map(rond), t: [o.b[1] - o.b[0], o.b[5] - o.b[4], o.b[3] - o.b[2]].map((v) => +v.toFixed(1)) });
}
g.buffers.push({ byteLength: 0 });
const bin = Buffer.concat([...blocs, Buffer.alloc((4 - taille % 4) % 4)]); g.buffers[0].byteLength = bin.length;
let js = Buffer.from(JSON.stringify(g)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
const h = Buffer.alloc(20), tb = Buffer.alloc(8);
h.write("glTF"); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + bin.length, 8); h.writeUInt32LE(js.length, 12); h.write("JSON", 16); tb.writeUInt32LE(bin.length, 0); tb.write("BIN\0", 4);
writeFileSync(new URL("montage.glb", sortie), Buffer.concat([h, js, tb, bin]));

// --- pièces et mouvements ---
const modeles = {}, pieces = {};
const asm = new Map([...lire("projet/main.asm.txt").matchAll(/^\s*use (\w+) = part\("(\w+)\.part"(.*)\)/gm)].map((m) => [m[1], { m: m[2], o: m[3] }]));
for (const o of corps) {
  const racine = o.nom.replace(/\[\d+\]$/, ""), u = asm.get(racine); assert.ok(u, `${racine} absente de l'assemblage`);
  const vis = u.m.startsWith("screw") ? +u.o.match(/length: (\d+)/)[1] : 0, m = u.m === "bearing" && /outer: 13/.test(u.o) ? "bearing_petit" : vis ? `${u.m}_${vis}` : u.m;
  if (!modeles[m]) {
    const src = lire(`projet/${u.m}.part.txt`), fait = src.match(/made by (\w+)/)?.[1], mat = src.match(/material "([^"]+)"/)?.[1];
    modeles[m] = { fait: /^(neck_tube|ballast|antenna)$/.test(u.m) ? "scie" : fait === "print" ? mat : fait === "laser" ? "laser" : /^(screw|nut|antenna_(nut|washer))/.test(u.m) ? "vis" : "achat" };
  }
  pieces[o.nom] = { m, c: o.c0, t: o.t };
}
const guide = JSON.parse(lire("projet/build_it.tab.txt")), liste = (v) => [v ?? []].flat(), noms = Object.keys(pieces);
const developper = (v) => liste(v).flatMap((n) => { const l = pieces[n] ? [n] : noms.filter((q) => q.startsWith(`${n}[`)); assert.ok(l.length, `pièce inconnue : ${n}`); return l; });
const AXE = { "+x": [1, 0, 0], "-x": [-1, 0, 0], "+y": [0, 1, 0], "-y": [0, -1, 0], "+z": [0, 0, 1], "-z": [0, 0, -1] };
const dir = (d) => { const v = versGlb(AXE[d] ?? d), l = Math.hypot(...v); return v.map((q) => +(q / l).toFixed(3)); };
const bout = (e) => { const l = Array.isArray(e?.[0]) ? e : [e]; return l.map((q) => { const n = liste(q)[0]; return pieces[n] ? n : developper(n)[0]; }); };
const montees = new Set();
const etapes = guide.steps.map((e) => ({
  ...(e.moves && { mv: e.moves.map((m) => {
    if (!m.add) return { sur: developper(m.on)[0], ...(m.up && { haut: dir(m.up) }) };
    const p = developper(m.add); for (const n of p) { assert.ok(!montees.has(n), `${n} montée deux fois`); montees.add(n); }
    return { p, sur: developper(m.on)[0], de: dir(m.from), ...(m.slide && { gl: versGlb(m.slide).map((v) => v || 0) }), ...(m.by === "screw" && { vis: 1 }) };
  }) }),
  ...(e.show && { voir: developper(e.show) }),
  ...(e.wires && { fils: e.wires.map((w) => ({ c: w.color, de: bout(w.from), a: bout(w.to), ...(w.via && { par: w.via.map(versGlb) }) })) }),
}));
const jamais = noms.filter((n) => !montees.has(n)), socles = jamais.filter((n) => !etapes.some((e) => e.mv?.some((m) => m.sur === n)));
assert.deepEqual(socles, [], "pièces que le guide n'emploie jamais");
writeFileSync(new URL("donnees.js", sortie), `// Généré par tools/lemegeton-3d/build-fabrication.mjs : ne pas modifier à la main.\nexport const MODELES = ${JSON.stringify(modeles)};\nexport const PIECES = ${JSON.stringify(pieces)};\nexport const ETAPES = ${JSON.stringify(etapes)};\n`);
console.log(`${corps.length} pièces, ${Object.keys(modeles).length} modèles, ${etapes.length} étapes, montage.glb ${((28 + js.length + bin.length) / 1e6).toFixed(2)} Mo ; socles : ${jamais.join(", ")}`);
console.log(Object.entries(Object.groupBy(Object.entries(modeles), ([, m]) => m.fait)).map(([k, l]) => `${k}: ${l.map((x) => x[0]).join(" ")}`).join("\n"));
