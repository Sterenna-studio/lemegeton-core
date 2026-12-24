// Lemegéton v3bis : la v3, posée sur le moteur commun (gallery/moteur/).
// Lot 0 de FEUILLE_DE_ROUTE_GALERIE.md : au départ, la même image que la v3 au caractère près ;
// les lots suivants la feront évoluer (tête articulée, bras, saut, emotes…), alors que
// gallery/lemegeton-v3.js reste figée. Elle se dessine dans le SVG de la v3
// (gallery/lemegeton-v3.svg : calques .lmg3-under, .lmg3-over, .lmg3-screen et ses définitions).
//
// Le robot est décrit en volumes simples (prismes et boules) d'après la fiche technique
// « concept 04 V2 » et le vrai Minitel 1 : voir l'en-tête de gallery/lemegeton-v3.js.
// Mêmes exports que la v3 (render, paint, attach, camera, drawPart, box, prism, frame, K…),
// pour qu'une pièce puisse prendre l'une ou l'autre.

import { DEG, add, ball, box, cross, f1, frame, prism, rotX, rotY, rotZ, shift, sub, transform, unit } from "../moteur/geometrie.js?v=d755555dd4";
import { arc, camera as cameraMoteur, dessinerPiece, groupDepth, plateau, poser } from "../moteur/rendu.js?v=fb14ff9fd7";

export { box, prism, frame };
export const VIEW = { width: 400, height: 520, cx: 200, cy: 488 };
export const STILL = { yaw: 32, pitch: 12 };
/** Écran dans son propre repère (4:3, comme la v2) ; les yeux y sont dessinés. */
export const SCREEN = { w: 150, h: 112 };
export const PRESETS = [
  { id: "face", yaw: 0, label: "Face" },
  { id: "trois-quarts", yaw: 35, label: "Trois-quarts" },
  { id: "profil", yaw: 90, label: "Profil" },
  { id: "trois-quarts-dos", yaw: 145, label: "Trois-quarts dos" },
  { id: "dos", yaw: 180, label: "Dos" },
];

export const K = {
  wood: "#b0743b", dark: "#3b3936", black: "#141414", line: "#2a190b", metal: "#4c4e4a",
  key: "#2f2e2c", keyTop: "#45433f", green: "#69d400", yellow: "#ffc400", orange: "#ff8a00",
  blue: "#007bff", red: "#e53935", magenta: "#ff3dff", rim: "#5fae66", plate: "#d9d9d9",
};
const STYLE = { prefixe: "lmg3", trait: K.line, magenta: K.magenta };

export const camera = (yawDeg, pitchDeg, view = VIEW) => cameraMoteur(yawDeg, pitchDeg, view);
/** Antenne au repos, si le mouvement n'en dit rien : allumée en magenta (salle3d/antenne.js, etatAntenne). */
export const ANTENNE = { c: K.magenta, k: .6 };
/** Boule de l'antenne : du verre clair, un cœur qui s'éclaire (lueur : { c, k }) et deux reflets. */
function verre({ c: centre, r: rayon, lueur: { c, k } }, cam) {
  const [x, y] = cam.proj(centre), r = rayon * cam.s;
  const rond = (rr, plus) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" ${plus}/>`;
  return rond(r, `fill="#dff3fb" fill-opacity=".3"`)
    + (k > .01 ? rond(r, `fill="${c}" fill-opacity="${(.15 + .45 * k).toFixed(2)}"`) : "")
    + rond(r * .42, `fill="#d9d9d9" stroke="${K.line}" stroke-opacity=".35" stroke-width=".8"`)
    + (k > .01 ? rond(r * .42, `fill="${c}" fill-opacity="${Math.min(1, .3 + k).toFixed(2)}"`) + rond(r * .24, `fill="#fff" fill-opacity="${(.85 * k).toFixed(2)}"`) : "")
    + rond(r, `fill="none" stroke="${K.line}" stroke-width="1.6"`)
    + `<ellipse cx="${f1(x - r * .38)}" cy="${f1(y - r * .45)}" rx="${f1(r * .3)}" ry="${f1(r * .17)}" transform="rotate(-38 ${f1(x - r * .38)} ${f1(y - r * .45)})" fill="#fff" fill-opacity=".8"/>`
    + rond(r * .76, `fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1" stroke-dasharray="${f1(r * .9)} ${f1(r * 9)}" stroke-dashoffset="${f1(-r * .3)}"`);
}
/** Halo de la boule allumée ; à part, pour qu'il garde son éclat dans une pièce éteinte. */
function haloAntenne({ c: centre, r: rayon, lueur: { c, k } }, cam) {
  if (k <= .01) return "";
  const [x, y] = cam.proj(centre), id = `lmg3-halo-${c.replace(/[^a-z0-9]/gi, "")}`;
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset=".35" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rayon * cam.s * (1.6 + 2.2 * k))}" fill="url(#${id})" opacity="${(.25 + .75 * k).toFixed(2)}"/>`;
}
export const drawPart = (part, cam) => (part.extra === "verre" ? verre(part, cam) : dessinerPiece(part, cam, STYLE));

// --- décors (dessinés à plat, en unités du modèle) ---
const screws = (points) => `<g fill="${K.line}">${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join("")}</g>`;

