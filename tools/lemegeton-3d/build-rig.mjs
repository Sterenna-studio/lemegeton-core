// Construit gallery/modeles/lemegeton-rig.glb : Lemegéton en vraie 3D, articulé (un nœud par os,
// pivot sur l'articulation), à partir des pièces du modèle CAO (une STL par pièce, en mm, chacune
// dessinée autour de son propre pivot).
// Usage : node tools/lemegeton-3d/build-rig.mjs [dossier des STL] [dossier de meshoptimizer]
// Les sources du modèle sont dans cao/ (Partdown, texte) ; on en exporte une STL par pièce (une seule
// des deux pour les paires, « _l »). Ces STL sont dans cao/stl/ (Git LFS), l'assemblage entier dans lemegeton-personnage.step.
// meshoptimizer (MIT) allège les maillages ; par défaut celui de minitel-musee, à côté du dépôt.
//
// Repères : CAO x à droite, y vers l'arrière, z en haut ; GLB x à droite, y en haut, z vers
// l'avant. Un point (x, y, z) de la CAO devient (x, z, −y).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const stl = resolve(process.argv[2] ?? join(racine, "tools", "lemegeton-3d", "cao", "stl"));
const meshopt = resolve(process.argv[3] ?? join(racine, "..", "minitel-musee", "node_modules", "meshoptimizer"));
const { MeshoptSimplifier } = await import(pathToFileURL(join(meshopt, "meshopt_simplifier.js")).href);
await MeshoptSimplifier.ready;

const ERREUR = .22; // écart maximal à la forme d'origine, en mm
const PLI = Math.cos(38 * Math.PI / 180); // au-delà, l'arête reste vive

// --- matières ---
const MATIERES = {
  bois: { c: "#b0743b", r: .62, m: 0, uv: true }, bois_sombre: { c: "#7a4d22", r: .68, m: 0, uv: true }, sombre: { c: "#4a4844", r: .7, m: 0 }, clavier: { c: "#3b3936", r: .75, m: 0 },
  touche: { c: "#8b877e", r: .55, m: 0 }, metal: { c: "#6f6c66", r: .38, m: .75 }, cadre: { c: "#7d807a", r: .35, m: .7 },
  tube: { c: "#5b5d58", r: .35, m: .8 }, gorge: { c: "#2b302d", r: .85, m: 0 }, verre: { c: "#06100f", r: .18, m: 0, uv: "ecran" },
  vert: { c: "#5fae66", r: .5, m: 0 }, touche_verte: { c: "#69d400", r: .5, m: 0 }, jaune: { c: "#ffc400", r: .5, m: 0 },
  orange: { c: "#ff8a00", r: .5, m: 0 }, rouge: { c: "#e53935", r: .4, m: 0 }, bleu: { c: "#007bff", r: .4, m: 0 },
  antenne_coeur: { c: "#ff3dff", r: .4, m: 0, lueur: true }, antenne_verre: { c: "#dff6ff", r: .06, m: 0, alpha: .3 }, clair: { c: "#d9d9d9", r: .6, m: 0 }, semelle: { c: "#3c3a37", r: .95, m: 0 },
};

// --- squelette : pivot dans le repère du parent (CAO, mm), axe (GLB), butées ---
const X = [-1, 0, 0]; // lever, plier vers l'avant
const os = [{ nom: "torse", parent: null, pivot: [0, 0, 0] },
  { nom: "cou", parent: "torse", pivot: [0, 0, 206], axe: [0, 1, 0], min: -60, max: 60 },
  { nom: "tete", parent: "cou", pivot: [0, 0, 0], axe: X, min: -20, max: 25 },
  { nom: "antenne", parent: "tete", pivot: [0, 2, 177], axe: X, min: -15, max: 15 },
  { nom: "bouton_rouge", parent: "tete", pivot: [85, -70, 38.5], glisse: [0, 0, -1], min: 0, max: 3 }];
