// Construit gallery/modeles/lemegeton-a02.glb : LMG-A02, le personnage animé suivant.
// Usage : node tools/lemegeton-3d/build-a02.mjs
//
// Il part de LMG-A01 (gallery/modeles/lemegeton-rig.glb, construit par build-rig.mjs et laissé tel
// quel) et change :
// - les mains : paume, trois doigts à deux phalanges et un pouce opposable, un poignet qui plie ;
// - les hanches, qui s'écartent aussi sur le côté (patins) ;
// - sous chaque pied : roulettes, patin et tuyère, repliés (échelle presque nulle) dans le fichier ;
//   la page les sort (gallery/salle3d/pieds3d.js) ;
// - la référence dans le dos.
// Ces pièces sont dessinées ici, en millimètres : pas de CAO, LMG-A02 n'existe qu'à l'écran.
//
// Repère : x à droite de l'image, y en haut, z vers l'avant. k vaut 1 à gauche (x positif), −1 à droite.
import { readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const vendor = join(racine, "gallery", "vendor", "three"), url = (...p) => pathToFileURL(join(vendor, ...p)).href;
registerHooks({ resolve: (s, c, suite) => suite(s === "three" ? url("three.module.min.js") : s, c) });
const THREE = await import(url("three.module.min.js"));
const { RoundedBoxGeometry } = await import(url("geometries", "RoundedBoxGeometry.js"));

// --- lecture de LMG-A01 ---
const src = readFileSync(join(racine, "gallery", "modeles", "lemegeton-rig.glb"));
const doc = JSON.parse(src.toString("utf8", 20, 20 + src.readUInt32LE(12))), bin = src.subarray(28 + src.readUInt32LE(12));
const { nodes, meshes, materials, animations } = doc;
const PAS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, TYPES = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const lire = (i) => {
  const a = doc.accessors[i], v = doc.bufferViews[a.bufferView], T = TYPES[a.componentType], n = a.count * PAS[a.type];
  const o = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return new T(bin.buffer.slice(o, o + n * T.BYTES_PER_ELEMENT));
};

// --- écriture : on ne garde que les données encore utilisées ---
const morceaux = [], vues = [], acces = [], deja = new Map();
let taille = 0;
function ajouter(t, type, cible, bornes) {
  const octets = Buffer.from(t.buffer, t.byteOffset, t.byteLength), pas = PAS[type];
  vues.push({ buffer: 0, byteOffset: taille, byteLength: octets.length, ...(cible ? { target: cible } : {}) });
  morceaux.push(octets); taille += octets.length;
  if (taille % 4) { const r = 4 - taille % 4; morceaux.push(Buffer.alloc(r)); taille += r; }
  const a = { bufferView: vues.length - 1, componentType: t instanceof Float32Array ? 5126 : t instanceof Uint16Array ? 5123 : 5125, count: t.length / pas, type };
  if (bornes) for (const [q, f] of [["min", Math.min], ["max", Math.max]]) a[q] = Array.from({ length: pas }, (_, c) => { let m = t[c]; for (let i = c; i < t.length; i += pas) m = f(m, t[i]); return m; });
  return acces.push(a) - 1;
}
const garder = (i, cible) => { if (!deja.has(i)) deja.set(i, ajouter(lire(i), doc.accessors[i].type, cible, !!doc.accessors[i].min)); return deja.get(i); };

const matiere = (nom) => { const i = materials.findIndex((m) => m.name === nom); if (i < 0) throw new Error(`matière ${nom} absente`); return i; };
materials.push({ name: "tuyere_chaude", pbrMetallicRoughness: { baseColorFactor: [1, .25, .02, 1], metallicFactor: .4, roughnessFactor: .5 }, emissiveFactor: [.35, .06, 0] });
materials.push({ name: "tuyere_dedans", pbrMetallicRoughness: { baseColorFactor: [.02, .018, .016, 1], metallicFactor: .3, roughnessFactor: .8 }, doubleSided: true });

/** Ajoute un maillage : liste de [matière, géométrie three.js déjà placée]. */
let triangles = 0;
const faits = new Map();
/** Sommets confondus (même place, même normale) réunis : trois à six fois moins de données. */
function souder(g) {
  const p = g.attributes.position, n = g.attributes.normal, i0 = g.index?.array ?? Uint16Array.from({ length: p.count }, (_, i) => i), vus = new Map(), P = [], N = [], I = [];
  for (const i of i0) {
    const q = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)], cle = q.map((v, c) => Math.round(v * (c < 3 ? 500 : 60))).join();
    if (!vus.has(cle)) { vus.set(cle, P.length / 3); P.push(...q.slice(0, 3)); N.push(...q.slice(3)); }
    I.push(vus.get(cle));
  }
  const s = new THREE.BufferGeometry(), J = [];
  for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) J.push(I[i], I[i + 1], I[i + 2]);
  s.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); s.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); s.setIndex(J);
  return s;
}
/** commun : le même maillage sert des deux côtés, il n'est écrit qu'une fois. */
function maillage(nom, lots, commun = false) {
  const cle = commun ? nom.replace(/_[gd]$/, "") : nom;
  if (faits.has(cle)) return faits.get(cle);
  // Un seul lot par matière.
  const reunis = new Map();
  for (const [m, g] of lots) { const x = souder(g), y = reunis.get(m); if (!y) reunis.set(m, x); else {
    const n0 = y.attributes.position.count, z = new THREE.BufferGeometry();
    for (const a of ["position", "normal"]) z.setAttribute(a, new THREE.Float32BufferAttribute([...y.attributes[a].array, ...x.attributes[a].array], 3));
    z.setIndex([...y.index.array, ...Array.from(x.index.array, (i) => i + n0)]); reunis.set(m, z);
  } }
  const primitives = [...reunis].map(([m, g]) => {
    const p = g.attributes.position, n = g.attributes.normal, bois = m.startsWith("bois");
    const index = new Uint16Array(g.index.array);
    triangles += index.length / 3;
    const uv = bois && new Float32Array(p.count * 2);
    // Fil du bois : la même règle que build-rig.mjs, 200 mm par motif.
    if (bois) for (let i = 0; i < p.count; i += 1) {
      const a = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), axe = a.indexOf(Math.max(...a)), q = [p.getX(i), p.getY(i), p.getZ(i)];
      uv.set((axe === 0 ? [q[2], q[1]] : axe === 1 ? [q[0], q[2]] : [q[0], q[1]]).map((v) => v / 200), 2 * i);
    }
    return { attributes: { POSITION: ajouter(new Float32Array(p.array), "VEC3", 34962, true), NORMAL: ajouter(new Float32Array(n.array), "VEC3", 34962), ...(bois ? { TEXCOORD_0: ajouter(uv, "VEC2", 34962) } : {}) }, indices: ajouter(index, "SCALAR", 34963), material: matiere(m) };
  });
  faits.set(cle, meshes.push({ name: cle, primitives }) - 1);
  return faits.get(cle);
}
const trouve = (nom) => { const i = nodes.findIndex((n) => n.name === nom); if (i < 0) throw new Error(`nœud ${nom} absent`); return i; };
const noeud = (parent, n) => { const i = nodes.push(n) - 1; (nodes[parent].children ??= []).push(i); return i; };
const os = (parent, nom, translation, axe, min, max, plus = {}) => noeud(parent, { name: nom, translation, extras: { axe, min, max, repos: 0, ...plus } });