// Face avant de la tête (200 × 170) : cadre métal, bordure verte, boutons latéraux.
const headFront = `
<rect x="5" y="17" width="166" height="130" rx="17" fill="${K.metal}" stroke="${K.line}" stroke-width="2"/>
<rect x="10" y="22" width="156" height="120" rx="13" fill="#151816" stroke="${K.rim}" stroke-width="2.4"/>
<g stroke="${K.line}" stroke-width="1.5">${[0, 1, 2, 3].map((i) => `<rect x="177" y="${30 + i * 19}" width="16" height="13" rx="3" fill="${K.keyTop}"/>`).join("")}
<rect x="177" y="106" width="16" height="13" rx="3" fill="${K.blue}"/><rect class="lmg3-bouton" x="177" y="125" width="16" height="13" rx="3" fill="${K.red}"/></g>
<circle class="lmg3-led" cx="185" cy="131.5" r="2.6" fill="#ffb3b0"/>
${screws([[10, 9], [190, 9], [10, 161], [190, 161]])}`;
// Flancs de la tête (u vers l'arrière) : ouïes d'aération du Minitel, molette à droite.
const vents = `<g fill="#000" fill-opacity=".5">${Array.from({ length: 10 }, (_, i) => `<rect x="120" y="${40 + i * 9}" width="30" height="4.5" rx="2.2"/>`).join("")}</g>`;
const headSideRight = `${vents}<circle cx="44" cy="92" r="13" fill="${K.dark}" stroke="${K.line}" stroke-width="2"/><circle cx="44" cy="92" r="5" fill="${K.black}"/>${screws([[10, 10], [10, 160]])}`;
const headSideLeft = `${vents}${screws([[10, 10], [10, 160]])}`;
// Dessus (200 × 144, v vers l'avant) : poignée creusée du Minitel, à l'arrière.
const headTop = `<rect x="52" y="12" width="96" height="40" rx="10" fill="#7a4d22" stroke="${K.line}" stroke-width="1.6"/><rect x="58" y="16" width="84" height="12" rx="6" fill="#000" fill-opacity=".28"/>`;
// Dos de la tête (200 × 100) : grille horizontale de la fiche.
const headBack = `<rect x="38" y="8" width="124" height="80" rx="10" fill="#7a4d22" fill-opacity=".7" stroke="${K.line}" stroke-width="1.6"/>
<g fill="${K.black}">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="48" y="${16 + i * 11.5}" width="104" height="6" rx="3"/>`).join("")}</g>${screws([[10, 8], [190, 8], [10, 92], [190, 92]])}`;

// Clavier incliné (160 × 98.8) : 4 rangées de 8 touches, touches de fonction à droite.
/** Nombre de touches de lettres et de touches de fonction du clavier (lot 7). */
export const TOUCHES = { lettres: 27, fonction: 5 };
/**
 * clavier (lot 7, clavier actif) : { lettres: [27 × état], fonction: [5 × état] }, les touches
 * de lettres de gauche à droite et de haut en bas, puis les touches de fonction dans le même ordre
 * (vert, jaune, jaune, orange, orange). Un état : { c (couleur allumée), l (lettre projetée),
 * lc (couleur de la lettre), p (enfoncée) }, ou null (touche d'origine). Absent : la v3.
 * La rangée du bas et la barre d'espace ne changent jamais : la barre d'espace reste une barre
 * d'espace.
 */
function keyboard(clavier = null) {
  const fn = [[0, 0, 0, 0, 0, 0, K.green, K.yellow], [0, 0, 0, 0, 0, 0, 0, K.yellow], [0, 0, 0, 0, 0, 0, 0, K.orange], [0, 0, 0, 0, 0, 0, 0, K.orange]];
  const key = (x, y, w, color) => `<rect x="${x}" y="${y + 2}" width="${w}" height="11" rx="2.5" fill="${K.black}"/><rect x="${x}" y="${y}" width="${w}" height="11" rx="2.5" fill="${color || K.keyTop}" stroke="${K.black}" stroke-width=".8"/>`;
  let keys = "";
  let lit = "";
  let letters = "";
  let li = 0;
  let fi = 0;
  fn.forEach((row, r) => row.forEach((color, c) => {
    const x = 16 + c * 16.5, y = 22 + r * 15.5;
    const state = clavier ? (color ? clavier.fonction?.[fi++] : clavier.lettres?.[li++]) : null;
    if (!state) { keys += key(x, y, 13, color); return; }
    // Touche enfoncée : le dessus descend sur son ombre.
    const top = state.p ? y + 1.6 : y;
    keys += `<rect x="${x}" y="${y + 2}" width="13" height="11" rx="2.5" fill="${K.black}"/><rect x="${x}" y="${top}" width="13" height="11" rx="2.5" fill="${state.c || color || K.keyTop}" stroke="${K.black}" stroke-width=".8"/>`;
    if (state.c) lit += `<rect x="${x}" y="${top}" width="13" height="11" rx="2.5" fill="${state.c}"/>`;
    if (state.l) letters += `<text x="${x + 6.5}" y="${(top + 8.4).toFixed(1)}" font-family="Courier New, monospace" font-size="8" font-weight="700" fill="${state.lc || "#00e5ff"}" text-anchor="middle">${state.l}</text>`;
  }));
  keys += key(16, 85, 13) + key(32.5, 85, 62) + key(98, 85, 13) + key(114.5, 85, 13) + key(131, 85, 13);
  if (lit) keys += `<g filter="url(#lmg3-glow)" opacity=".85">${lit}</g>`;
  if (letters) keys += `<g filter="url(#lmg3-glow)">${letters}</g>`;
  return `<rect x="10" y="5" width="48" height="11" rx="2" fill="${K.black}" stroke="#6b6863" stroke-width="1"/>
<text x="34" y="13.4" font-family="Verdana, sans-serif" font-size="7" font-weight="700" fill="${K.plate}" text-anchor="middle" letter-spacing=".8">MINITEL</text>
<rect x="118" y="6" width="30" height="8" rx="2" fill="${K.dark}"/><circle class="lmg3-led" cx="143" cy="10" r="2" fill="${K.green}"/>
${keys}<rect class="lmg3-key-flash" x="115.5" y="22" width="13" height="11" rx="2.5" fill="#d8ff9a"/>`;
}
const bodyStrip = `<rect x="30" y="5" width="100" height="7" rx="3.5" fill="${K.black}" fill-opacity=".55"/><g fill="${K.orange}"><rect x="10" y="6" width="8" height="5" rx="1"/><rect x="142" y="6" width="8" height="5" rx="1"/></g>`;
// Dos du corps (160 × 100) : plaque de la fiche et prises du Minitel.
const bodyBack = `<rect x="36" y="12" width="88" height="32" rx="3" fill="${K.black}" stroke="#6b6863" stroke-width="1.5"/>
<text x="80" y="26" font-family="Verdana, sans-serif" font-size="9.5" fill="${K.plate}" text-anchor="middle" letter-spacing=".6">LEMEGETON</text>
<text x="80" y="38" font-family="Verdana, sans-serif" font-size="7" fill="${K.plate}" text-anchor="middle" letter-spacing=".6">LMG-C03</text>
<rect x="40" y="56" width="80" height="18" rx="3" fill="${K.dark}" stroke="${K.line}" stroke-width="1.5"/>
<g fill="${K.black}"><circle cx="54" cy="65" r="4.5"/><circle cx="69" cy="65" r="3"/><rect x="82" y="61" width="30" height="8" rx="2"/></g>
${screws([[9, 9], [151, 9], [9, 91], [151, 91]])}`;
const soleFront = `<g fill="${K.orange}"><rect x="8" y="1.5" width="8" height="4.5" rx="1"/><rect x="48" y="1.5" width="8" height="4.5" rx="1"/></g>`;