for (const [s, k] of [["g", 1], ["d", -1]]) {
  os.push(
    { nom: `epaule_${s}`, parent: "torse", pivot: [k * 93, 0, 176], axe: X, min: -60, max: 180 },
    { nom: `bras_${s}`, parent: `epaule_${s}`, pivot: [0, 0, 0], axe: [0, 0, k], min: 6, max: 126, repos: 9 },
    { nom: `coude_${s}`, parent: `bras_${s}`, pivot: [0, 0, -43], axe: X, min: 0, max: 100 },
    ...[.25, .5, .75].map((r, i) => ({ nom: `tuyau${i + 1}_${s}`, parent: `coude_${s}`, pivot: [0, 0, 0], glisse: [0, -1, 0], min: 0, max: 110 * r })),
    { nom: `avantbras_${s}`, parent: `coude_${s}`, pivot: [0, 0, 0], glisse: [0, -1, 0], min: 0, max: 110 },
    { nom: `main_${s}`, parent: `avantbras_${s}`, pivot: [0, 0, -38], axe: [0, 1, 0], min: -90, max: 90 },
    { nom: `doigts_${s}`, parent: `main_${s}`, pivot: [0, 0, -23], axe: [0, 0, -k], min: 0, max: 70 },
    { nom: `cuisse_${s}`, parent: "torse", pivot: [k * 40, 0, 90], axe: X, min: -30, max: 45 },
    { nom: `tibia_${s}`, parent: `cuisse_${s}`, pivot: [0, 0, -35], axe: [1, 0, 0], min: 0, max: 50 },
    { nom: `pied_${s}`, parent: `tibia_${s}`, pivot: [0, 0, -21], axe: X, min: -20, max: 25 });
}

// Repère posé dans son os (la dalle du clavier est penchée, la vitre fait face à l'avant).
const pose = (o, z, x) => {
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return (p) => [0, 1, 2].map((i) => o[i] + x[i] * p[0] + y[i] * p[1] + z[i] * p[2]);
};
const CLAVIER = pose([0, -36, 150], [0, -.9312, .3644], [1, 0, 0]);
const VITRE = pose([-12, -60, 88], [0, -1, 0], [1, 0, 0]);

// Touches adressables une à une (salle 3D) : rang dans son genre et centre du dessus, dans le repère
// du clavier (CAO, mm). Même ordre que catalogues/claviers.js : 27 lettres, puis 5 de fonction.
const TOUCHES = { keys_grey: [], key_green: [], keys_yellow: [], keys_orange: [] };
for (let r = 0, l = 0, f = 0; r < 4; r += 1) for (let c = 0; c < 8; c += 1) {
  const fonction = c === 7 || (r === 0 && c === 6);
  const dans = !fonction ? "keys_grey" : c === 6 ? "key_green" : r < 2 ? "keys_yellow" : "keys_orange";
  TOUCHES[dans].push({ genre: fonction ? "fonction" : "lettres", rang: fonction ? f++ : l++, centre: [(c - 3.5) * 16.5, 23.5 - r * 15.5, 6] });
}
const surTouche = ({ centre: [x, y] }) => (p) => Math.abs(p[0] - x) < 7 && Math.abs(p[1] - y) < 6.5;

