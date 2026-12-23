// Lemegéton v4 : la v3 avec un écran bombé, comme le tube cathodique d'une vraie télévision.
// Faite au lot 4 de FEUILLE_DE_ROUTE_GALERIE.md par copie de la v3 (qui reste figée), elle
// s'appuie depuis le lot 0 sur le moteur commun (gallery/moteur/), sans changer d'image. Ce qui
// change par rapport à la v3 :
// - une vitre en volume (prisme « glass ») qui dépasse de 6 unités de la face avant : on la
//   voit déborder de profil et de trois quarts ;
// - render() rend aussi la place du reflet sur la vitre, calculée comme un reflet sur une
//   sphère : il glisse quand le robot tourne ou s'incline ;
// - le SVG (tools/build-lemegeton-svg-v4.mjs) donne à la vitre un contour en tonneau,
//   un assombrissement des bords et ce reflet ;
// - l'écran (yeux compris) est plaqué sur la vitre comme une texture : un filtre de déplacement
//   (#lmg4-texture) pousse chaque point du dessin à plat de la hauteur de la bosse à cet endroit,
//   le long de la normale vue par la caméra ; render() en donne les coefficients (bombe) ;
// - chaque touche du clavier est un petit pavé en relief sur la pente (TOUCHE unités).
//
// --- Ce qui suit vient de la v3 ---
// Lemegéton v3 : pseudo-modèle 3D en SVG.
// Le robot est décrit en volumes simples (prismes et boules) d'après la fiche technique
// « concept 04 V2 » (tête presque cubique, écran à bordure verte et boutons à droite, corps
// clavier incliné, bras sur boules, jambes courtes et pieds solides, plaque au dos) et le vrai
// Minitel 1 (arrière biseauté, poignée creusée sur le dessus, ouïes d'aération sur les flancs,
// prises au dos). Chaque image est une projection orthographique : une face plane se projette
// par une transformation affine, donc les décors (touches, écran, grille, texte) sont dessinés
// à plat dans le repère de leur face puis posés avec matrix(). Le visage suit l'écran.
//
// Ce module sert deux fois : tools/build-lemegeton-svg-v4.mjs en tire le SVG fixe (trois
// quarts avant) et la page l'importe pour le faire tourner (attach).

import { DEG, add, ball, box, cross, dot, f1, frame, prism, rotX, rotZ, shift, sub, transform, unit } from "./moteur/geometrie.js?v=d755555dd4";
import { LIGHT, arc, camera as cameraMoteur, dessinerPiece, groupDepth, plateau, poser } from "./moteur/rendu.js?v=fb14ff9fd7";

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


export { box, prism, frame };
const STYLE = { prefixe: "lmg4", trait: K.line, magenta: K.magenta };
export const camera = (yawDeg, pitchDeg, view = VIEW) => cameraMoteur(yawDeg, pitchDeg, view);
export const drawPart = (part, cam) => dessinerPiece(part, cam, STYLE);

// --- décors (dessinés à plat, en unités du modèle) ---
const screws = (points) => `<g fill="${K.line}">${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join("")}</g>`;

// Face avant de la tête (200 × 170) : cadre métal, bordure verte, boutons latéraux.
const headFront = `
<rect x="5" y="17" width="166" height="130" rx="17" fill="${K.metal}" stroke="${K.line}" stroke-width="2"/>
<rect x="10" y="22" width="156" height="120" rx="13" fill="#151816" stroke="${K.rim}" stroke-width="2.4"/>
<g stroke="${K.line}" stroke-width="1.5">${[0, 1, 2, 3].map((i) => `<rect x="177" y="${30 + i * 19}" width="16" height="13" rx="3" fill="${K.keyTop}"/>`).join("")}
<rect x="177" y="106" width="16" height="13" rx="3" fill="${K.blue}"/><rect x="177" y="125" width="16" height="13" rx="3" fill="${K.red}"/></g>
<circle class="lmg4-led" cx="185" cy="131.5" r="2.6" fill="#ffb3b0"/>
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

// Clavier incliné (160 × 98.8) : 4 rangées de 8 touches, touches de fonction à droite. Les
// touches sont des pavés en relief (touches()) ; la face du clavier n'en garde que l'ombre.
const FN = [[0, 0, 0, 0, 0, 0, K.green, K.yellow], [0, 0, 0, 0, 0, 0, 0, K.yellow], [0, 0, 0, 0, 0, 0, 0, K.orange], [0, 0, 0, 0, 0, 0, 0, K.orange]];
/** Touches : [x, y, largeur, couleur] dans le repère de la face du clavier (rangées de 11 de haut). */
const TOUCHES = [
  ...FN.flatMap((row, r) => row.map((color, c) => [16 + c * 16.5, 22 + r * 15.5, 13, color || K.keyTop])),
  [16, 85, 13, K.keyTop], [32.5, 85, 62, K.keyTop], [98, 85, 13, K.keyTop], [114.5, 85, 13, K.keyTop], [131, 85, 13, K.keyTop],
];
/** Hauteur des touches au-dessus de la pente (unités du modèle). */
export const TOUCHE = 3.2;
const FLASH = [115.5, 22]; // la touche qui s'allume de temps en temps (verte)
function keyboard() {
  const ombres = TOUCHES.map(([x, y, w]) => `<rect x="${x - .6}" y="${y - .6}" width="${w + 1.2}" height="13" rx="2.8" fill="${K.black}"/>`).join("");
  return `<rect x="10" y="5" width="48" height="11" rx="2" fill="${K.black}" stroke="#6b6863" stroke-width="1"/>