// --- géométries ---
const en = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z);
const boite = (l, h, p, r = 2, s = 1) => new RoundedBoxGeometry(l, h, p, s, r);
const tige = (r, l, axe = "x", n = 18) => { const g = new THREE.CylinderGeometry(r, r, l, n); return axe === "x" ? g.rotateZ(Math.PI / 2) : axe === "z" ? g.rotateX(Math.PI / 2) : g; };
/** Rond tourné autour de x : profil [distance à l'axe, x]. */
const rond = (profil, n = 28) => new THREE.LatheGeometry(profil.map(([r, x]) => new THREE.Vector2(r, x)), n).rotateZ(-Math.PI / 2);

for (const [s, k] of [["g", 1], ["d", -1]]) {
  const dedans = -k;
  // --- main ---
  const main = trouve(`main_${s}`);
  nodes[main].children = [];
  nodes[main].mesh = maillage(`rotule_${s}`, [["metal", en(new THREE.SphereGeometry(8.4, 20, 14), 0, -1)], ["orange", en(new THREE.CylinderGeometry(9.2, 9.2, 1.8, 24), 0, .4)]], true);
  const poignet = os(main, `poignet_${s}`, [0, -2, 0], [0, 0, -k], -45, 45);
  nodes[poignet].mesh = maillage(`paume_${s}`, [
    ["bois", en(boite(19, 21, 29, 3.4, 2), 0, -14.5)],
    ["semelle", en(boite(2.4, 15, 21, 1.1), dedans * 9.2, -14.5)], // coussinet, côté paume
    ["metal", en(tige(4.3, 28.6, "z"), 0, -25)],
  ]);
  [9.7, 0, -9.7].forEach((z, i) => {
    const a = os(poignet, `doigt${i + 1}_${s}`, [0, -25, z], [0, 0, -k], -12, 92), l = i === 1 ? 14 : 13;
    nodes[a].mesh = maillage(`phalange${i + 1}_${s}`, [["bois", en(boite(9.8, l, 8.2, 2.4), 0, -l / 2 - .5)], ["metal", en(tige(3.7, 8.8, "z"), 0, -l)]]);
    const b = os(a, `doigt${i + 1}b_${s}`, [0, -l, 0], [0, 0, -k], -8, 100);
    nodes[b].mesh = maillage(`bout${i + 1}_${s}`, [["bois", en(boite(8.8, 12.5, 7.8, 3), 0, -6.6)], ["semelle", en(boite(2, 7, 5.6, .9), dedans * 4, -8.2)]]);
  });
  // Pouce : il part de l'avant de la paume et tourne devant elle.
  const D = [0, -.6, .8], incl = Math.atan2(D[2], -D[1]); // direction au repos
  const pouce = os(poignet, `pouce_${s}`, [dedans * 3, -10, 12.5], [0, -k, 0], -15, 85);
  const couche = (g) => g.rotateX(-incl); // une pièce dessinée vers −y se couche selon D
  nodes[pouce].mesh = maillage(`pouce_${s}`, [["metal", new THREE.SphereGeometry(5, 16, 12)], ["bois", couche(en(boite(9.4, 12, 9, 2.6), 0, -8))], ["metal", couche(en(tige(3.7, 9.6), 0, -14))]]);
  const bout = os(pouce, `pouceb_${s}`, D.map((v) => v * 14), [1, 0, 0], -40, 75);
  nodes[bout].mesh = maillage(`pouce_bout_${s}`, [["bois", couche(en(boite(8.8, 12.5, 8.4, 3), 0, -6.4))], ["semelle", couche(en(boite(5.6, 7, 2, .9), 0, -7.8, -3.8))]]);

  // --- hanche : un écart sur le côté, avant la cuisse ---
  const cuisse = trouve(`cuisse_${s}`), torse = nodes.find((n) => n.children?.includes(cuisse));
  const hanche = nodes.push({ name: `hanche_${s}`, translation: nodes[cuisse].translation, children: [cuisse], extras: { axe: [0, 0, k], min: -12, max: 28, repos: 0 } }) - 1;
  torse.children[torse.children.indexOf(cuisse)] = hanche;
  nodes[cuisse].translation = [0, 0, 0];

  // --- sous le pied : la semelle est à −34, large de ±32, du talon −30 à la pointe 49 ---
  const pied = trouve(`pied_${s}`), REPLIE = [1e-4, 1e-4, 1e-4], S = -34;
  const accessoire = (nom, type) => noeud(pied, { name: `${nom}_${s}`, translation: [0, S, 0], scale: REPLIE, extras: { accessoire: type } });
  const essieu = (dans, nom, y, z, mesh) => noeud(dans, { name: nom, translation: [0, y, z], mesh, extras: { essieu: true } });

  const roues = accessoire("roues", "roues");
  nodes[roues].mesh = maillage(`chape_${s}`, [-14, 34].flatMap((z) => [["metal", en(boite(20, 12, 20, 3), 0, -1, z)], ["sombre", en(boite(12, 12, 10, 2), 0, -5, z)]]), true);
  const roue = maillage(`roue_${s}`, [
    ["metal", tige(3, 52, "x")],
    ...[-20, 20].flatMap((x) => [
      ["semelle", en(rond([[9, -6.5], [13, -6.5], [15, -4.4], [15, 4.4], [13, 6.5], [9, 6.5], [9, -6.5]]), x)],
      ["orange", en(rond([[0, -4.6], [9.2, -4.6], [9.2, 4.6], [0, 4.6]]), x)],
      ...[0, 1, 2].map((i) => ["sombre", en(boite(1.6, 7.4, 2.4, .5, 1).translate(0, 4.4, 0).rotateX(i * 2 * Math.PI / 3), x + Math.sign(x) * 4.6)]),
    ]),
  ], true);
  [-14, 34].forEach((z, i) => essieu(roues, `essieu_roues${i}_${s}`, -6, z, roue));

  const patin = accessoire("patin", "patin");
  nodes[patin].mesh = maillage(`platine_${s}`, [
    ["metal", en(boite(46, 5, 76, 2), 0, -2.6, 9.5)], ["orange", en(tige(5.6, 15, "y"), 0, -10, 46)],
    ...[-16, 31].map((z) => ["cadre", en(boite(16, 7, 12, 2), 0, -7.5, z)]),
  ], true);
  const petite = maillage(`galet_${s}`, [["metal", tige(2, 58)], ...[-23, 23].flatMap((x) => [["orange", en(rond([[3, -7], [6.4, -7], [7.5, -5.6], [7.5, 5.6], [6.4, 7], [3, 7]], 22), x)], ["sombre", en(boite(14.6, 2, 8, .6, 1), x)]])], true);
  [-16, 31].forEach((z, i) => essieu(patin, `essieu_patin${i}_${s}`, -11.5, z, petite));

  const tuyere = accessoire("tuyere", "tuyere");
  const cloche = (profil, n = 36) => new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), n).translate(0, 0, 9);
  nodes[tuyere].mesh = maillage(`tuyere_${s}`, [
    ["cadre", cloche([[21, -14.4], [18.6, -10], [15.4, -5], [13, 0]])],
    ["metal", cloche([[16.6, -2.6], [16.6, 1.5], [0, 1.5]])],
    ["tuyere_chaude", cloche([[19.6, -18], [21.4, -18], [21.6, -14], [20, -14]])],
    ["tuyere_dedans", cloche([[4, -3], [13, -5], [19.6, -18]])],
  ], true);
}