// --- le robot ---
function leg(cx) {
  return [
    box(cx - 32, cx + 32, 0, 8, -30, 48, K.dark, { e0: frame([cx - 32, 8, 48], [1, 0, 0], [0, -1, 0], soleFront) }),
    prism([[-28, 8], [46, 8], [46, 16], [28, 32], [-24, 32], [-28, 28]], cx - 30, cx + 30, K.wood),
    box(cx - 19, cx + 19, 31, 38, -17, 17, K.dark),
    box(cx - 17, cx + 17, 37, 75, -15, 15, K.wood),
    box(cx - 21, cx + 21, 74, 94, -18, 18, K.dark),
  ];
}
/** Roulettes : rayon, hauteur dont elles soulèvent le pied, course des jambes qui se rétractent. */
const ROUE = { rayon: 15, sortie: 21, course: 53 };
// Deux temps : les roulettes sortent sous la semelle, puis les jambes se rétractent.
const tempsRoues = (roues) => ({ sorties: Math.min(1, roues / .35), rentrees: Math.max(0, (roues - .35) / .65) });
/** Deux roulettes sous un pied (avant et arrière) ; le moyeu à trois branches, sur les côtés, tourne. */
function roulettes(cx, sorties, angle) {
  const y = ROUE.rayon + 8 * (1 - sorties);
  const moyeu = `<g transform="rotate(${f1(-angle / DEG)})"><circle r="8.5" fill="${K.orange}"/><path d="M0 0V-8M0 0L7 4M0 0L-7 4" stroke="${K.dark}" stroke-width="3"/><circle r="2.5" fill="${K.dark}"/></g>`;
  return [-14, 34].map((z) => {
    const profil = Array.from({ length: 12 }, (_, i) => [z + ROUE.rayon * Math.sin(i * Math.PI / 6), y + ROUE.rayon * Math.cos(i * Math.PI / 6)]);
    const cote = (x) => frame([x, y, z], [0, 0, -1], [0, -1, 0], moyeu);
    return prism(profil, cx - 27, cx + 27, K.dark, { x0: cote(cx - 27), x1: cote(cx + 27) });
  });
}
/** Patins à roulettes : hauteur sous la semelle, rayon des roues (la moitié d'une roulette). */
const PATIN = { haut: 19, rayon: 7.5 };
/**
 * Un patin sous un pied : quatre roues sur deux essieux, un frein à l'avant et une platine.
 * Les roues et le frein portent roule : render les trie par profondeur, la platine vient après.
 */
