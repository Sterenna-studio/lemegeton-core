// Éléments communs aux SVG de Lemegéton (tools/build-lemegeton-svg.mjs pour la v1,
// tools/build-lemegeton-svg-v2.mjs pour la v2) : palette de la fiche technique, yeux en
// grilles de pixels, cycle d'humeurs en CSS, adresses versionnées des pages.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
export const gallery = join(root, "gallery");
export const canon = JSON.parse(readFileSync(join(root, "canon", "emotions.json"), "utf8"));

// Palette de la fiche technique (01_REFERENCES/TECHNICAL_SHEETS, concept 04).
export const C = {
  wood: "#8c5a28", woodLight: "#b5773a", woodDark: "#5a3b1f", line: "#2a190b",
  metalLight: "#d9d9d9", metal: "#4a4a4a", black: "#111111",
  cyan: "#00e5ff", green: "#00c853", magenta: "#ff3dff", blue: "#007bff", red: "#e53935",
  keyGreen: "#69d400", keyYellow: "#ffc400", keyOrange: "#ff8a00",
};

// Œil gauche (côté extérieur = gauche). Une ligne vide au milieu d'un œil serait un trou :
// les seules ouvertures voulues sont le centre de « surprise » (pupille) et le creux du « ^ ».
export const SHAPES = {
  open: [
    "..#####..",
    ".#######.",
    "#########",
    "#########",
    "#########",
    "#########",
    "#########",
    ".#######.",
    "..#####..",
  ],
  blink: [
    ".........", ".........", ".........", ".........",
    "#########",
    ".#######.",
    ".........", ".........", ".........",
  ],
  joy: [ // « ^ » épais, creux voulu sous l'arc
    ".........", ".........",
    "...###...",
    ".#######.",
    "###...###",
    "##.....##",
    "#.......#",
    ".........", ".........",
  ],
  sadness: [ // paupière qui tombe vers l'extérieur
    ".........", ".........",
    "......###",
    "....#####",
    "..#######",
    "#########",
    "#########",
    ".#######.",
    "..#####..",
  ],
  anger: [ // paupière qui tombe vers le centre
    ".........", ".........",
    "###......",
    "#####....",
    "#######..",
    "#########",
    "#########",
    ".#######.",
    "..#####..",
  ],
  surprise: [ // anneau : le centre vide est la pupille
    "..#####..",
    ".#######.",
    "###...###",
    "##.....##",
    "##.....##",
    "##.....##",
    "###...###",
    ".#######.",
    "..#####..",
  ],
  fear: [ // petits yeux serrés (tremblent)
    ".........", ".........",
    "...###...",
    "..#####..",
    "..#####..",
    "..#####..",
    "...###...",
    ".........", ".........",
  ],
  disgust: [ // mi-clos, paupière plate
    ".........", ".........", ".........", ".........",
    "#########",
    "#########",
    ".#######.",
    "..#####..",
    ".........",
  ],
  love: [ // cœur, symétrique en lui-même
    ".##...##.",
    "####.####",
    "#########",
    "#########",
    ".#######.",
    "..#####..",
    "...###...",
    "....#....",
    ".........",
  ],
  sleepy: [ // paupière basse, arc vers le bas
    ".........", ".........", ".........", ".........", ".........",
    "#.......#",
    "##.....##",
    ".#######.",
    "..#####..",
  ],
  excitement: [ // étoile
    "....#....",
    "...###...",
    "...###...",
    "#########",
    ".#######.",
    "..#####..",
    ".###.###.",
    ".##...##.",
    ".#.....#.",
  ],
};

// Chaque visage : forme de l'œil gauche, forme du droit (miroir de la même forme,
// sauf asymétrie dite), couleur. confusion est l'unique asymétrie voulue.
export const FACES = {
  joy: { left: "joy" },
  sadness: { left: "sadness" },
  surprise: { left: "surprise" },
  anger: { left: "anger" },
  fear: { left: "fear" },
  disgust: { left: "disgust" },
  confusion: { left: "open", right: "disgust" }, // asymétrie voulue : un œil ouvert, l'autre plissé
  love: { left: "love", color: C.magenta },
  sleepy: { left: "sleepy" },
  excitement: { left: "excitement", color: C.keyYellow },
  blink: { left: "blink" },
};