<text x="34" y="13.4" font-family="Verdana, sans-serif" font-size="7" font-weight="700" fill="${K.plate}" text-anchor="middle" letter-spacing=".8">MINITEL</text>
<rect x="118" y="6" width="30" height="8" rx="2" fill="${K.dark}"/><circle class="lmg4-led" cx="143" cy="10" r="2" fill="${K.green}"/>
${ombres}`;
}
// Repère de la face du clavier : origine, u (vers la droite), v (vers le bas de la pente),
// n (normale, vers l'extérieur).
const KB = { o: [-80, 196, 18], u: [1, 0, 0], v: unit([0, -92, 36]) };
KB.n = unit(cross(KB.u, KB.v));
if (KB.n[1] < 0) KB.n = KB.n.map((c) => -c);
/** Les touches en relief : un pavé par touche, posé sur la pente ; la verte porte le flash. */
function touches() {
  // Rangées du haut (au fond de la pente) d'abord : celles du bas passent devant.
  return [...TOUCHES].sort((a, b) => a[1] - b[1]).map(([x, y, w, color]) => {
    const at = (d, h) => add(add(KB.o, KB.v.map((c) => c * d)), KB.n.map((c) => c * h));
    const profil = [at(y + 11, 0), at(y + 11, TOUCHE), at(y, TOUCHE), at(y, 0)].map((p) => [p[2], p[1]]);
    const x0 = -80 + x, x1 = x0 + w;
    const decor = x === FLASH[0] && y === FLASH[1]
      ? { e1: frame([x0, ...[at(y, TOUCHE)[1], at(y, TOUCHE)[2]]], [1, 0, 0], KB.v, `<rect class="lmg4-key-flash" width="${w}" height="11" rx="2.5" fill="#d8ff9a"/>`) }
      : {};
    return { ...prism(profil, x0, x1, color, decor, { grain: false }), touche: true };
  });
}
const bodyStrip = `<rect x="30" y="5" width="100" height="7" rx="3.5" fill="${K.black}" fill-opacity=".55"/><g fill="${K.orange}"><rect x="10" y="6" width="8" height="5" rx="1"/><rect x="142" y="6" width="8" height="5" rx="1"/></g>`;
// Dos du corps (160 × 100) : plaque de la fiche et prises du Minitel.
const bodyBack = `<rect x="36" y="12" width="88" height="32" rx="3" fill="${K.black}" stroke="#6b6863" stroke-width="1.5"/>
<text x="80" y="26" font-family="Verdana, sans-serif" font-size="9.5" fill="${K.plate}" text-anchor="middle" letter-spacing=".6">LEMEGETON</text>
<text x="80" y="38" font-family="Verdana, sans-serif" font-size="7" fill="${K.plate}" text-anchor="middle" letter-spacing=".6">MINITEL BOT</text>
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
/** Bras pendant depuis l'épaule (0, 0, 0) : du bas vers le haut, la boule en dernier. */
function arm() {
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
 * Vitre bombée : un prisme dont le profil suit un arc, de 6 unités au plus devant la face
 * avant, sur toute la vitre (x de -86 à 64, y de 238 à 350). Sa face arrière, dans le plan de
 * la tête, n'est jamais tournée vers la caméra quand la vitre est montrée (voir render).
 */
export const BOMBE = 6;
function glass() {
  const arc = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return [70 + BOMBE * Math.sin(Math.PI * t), 238 + 112 * t];
  });
  return { ...prism(arc, -86, 64, "#2b5457", {}, { grain: false }), glass: true };
}

/** Coin haut gauche de la vitre (14, 26 dans la face avant), u et v unitaires. */
function screenFrame(fn) {
  const o = [-100 + 14, 376 - 26, 70];
  return { o: fn(o), u: sub(fn(add(o, [1, 0, 0])), fn(o)), v: sub(fn(add(o, [0, -1, 0])), fn(o)) };
}