// --- pièces : STL → os, matière ; les mêmes maillages servent à gauche et à droite ---
const pieces = [
  ["torso", "torse", "bois"], ["torso_trim", "torse", "sombre"], ["name_text", "torse", "clair"], ["chin_lamps", "torse", "orange"],
  ["keyboard", "torse", "clavier", CLAVIER], ["keys_grey", "torse", "touche", CLAVIER], ["key_green", "torse", "touche_verte", CLAVIER],
  ["keys_yellow", "torse", "jaune", CLAVIER], ["keys_orange", "torse", "orange", CLAVIER], ["badge_text", "torse", "clair", CLAVIER],
  ["neck", "cou", "metal"], ["head", "tete", "bois"], ["head_trim", "tete", "sombre"], ["bezel", "tete", "cadre"], ["rim", "tete", "vert"],
  ["tube_liner", "tete", "gorge"], ["buttons_grey", "tete", "touche"], ["button_blue", "tete", "bleu"], ["dial_mark", "tete", "orange"],
  ["screen", "tete", "verre", VITRE], ["antenna", "antenne", "metal"], ["antenna_core", "antenne", "antenne_coeur"], ["antenna_tip", "antenne", "antenne_verre"], ["red_button", "bouton_rouge", "rouge"],
];
const paires = [["shoulder_l", "epaule", "metal"], ["shoulder_band_l", "epaule", "orange"], ["upper_arm_l", "bras", "bois"], ["elbow_l", "coude", "metal"],
  ["tube_1_l", "tuyau1", "tube"], ["tube_2_l", "tuyau2", "tube"], ["tube_3_l", "tuyau3", "tube"], ["forearm_l", "avantbras", "bois"], ["cuff_l", "avantbras", "sombre"],
  ["hand_l", "main", "bois"], ["fingers_l", "doigts", "bois"], ["thigh_l", "cuisse", "bois"], ["hip_barrel_l", "cuisse", "metal"], ["shin_l", "tibia", "bois"],
  ["shin_barrels_l", "tibia", "metal"], ["foot_l", "pied", "bois"], ["sole_l", "pied", "semelle"], ["toe_lamps_l", "pied", "orange"]];

// Creux du bois à assombrir (la STL n'a pas les couleurs par face) : ouïes, poignée, fentes.
const CREUX = {
  head: ([x, y, z]) => {
    const ax = Math.abs(x);
    if (y > 85 && y < 94.6 && z > 60 && z < 130) return "gorge"; // fentes de la grille arrière
    if (y > 94.4 && y < 99.8 && ax < 62.5 && z > 57.5 && z < 134.5) return "bois_sombre"; // grille arrière
    if (ax > 94 && ax < 99.7 && y > 48 && y < 84 && z > 42 && z < 134) return "gorge"; // ouïes des joues
    if (z > 155 && z < 169.6 && ax < 48.5 && y > 22 && y < 62) return "bois_sombre"; // poignée
    if (y > -48.1 && y < -46 && (ax > 97.5 || z > 167.8 || z < 2.2)) return "gorge"; // joint du cadre
    return null;
  },
};