for (const [name, rows] of Object.entries(SHAPES)) {
  if (rows.length !== 9 || rows.some((row) => row.length !== 9 || /[^.#]/.test(row))) throw new Error(`forme ${name} : 9 lignes de 9 cases attendues`);
  const painted = rows.map((row, index) => (row.includes("#") ? index : -1)).filter((index) => index >= 0);
  for (let row = painted[0]; row <= painted.at(-1); row += 1) {
    if (!rows[row].includes("#")) throw new Error(`forme ${name} : ligne ${row} vide au milieu de l'œil`);
  }
}
export const emotionIds = canon.emotions.map((emotion) => emotion.id);
for (const id of emotionIds) if (!FACES[id]) throw new Error(`émotion du canon sans visage : ${id}`);


export const faceIds = [...emotionIds, "blink"];
export const mirror = (rows) => rows.map((row) => [...row].reverse().join(""));

/** Chemin d'un œil : une suite de carrés de `px` unités, fusionnés par ligne. */
export function eyePath(rows, x0, y0, px) {
  let d = "";
  rows.forEach((row, r) => {
    for (const match of row.matchAll(/#+/g)) d += `M${x0 + match.index * px} ${y0 + r * px}h${match[0].length * px}v${px}h-${match[0].length * px}z`;
  });
  return d;
}

/** Visage d'une émotion : œil gauche à leftX, droit en miroir à rightX (même hauteur y). */
export function faceMarkup(id, { leftX, rightX, y, px }) {
  const face = FACES[id];
  const left = SHAPES[face.left];
  const right = mirror(SHAPES[face.right ?? face.left]);
  const label = canon.emotions.find((emotion) => emotion.id === id)?.label.fr ?? "Clignement";
  return `<g class="lmg-face lmg-face-${id}" data-emotion="${id}" data-label="${label}"><path d="${eyePath(left, leftX, y, px)}${eyePath(right, rightX, y, px)}"/></g>`;
}

/** Règles de couleur des visages qui ne sont pas cyan (cœurs, étoiles). */
export const faceColors = () => Object.entries(FACES).filter(([, face]) => face.color).map(([id, face]) => `.lmg-face-${id} path{fill:${face.color}}`).join("");

/**
 * Adresses versionnées (?v=<empreinte>) de toutes les pages de la galerie : Cloudflare garde
 * .js, .css et .svg plusieurs jours. L'empreinte ignore les fins de ligne (Windows / Linux).
 * Les pages de eyes/ sont gérées par tools/build-eyes.mjs.
 */
export const assetVersion = (file) => createHash("sha256").update(readFileSync(file, "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 10);
export const VERSIONED = /\.(?:js|css|svg)$/;
export function galleryPages(dir = gallery) {
  const pages = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) { if (!["eyes", "vendor"].includes(name)) pages.push(...galleryPages(path)); }
    else if (name === "index.html") pages.push(path);
  }
  return pages;
}
/** Import relatif dans un module de la galerie : from "./x.js", import "./x.js", import("./x.js"). */
export const MODULE_IMPORT = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}\/[^"'?#]+?\.js)(?:\?v=[0-9a-f]+)?\2/g;
function galleryModules(dir = gallery) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) { if (!["eyes", "vendor"].includes(name)) files.push(...galleryModules(path)); }
    else if (name.endsWith(".js")) files.push(path);
  }
  return files;
}
/**
 * Versionne les imports entre modules (Cloudflare garde les .js plusieurs jours) : chaque
 * import relatif porte l'empreinte du module visé, calculée une fois ses propres imports
 * versionnés. Un changement dans moteur/ change donc aussi l'empreinte des robots qui l'importent.
 */
export function versionModules() {
  const done = new Set();
  const visit = (file, stack = []) => {
    if (done.has(file)) return;
    if (stack.includes(file)) throw new Error(`Imports en boucle : ${[...stack, file].map(relativeToGallery).join(" → ")}`);
    const source = readFileSync(file, "utf8");
    const out = source.replace(MODULE_IMPORT, (whole, lead, quote, url) => {
      const target = join(dirname(file), url);
      visit(target, [...stack, file]);
      return `${lead}${quote}${url}?v=${assetVersion(target)}${quote}`;
    });
    if (out !== source) writeFileSync(file, out);
    done.add(file);
  };
  for (const file of galleryModules()) visit(file);
}
export function versionPages() {
  versionModules();
  // eyes/index.html aussi : ses scripts et sa feuille de style (eyes.js reste généré par build-eyes.mjs).
  for (const page of [...galleryPages(), join(gallery, "eyes", "index.html")]) {
    let html = readFileSync(page, "utf8");
    html = html.replace(/(src|href|data-robot-next|data-robot-then|data-robot-then-volume|data-robot-volume|data-robot-model|data-svg)="(\.{1,2}\/[^"?#]+?\.(?:js|css|svg))(?:\?v=[0-9a-f]+)?"/g, (whole, attr, url) => {
      if (url.includes("/vendor/") || url.includes("eyes/")) return whole;
      const file = join(dirname(page), url);
      return `${attr}="${url}?v=${assetVersion(file)}"`;
    });
    writeFileSync(page, html);
  }
}
export const relativeToGallery = (file) => relative(gallery, file).replace(/\\/g, "/");