function patin(cx, sorties, angle) {
  const dy = PATIN.haut * (1 - sorties);
  const y = PATIN.rayon - PATIN.haut + dy;
  const moyeu = `<g transform="rotate(${f1(-angle / DEG)})"><circle r="4.4" fill="${K.metal}"/><path d="M0 0V-4M0 0L3.5 2M0 0L-3.5 2" stroke="${K.dark}" stroke-width="1.6"/></g>`;
  const roues = [-16, 31].flatMap((z) => [-1, 1].map((side) => {
    const profil = Array.from({ length: 10 }, (_, i) => [z + PATIN.rayon * Math.sin(i * Math.PI / 5), y + PATIN.rayon * Math.cos(i * Math.PI / 5)]);
    const [x0, x1] = side < 0 ? [cx - 31, cx - 17] : [cx + 17, cx + 31];
    const cote = (x) => frame([x, y, z], [0, 0, -1], [0, -1, 0], moyeu);
    return { ...prism(profil, x0, x1, K.orange, { x0: cote(x0), x1: cote(x1) }), roule: true };
  }));
  const frein = { ...box(cx - 8, cx + 8, dy - 14, dy - 5, 41, 51, K.orange), roule: true };
  return [...roues, frein, box(cx - 23, cx + 23, dy - 6, dy + 1, -27, 47, K.metal)];
}
/** Foulée : écart et recul du pied qui pousse, ouverture de sa pointe (degrés), hauteur au retour. */
const FOULEE = { ecart: 30, recul: 34, ouverture: 20, retour: 12, appui: 9, roulis: 5 };
/** Rétroréacteurs : hauteur de la tuyère sous la semelle, rayons en haut et en bas, longueur de flamme. */
const TUYERE = { haut: 18, r0: 13, r1: 21, z: 9, flamme: 105 };
/** Une tuyère sous un pied : une cloche à huit pans, et son anneau chaud en bas. */
function tuyere(cx, sorties) {
  const bas = -TUYERE.haut * sorties;
  const cloche = (y0, y1, r0, r1, fill) => {
    const rond = (r, y) => Array.from({ length: 8 }, (_, i) => [cx + r * Math.cos((i + .5) * Math.PI / 4), y, TUYERE.z + r * Math.sin((i + .5) * Math.PI / 4)]);
    const a = rond(r0, y0), b = rond(r1, y1);
    return { kind: "poly", faces: [a, b, ...a.map((p, i) => [p, a[(i + 1) % 8], b[(i + 1) % 8], b[i]])].map((pts, i) => ({ key: `t${i}`, pts, fill, grain: false })) };
  };
  const anneau = bas + 4 * sorties;
  return [cloche(anneau, bas, TUYERE.r1 - 1, TUYERE.r1, K.orange), cloche(1, anneau, TUYERE.r0, TUYERE.r1 - 1, K.metal)];
}
/**
 * Une flamme, à plat dans l'image : trois langues (orange, jaune, cœur clair) de la tuyère à la
 * pointe. Près du sol, elle s'y écrase : la pointe s'arrête au sol et s'étale.
 */
function flamme([base, bout], cam) {
  let fin = bout.c, reste = 0;
  if (fin[1] < 0) {
    const k = base.c[1] / (base.c[1] - fin[1]);
    fin = base.c.map((v, i) => v + (fin[i] - v) * k);
    reste = 1 - k;
  }
  const a = cam.proj(base.c), b = cam.proj(fin);
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
  const r = base.r * cam.s;
  const nx = -dy / n * r, ny = dx / n * r;
  const langue = (large, long, fill, opacite) => {
    const p = (u, w) => `${f1(a[0] + dx * u * long + nx * w * large)} ${f1(a[1] + dy * u * long + ny * w * large)}`;
    const bout = .15 + reste * 1.1;
    return `<path d="M${p(0, .9)}C${p(.35, 1.2)} ${p(.7, .35 + reste)} ${p(1, bout)}Q${p(1.06, 0)} ${p(1, -bout)}C${p(.7, -.35 - reste)} ${p(.35, -1.2)} ${p(0, -.9)}Z" fill="${fill}" opacity="${opacite}"/>`;
  };
  return `<g class="lmg3-flamme" filter="url(#lmg3-glow)">${langue(1, 1, "#ff6a00", .8)}${langue(.66, .78, "#ffc400", .9)}${langue(.34, .5, "#eafcff", .95)}</g>`;
}
/** Allongement maximal du bras extensible (unités du modèle). */
export const STRETCH = 110;

/**
 * Bras pendant depuis l'épaule (0, 0, 0) : du bas vers le haut, la boule en dernier.
 * stretch (0 à 1, lot 8) : variante extensible de la fiche « concept 04 » (tuyau spiralé) ;
 * l'avant-bras et la main descendent, un tuyau de boules noires en hélice comble l'écart.
 * À 0, les pièces sont exactement celles du bras standard.
 * coude (degrés, 0 par défaut) : l'avant-bras (sous la bague du coude, en y −43, ou plus bas avec
 * le tuyau) se plie vers l'avant ; il sert au geste où Lemegéton appuie sur son propre bouton.
 */
const COUDE = 43;
function arm(stretch = 0, coude = 0) {
  if (coude) {
    const plie = rotX([0, -COUDE - stretch * STRETCH, 0], -coude * DEG);
    // Les 7 premières pièces : doigts, main, poignet, avant-bras (avec ou sans tuyau).
    return arm(stretch).map((part, i) => (i < 7 ? transform(part, plie) : part));
  }
  if (stretch > 0) {
    const length = stretch * STRETCH;
    const down = shift([0, -length, 0]);
    const parts = arm();
    const hose = [];
    const count = Math.max(2, Math.round(length / 6.5));
    for (let i = count; i >= 1; i -= 1) {
      const y = -6 - length * i / (count + 1);
      hose.push(ball([Math.sin(i * 1.4) * 3.5, y, Math.cos(i * 1.4) * 3.5], 9));
    }
    return [...parts.slice(0, -1).map((part) => transform(part, down)), ...hose, parts[parts.length - 1]];
  }
  return [
    box(-5, 5, -100, -88, 13, 19, K.wood),
    ...[-9, 0, 9].map((z) => box(-6, 6, -118, -102, z - 3.6, z + 3.6, K.wood)),
    box(-15, 15, -104, -83, -13, 13, K.wood),
    box(-12, 12, -84, -77, -12, 12, K.dark),
    box(-15, 15, -78, -47, -15, 15, K.wood),
    box(-11, 11, -48, -39, -11, 11, K.dark),
    box(-13, 13, -40, -6, -13, 13, K.wood),
    ball([0, 0, 0], 20),
  ];
}