function lire(nom) {
  const b = readFileSync(join(stl, `${nom}.stl`));
  const n = b.readUInt32LE(80), positions = [], index = [], vus = new Map();
  for (let i = 0; i < n; i += 1) for (let v = 0; v < 3; v += 1) {
    const p = [0, 1, 2].map((c) => b.readFloatLE(84 + i * 50 + 12 + v * 12 + c * 4));
    const cle = p.map((x) => Math.round(x * 1000)).join();
    if (!vus.has(cle)) { vus.set(cle, positions.length / 3); positions.push(...p); }
    index.push(vus.get(cle));
  }
  return { positions: new Float32Array(positions), index: new Uint32Array(index) };
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const point = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unite = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

/** Maillage allégé d'une pièce : { p, n, uv, index } par matière. */
function mailler(nom, matiere, repere = (p) => p, garder = null) {
  const { positions, index } = lire(nom);
  const cible = Math.max(36, Math.floor(index.length / 3 * .04)) * 3;
  const [reste] = MeshoptSimplifier.simplify(index, positions, 3, cible, ERREUR, ["ErrorAbsolute"]);
  const P = (i) => { const [x, y, z] = repere([positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]]); return [x, z, -y]; };
  const natif = (i) => [positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]];
  const tris = [], autour = new Map();
  for (let i = 0; i < reste.length; i += 3) {
    const ids = [reste[i], reste[i + 1], reste[i + 2]], pts = ids.map(P);
    const v = croix(sub(pts[1], pts[0]), sub(pts[2], pts[0])), aire = Math.hypot(...v);
    if (aire < 1e-6) continue;
    const t = { ids, pts, v, n: unite(v) };
    tris.push(t);
    for (const id of ids) (autour.get(id) ?? autour.set(id, []).get(id)).push(t);
  }
  const lots = {};
  for (const t of tris) {
    const milieu = t.ids.map(natif).reduce((a, b) => a.map((x, i) => x + b[i] / 3), [0, 0, 0]);
    if (garder && !garder(milieu)) continue;
    const m = CREUX[nom]?.(milieu) ?? matiere;
    const lot = lots[m] ??= { p: [], n: [], uv: [], index: [], vus: new Map() };
    // Bois : fil le long de la plus grande dimension de la face ; vitre : l'image entière.
    const axe = t.n.map(Math.abs).indexOf(Math.max(...t.n.map(Math.abs)));
    t.ids.forEach((id, k) => {
      let n = [0, 0, 0];
      for (const u of autour.get(id)) if (point(u.n, t.n) > PLI) n = n.map((x, i) => x + u.v[i]);
      n = unite(n);
      const p = t.pts[k];
      let uv = null;
      if (MATIERES[m].uv === "ecran") uv = [(p[0] + 12) / 143 + .5, .5 - (p[1] - 88) / 107];
      else if (MATIERES[m].uv) uv = axe === 0 ? [p[2] / 200, p[1] / 200] : axe === 1 ? [p[0] / 200, p[2] / 200] : [p[0] / 200, p[1] / 200];
      const cle = `${id}|${n.map((x) => Math.round(x * 60)).join()}|${uv ? axe : ""}`;
      if (!lot.vus.has(cle)) {
        lot.vus.set(cle, lot.p.length / 3);
        lot.p.push(...p); lot.n.push(...n); if (uv) lot.uv.push(...uv);
      }
      lot.index.push(lot.vus.get(cle));
    });
  }
  return lots;
}

