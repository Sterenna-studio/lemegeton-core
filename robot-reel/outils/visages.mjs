// Tire du SVG de la v3 les visages en pixels du canon, pour l'écran du vrai robot.
// node robot-reel/outils/visages.mjs   → robot-reel/commun/lmg_visages.h et la planche de gallery/reel/reel.js
// (relancer ensuite node tools/build-lemegeton-svg-v5.mjs, pour les empreintes de la page)
import { readFile, writeFile } from "node:fs/promises";
const racine = new URL("../../", import.meta.url);
const svg = await readFile(new URL("gallery/lemegeton-v3.svg", racine), "utf8");
const ordre = ["joy", "sadness", "surprise", "anger", "fear", "disgust", "confusion", "love", "sleepy", "excitement", "blink"];
const teintes = { love: "#ff3dff", anger: "#ff4a3d", excitement: "#ffd400", sadness: "#5aa8ff" }, noms = {}, planche = {};
const visages = Object.fromEntries([...svg.matchAll(/<g class="lmg-face [^"]*" data-emotion="([^"]+)" data-label="([^"]+)">([\s\S]*?)<\/g>/g)].map(([, id, nom, d]) => { noms[id] = nom; return [id, d]; }));
let sortie = "// Généré par robot-reel/outils/visages.mjs depuis gallery/lemegeton-v3.svg. Ne pas modifier à la main.\n#pragma once\n#include <stdint.h>\nnamespace lmg {\n// 9 rangées de 20 pixels ; le bit 19 est la colonne de gauche.\nconstexpr uint32_t VISAGES[" + ordre.length + "][9] = {\n";
for (const id of ordre) {
  const g = new Array(9).fill(0);
  for (const [, x, y, l] of visages[id].matchAll(/M(\d+) (\d+)h(\d+)v6h-\d+z/g)) {
    const c = (x - 15) / 6, r = (y - 29) / 6, n = l / 6;
    if (![c, r, n].every(Number.isInteger) || r < 0 || r > 8 || c < 0 || c + n > 20) throw new Error(`${id} : hors grille`);
    for (let k = 0; k < n; k++) g[r] |= 1 << (19 - c - k);
  }
  if (!g.some(Boolean)) throw new Error(`${id} : visage vide`);
  if (id !== "blink") planche[id] = { nom: noms[id], teinte: teintes[id] ?? "#00e5ff", g };
  sortie += `  {${g.map((v) => "0x" + v.toString(16).padStart(5, "0")).join(", ")}}, // ${id}\n`;
}
await writeFile(new URL("robot-reel/commun/lmg_visages.h", racine), sortie + "};\n} // namespace lmg\n");
const page = new URL("gallery/reel/reel.js", racine);
const js = await readFile(page, "utf8");
const neuf = js.replace(/(\/\* visages:début \*\/)[\s\S]*?(\/\* visages:fin \*\/)/, (_, a, b) => a + JSON.stringify(planche) + b);
if (!neuf.includes('"joy"')) throw new Error("repères de la planche introuvables dans reel.js");
await writeFile(page, neuf);