// --- référence dans le dos : « LMG-A01 » devient « LMG-A02 » ---
{
  const p = meshes[nodes[trouve("name_text")].mesh].primitives[0], pos = lire(p.attributes.POSITION), nor = lire(p.attributes.NORMAL), idx = lire(p.indices);
  const un = (i) => pos[3 * i] < -14.45 && pos[3 * i + 1] < 151; // le « 1 », à l'extrémité de la ligne
  const reste = [];
  for (let i = 0; i < idx.length; i += 3) if (![0, 1, 2].every((v) => un(idx[i + v]))) reste.push(idx[i], idx[i + 1], idx[i + 2]);
  if (reste.length === idx.length) throw new Error("le « 1 » de LMG-A01 est introuvable");
  // Un « 2 » du même corps : 4,3 × 5,6 mm, trait de 0,8. Vu de dos, x va vers la gauche.
  const f = new THREE.Shape(), T = .82, l = 4.1, h = 5.6, r = 1.75;
  f.moveTo(0, 0); f.lineTo(l, 0); f.lineTo(l, T); f.lineTo(1.35, T); f.lineTo(3.45, 2.75);
  f.absarc(l / 2, h - r, r + .1, -.62, Math.PI * .93, false);
  f.lineTo(l / 2 - r + T - .05, h - r + .25);
  f.absarc(l / 2, h - r, r - T + .1, Math.PI * .9, -.62, true);
  f.lineTo(0, T); f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: .6, bevelEnabled: false, curveSegments: 14 }).rotateY(Math.PI).translate(-14.9, 143.5, -52);
  const n0 = pos.length / 3, P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i += 1) reste.push(n0 + i);
  meshes[nodes[trouve("name_text")].mesh].primitives[0] = { attributes: { POSITION: ajouter(new Float32Array([...pos, ...P.array]), "VEC3", 34962, true), NORMAL: ajouter(new Float32Array([...nor, ...N.array]), "VEC3", 34962) }, indices: ajouter(new Uint16Array(reste), "SCALAR", 34963), material: p.material, neuf: true };
}