// --- écriture du GLB (glTF 2.0, sans dépendance) ---
const morceaux = [], vues = [], acces = [];
let taille = 0;
function ajouter(tableau, type, composant, cible, bornes) {
  const octets = Buffer.from(tableau.buffer, tableau.byteOffset, tableau.byteLength);
  const pas = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type];
  vues.push({ buffer: 0, byteOffset: taille, byteLength: octets.length, ...(cible ? { target: cible } : {}) });
  morceaux.push(octets);
  taille += octets.length;
  if (taille % 4) { const reste = 4 - taille % 4; morceaux.push(Buffer.alloc(reste)); taille += reste; }
  const a = { bufferView: vues.length - 1, componentType: composant, count: tableau.length / pas, type };
  if (bornes) {
    a.min = Array.from({ length: pas }, (_, c) => Infinity); a.max = a.min.map(() => -Infinity);
    for (let i = 0; i < tableau.length; i += 1) { a.min[i % pas] = Math.min(a.min[i % pas], tableau[i]); a.max[i % pas] = Math.max(a.max[i % pas], tableau[i]); }
  }
  acces.push(a);
  return acces.length - 1;
}
const lineaire = (h) => { const c = parseInt(h, 16) / 255; return +(c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).toFixed(4); };
const nomsMatieres = Object.keys(MATIERES);
const materials = nomsMatieres.map((nom) => {
  const { c, r, m, alpha = 1, lueur } = MATIERES[nom], f = [1, 3, 5].map((i) => lineaire(c.slice(i, i + 2)));
  return { name: nom, pbrMetallicRoughness: { baseColorFactor: [...f, alpha], metallicFactor: m, roughnessFactor: r }, ...(alpha < 1 && { alphaMode: "BLEND" }), ...(lueur && { emissiveFactor: f }) };
});
const meshes = [], nodes = [];
let triangles = 0;
function ajouterMaillage(nom, matiere, repere, garder) {
  const primitives = Object.entries(mailler(nom, matiere, repere, garder)).map(([m, lot]) => {
    triangles += lot.index.length / 3;
    const court = lot.p.length / 3 < 65535;
    return {
      attributes: {
        POSITION: ajouter(new Float32Array(lot.p), "VEC3", 5126, 34962, true),
        NORMAL: ajouter(new Float32Array(lot.n), "VEC3", 5126, 34962),
        ...(lot.uv.length ? { TEXCOORD_0: ajouter(new Float32Array(lot.uv), "VEC2", 5126, 34962) } : {}),
      },
      indices: ajouter(court ? new Uint16Array(lot.index) : new Uint32Array(lot.index), "SCALAR", court ? 5123 : 5125, 34963),
      material: nomsMatieres.indexOf(m),
    };
  });
  meshes.push({ name: nom.replace(/_l$/, ""), primitives });
  return meshes.length - 1;
}
nodes.push({ name: "lemegeton", scale: [.001, .001, .001], children: [] }); // mm → m
const noeud = {};
const quat = (axe, deg) => { const a = deg * Math.PI / 360; return [...axe.map((x) => x * Math.sin(a)), Math.cos(a)]; };
for (const o of os) {
  const [x, y, z] = o.pivot;
  const n = { name: o.nom, translation: [x, z, -y || 0], children: [], extras: { ...(o.axe ? { axe: o.axe } : {}), ...(o.glisse ? { glisse: o.glisse } : {}), ...(o.axe || o.glisse ? { min: o.min, max: o.max, repos: o.repos ?? 0 } : {}) } };
  if (o.repos) n.rotation = quat(o.axe, o.repos);
  noeud[o.nom] = nodes.push(n) - 1;
  nodes[o.parent ? noeud[o.parent] : 0].children.push(noeud[o.nom]);
}
const accrocher = (mesh, nom, dans, extras) => { nodes[noeud[dans]].children.push(nodes.push({ name: nom, mesh, ...(extras ? { extras } : {}) }) - 1); };
for (const [nom, dans, matiere, repere] of pieces) {
  const touches = TOUCHES[nom];
  // Le reste (rangée du bas, barre d'espace, voyant) demeure d'un seul tenant.
  const reste = touches && ((p) => !touches.some((t) => surTouche(t)(p)));
  if (nom !== "keys_yellow" && nom !== "keys_orange") accrocher(ajouterMaillage(nom, matiere, repere, reste), nom, dans);
  for (const t of touches ?? []) {
    const [x, y, z] = repere(t.centre);
    accrocher(ajouterMaillage(nom, matiere, repere, surTouche(t)), `touche_${t.genre}_${t.rang}`, dans, { touche: t.genre, rang: t.rang, unite: 1, course: 1, centre: [x, z, -y].map((v) => +v.toFixed(3)), glisse_touche: [0, -.3644, -.9312] });
  }
}
for (const [nom, dans, matiere] of paires) {
  const mesh = ajouterMaillage(nom, matiere);
  for (const s of ["g", "d"]) accrocher(mesh, nom.replace(/_l$/, `_${s}`), `${dans}_${s}`);
}
for (const n of nodes) if (n.children && !n.children.length) delete n.children;