/**
 * Collisions des bras (pas de bras qui traverse la tête) : le bras posé (roll, pitch, stretch)
 * est-il dans la tête, élargie de l'épaisseur du bras ? On suit l'axe du bras de l'épaule à la
 * main, dans le repère de la tête (qui peut tourner et s'incliner sur son cou).
 */
const TETE = [-100, 100, 206, 392, -100, 70];
const EPAISSEUR = 14;
export function brasDansTete(pose, side, headYaw = 0, headPitch = 0) {
  const L = 118 + (pose.stretch ?? 0) * STRETCH;
  const pivot = [0, 206, 0];
  // Coude plié : on suit le bras plié, et le bout des doigts (18 unités) peut toucher la tête.
  const coude = pose.coude ?? 0;
  const plie = coude ? rotX([0, -COUDE - (pose.stretch ?? 0) * STRETCH, 0], -coude * DEG) : null;
  const fin = coude ? (L - 18) / L : 1.001;
  for (let k = .3; k <= fin; k += .1) {
    let p = [0, -L * k, 0];
    if (plie && L * k > COUDE + (pose.stretch ?? 0) * STRETCH) p = plie(p);
    if (pose.roll) p = rotZ([0, 0, 0], side * pose.roll * DEG)(p);
    if (pose.pitch) p = rotX([0, 0, 0], -pose.pitch * DEG)(p);
    p = rotZ([0, 0, 0], side * 9 * DEG)(p);
    p = [p[0] + side * 93, p[1] + 176, p[2]];
    if (headYaw) p = rotY(pivot, -headYaw * DEG)(p);
    if (headPitch) p = rotX(pivot, headPitch * DEG)(p);
    const [x0, x1, y0, y1, z0, z1] = TETE;
    if (p[0] > x0 - EPAISSEUR && p[0] < x1 + EPAISSEUR && p[1] > y0 - EPAISSEUR && p[1] < y1 + EPAISSEUR && p[2] > z0 - EPAISSEUR && p[2] < z1 + EPAISSEUR) return true;
  }
  return false;
}
/**
 * Pose dégagée : si le bras entre dans la tête, on cherche l'écart (roll) le plus proche de celui
 * demandé qui passe à côté, par pas de 2° ; à défaut, on l'avance (pitch). Sans collision, la
 * pose est rendue telle quelle (même objet).
 */
export function degager(pose, side, headYaw = 0, headPitch = 0) {
  if (!pose || !brasDansTete(pose, side, headYaw, headPitch)) return pose;
  for (let d = 2; d <= 120; d += 2) {
    for (const roll of [pose.roll - d, pose.roll + d]) {
      if (roll < -30 || roll > 180) continue;
      const essai = { ...pose, roll };
      if (!brasDansTete(essai, side, headYaw, headPitch)) return essai;
    }
  }
  for (let d = 5; d <= 90; d += 5) {
    const essai = { ...pose, pitch: (pose.pitch ?? 0) + d };
    if (!brasDansTete(essai, side, headYaw, headPitch)) return essai;
  }
  return pose;
}

/** Coin haut gauche de la vitre (14, 26 dans la face avant), u et v unitaires. */
function screenFrame(fn) {
  const o = [-100 + 14, 376 - 26, 70];
  return { o: fn(o), u: sub(fn(add(o, [1, 0, 0])), fn(o)), v: sub(fn(add(o, [0, -1, 0])), fn(o)) };
}

/**
 * Pièces du robot à l'instant t (secondes) : respiration, tête qui penche, bras qui balancent.
 * Mouvements (lot 1 de FEUILLE_DE_ROUTE_GALERIE.md), tous à 0 par défaut, et alors l'image est
 * exactement celle de la v3 :
 * - run (0 à 1) : course, foulée plus ample, rebond plus fort, buste penché en avant ;
 * - crouch (0 à 1) : accroupi, jambes tassées, tout le haut descend, bras portés en avant ;
 * - jump (unités) : hauteur du saut, tout le robot monte ; air (0 à 1) lève les bras.
 * Tête articulée (lot 2) : headYaw et headPitch (degrés, par rapport au corps), autour du cou ;
 * lacet positif dans le sens du cap, tangage positif vers le haut. L'écran et l'antenne suivent.
 * Bras (lot 8, emotes) : armPoses = [droit, gauche], chacun { pitch, roll, stretch } :
 * roll l'écarte sur le côté (degrés, 180 = tendu vers le haut, négatif = vers l'intérieur), puis
 * pitch le lève vers l'avant (degrés), stretch l'allonge (0 à 1, tuyau spiralé). Absent : les bras de la v3.
 * Clavier actif (lot 7) : keys, voir keyboard() ; absent, le clavier de la v3.
 * Antenne : antenne = { c, k }, couleur et force (0 à 1) de la lumière dans la boule de verre ;
 * absente, ANTENNE (magenta).
 * Garde-robe (lot 12) : headLift = [dx, dy, dz], la tête (avec l'écran et l'antenne) déplacée
 * dans le repère du robot (+y vers le haut, +z devant) ; absent, la tête reste sur le cou.
 * Roulettes (issue #48) : roues (0 à 1) sort les roulettes puis rétracte les jambes, roule est
 * l'angle des roues (radians), penche l'inclinaison du buste (degrés, positif vers l'avant).
 * Rétroréacteurs (issue #48) : jets (0 à 1) sort les tuyères sous les semelles (il se tient
 * dessus au sol), poussee (0 à 1) allume les flammes ; en l'air (jump), penche incline aussi les
 * jambes : tout le robot bascule, et la flamme pousse vers l'arrière.
 * Patins (issue #48) : patins (0 à 1) sort un patin sous chaque semelle, roule tourne aussi leurs
 * roues ; foulee (0 à 1) : au rythme de phase, un pied pousse sur le côté et vers l'arrière, à
 * plat, puis revient levé ; l'autre porte le corps, qui penche au-dessus de lui.
 * Collisions : un bras posé qui entrerait dans la tête est dégagé (degager) ; pas quand la tête
 * est portée à la main (headLift), où les bras la tiennent.
 */