/** Pièces du robot à l'instant t (secondes) : respiration, tête qui penche, bras qui balancent. */
export function buildModel(t = 0, still = false, { walk = 0, phase = 0 } = {}) {
  // walk (0 à 1) : amplitude de la marche ; phase : avancée du pas (radians).
  const step = Math.sin(phase) * walk;
  const bob = (still ? 0 : Math.sin(t * 2 * Math.PI / 3.4) * 3 * (1 - walk)) + Math.abs(Math.sin(phase)) * 4 * walk;
  const tilt = still ? 0 : Math.sin(t * 2 * Math.PI / 6.8) * 1.4 * DEG;
  const swing = (still ? 0 : Math.sin(t * 2 * Math.PI / 3.4) * 5 * DEG * (1 - walk)) - step * 20 * DEG;
  const up = shift([0, bob, 0]);
  const slope = [0, -92, 36];
  const body = [
    prism([[-50, 86], [54, 86], [54, 104], [18, 196], [-40, 196], [-50, 186]], -80, 80, K.wood, {
      e1: frame([-80, 104, 54], [1, 0, 0], [0, -1, 0], bodyStrip),
      e2: frame([-80, 196, 18], [1, 0, 0], slope, keyboard()),
      e5: frame([80, 186, -50], [-1, 0, 0], [0, -1, 0], bodyBack),
    }),
    box(-26, 26, 192, 212, -24, 14, K.dark),
    ...touches(),
  ].map((part) => transform(part, up));
  const neck = rotZ([0, 206 + bob, 0], tilt);
  const head = [
    prism([[70, 206], [70, 376], [-74, 376], [-100, 352], [-100, 252], [-58, 206]], -100, 100, K.wood, {
      e0: frame([-100, 376, 70], [1, 0, 0], [0, -1, 0], headFront),
      e1: frame([-100, 376, -74], [1, 0, 0], [0, 0, 1], headTop),
      e3: frame([100, 352, -100], [-1, 0, 0], [0, -1, 0], headBack),
      x0: frame([-100, 376, 70], [0, 0, -1], [0, -1, 0], headSideLeft),
      x1: frame([100, 376, 70], [0, 0, -1], [0, -1, 0], headSideRight),
    }),
    glass(),
  ].map((part) => transform(transform(part, up), neck));
  const antenna = [
    box(-18, 18, 375, 386, -16, 12, K.dark),
    box(-3, 3, 385, 420, -5, 1, K.dark),
    ball([0, 426, -2], 9, "antenna"),
  ].map((part) => transform(transform(part, up), neck));
  const arms = [-1, 1].map((side) => arm().map((part) => {
    let p = transform(part, rotX([0, 0, 0], side * swing));
    p = transform(p, rotZ([0, 0, 0], side * 9 * DEG));
    return transform(p, shift([side * 93, 176 + bob, 0]));
  }));
  return {
    // Jambes : chacune pivote à la hanche, en opposition avec le bras du même côté.
    legs: [-1, 1].map((side) => leg(side * 40).map((part) => transform(part, rotX([0, 90, 0], side * step * 22 * DEG)))),
    arms,
    body,
    head,
    antenna,
    // Repère de l'écran, solidaire de la tête : coin haut gauche de la vitre.
    screen: screenFrame((p) => neck(up(p))),
  };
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
  const legs = [...model.legs].sort((a, b) => groupDepth(a, cam) - groupDepth(b, cam));
  // Touches en relief : seulement quand le clavier est tourné vers la caméra (sinon le corps les cache).
  const clavierVu = cam.rot(KB.n)[2] > 0.02;
  const body = model.body.filter((part) => !part.touche || clavierVu);
  const arms = model.arms.map((parts) => ({ parts, depth: groupDepth(parts, cam) })).sort((a, b) => a.depth - b.depth);
  const near = (item) => item.depth >= bodyDepth - 4;
  const s = model.screen;
  const normal = unit(cross(s.v, s.u));
  const facing = cam.rot(normal)[2];
  // La vitre seulement quand l'écran ne tourne pas le dos (sa face arrière resterait cachée).
  const head = model.head.filter((part) => !part.glass || facing > -0.015);
  const shadowRy = 78 * Math.sin(Math.max(2, pitch) * DEG) + 4;
  const under = `<ellipse class="lmg4-shadow" cx="${f1(ground[0])}" cy="${f1(ground[1])}" rx="${f1(128 * cam.s * size)}" ry="${f1(shadowRy * cam.s * size)}" fill="#000" opacity=".4"/>`
    + legs.map(draw).join("")
    + arms.filter((item) => !near(item)).map((item) => draw(item.parts)).join("")
    + draw(body)
    + arms.filter(near).map((item) => draw(item.parts)).join("")
    + draw(head);
  const [bx, by] = cam.proj(model.antenna[2].c);
  const over = draw(model.antenna)
    + [16, 28, 40].map((r) => `<path class="lmg4-wave-arc" d="${arc(bx, by, r * cam.s * size)}" fill="none" stroke="${K.magenta}" stroke-width="5" stroke-linecap="round" filter="url(#lmg4-glow)"/>`).join("");
  return {
    under,
    over,
    reflet: reflet(cam, s, normal, facing),
    bombe: bombe(cam, s, normal),
    screen: facing > 0.05 ? cam.matrix(s.o, s.u, s.v) : null, // u et v portent la taille du robot
    depth: cam.rot([pose?.x ?? 0, 200 * size, pose?.z ?? 0])[2],
  };
}