// --- deux animations d'exemple dans le fichier (la page, elle, pilote les os elle-même) ---
const animations = [];
function animer(name, temps, pistes, torse = {}) {
  const input = ajouter(new Float32Array(temps), "SCALAR", 5126, undefined, true);
  const samplers = [], channels = [];
  for (const [nom, degres] of Object.entries(pistes)) {
    const o = os.find((x) => x.nom === nom);
    const output = ajouter(new Float32Array(degres.flatMap((d) => quat(o.axe, Math.max(o.min, Math.min(o.max, d))))), "VEC4", 5126);
    channels.push({ sampler: samplers.push({ input, output, interpolation: "LINEAR" }) - 1, target: { node: noeud[nom], path: "rotation" } });
  }
  // Le torse n'a pas d'axe : ses positions (mm) et rotations (quaternions) arrivent toutes faites.
  for (const [path, valeurs] of Object.entries(torse)) {
    const output = ajouter(new Float32Array(valeurs.flat()), path === "rotation" ? "VEC4" : "VEC3", 5126);
    channels.push({ sampler: samplers.push({ input, output, interpolation: "LINEAR" }) - 1, target: { node: noeud.torse, path } });
  }
  animations.push({ name, samplers, channels });
}
const pas = Array.from({ length: 25 }, (_, i) => i / 24);
// La marche est celle de la salle 3D (gallery/salle3d/pose.js) : semelles au sol, un pied levé.
const { allure, jambes, semelles } = await import(pathToFileURL(join(racine, "gallery", "salle3d", "pose.js")).href);
const AMPLEUR = 24, phases = Array.from({ length: 49 }, (_, i) => 2 * Math.PI * i / 48);
const poses = phases.map((phase) => ({ paire: jambes({ phase, ampleur: AMPLEUR }), torse: allure(phase, AMPLEUR) }));
const cycle = (f) => phases.map(f), piste = (cote, os) => poses.map((p) => p.paire[cote][os]);
/** Quaternion d'une rotation de three.js, ordre XYZ (degrés). */
function quatXYZ({ avant, lacet, roulis }) {
  const [a, b, c] = [avant, lacet, roulis].map((v) => v * Math.PI / 360), [s1, s2, s3] = [a, b, c].map(Math.sin), [c1, c2, c3] = [a, b, c].map(Math.cos);
  return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3];
}
animer("marche", phases.map((_, i) => .9 * i / 48), {
  cuisse_d: piste(0, "hanche"), cuisse_g: piste(1, "hanche"),
  tibia_d: piste(0, "genou"), tibia_g: piste(1, "genou"),
  pied_d: piste(0, "cheville"), pied_g: piste(1, "cheville"),
  epaule_d: cycle((a) => -22 * Math.sin(a)), epaule_g: cycle((a) => 22 * Math.sin(a)),
  antenne: cycle((a) => 5 * Math.cos(2 * a)),
}, {
  translation: poses.map((p) => [0, -Math.min(...semelles(p.paire, p.torse)), 0]),
  rotation: poses.map((p) => quatXYZ(p.torse)),
});
animer("salut", pas.map((t) => t * 2.6), {
  bras_d: pas.map((t) => (t < .15 ? 9 + 113 * t / .15 : t > .8 ? 9 + 113 * (1 - t) / .2 : 122)),
  coude_d: pas.map((t) => (t < .15 || t > .8 ? 0 : 35 + 25 * Math.sin((t - .15) * 6 * Math.PI))),
  tete: pas.map((t) => 6 * Math.sin(Math.PI * t)),
});

const json = { asset: { version: "2.0", generator: "lemegeton-core tools/lemegeton-3d/build-rig.mjs" }, scene: 0, scenes: [{ name: "Lemegéton", nodes: [0] }], nodes, meshes, materials, animations, accessors: acces, bufferViews: vues, buffers: [{ byteLength: taille }] };
let texte = Buffer.from(JSON.stringify(json));
if (texte.length % 4) texte = Buffer.concat([texte, Buffer.alloc(4 - texte.length % 4, 32)]);
const bin = Buffer.concat(morceaux);
const entete = Buffer.alloc(12), c1 = Buffer.alloc(8), c2 = Buffer.alloc(8);
entete.write("glTF"); entete.writeUInt32LE(2, 4); entete.writeUInt32LE(28 + texte.length + bin.length, 8);
c1.writeUInt32LE(texte.length, 0); c1.write("JSON", 4); c2.writeUInt32LE(bin.length, 0); c2.write("BIN\0", 4);
const sortie = join(racine, "gallery", "modeles", "lemegeton-rig.glb");
writeFileSync(sortie, Buffer.concat([entete, c1, texte, c2, bin]));
console.log(`${sortie} : ${os.length} os, ${meshes.length} maillages, ${triangles} triangles (avant la reprise des paires), ${Math.round((28 + texte.length + bin.length) / 1024)} Ko`);