export function buildModel(t = 0, still = false, { walk = 0, phase = 0, run = 0, crouch = 0, jump = 0, air = 0, headYaw = 0, headPitch = 0, armPoses = null, keys = null, headLift = null, roues = 0, roule = 0, penche = 0, jets = 0, poussee = 0, patins = 0, foulee = 0, antenne = ANTENNE } = {}) {
  const { sorties } = tempsRoues(roues);
  if (roues) walk *= 1 - sorties; // sur roulettes, plus de pas
  if (jets) walk *= 1 - jets; // ni en vol
  if (patins) walk *= 1 - patins; // sur patins, la foulée remplace le pas
  // walk (0 à 1) : amplitude de la marche ; phase : avancée du pas (radians).
  const step = Math.sin(phase) * walk * (1 + run * .5);
  const pousse = Math.sin(phase) * foulee * patins;
  const bob = (still ? 0 : Math.sin(t * 2 * Math.PI / 3.4) * 3 * (1 - walk)) + Math.abs(Math.sin(phase)) * 4 * walk + Math.abs(Math.sin(phase)) * 4 * walk * run;
  const tilt = still ? 0 : Math.sin(t * 2 * Math.PI / 6.8) * 1.4 * DEG;
  const swing = (still ? 0 : Math.sin(t * 2 * Math.PI / 3.4) * 5 * DEG * (1 - walk)) - (step + pousse * 1.4) * 20 * DEG;
  const drop = descente(crouch, roues);
  const up = shift([0, bob - drop, 0]);
  // Transformations des mouvements : absentes (null) au repos, pour garder l'image de la v3
  // au caractère près (une transformation neutre arrondit quand même les nombres).
  const avance = run * walk || penche ? rotX([0, 90 - drop, 0], (run * walk * 7 + penche) * DEG) : null;
  // En patinant, le buste penche aussi sur le côté, au-dessus du pied qui porte.
  const cote = pousse ? rotZ([0, 90 - drop, 0], pousse * FOULEE.roulis * DEG) : null;
  const lean = avance && cote ? (p) => cote(avance(p)) : avance ?? cote;
  const leve = jump + TUYERE.haut * jets + PATIN.haut * patins;
  const lift = leve ? shift([0, leve, 0]) : null;
  const carry = headLift ? shift(headLift) : null;
  const reach = (crouch * 30 + air * 55) * DEG;
  // Accroupi : les jambes se tassent au-dessus de la semelle (hanche à 90, semelle à 8).
  // Sur roulettes, le pied entier monte (sortie) et la jambe se tasse au-dessus de lui.
  const dessus = 8 + 24 * sorties, monte = ROUE.sortie * sorties;
  const squat = roues ? (p) => [p[0], p[1] <= dessus ? p[1] + monte : dessus + monte + (p[1] - dessus) * (90 - drop - dessus - monte) / (90 - dessus), p[2]] : crouch ? (p) => [p[0], p[1] <= 8 ? p[1] : 8 + (p[1] - 8) * (1 - drop / 82), p[2]] : null;
  // En vol, chaque jambe suit l'inclinaison du corps et balance un peu, à son rythme.
  const envol = jets * Math.min(1, jump / 30);
  const balance = (side) => side * step * 22 + (envol ? envol * (penche + (still ? 0 : Math.sin(t * 2.1 + side) * 2.5)) : 0);
  // Foulée du patineur : le pied reste à plat (la cheville compense), la jambe le suit depuis la hanche.
  const glissade = (side) => {
    if (!pousse) return null;
    const u = side * pousse, hanche = 90 - drop;
    const suit = (y) => Math.max(0, Math.min(1, (hanche - y) / (hanche - 34)));
    if (u < 0) return (p) => [p[0] + side * FOULEE.appui * u * suit(p[1]), p[1], p[2]];
    // Le pied revient quand |sin| décroît : il se lève, puis se repose à sa place.
    const haut = Math.max(0, -Math.sin(2 * phase)) * FOULEE.retour * foulee * patins;
    const ouvre = rotY([side * 40, 0, 0], side * FOULEE.ouverture * u * DEG);
    return (p) => {
      const k = suit(p[1]), q = ouvre(p);
      return [q[0] + side * FOULEE.ecart * u * k, q[1] + haut * k, q[2] - FOULEE.recul * u * k];
    };
  };
  const jambe = (side) => [rotX([0, 90, 0], balance(side) * DEG), squat, glissade(side), lift];
  // Flammes : de la tuyère à la pointe, qui vacille.
  const flammes = jets && poussee > .01 ? [-1, 1].map((side) => {
    const vacille = still ? 1 : 1 + .1 * Math.sin(t * 47 + side) + .07 * Math.sin(t * 83 + side * 2);
    const bas = -TUYERE.haut * jets;
    return [bas, bas - TUYERE.flamme * poussee * vacille].map((y) => ball(jambe(side).reduce((q, fn) => (fn ? fn(q) : q), [side * 40, y, TUYERE.z]), TUYERE.r1));
  }) : undefined;
  const apply = (part, ...fns) => fns.reduce((acc, fn) => (fn ? transform(acc, fn) : acc), part);
  const slope = [0, -92, 36];
  const body = [
    prism([[-50, 86], [54, 86], [54, 104], [18, 196], [-40, 196], [-50, 186]], -80, 80, K.wood, {
      e1: frame([-80, 104, 54], [1, 0, 0], [0, -1, 0], bodyStrip),
      e2: frame([-80, 196, 18], [1, 0, 0], slope, keyboard(keys)),
      e5: frame([80, 186, -50], [-1, 0, 0], [0, -1, 0], bodyBack),
    }),
    box(-26, 26, 192, 212, -24, 14, K.dark),
  ].map((part) => apply(part, up, lean, lift));
  const neck = rotZ([0, 206 + bob - drop, 0], tilt);
  // Tête orientée : le tangage dans son propre repère d'abord, puis le lacet (absent à 0).
  const pivot = [0, 206 + bob - drop, 0];
  const nod = headPitch ? rotX(pivot, -headPitch * DEG) : null;
  const look = headYaw ? rotY(pivot, headYaw * DEG) : null;
  const head = [
    prism([[70, 206], [70, 376], [-74, 376], [-100, 352], [-100, 252], [-58, 206]], -100, 100, K.wood, {
      e0: frame([-100, 376, 70], [1, 0, 0], [0, -1, 0], headFront),
      e1: frame([-100, 376, -74], [1, 0, 0], [0, 0, 1], headTop),
      e3: frame([100, 352, -100], [-1, 0, 0], [0, -1, 0], headBack),
      x0: frame([-100, 376, 70], [0, 0, -1], [0, -1, 0], headSideLeft),
      x1: frame([100, 376, 70], [0, 0, -1], [0, -1, 0], headSideRight),
    }),
  ].map((part) => apply(part, up, nod, look, neck, lean, lift, carry));
  const antenna = [
    box(-18, 18, 375, 386, -16, 12, K.dark),
    // Une tige fine, puis la boule de verre (22 de diamètre, comme LMG-A01).
    box(-2, 2, 385, 417, -4, 0, "#a9adb0"),
    { ...ball([0, 427, -2], 11, "verre"), lueur: antenne },
  ].map((part) => apply(part, up, nod, look, neck, lean, lift, carry));
  const arms = [-1, 1].map((side, index) => {
    const pose = headLift ? armPoses?.[index] : degager(armPoses?.[index], side, headYaw, headPitch);
    return arm(pose?.stretch ?? 0, pose?.coude ?? 0).map((part) => {
      let p = transform(part, rotX([0, 0, 0], side * swing));
      // Les deux bras ensemble vers l'avant (accroupi) ou vers le haut (en l'air).
      if (reach) p = transform(p, rotX([0, 0, 0], -reach));
      // Pose d'emote : écarté sur le côté (négatif : vers l'intérieur ; le côté droit est en −x),
      // puis levé vers l'avant.
      if (pose?.roll) p = transform(p, rotZ([0, 0, 0], side * pose.roll * DEG));
      if (pose?.pitch) p = transform(p, rotX([0, 0, 0], -pose.pitch * DEG));
      p = transform(p, rotZ([0, 0, 0], side * 9 * DEG));
      return apply(p, shift([side * 93, 176 + bob - drop, 0]), lean, lift);
    });
  });
  return {
    // Jambes : chacune pivote à la hanche, en opposition avec le bras du même côté.
    legs: [-1, 1].map((side) => [
      ...(roues ? roulettes(side * 40, sorties, roule).map((part) => apply(part, lift)) : []),
      ...(jets ? tuyere(side * 40, jets).map((part) => apply(part, ...jambe(side))) : []),
      ...(patins ? patin(side * 40, patins, roule * ROUE.rayon / PATIN.rayon).map((part) => apply(part, ...jambe(side))) : []),
      ...leg(side * 40).map((part) => apply(part, ...jambe(side))),
    ]),
    arms,
    body,
    head,
    antenna,
    // Une flamme par pied (deux boules : tuyère et pointe) ; absentes, moteurs coupés.
    flammes,
    // Repère de l'écran, solidaire de la tête : coin haut gauche de la vitre.
    screen: screenFrame((p) => [up, nod, look, neck, lean, lift, carry].reduce((q, fn) => (fn ? fn(q) : q), p)),
  };
}
/** Hauteur dont le robot descend, accroupi (unités du modèle ; les hanches sont à 90). */
export const CROUCH = 30;
/** Rayon d'une roulette (unités du modèle). */
export const RAYON_ROUE = ROUE.rayon;
/** Hauteur dont le haut du robot descend, accroupi et/ou sur roulettes (jambes rétractées) ; négative sur ses tuyères ou ses patins. */
export function descente(crouch = 0, roues = 0, jets = 0, patins = 0) {
  if (jets || patins) return descente(crouch, roues) - TUYERE.haut * jets - PATIN.haut * patins;
  if (!roues) return crouch * CROUCH;
  const { sorties, rentrees } = tempsRoues(roues);
  return crouch * CROUCH * (1 - .8 * rentrees) - ROUE.sortie * sorties + ROUE.course * rentrees;
}

