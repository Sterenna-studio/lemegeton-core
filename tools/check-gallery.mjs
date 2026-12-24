import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const gallery = join(root, "gallery");
const html = await readFile(join(gallery, "index.html"), "utf8");
const carnet = await readFile(join(gallery, "carnet", "index.html"), "utf8");
const app = await readFile(join(gallery, "app.js"), "utf8");
const css = await readFile(join(gallery, "styles.css"), "utf8");
assert.match(html, /<html lang="fr">/);
assert.ok(html.includes("https://sterenna.fr/lemegeton/"));
assert.ok(html.includes('./assets/icon.webp'));
assert.match(carnet, /<dialog[^>]*id="lightbox"/);
assert.ok(carnet.includes('id="galerie"') && carnet.includes('id="rotation"') && html.includes('href="./carnet/"') && !html.includes("app.js"), "carnet/ : galerie et rotation, liées depuis l'accueil");
assert.match(css, /prefers-reduced-motion/);
assert.match(css, /max-width: 600px/);
assert.match(app, /data-filter/);
assert.match(app, /ArrowLeft/);
assert.match(app, /ArrowRight/);

const assets = [...app.matchAll(/image: "(assets\/[a-z0-9-]+\.webp)"/g)].map((match) => match[1]);
assert.equal(assets.length, 12, `Expected 12 curated images, found ${assets.length}`);
const unique = [...new Set(assets)];
assert.equal(unique.length, assets.length, "Gallery image paths must be unique");
let total = 0;
for (const relative of assets) {
  const path = join(gallery, relative);
  const bytes = await readFile(path);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", `${relative} is not WebP`);
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP", `${relative} is not WebP`);
  assert.ok(bytes.length < 650_000, `${relative} exceeds the 650 KB image budget`);
  total += bytes.length;
}
const media = await readdir(join(gallery, "assets"));
assert.deepEqual(media.sort(), [...assets.map((item) => item.slice("assets/".length)), "icon.webp", "lemegeton-v0.webp", "logo-sterenna.webp"].sort());
const icon = await readFile(join(gallery, "assets/icon.webp"));
assert.equal(icon.toString("ascii", 0, 4), "RIFF");
assert.equal(icon.toString("ascii", 8, 12), "WEBP");
for (const forbidden of [".glb", ".gltf", ".blend", ".blend1", ".zip", ".png", ".jpg"]) {
  assert.ok(!media.some((file) => file.toLowerCase().endsWith(forbidden)), `Source asset leaked: ${forbidden}`);
}
for (const local of ["./styles.css", "./lemegeton.svg"]) {
  assert.ok(html.includes(local), `${local} is not referenced from index.html`);
}
// Lemegéton animé : SVG généré par tools/build-lemegeton-svg.mjs, un visage par émotion du canon.
// Les adresses de la page sont versionnées (Cloudflare garde .js, .css et .svg plusieurs jours).
const robot = await readFile(join(gallery, "lemegeton.svg"), "utf8");
assert.match(robot, /<!-- Lemegéton animé : généré par tools\/build-lemegeton-svg\.mjs/);
assert.match(robot, /prefers-reduced-motion/);
// Toutes les pages (hors eyes/, géré par build-eyes) : chaque .js, .css et .svg local porte son empreinte.
for (const page of ["index.html", "carnet/index.html", "svg/index.html", "modeles/index.html", "espace/index.html", "espace/v2/index.html", "espace/studio/index.html", "espace/atelier/index.html", "espace/3d/index.html", "vaisseau/index.html", "reel/index.html", "reel/fabrication/index.html"]) {
  const pageHtml = await readFile(join(gallery, page), "utf8");
  const refs = [...pageHtml.matchAll(/(?:src|href|data-v1|data-v2|data-v3|data-v3-module|data-robot-volume|data-robot-model|data-svg)="(\.{1,2}\/[^"?#]+?\.(?:js|css|svg))(\?v=[0-9a-f]+)?"/g)].filter(([, url]) => !url.includes("/vendor/") && !url.includes("eyes/"));
  assert.ok(refs.length > 0, `${page} : aucune ressource locale`);
  for (const [, url, query] of refs) {
    const source = (await readFile(join(gallery, dirname(page), url), "utf8")).replace(/\r\n/g, "\n");
    const version = createHash("sha256").update(source).digest("hex").slice(0, 10);
    assert.equal(query, `?v=${version}`, `${page} : ${url} doit porter ?v=${version} : relancer node tools/build-lemegeton-svg-v3.mjs`);
  }
}
const robotCanon = JSON.parse(await readFile(join(root, "canon", "emotions.json"), "utf8"));
for (const emotion of robotCanon.emotions) {
  assert.ok(robot.includes(`data-emotion="${emotion.id}" data-label="${emotion.label.fr}"`), `lemegeton.svg n'a pas de visage pour ${emotion.id} : relancer node tools/build-lemegeton-svg.mjs`);
}
// v2 (quatre vues) et v3 (pseudo-modèle 3D) : générés, un visage par émotion, gardés à côté de la v1.
for (const [file, builder, marker] of [["lemegeton-v2.svg", "build-lemegeton-svg-v2", "lmg2-view-dos"], ["lemegeton-v3.svg", "build-lemegeton-svg-v3", "lmg3-screen"], ["lemegeton-v4.svg", "build-lemegeton-svg-v4", "lmg4-reflet"], ["lemegeton-v5.svg", "build-lemegeton-svg-v5", "lmg5-reflet"]]) {
  const version = await readFile(join(gallery, file), "utf8");
  assert.ok(version.includes(`généré par tools/${builder}.mjs`), `${file} n'est pas généré par tools/${builder}.mjs`);
  assert.ok(version.includes(marker), `${file} : ${marker} manquant`);
  assert.match(version, /prefers-reduced-motion/);
  for (const emotion of robotCanon.emotions) assert.ok(version.includes(`data-emotion="${emotion.id}" data-label="${emotion.label.fr}"`), `${file} n'a pas de visage pour ${emotion.id}`);
}
const volume = await readFile(join(gallery, "lemegeton-v3.js"), "utf8");
for (const name of ["export function render", "export function attach", "export const PRESETS"]) assert.ok(volume.includes(name), `lemegeton-v3.js : ${name} manquant`);
assert.ok((await readFile(join(gallery, "svg", "index.html"), "utf8")).includes('data-robot-volume="../lemegeton-v3.js?v='), "svg/index.html ne charge pas le module de la v3");
// v4 (écran bombé) : copie de la v3 avec la vitre en volume et le reflet ; la v3 reste en place.
const bombe = await readFile(join(gallery, "lemegeton-v4.js"), "utf8");
for (const name of ["export function render", "export function attach", "export const BOMBE", "reflet:"]) assert.ok(bombe.includes(name), `lemegeton-v4.js : ${name} manquant`);
assert.ok((await readFile(join(gallery, "svg", "index.html"), "utf8")).includes('data-robot-volume="../lemegeton-v4.js?v='), "svg/index.html ne charge pas le module de la v4");
// v4 : écran plaqué sur la vitre (texture bombée) et touches en relief.
for (const name of ["export const TOUCHE", "function touches", "export const matriceTexture", "bombe:"]) assert.ok(bombe.includes(name), `lemegeton-v4.js : ${name} manquant`);
assert.ok((await readFile(join(gallery, "lemegeton-v4.svg"), "utf8")).includes('filter="url(#lmg4-texture)"'), "lemegeton-v4.svg : texture bombée manquante");
// v5 : relief et sept parties séparables, chacune dans son groupe du SVG.
const v5 = await readFile(join(gallery, "lemegeton-v5.js"), "utf8");
for (const name of ["export const PARTIES", "function reliefVu", "function reliefsTete", "function reliefsCorps", "eclate", "dataset.robotEclate", "./moteur/rendu.js?v="]) assert.ok(v5.includes(name), `lemegeton-v5.js : ${name} manquant`);
const svg5 = await readFile(join(gallery, "lemegeton-v5.svg"), "utf8");
for (const partie of ["tete", "antenne", "corps", "bras-gauche", "bras-droit", "jambe-gauche", "jambe-droite"]) assert.ok(svg5.includes(`data-partie="${partie}"`), `lemegeton-v5.svg : partie ${partie} manquante`);
assert.ok((await readFile(join(gallery, "svg", "index.html"), "utf8")).includes('data-robot-volume="../lemegeton-v5.js?v='), "svg/index.html ne charge pas le module de la v5");
{
  const m5 = await import(pathToFileURL(join(gallery, "lemegeton-v5.js")).href);
  for (const [yaw, eclate] of [[0, 0], [32, 0], [90, 0], [180, 0], [32, 1], [180, 1]]) {
    const image = m5.render({ yaw, pitch: 12, still: true, eclate });
    assert.equal(((image.under + image.over).match(/data-partie=/g) || []).length, 7, `v5 (${yaw}°, eclate ${eclate}) : 7 parties attendues`);
    assert.equal((image.under.match(/data-attache=/g) || []).length, eclate ? 6 : 0, `v5 (${yaw}°) : attaches`);
  }
}
// svg/ en galerie : une vignette par version (cible = id de sa carte), script versionné.
{
  const page = await readFile(join(gallery, "svg", "index.html"), "utf8");
  const cibles = [...page.matchAll(/data-cible="(v\d)"/g)].map((m) => m[1]);
  assert.deepEqual(cibles, ["v1", "v2", "v3", "v4", "v5"], "svg/index.html : vignettes v1 à v5 attendues");
  for (const id of cibles) assert.ok(page.includes(`<figure class="page-card" id="${id}" data-robot`), `svg/index.html : carte ${id} manquante`);
  assert.ok(/<nav class="vignettes"[^>]*data-vignettes hidden>/.test(page) && page.includes("data-galerie") && /src="\.\/galerie\.js\?v=[0-9a-f]{10}"/.test(page), "svg/index.html : galerie incomplète");
}
// Espaces : chaque page d'espace mène aux deux autres ; le studio a ses onglets et ses zones.
for (const [page, courant] of [["espace/index.html", "./"], ["espace/v2/index.html", "../v2/"], ["espace/studio/index.html", "../studio/"], ["espace/atelier/index.html", "../atelier/"], ["espace/3d/index.html", "../3d/"], ["vaisseau/index.html", "./"]]) {
  const html = await readFile(join(gallery, page), "utf8");
  const liens = [...html.matchAll(/<a class="espaces__lien" href="([^"]+)"( aria-current="page")?/g)];
  assert.equal(liens.length, 6, `${page} : 6 espaces attendus`);
  assert.ok(/3d\/$/.test(liens[0][1]) && /espace\/3d\/"[^>]*>Espace<\/a>/.test(html), `${page} : « Espace » ouvre la salle en 3D, premier onglet`);
  assert.equal(liens.filter((l) => l[2]).map((l) => l[1]).join(), courant, `${page} : espace courant`);
}
{
  const studio = await readFile(join(gallery, "espace", "studio", "index.html"), "utf8");
  for (const zone of ["vues", "humeurs", "gestes", "ecrans", "clavier", "antenne", "antenne-reglages", "ambiance", "actions"]) assert.ok(studio.includes(`data-studio="${zone}"`), `studio : zone ${zone} manquante`);
  assert.ok(/data-robot-volume="\.\.\/studio\.js\?v=[0-9a-f]{10}"/.test(studio), "studio : module non chargé");
  assert.equal((studio.match(/role="tab"/g) || []).length, 6, "studio : 6 onglets attendus");
  const m = await readFile(join(gallery, "espace", "studio.js"), "utf8");
  for (const name of ["export async function attach", "jouerEmote", "choisirEcran", "lumiere", "../robots/v3bis.js?v="]) assert.ok(m.includes(name), `studio.js : ${name} manquant`);
}
// Salle en vraie 3D : three.js servi par le site, syntaxe des modules, GLB articulé léger.
{
  const page = await readFile(join(gallery, "espace", "3d", "index.html"), "utf8");
  const carte = JSON.parse(page.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  assert.ok(Object.values(carte).every((u) => u.startsWith("../../vendor/three/")), "espace/3d : three.js doit venir du site");
  for (const zone of ["modeles", "lieux", "gestes", "humeurs", "ecrans", "decor", "ambiance"]) assert.ok(page.includes(`data-salle="${zone}"`), `espace/3d : zone ${zone} manquante`);
  for (const f of ["three.module.min.js", "three.core.min.js", "LICENSE.txt", "controls/OrbitControls.js", "loaders/GLTFLoader.js", "geometries/RoundedBoxGeometry.js", "utils/BufferGeometryUtils.js", "utils/SkeletonUtils.js"]) assert.ok((await stat(join(gallery, "vendor", "three", f))).size > 500, `vendor/three : ${f} manquant`);
  const { execFileSync } = await import("node:child_process");
  for (const f of await readdir(join(gallery, "salle3d"))) execFileSync(process.execPath, ["--check", join(gallery, "salle3d", f)]);
  for (const f of (await readdir(join(gallery, "vaisseau"))).filter((f) => f.endsWith(".js"))) execFileSync(process.execPath, ["--check", join(gallery, "vaisseau", f)]);
  assert.ok((await stat(join(gallery, "modeles", "lemegeton-rig.glb"))).size < 900_000, "lemegeton-rig.glb : trop lourd pour la page");
}
// Vrai robot : la page, son modèle (os, animations, coque isolée) et la planche tirée du canon.
{
  const page = await readFile(join(gallery, "reel", "index.html"), "utf8"), js = await readFile(join(gallery, "reel", "reel.js"), "utf8");
  assert.ok(page.includes("Rien n’a été construit") && page.includes("quelqu’un de qualifié"), "reel/ : l’état du projet et la mise en garde doivent rester");
  const glb = await readFile(join(gallery, "modeles", "lemegeton-reel.glb"));
  assert.ok(glb.length < 1_300_000, "lemegeton-reel.glb : trop lourd pour la page");
  const g = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  const noms = g.animations.map((a) => a.name);
  for (const [, n] of page.matchAll(/data-geste="([^"]+)"/g)) assert.ok(noms.includes(n), `reel/ : geste ${n} absent du modèle`);
  assert.ok(noms.includes("eclate") && g.materials.some((m) => m.name === "coque"), "reel/ : vue éclatée ou coque manquante");
  const planche = JSON.parse(js.match(/visages:début \*\/([\s\S]*?)\/\* visages:fin/)[1]);
  const canon = JSON.parse(await readFile(join(gallery, "..", "canon", "emotions.json"), "utf8")).emotions.map((e) => e.id);
  assert.deepEqual(Object.keys(planche), canon, "reel/ : les dix visages du canon, dans l’ordre");
  const h = await readFile(join(gallery, "..", "robot-reel", "commun", "lmg_visages.h"), "utf8");
  for (const [id, v] of Object.entries(planche)) assert.ok(h.includes(`{${v.g.map((n) => "0x" + n.toString(16).padStart(5, "0")).join(", ")}}, // ${id}`), `visage ${id} : page et programme différents`);
}
// Liste blanche de .gitignore : un fichier de la galerie qu'elle écarte manquerait en ligne sans prévenir.
{
  const { execFileSync } = await import("node:child_process");
  const ecartes = execFileSync("git", ["ls-files", "-o", "-i", "--exclude-standard", "--", "gallery"], { cwd: root, encoding: "utf8" }).trim();
  assert.equal(ecartes, "", `fichiers de gallery/ ignorés par Git, à ajouter à .gitignore :\n${ecartes}`);
}
// Fabrication : 56 étapes, chaque pièce du guide présente dans le modèle et nommée en français.
{
  const dossier = join(gallery, "reel", "fabrication"), page = await readFile(join(dossier, "index.html"), "utf8");
  assert.ok(page.includes("Rien n’a été construit") && page.includes("quelqu’un de qualifié"), "fabrication : l’état du projet et la mise en garde doivent rester");
  const lire = async (f) => import(`data:text/javascript;base64,${Buffer.from(await readFile(join(dossier, f))).toString("base64")}`);
  const { ETAPES, MODELES, PIECES } = await lire("donnees.js"), { NOMS, PROCEDES, TEXTES } = await lire("etapes.js");
  const { MOTEURS } = await import(pathToFileURL(join(dossier, "sons.js")).href);
  for (const type of Object.keys(MOTEURS)) { const { size } = await stat(join(dossier, "sons", `${type}.mp3`)); assert.ok(size > 5_000 && size < 120_000, `fabrication : sons/${type}.mp3 absent, vide ou trop lourd`); }
  const glb = await readFile(join(dossier, "montage.glb")); assert.ok(glb.length < 1_300_000, "montage.glb : trop lourd pour la page");
  const g = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  assert.deepEqual(g.scenes[0].nodes.map((n) => g.nodes[n].name), Object.keys(PIECES), "montage.glb et donnees.js : pièces différentes, relancer build-fabrication.mjs");
  assert.ok(ETAPES.length === 56 && TEXTES.length === 56, "fabrication : 56 étapes et 56 textes");
  for (const [n, p] of Object.entries(PIECES)) assert.ok(NOMS[p.m] && PROCEDES[MODELES[p.m].fait], `fabrication : ${n} sans nom ou sans procédé`);
  for (const [i, e] of ETAPES.entries()) for (const n of [...(e.mv ?? []).flatMap((m) => [...(m.p ?? []), m.sur]), ...(e.voir ?? []), ...(e.fils ?? []).flatMap((f) => [...f.de, ...f.a])]) assert.ok(PIECES[n], `étape ${i + 1} : pièce ${n} inconnue`);
}
// Hublot (pièce v2) : la vue sur l'espace est dans une couche qui n'est pas réécrite à chaque image.
{
  const { hublot, style, SECOUSSES } = await import(pathToFileURL(join(gallery, "espace", "hublot.js")).href);
  const dessin = hublot({ line: "#000" });
  for (const nom of ["esp-etoiles-loin", "esp-etoiles-pres", "esp-planete-a", "esp-planete-b", "esp-filante"]) assert.ok(dessin.includes(nom), `hublot : ${nom} manquant`);
  assert.ok(style().includes("esp-secousse") && SECOUSSES.min > 10, "hublot : secousses");
  const { APESANTEUR } = await import(pathToFileURL(join(gallery, "espace", "hublot.js")).href);
  assert.ok(APESANTEUR.chance > 0 && APESANTEUR.chance < 1 && APESANTEUR.duree > 3 && style().includes("esp-secousse-longue"), "hublot : apesanteur");
  const piece = await readFile(join(gallery, "espace", "piece.js"), "utf8");
  assert.ok(piece.includes('fond.innerHTML = base') && !piece.includes("back.innerHTML = base"), "piece.js : le sol et les murs doivent rester dans leur couche (esp-fond)");
}
// Rotation de la pièce v2 : deux murs du fond par quart de tour ; piece.js se charge (syntaxe).
{
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, ["--check", join(gallery, "espace", "piece.js")]);
  const { mursVisibles } = await import(pathToFileURL(join(gallery, "espace", "piece.js")).href);
  const attendu = { 40: "fond,gauche", 130: "gauche,devant", 220: "droite,devant", 310: "fond,droite" };
  for (const [yaw, murs] of Object.entries(attendu)) {
    const vus = Object.entries(mursVisibles(Number(yaw))).filter(([, v]) => v).map(([k]) => k).join(",");
    assert.equal(vus, murs, `pièce tournée à ${yaw}° : murs ${vus}`);
  }
  const page = await readFile(join(gallery, "espace", "v2", "index.html"), "utf8");
  assert.ok(page.includes('data-espace-tourner="-1"') && page.includes('data-espace-tourner="1"'), "pièce v2 : boutons Tourner");
}
// Livre en volume : six pages, il s'ouvre, tourne ses pages et se referme pendant la lecture.
{
  const { LIVRE_18, etatLecture, piecesLivre } = await import(pathToFileURL(join(gallery, "espace", "livre-volume.js")).href);
  const { LECTURE } = await import(pathToFileURL(join(gallery, "catalogues", "emotes.js")).href);
  assert.equal(LIVRE_18.pages.length, 6, "livre : six pages de réclames");
  const etats = Array.from({ length: Math.round(LECTURE.duree * 20) + 1 }, (_, i) => etatLecture(i / 20, LECTURE.duree));
  assert.ok(etats[0].ouverture === 0 && etats.at(-1).ouverture === 0 && etats.some((e) => e.ouverture === 1), "livre : fermé, ouvert, refermé");
  assert.ok(etats.some((e) => e.feuille !== null) && Math.max(...etats.map((e) => e.double)) === 2, "livre : il tourne les pages jusqu'à la dernière double page");
  assert.equal(piecesLivre({ ouverture: 0 }).length, 1, "livre fermé : un pavé");
  const { pagesEnGrand } = await import(pathToFileURL(join(gallery, "espace", "livre-volume.js")).href);
  const vue = { double: 1, lx: 0, ly: 0, cx: 600, cy: 300, mx: 0, my: 0, largeur: 1200, hauteur: 1080 };
  assert.ok(pagesEnGrand(1.5, vue).includes("ORBIX") === false && pagesEnGrand(1.5, vue).includes("MAGNA") && pagesEnGrand(4, vue) === "", "pages volées : la double page lue, puis plus rien");
  assert.equal(piecesLivre({ ouverture: 1, double: 0, feuille: .5 }).length, 5, "livre ouvert : deux moitiés (couverture + pages) et la feuille qui tourne");
}
// Porter un objet (pièce v2) : le bouton, les quatre phases, l'objet exclu de sa place pendant le transport.
{
  const piece = await readFile(join(gallery, "espace", "piece.js"), "utf8");
  for (const morceau of ["Lemegéton le porte", "\"prendre\"", "\"porter\"", "\"poser\"", "i === transport?.i", "function lancerPorte", "function annulerPorte"]) assert.ok(piece.includes(morceau), `piece.js : porter un objet (${morceau})`);
}
// Geste « bouton » : coude plié, appui daté, rien ne traverse la tête (voir les collisions).
{
  const { EMOTES } = await import(pathToFileURL(join(gallery, "catalogues", "emotes.js")).href);
  const bouton = EMOTES.find((e) => e.id === "bouton");
  assert.ok(bouton && bouton.touche === "8" && bouton.appui?.length === 2 && bouton.cles.some((c) => c.gauche?.coude > 90), "geste bouton : touche 8, coude plié, appui");
  const { buildModel } = await import(pathToFileURL(join(gallery, "robots", "v3bis.js")).href);
  const droit = JSON.stringify(buildModel(0, true, { armPoses: [{ pitch: 40, roll: 10, stretch: .3 }, { pitch: 40, roll: 10, stretch: .3 }] }).arms);
  const zero = JSON.stringify(buildModel(0, true, { armPoses: [{ pitch: 40, roll: 10, stretch: .3, coude: 0 }, { pitch: 40, roll: 10, stretch: .3, coude: 0 }] }).arms);
  assert.equal(zero, droit, "coude à 0 : le bras d'avant, à l'identique");
}
// Roulettes : sans elles rien ne change ; sorties, elles touchent le sol et les jambes se rentrent.
{
  const { buildModel, descente } = await import(pathToFileURL(join(gallery, "robots", "v3bis.js")).href);
  const { PIEDS } = await import(pathToFileURL(join(gallery, "catalogues", "pieds.js")).href);
  assert.ok(PIEDS[0].id === "jambes" && PIEDS.every((p) => (p.roues || Boolean(p.patins) || Boolean(p.vol)) === Boolean(p.glisse)), "catalogues/pieds.js : jambes d'abord, une conduite pour ce qui roule ou vole");
  const m = { walk: 1, phase: 1, crouch: .5 };
  assert.equal(JSON.stringify(buildModel(0, true, { ...m, roues: 0, roule: 2, penche: 0 })), JSON.stringify(buildModel(0, true, m)), "roues à 0 : le robot d'avant, à l'identique");
  for (const roues of [.1, .35, .6, 1]) for (const crouch of [0, 1]) {
    const { legs } = buildModel(0, true, { roues, crouch, roule: .4 });
    const ys = legs.flat().map((part) => part.faces.flatMap((f) => f.pts.map((p) => p[1])));
    assert.ok(Math.min(...ys.flat()) > -.5 && Math.min(...ys.flat()) < 9, `roues ${roues} : roulettes au sol`);
    assert.ok(ys.every((y) => Math.max(...y) - Math.min(...y) > .1), `roues ${roues} : une pièce de jambe est écrasée`);
  }
  assert.equal(descente(1, 0), 30);
  assert.equal(descente(0, 1), 32);
  // Rétroréacteurs : à 0 rien ne change ; au sol il tient sur ses tuyères ; flammes seulement moteurs allumés.
  assert.equal(JSON.stringify(buildModel(0, true, { ...m, jets: 0, poussee: 1 })), JSON.stringify(buildModel(0, true, m)), "jets à 0 : le robot d'avant, à l'identique");
  for (const jets of [.1, .5, 1]) {
    const { legs, flammes } = buildModel(0, true, { jets });
    const bas = Math.min(...legs.flat().flatMap((part) => part.faces.flatMap((f) => f.pts.map((p) => p[1]))));
    assert.ok(Math.abs(bas) < .01 && !flammes, `jets ${jets} : tuyères au sol, moteurs coupés`);
  }
  const { legs: enVol, flammes } = buildModel(0, true, { jets: 1, jump: 46, poussee: 1, penche: 12 });
  assert.ok(Math.min(...enVol.flat().flatMap((part) => part.faces.flatMap((f) => f.pts.map((p) => p[1])))) > 30, "en vol : les pieds quittent le sol");
  assert.ok(flammes.length === 2 && flammes.every(([a, b]) => b.c[1] < a.c[1] && b.c[2] < a.c[2]), "en vol penché : la flamme pousse vers le bas et vers l'arrière");
  // Patins : à 0 rien ne change ; à toute phase de la foulée, le pied qui porte reste au sol et rien ne passe dessous.
  assert.equal(JSON.stringify(buildModel(0, true, { ...m, patins: 0, foulee: 1 })), JSON.stringify(buildModel(0, true, m)), "patins à 0 : le robot d'avant, à l'identique");
  for (const patins of [.1, .5, 1]) for (const crouch of [0, .3, 1]) for (let phase = 0; phase < 6.3; phase += .35) {
    const bas = buildModel(0, true, { patins, foulee: 1, phase, crouch, penche: 6 }).legs.map((parts) => Math.min(...parts.flatMap((part) => part.faces.flatMap((f) => f.pts.map((p) => p[1])))));
    assert.ok(Math.abs(Math.min(...bas)) < .5 && Math.max(...bas) < 13, `patins ${patins}, phase ${phase.toFixed(2)} : pieds à ${bas}`);
  }
  assert.equal(descente(0, 0, 0, 1), -19);
  for (const page of ["espace/v2/index.html"]) for (const p of PIEDS.slice(1)) assert.ok((await readFile(join(gallery, page), "utf8")).includes(`data-espace-pieds="${p.id}"`), `${page} : bouton ${p.id} manquant`);
}
// Atelier des animations : la bibliothèque couvre tous les gestes, chaque animation donne une pose.
{
  const A = await import(pathToFileURL(join(gallery, "espace", "animations.js")).href);
  const { EMOTES } = await import(pathToFileURL(join(gallery, "catalogues", "emotes.js")).href);
  for (const e of EMOTES) assert.ok(A.BIBLIOTHEQUE.some((a) => a.id === e.id), `atelier : geste ${e.id} absent de la bibliothèque`);
  for (const id of ["lecture", "pages-volees", "gene", "garde-robe", "marche", "course", "accroupi", "saut", "roulettes", "rouler", "patins", "patiner", "reacteurs", "voler"]) assert.ok(A.animation(id).id === id, `atelier : ${id} manquant`);
  for (const a of A.BIBLIOTHEQUE) {
    assert.ok(A.FAMILLES.some((f) => f.id === a.famille) && a.duree > 0, `atelier : ${a.id} sans famille ou durée`);
    for (const t of [0, a.duree / 3, a.duree]) assert.equal(typeof A.poseA(a, t), "object", `atelier : ${a.id} sans pose`);
  }
  assert.equal(A.collisions(A.animation("bouton")), 0, "atelier : le geste bouton ne doit rien traverser");
  assert.ok(A.collisions(A.animation("salut")) > 0, "atelier : le compte des collisions corrigées ne marche plus");
  const page = await readFile(join(gallery, "espace", "atelier", "index.html"), "utf8");
  for (const attr of ["data-atelier-banc", "data-atelier-biblio", 'data-poste="a"', 'data-poste="b"', "data-atelier-temps", "data-atelier-lecture", "data-atelier-vues", "data-atelier-vitesses"]) assert.ok(page.includes(attr), `atelier : ${attr} manquant`);
  assert.ok(/<script type="module" src="\.\.\/atelier\.js\?v=[0-9a-f]{10}"><\/script>/.test(page) && /data-atelier-modele href="\.\.\/\.\.\/lemegeton-v3\.svg\?v=[0-9a-f]{10}"/.test(page), "atelier : module ou modèle non versionné");
  (await import("node:child_process")).execFileSync(process.execPath, ["--check", join(gallery, "espace", "atelier.js")]);
}
// Énergie (pièce v2) : elle baisse, plus vite en courant, remonte sur le socle ; l'absence ne la vide pas.
{
  const { ENERGIE, niveauApres, vitesse, lire, jauge } = await import(pathToFileURL(join(gallery, "espace", "energie.js")).href);
  assert.ok(niveauApres(50, 10) < 50 && niveauApres(50, 10, { marche: 1, course: 1 }) < niveauApres(50, 10, { marche: 1 }), "énergie : elle baisse, plus vite en courant");
  assert.equal(niveauApres(95, 10, { socle: true }), 100, "énergie : recharge plafonnée à 100");
  assert.ok(vitesse(100) === 1 && vitesse(0) < 1, "énergie : vide, il ralentit");
  const memoire = new Map();
  const stockage = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, v) };
  stockage.setItem(ENERGIE.cle, JSON.stringify({ niveau: 80, quand: 0 }));
  assert.equal(lire(stockage, 1000 * 3600 * 1000), ENERGIE.bas, "énergie : une longue absence la laisse au seuil bas");
  assert.ok(jauge(10).includes("esp-energie-basse") && !jauge(60).includes("esp-energie-basse"), "énergie : la jauge basse clignote");
}
// Collisions : aucune emote ne fait traverser la tête par un bras, une fois dégagé (v3bis).
{
  const { EMOTES, LECTURE, GENE, PAGES_VOLEES } = await import(pathToFileURL(join(gallery, "catalogues", "emotes.js")).href);
  const { pose } = await import(pathToFileURL(join(gallery, "espace", "emotes.js")).href);
  const { brasDansTete, degager } = await import(pathToFileURL(join(gallery, "robots", "v3bis.js")).href);
  for (const e of [...EMOTES, LECTURE, GENE, PAGES_VOLEES]) for (let t = 0; t <= e.duree; t += .05) {
    const p = pose(e, t);
    p.armPoses.forEach((bras, i) => {
      const side = i ? 1 : -1;
      assert.ok(!brasDansTete(degager(bras, side, p.headYaw, p.headPitch), side, p.headYaw, p.headPitch), `emote ${e.id} à ${t.toFixed(2)} s : un bras traverse la tête`);
    });
  }
}
// Accueil : la boucle des versions (v0 à la 3D), assemblées en sept parties ; pas de « True screen » ici.
{
  const page = await readFile(join(gallery, "index.html"), "utf8"), boucle = await readFile(join(gallery, "accueil", "boucle.js"), "utf8");
  for (const [attribut, fichier] of [["data-v1", "lemegeton.svg"], ["data-v2", "lemegeton-v2.svg"], ["data-v3", "lemegeton-v3.svg"], ["data-v3-module", "lemegeton-v3.js"]]) assert.ok(new RegExp(`${attribut}="\\./${fichier.replaceAll(".", "\\.")}\\?v=[0-9a-f]{10}"`).test(page), `index.html : ${attribut} manquant`);
  assert.ok(!page.includes("data-robot-truescreen") && !page.includes("truescreen.js"), "index.html : pas de True screen dans la présentation");
  assert.ok(/<a class="button button-primary" href="\.\/espace\/3d\/">/.test(page), "index.html : présentation du projet et bouton de la salle 3D");
  assert.deepEqual([...boucle.matchAll(/(?:id: |dessin\(|modele\()"([^"]+)"/g)].map((m) => m[1]), ["v0", "v1", "v2", "v3", "3d", "robot"], "accueil : versions de la boucle");
  const { PARTIES, ecart, DUREE_ASSEMBLAGE } = await import(pathToFileURL(join(gallery, "accueil", "mouvement.js")).href);
  assert.equal(PARTIES.length, 7);
  // dessin.js range les faces de la v3 par leur ordre : 196 faces, dont le bras droit et la tête à la fin.
  const v3 = (await readFile(join(gallery, "lemegeton-v3.svg"), "utf8")).match(/<g class="lmg3-under">([\s\S]*?)<g class="lmg3-screen"/)[1];
  assert.equal([...v3.matchAll(/matrix\(0\.53 -0\.176 0 0\.978 247\.7 143\.6\)/g)].length, 1, "v3 : la tête a changé de place, revoir accueil/dessin.js");
  for (const nom of PARTIES) { const fin = ecart(nom, DUREE_ASSEMBLAGE); assert.ok(Math.abs(fin.x) + Math.abs(fin.y) + Math.abs(fin.r) < 1e-9 && fin.alpha === 1, `accueil : ${nom} ne finit pas en place`); }
}
// Atelier (espace/) : la v3 y marche ; module de la scène et module du robot, tous deux versionnés.
const espaceHtml = await readFile(join(gallery, "espace", "index.html"), "utf8");
assert.ok(espaceHtml.includes('data-robot-volume="./espace.js?v=') && espaceHtml.includes('data-robot-model="../lemegeton-v3.js?v='), "espace/index.html ne charge pas la scène et le robot");
assert.ok((await readFile(join(gallery, "espace", "espace.js"), "utf8")).includes("export async function attach"), "espace.js : attach manquant");
for (const page of ["index.html", "carnet/index.html", "svg/index.html", "modeles/index.html", "eyes/index.html"]) assert.ok((await readFile(join(gallery, page), "utf8")).includes('espace/3d/">Espace</a>'), `${page} : lien vers espace/3d/ manquant`);
for (const [page, lien] of [["index.html", "./reel/fabrication/"], ["reel/index.html", "./fabrication/"], ["reel/fabrication/index.html", "../"]]) assert.ok((await readFile(join(gallery, page), "utf8")).includes(`${page === "index.html" ? "projet-sous" : "espaces__lien"}" href="${lien}"`), `${page} : lien vers ${lien} manquant`);
// Aperçu des yeux (eyes/) : page, iframe du moteur web et bundle généré par tools/build-eyes.mjs.
const eyes = join(gallery, "eyes");
const eyesHtml = await readFile(join(eyes, "index.html"), "utf8");
const eyesCss = await readFile(join(eyes, "eyes.css"), "utf8");
const bundle = await readFile(join(eyes, "eyes.js"), "utf8");
assert.ok(eyesHtml.includes("https://sterenna.fr/lemegeton/eyes/"));
for (const local of ["./eyes.js", "./eyes.css", "./web.html"]) assert.ok(eyesHtml.includes(local), `${local} is not referenced from eyes/index.html`);
assert.match(bundle, /^\/\* Aperçu des yeux de Lemegeton : généré par tools\/build-eyes\.mjs/);
assert.match(eyesCss, /prefers-reduced-motion/);
assert.match(eyesCss, /max-width: 600px/);
const web = await readFile(join(eyes, "web.html"), "utf8");
for (const vendor of ["vendor/gsap.min.js", "vendor/web-eye-animation.js"]) {
  assert.ok(web.includes(vendor), `${vendor} is not referenced from eyes/web.html`);
  await stat(join(eyes, vendor));
}
assert.ok(html.includes("./eyes/"), "eyes/ is not linked from the gallery");
// Adresses versionnées : sans cela Cloudflare sert eyes.js (7 jours) et eyes.css (30 jours) périmés.
for (const name of ["eyes.js", "eyes.css"]) {
  const source = (await readFile(join(eyes, name), "utf8")).replace(/\r\n/g, "\n");
  const version = createHash("sha256").update(source).digest("hex").slice(0, 10);
  assert.ok(eyesHtml.includes(`./${name}?v=${version}"`), `eyes/index.html ne référence pas ${name}?v=${version} : relancer node tools/build-eyes.mjs`);
}
// Vitrine de la bouche : mêmes sources que le robot, versionnées, un écran par style, rien au chargement.
for (const url of ["../bouche-styles.js", "../bouche.js", "./bouches.js"]) {
  const source = (await readFile(join(eyes, url), "utf8")).replace(/\r\n/g, "\n");
  const version = createHash("sha256").update(source).digest("hex").slice(0, 10);
  assert.ok(eyesHtml.includes(`src="${url}?v=${version}"`), `eyes/index.html ne référence pas ${url}?v=${version} : relancer node tools/build-lemegeton-svg-v5.mjs`);
}
for (const [, style] of (await readFile(join(gallery, "bouche-styles.js"), "utf8")).matchAll(/\{ id: "(\w+)", nom:/g)) assert.ok(eyesHtml.includes(`data-bouche="${style}"`), `eyes/index.html : style de bouche ${style} manquant`);
// Le fichier assemblé embarque la table de repli du canon : elle doit être celle du canon,
// sinon eyes.js a été généré avant un changement de canon (relancer tools/build-eyes.mjs).
const canon = JSON.parse(await readFile(join(root, "canon", "emotions.json"), "utf8"));
assert.ok(bundle.includes(`decided:"${canon.fallbacks.decided}"`), "eyes.js embarque une ancienne table de repli : relancer node tools/build-eyes.mjs");
for (const [name, spec] of Object.entries(canon.fallbacks.engines)) {
  const inlined = `moods:{${Object.entries(spec.moods).map(([emotion, mood]) => `${emotion}:"${mood}"`).join(",")}}`;
  assert.ok(bundle.includes(inlined), `eyes.js : la table de repli ${name} diffère du canon : relancer node tools/build-eyes.mjs`);
}
// Lot 0 (FEUILLE_DE_ROUTE_GALERIE.md) : moteur commun, v3bis, pièce v2 et son état.
// Les versions figées ne bougent plus : la v3 et la pièce v1 gardent leur empreinte.
const fingerprint = async (file) => createHash("sha256").update((await readFile(join(gallery, file), "utf8")).replace(/\r\n/g, "\n")).digest("hex").slice(0, 10);
for (const [file, frozen] of [["lemegeton-v3.js", "b1f2418f68"], ["lemegeton-v3.svg", "fc8cc12c8b"], ["espace/espace.js", "84d0468afb"]]) {
  assert.equal(await fingerprint(file), frozen, `${file} est figé (v3 et pièce v1) : faire évoluer robots/v3bis.js ou espace/piece.js à la place`);
}
// Imports entre modules : chacun porte l'empreinte du module visé (versionModules, tools/lemegeton/common.mjs).
const modules = ["moteur/geometrie.js", "moteur/rendu.js", "robots/v3bis.js", "lemegeton-v4.js", "lemegeton-v5.js", "espace/studio.js", "espace/trajet.js", "espace/hublot.js", "espace/piece.js", "espace/controles.js", "espace/etat.js", "espace/regard.js", "espace/lumiere.js", "espace/emotes.js", "catalogues/emotes.js", "espace/ecrans.js", "catalogues/ecrans.js", "espace/claviers.js", "catalogues/claviers.js", "espace/decors.js", "catalogues/decors.js", "espace/graine.js", "espace/partage.js", "espace/tetes.js", "catalogues/tetes.js", "espace/objets.js", "catalogues/objets.js", "espace/inventaire.js", "espace/livre.js", "espace/livre-volume.js", "espace/energie.js", "espace/animations.js", "espace/atelier.js", "espace/ombres.js", "catalogues/pieds.js", "salle3d/monde.js", "salle3d/modeles3d.js", "salle3d/butees.js", "salle3d/plan.js", "salle3d/pose.js", "salle3d/robot3d.js", "salle3d/salle.js", "salle3d/pont.js", "salle3d/textures.js", "reel/fabrication/fabrication.js"];
for (const file of modules) {
  const source = await readFile(join(gallery, file), "utf8");
  for (const [, url, query] of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"'?#]+?\.js)(\?v=[0-9a-f]+)?["']/g)) {
    const target = join(dirname(file), url).replace(/\\/g, "/");
    assert.equal(query, `?v=${await fingerprint(target)}`, `${file} : import de ${url} mal versionné : relancer node tools/build-lemegeton-svg-v4.mjs`);
  }
}
for (const name of ["export function dessinerPiece", "export function poser", "export function plateau", "export function camera"]) assert.ok((await readFile(join(gallery, "moteur", "rendu.js"), "utf8")).includes(name), `moteur/rendu.js : ${name} manquant`);
const v3bis = await readFile(join(gallery, "robots", "v3bis.js"), "utf8");
for (const name of ["export function render", "export function paint", "export function attach", "export const drawPart", "../moteur/rendu.js?v="]) assert.ok(v3bis.includes(name), `robots/v3bis.js : ${name} manquant`);
assert.ok(bombe.includes("./moteur/rendu.js?v="), "lemegeton-v4.js doit s'appuyer sur le moteur commun");
const etat = await readFile(join(gallery, "espace", "etat.js"), "utf8");
for (const name of ['export const CLE = "lemegeton.espace"', "export const VERSION", "export function migrer", "export function charger", "export function sauver"]) assert.ok(etat.includes(name), `espace/etat.js : ${name} manquant`);
const piece = await readFile(join(gallery, "espace", "piece.js"), "utf8");
assert.ok(piece.includes("../robots/v3bis.js?v=") && piece.includes("./etat.js?v=") && piece.includes("export async function attach"), "espace/piece.js : robot, état ou attach manquant");
const espaceV2 = await readFile(join(gallery, "espace", "v2", "index.html"), "utf8");
assert.ok(espaceV2.includes('data-robot-volume="../piece.js?v=') && espaceV2.includes("data-espace-oublier") && espaceV2.includes("data-robot-bouche"), "espace/v2/index.html : pièce, bouton d'oubli ou bouche manquant");
assert.ok(espaceHtml.includes('href="./v2/"'), "espace/index.html : lien vers la pièce v2 manquant");
// Lot 1 : course, accroupi et saut dans la pièce v2.
for (const name of ["run = 0", "crouch = 0", "jump = 0", "export const CROUCH"]) assert.ok(v3bis.includes(name), `robots/v3bis.js : ${name} manquant`);
assert.ok(piece.includes("JUMP_HEIGHT") && piece.includes("surSaut"), "espace/piece.js : saut manquant");
assert.ok((await readFile(join(gallery, "espace", "controles.js"), "utf8")).includes("surAccroupi"), "espace/controles.js : accroupi manquant");
assert.ok(espaceV2.includes("data-espace-sauter") && espaceV2.includes("data-espace-accroupi"), "espace/v2/index.html : boutons Sauter et S'accroupir manquants");
// Lot 2 : tête articulée, cascade du regard et états du suivi.
for (const name of ["headYaw = 0", "headPitch = 0"]) assert.ok(v3bis.includes(name), `robots/v3bis.js : ${name} manquant`);
const regard = await readFile(join(gallery, "espace", "regard.js"), "utf8");
for (const name of ["export function suivre", "export function etatSuivi", "export const CURIOSITE = 20", "export const TETE"]) assert.ok(regard.includes(name), `espace/regard.js : ${name} manquant`);
assert.ok(piece.includes("./regard.js?v=") && piece.includes('svg.dataset.regard = "piece"'), "espace/piece.js : regard manquant");
assert.ok((await readFile(join(gallery, "robot.js"), "utf8")).includes('"lmg-regard"'), "robot.js : événement lmg-regard manquant");
assert.ok(espaceV2.includes("data-espace-regard"), "espace/v2/index.html : bouton Suivre du regard manquant");
// Lot 5 : lumière de la pièce, enregistrée dans l'état (version 2).
const lumiere = await readFile(join(gallery, "espace", "lumiere.js"), "utf8");
for (const name of ["export function definitions", "export function sourcesFixes", "export function sourcesRobot"]) assert.ok(lumiere.includes(name), `espace/lumiere.js : ${name} manquant`);
const etatJs = await readFile(join(gallery, "espace", "etat.js"), "utf8");
assert.ok(Number(etatJs.match(/export const VERSION = (\d+)/)?.[1]) >= 2 && etatJs.includes("1: (etat) => ({ ...etat, lumiere: true })"), "espace/etat.js : migration de la lumière (1 → 2) manquante");
assert.ok(piece.includes("./lumiere.js?v=") && piece.includes("surLumiere"), "espace/piece.js : lumière manquante");
assert.ok(espaceV2.includes("data-espace-lumiere"), "espace/v2/index.html : bouton de lumière manquant");
// Lot 8 : bras extensibles et emotes (catalogue de données + lecteur).
const { EMOTES } = await import(pathToFileURL(join(gallery, "catalogues", "emotes.js")).href);
assert.ok(EMOTES.length >= 5, "catalogues/emotes.js : au moins cinq emotes");
const canonEmotions = ["joy", "sadness", "surprise", "anger", "fear", "disgust", "confusion", "love", "sleepy", "excitement"];
for (const e of EMOTES) {
  assert.ok(canonEmotions.includes(e.visage), `emote ${e.id} : visage hors du canon`);
  assert.ok(e.cles[0].t === 0 && e.cles.at(-1).t === e.duree && Object.keys(e.cles.at(-1)).length === 1, `emote ${e.id} : doit partir du repos et y revenir à sa durée`);
}
assert.equal(new Set(EMOTES.map((e) => e.touche)).size, EMOTES.length, "catalogues/emotes.js : touches en double");
for (const name of ["armPoses = null", "export const STRETCH"]) assert.ok(v3bis.includes(name), `robots/v3bis.js : ${name} manquant`);
assert.ok(piece.includes("../catalogues/emotes.js?v=") && piece.includes("./emotes.js?v="), "espace/piece.js : emotes manquantes");
assert.ok((await readFile(join(gallery, "robot.js"), "utf8")).includes('"lmg-humeur"'), "robot.js : événement lmg-humeur manquant");
assert.ok(espaceV2.includes("data-espace-emotes"), "espace/v2/index.html : menu des emotes manquant");
// Lot 6 : types d'écran (catalogue de données + rendu), enregistrés dans l'état (version 3).
const { ECRANS, ECRAN_DEFAUT } = await import(pathToFileURL(join(gallery, "catalogues", "ecrans.js")).href);
for (const id of ["crt", "minitel-1b", "videotex", "oled", "lampe"]) assert.ok(ECRANS.some((e) => e.id === id), `catalogues/ecrans.js : type ${id} manquant`);
assert.ok(ECRANS.some((e) => e.id === ECRAN_DEFAUT), "catalogues/ecrans.js : type par défaut absent");
const { style: styleEcrans } = await import(pathToFileURL(join(gallery, "espace", "ecrans.js")).href);
assert.ok(!styleEcrans(ECRANS).includes(`[data-ecran="${ECRAN_DEFAUT}"] .lmg`), "espace/ecrans.js : le type par défaut ne doit rien changer à l'écran de la v3");
assert.ok(etatJs.includes('2: (etat) => ({ ...etat, robot: { ...etat.robot, ecran: "crt" } })'), "espace/etat.js : migration du type d'écran (2 → 3) manquante");
assert.ok(piece.includes("../catalogues/ecrans.js?v=") && piece.includes("./ecrans.js?v=") && piece.includes("surEcran"), "espace/piece.js : types d'écran manquants");
assert.ok(espaceV2.includes("data-espace-ecrans"), "espace/v2/index.html : menu des écrans manquant");
// Lot 7 : clavier actif (catalogue de données + rendu), enregistré dans l'état (version 4).
const { MODES: MODES_CLAVIER, AUTO: AUTO_CLAVIER, CLAVIER_DEFAUT } = await import(pathToFileURL(join(gallery, "catalogues", "claviers.js")).href);
for (const type of ["repos", "lettres", "rvb", "pixel", "simulation"]) assert.ok(MODES_CLAVIER.some((m) => m.type === type), `catalogues/claviers.js : mode ${type} manquant`);
assert.ok(MODES_CLAVIER.some((m) => m.id === CLAVIER_DEFAUT) && AUTO_CLAVIER.respect > 0 && AUTO_CLAVIER.choix.every((id) => MODES_CLAVIER.some((m) => m.id === id)), "catalogues/claviers.js : défaut ou mode auto incohérent");
const { touches: touchesClavier } = await import(pathToFileURL(join(gallery, "espace", "claviers.js")).href);
for (const m of MODES_CLAVIER) {
  const k = touchesClavier(m, 1, null);
  assert.ok(k === null || (k.lettres.length === 27 && k.fonction.length === 5 && k.fonction.every((f) => !f || !f.c)), `espace/claviers.js : état des touches invalide pour ${m.id}`);
}
assert.ok(v3bis.includes("keyboard(keys)") && v3bis.includes("export const TOUCHES"), "robots/v3bis.js : clavier adressable manquant");
assert.ok(etatJs.includes('3: (etat) => ({ ...etat, robot: { ...etat.robot, clavier: { mode: "repos", auto: false } } })'), "espace/etat.js : migration du clavier (3 → 4) manquante");
assert.ok(piece.includes("../catalogues/claviers.js?v=") && piece.includes("./claviers.js?v=") && espaceV2.includes("data-espace-claviers"), "espace : clavier actif manquant");
// Lot 9 : décor (catalogue + rendu) et graine (même graine = même pièce), état version 5.
const DECORS = await import(pathToFileURL(join(gallery, "catalogues", "decors.js")).href);
for (const famille of DECORS.FAMILLES) {
  assert.ok(famille.choix.length >= 3 && famille.choix[0].id === DECORS.DECOR_DEFAUT[famille.cle], `catalogues/decors.js : famille ${famille.cle} incomplète ou défaut mal placé`);
}
const GRAINE = await import(pathToFileURL(join(gallery, "espace", "graine.js")).href);
assert.equal(JSON.stringify(GRAINE.decorDeGraine(DECORS.FAMILLES, "LMG-7K3Q-9XPA")), JSON.stringify(GRAINE.decorDeGraine(DECORS.FAMILLES, GRAINE.normaliser("lmg 7k3q 9xpa"))), "espace/graine.js : une même graine ne redonne pas la même pièce");
assert.equal(JSON.stringify(GRAINE.decorDeGraine(DECORS.FAMILLES, "LMG-7K3Q-9XPA")), JSON.stringify({ sol: "chevrons", murs: "bordeaux", tapis: "videotex" }), "espace/graine.js : le tirage d'une graine a changé (les graines déjà notées ne redonneraient plus leur pièce)");
assert.ok(GRAINE.normaliser("LMG-0000-1111") === null && GRAINE.normaliser(GRAINE.nouvelleGraine()) !== null, "espace/graine.js : validation des graines");
assert.ok(etatJs.includes('4: (etat) => ({ ...etat, decor: { graine: null, sol: "lames", murs: "vert", tapis: "canon" }, decorateur: false })'), "espace/etat.js : migration du décor (4 → 5) manquante");
assert.ok(piece.includes("../catalogues/decors.js?v=") && piece.includes("./decors.js?v=") && piece.includes("./graine.js?v=") && espaceV2.includes("data-espace-decor"), "espace : décor et graine manquants");
// Lot 10 : partage (code pièce, graine, lien), pièce mise de côté.
assert.ok(piece.includes("./partage.js?v=") && piece.includes("mettreDeCote") && piece.includes("hashchange") && espaceV2.includes("data-espace-partage"), "espace : partage manquant");
// Ombres portées : leur calque passe sous les objets, le robot fournit ses pièces.
assert.ok(piece.includes("back.before(ombres)") && piece.includes("frameOut.model") && piece.includes("./ombres.js?v="), "espace : ombres portées manquantes");
// Lot 12 : garde-robe de têtes (le meuble, la levée de la tête dans la v3bis).
assert.ok(piece.includes("../catalogues/tetes.js?v=") && piece.includes("./tetes.js?v=") && piece.includes("annulerGarde") && piece.includes("headLift"), "espace : garde-robe manquante");
// Lot 11 : objets (inventaire, pose, collisions), livre « +18 ».
assert.ok(piece.includes("../catalogues/objets.js?v=") && piece.includes("./inventaire.js?v=") && piece.includes("lmg-gagner") && piece.includes("LECTURE") && espaceV2.includes("data-espace-objets"), "espace : objets manquants");
assert.ok((await readFile(join(gallery, "robots", "v3bis.js"), "utf8")).includes("headLift = null"), "v3bis : levée de la tête manquante");
// Bouche en mode test : copie de Sigil (source dite en tête), branchée par bouche.js sur svg/ et espace/.
assert.match(await readFile(join(gallery, "bouche-styles.js"), "utf8"), /^\/\/ Copie de Sigil [^]*?commit [0-9a-f]{7}/, "bouche-styles.js : source de Sigil non dite en tête");
assert.ok((await readFile(join(gallery, "bouche.js"), "utf8")).includes("window.LemegetonBouche"), "bouche.js : LemegetonBouche manquant");
for (const page of ["svg/index.html", "espace/index.html", "espace/v2/index.html", "espace/studio/index.html"]) {
  const html = await readFile(join(gallery, page), "utf8");
  assert.ok(/bouche-styles\.js\?v=[0-9a-f]+".*bouche\.js\?v=[0-9a-f]+".*robot\.js\?v=/s.test(html), `${page} : bouche-styles.js et bouche.js doivent se charger, versionnés, avant robot.js`);
  assert.ok(html.includes("data-robot-bouche"), `${page} : emplacement de la bouche manquant`);
}
// True screen, rotation, modèles 3D.
assert.match(await readFile(join(gallery, "truescreen.js"), "utf8"), /^\/\* True screen de Lemegeton : généré par tools\/build-truescreen\.mjs/);
for (let i = 1; i <= 13; i += 1) {
  const frame = await readFile(join(gallery, "rotation", `frame-${String(i).padStart(2, "0")}.webp`));
  assert.equal(frame.toString("ascii", 8, 12), "WEBP", `rotation/frame-${i} n'est pas en WebP`);
  assert.ok(frame.length < 120_000, `rotation/frame-${i} dépasse 120 Ko`);
}
const models = (await readdir(join(gallery, "modeles"))).filter((file) => file.endsWith(".glb"));
const modelsHtml = await readFile(join(gallery, "modeles", "index.html"), "utf8");
assert.ok(models.length >= 1, "aucun modèle publié dans modeles/");
for (const model of models) {
  const bytes = await readFile(join(gallery, "modeles", model));
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", `${model} n'est pas un .glb`);
  assert.ok(bytes.length < 5_000_000, `${model} dépasse 5 Mo : relancer node tools/build-models.mjs avec une simplification plus forte`);
  assert.ok(modelsHtml.includes(`src="./${model}"`), `${model} n'est pas montré par modeles/index.html`);
}
await stat(join(gallery, "modeles", "vendor", "model-viewer.min.js"));
console.log(`Gallery OK: ${assets.length} WebP assets, ${(total / 1024 / 1024).toFixed(2)} MiB, HTML/CSS/JS references and mobile/keyboard affordances present; eyes preview, animated SVG v1/v2/v3/v4, shared engine and v3bis, workshop v1/v2 with saved state, rotation and ${models.length} 3D models present.`);