// --- une animation d'exemple de plus : ses mains ---
const quat = (axe, deg) => { const a = deg * Math.PI / 360; return [...axe.map((x) => x * Math.sin(a)), Math.cos(a)]; };
const { MAINS } = await import(pathToFileURL(join(racine, "gallery", "catalogues", "mains.js")).href);
{
  const suite = ["ouverte", "poing", "un", "deux", "trois", "pouce", "pince", "ouverte"], t = suite.flatMap((_, i) => [i * .9, i * .9 + .6]);
  const input = ajouter(new Float32Array(t), "SCALAR", undefined, true), samplers = [], channels = [];
  const piste = (nom, valeurs) => {
    const n = trouve(nom), { axe } = nodes[n].extras, output = ajouter(new Float32Array(valeurs.flatMap((d) => quat(axe, d))), "VEC4");
    channels.push({ sampler: samplers.push({ input, output, interpolation: "LINEAR", neuf: true }) - 1, target: { node: n, path: "rotation" } });
  };
  const double = (f) => suite.flatMap((m) => [f(MAINS[m]), f(MAINS[m])]);
  for (const s of ["g", "d"]) {
    for (const i of [0, 1, 2]) { piste(`doigt${i + 1}_${s}`, double((m) => m.a[i])); piste(`doigt${i + 1}b_${s}`, double((m) => m.b[i])); }
    piste(`pouce_${s}`, double((m) => m.pouce)); piste(`pouceb_${s}`, double((m) => m.pouceb));
    const tenu = t.map((x) => (x === 0 || x > 6.8 ? 0 : 1));
    piste(`epaule_${s}`, tenu.map((v) => 58 * v)); piste(`bras_${s}`, tenu.map((v) => 9 + 12 * v)); piste(`coude_${s}`, tenu.map((v) => 82 * v));
  }
  animations.push({ name: "mains", samplers, channels });
}