/**
 * Reflet de la lumière sur la vitre, vue comme une calotte de sphère de rayon REFLET : le point
 * brillant est là où la normale est à mi-chemin entre la lumière et l'œil. Rend sa place dans
 * le repère de l'écran (150 × 112) et son opacité, qui baisse quand l'écran se détourne.
 */
const REFLET = 55;
function reflet(cam, s, normal, facing) {
  const half = unit(add(LIGHT, [0, 0, 1]));
  const gap = sub(half, cam.rot(normal));
  const u = unit(cam.rot(s.u));
  const v = unit(cam.rot(s.v));
  const clamp = (n, m) => Math.max(-m, Math.min(m, n));
  return {
    x: SCREEN.w / 2 + clamp(dot(gap, u) * REFLET, SCREEN.w / 2 - 14),
    y: SCREEN.h / 2 + clamp(dot(gap, v) * REFLET, SCREEN.h / 2 - 12),
    o: Math.max(0, Math.min(1, facing * 1.6)),
  };
}

/**
 * Texture bombée : de combien le dessin à plat de l'écran doit glisser, dans son propre repère,
 * pour se poser sur la vitre. Un point de la vitre est poussé de BOMBE × b le long de la normale
 * (b de 0 au bord à 1 au milieu, en hauteur, comme le profil du prisme « glass ») ; vu par la
 * caméra, ce déplacement est L × b dans le repère de l'écran. Le filtre #lmg4-texture le rend par
 * feDisplacementMap (échelle TEXTURE) sur une carte de b : coefficients r et g de sa matrice.
 */
export const TEXTURE = 32;
function bombe(cam, s, normal) {
  const p = (q) => cam.proj(q);
  const o = p(s.o), pu = sub(p(add(s.o, s.u)), o), pv = sub(p(add(s.o, s.v)), o), pn = sub(p(add(s.o, normal.map((c) => c * BOMBE))), o);
  const det = pu[0] * pv[1] - pu[1] * pv[0];
  if (Math.abs(det) < 1e-9) return { r: 0, g: 0 };
  // L tel que L.x × pu + L.y × pv = pn (repère de l'écran, unités du modèle).
  const lx = (pn[0] * pv[1] - pn[1] * pv[0]) / det, ly = (pu[0] * pn[1] - pu[1] * pn[0]) / det;
  // Le filtre lit la source à (p + TEXTURE × (canal − ½)) : pour voir le point poussé, on lit à p − L × b.
  const clamp = (n) => Math.max(-.5, Math.min(.5, n));
  return { r: clamp(-lx / TEXTURE), g: clamp(-ly / TEXTURE) };
}
/** Valeurs de la matrice de couleur du filtre de texture (carte b dans le canal rouge). */
export const matriceTexture = ({ r, g }) => `${r.toFixed(4)} 0 0 0 .5 ${g.toFixed(4)} 0 0 0 .5 0 0 0 0 0 0 0 0 0 1`;

/** Écrit une image dans le SVG en place (calques .lmg4-under, .lmg4-over, groupe .lmg4-screen). */
export function paint(svg, options) {
  const frameOut = render(options);
  svg.querySelector(".lmg4-under").innerHTML = frameOut.under;
  svg.querySelector(".lmg4-over").innerHTML = frameOut.over;
  const screen = svg.querySelector(".lmg4-screen");
  const spot = svg.querySelector(".lmg4-reflet");
  spot?.setAttribute("transform", `translate(${f1(frameOut.reflet.x)} ${f1(frameOut.reflet.y)}) rotate(-18)`);
  spot?.setAttribute("opacity", frameOut.reflet.o.toFixed(2));
  svg.querySelector("#lmg4-texture feColorMatrix")?.setAttribute("values", matriceTexture(frameOut.bombe));
  if (frameOut.screen) {
    screen.setAttribute("transform", frameOut.screen);
    screen.removeAttribute("display");
  } else screen.setAttribute("display", "none");
}

/** Plateau tournant dans la page (moteur/rendu.js) : glisser, flèches, boutons de vue. */
export function attach({ svg, button, figure, reduced }) {
  return plateau({ svg, button, figure, reduced, still: STILL, presets: PRESETS, peindre: paint });
}