/**
 * Une image du robot. Ordre de dessin : jambes (la plus lointaine d'abord), bras derrière le
 * corps, corps, bras devant, tête, écran (calque à part), antenne. Dans chaque groupe, les
 * pièces vont du bas vers le haut : la caméra est au-dessus (inclinaison ≥ 2°).
 */
export function render({ yaw = STILL.yaw, pitch = STILL.pitch, t = 0, still = false, view = VIEW, pose = null, motion = {} } = {}) {
  const cam = camera(yaw, Math.max(2, pitch), view);
  const model = buildModel(t, still, motion);
  if (pose) poser(model, pose);
  const ground = cam.proj([pose?.x ?? 0, 0, pose?.z ?? 0]);
  const size = pose?.scale ?? 1;
  const draw = (parts) => parts.map((part) => drawPart(part, cam)).join("");
  const bodyDepth = groupDepth(model.body, cam);
  // Roues de patin : de la plus lointaine à la plus proche, avant la platine et le pied.
  const range = (parts) => (motion.patins ? [...parts.filter((p) => p.roule).sort((a, b) => groupDepth([a], cam) - groupDepth([b], cam)), ...parts.filter((p) => !p.roule)] : parts);
  const legs = model.legs.map(range).map((parts, i) => ({ parts, feu: model.flammes?.[i] })).sort((a, b) => groupDepth(a.parts, cam) - groupDepth(b.parts, cam));
  // Lueur des flammes au sol, sous chaque pied, d'autant plus vive qu'il est bas.
  const braise = (model.flammes ?? []).map(([base]) => {
    const [gx, gy] = cam.proj([base.c[0], 0, base.c[2]]);
    const force = (motion.poussee ?? 0) * Math.max(0, 1 - base.c[1] / (190 * size));
    return [[62, .22], [34, .4]].map(([r, o]) => `<ellipse cx="${f1(gx)}" cy="${f1(gy)}" rx="${f1(r * cam.s * size)}" ry="${f1(r * cam.s * size * Math.sin(Math.max(2, pitch) * DEG))}" fill="#ff8a00" opacity="${(o * force).toFixed(2)}"/>`).join("");
  }).join("");
  // Bras en pose (emotes) : levés ou allongés, leurs pièces se trient par profondeur.
  const sortParts = (parts) => (motion.armPoses ? [...parts].sort((a, b) => groupDepth([a], cam) - groupDepth([b], cam)) : parts);
  const arms = model.arms.map((parts) => ({ parts: sortParts(parts), depth: groupDepth(parts, cam) })).sort((a, b) => a.depth - b.depth);
  const near = (item) => item.depth >= bodyDepth - 4;
  // Bras en pose plus près de la caméra que la tête (levés devant elle) : par-dessus la tête et
  // l'écran, avec l'antenne.
  const headDepth = groupDepth(model.head, cam);
  const overHead = (item) => Boolean(motion.armPoses) && near(item) && item.depth > headDepth;
  const shadowRy = 78 * Math.sin(Math.max(2, pitch) * DEG) + 4;
  // En l'air, l'ombre reste au sol, plus petite et plus claire.
  const shrink = motion.jump ? 1 / (1 + motion.jump / 160) : 1;
  const under = `<ellipse class="lmg3-shadow" cx="${f1(ground[0])}" cy="${f1(ground[1])}" rx="${f1(128 * cam.s * size * shrink)}" ry="${f1(shadowRy * cam.s * size * shrink)}" fill="#000" opacity="${motion.jump ? (.4 * shrink).toFixed(2) : ".4"}"/>`
    + braise + legs.map(({ parts, feu }) => (feu ? flamme(feu, cam) : "") + draw(parts)).join("")
    + arms.filter((item) => !near(item)).map((item) => draw(item.parts)).join("")
    + draw(model.body)
    + arms.filter((item) => near(item) && !overHead(item)).map((item) => draw(item.parts)).join("")
    + draw(model.head);
  const boule = model.antenna[2], [bx, by] = cam.proj(boule.c);
  const halo = haloAntenne(boule, cam);
  const over = arms.filter(overHead).map((item) => draw(item.parts)).join("") + halo + draw(model.antenna)
    + (boule.lueur.k > .01 ? [16, 28, 40] : []).map((r) => `<path class="lmg3-wave-arc" d="${arc(bx, by, r * cam.s * size)}" fill="none" stroke="${boule.lueur.c}" stroke-width="5" stroke-linecap="round" filter="url(#lmg3-glow)"/>`).join("");
  const s = model.screen;
  const facing = cam.rot(unit(cross(s.v, s.u)))[2];
  return {
    under,
    over,
    halo, // celui de l'antenne, déjà dans over ; à reposer par-dessus un robot assombri
    screen: facing > 0.05 ? cam.matrix(s.o, s.u, s.v) : null, // u et v portent la taille du robot
    depth: cam.rot([pose?.x ?? 0, 200 * size, pose?.z ?? 0])[2],
    model, // les pièces posées dans la scène (ombres portées de la pièce v2)
  };
}

/** Écrit une image dans le SVG en place (calques .lmg3-under, .lmg3-over, groupe .lmg3-screen). */
export function paint(svg, options) {
  const frameOut = render(options);
  svg.querySelector(".lmg3-under").innerHTML = frameOut.under;
  svg.querySelector(".lmg3-over").innerHTML = frameOut.over;
  const screen = svg.querySelector(".lmg3-screen");
  if (frameOut.screen) {
    screen.setAttribute("transform", frameOut.screen);
    screen.removeAttribute("display");
  } else screen.setAttribute("display", "none");
}

/** Plateau tournant dans la page (moteur/rendu.js) : glisser, flèches, boutons de vue. */
export function attach({ svg, button, figure, reduced }) {
  return plateau({ svg, button, figure, reduced, still: STILL, presets: PRESETS, peindre: paint });
}