// Comme dans LMG-A01, un maillage est toujours au bout d'une branche : l'accueil peut alors écarter
// chaque pièce sans entraîner les suivantes.
for (const n of [...nodes]) if (n.mesh != null && n.children?.length) { n.children.push(nodes.push({ name: `${n.name}_piece`, mesh: n.mesh }) - 1); delete n.mesh; }

// --- on recopie ce qui reste de LMG-A01, puis on écrit ---
const vivants = new Set(); // nœuds encore dans l'arbre
(function suivre(i) { vivants.add(i); for (const c of nodes[i].children ?? []) suivre(c); })(doc.scenes[0].nodes[0]);
const rang = new Map([...vivants].sort((a, b) => a - b).map((v, i) => [v, i])), mailles = new Map();
const finaux = [...rang.keys()].map((i) => {
  const n = { ...nodes[i] };
  if (n.children?.length) n.children = n.children.map((c) => rang.get(c)); else delete n.children;
  if (n.mesh != null) { if (!mailles.has(n.mesh)) mailles.set(n.mesh, mailles.size); n.mesh = mailles.get(n.mesh); }
  return n;
});
const premierNeuf = JSON.parse(src.toString("utf8", 20, 20 + src.readUInt32LE(12))).meshes.length;
const ecrites = [...mailles.keys()].map((i) => ({ name: meshes[i].name, primitives: meshes[i].primitives.map(({ neuf, ...p }) => (neuf || i >= premierNeuf ? p : {
  ...p, attributes: Object.fromEntries(Object.entries(p.attributes).map(([a, v]) => [a, garder(v, 34962)])), indices: garder(p.indices, 34963),
})) }));
const anims = animations.map((a) => ({ ...a, samplers: a.samplers.map(({ neuf, ...x }) => (neuf ? x : { ...x, input: garder(x.input), output: garder(x.output) })), channels: a.channels.map((c) => ({ ...c, target: { ...c.target, node: rang.get(c.target.node) } })) }));
const json = { asset: { version: "2.0", generator: "lemegeton-core tools/lemegeton-3d/build-a02.mjs" }, scene: 0, scenes: [{ name: "LMG-A02", nodes: [rang.get(doc.scenes[0].nodes[0])] }], nodes: finaux, meshes: ecrites, materials, animations: anims, accessors: acces, bufferViews: vues, buffers: [{ byteLength: taille }] };
let texte = Buffer.from(JSON.stringify(json));
if (texte.length % 4) texte = Buffer.concat([texte, Buffer.alloc(4 - texte.length % 4, 32)]);
const corps = Buffer.concat(morceaux), entete = Buffer.alloc(12), c1 = Buffer.alloc(8), c2 = Buffer.alloc(8);
entete.write("glTF"); entete.writeUInt32LE(2, 4); entete.writeUInt32LE(28 + texte.length + corps.length, 8);
c1.writeUInt32LE(texte.length, 0); c1.write("JSON", 4); c2.writeUInt32LE(corps.length, 0); c2.write("BIN\0", 4);
writeFileSync(join(racine, "gallery", "modeles", "lemegeton-a02.glb"), Buffer.concat([entete, c1, texte, c2, corps]));
console.log(`lemegeton-a02.glb : ${finaux.filter((n) => n.extras?.axe || n.extras?.glisse).length + 1} os, ${triangles} triangles neufs, ${Math.round((28 + texte.length + corps.length) / 1024)} Ko`);
