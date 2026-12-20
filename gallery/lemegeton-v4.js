// Lemegéton v4 : la v3 avec un écran bombé, comme le tube cathodique d'une vraie télévision.
// Copie de gallery/lemegeton-v3.js, qui reste figée ; le moteur commun (prismes, caméra, dessin)
// sera sorti dans un module partagé au lot 0 de FEUILLE_DE_ROUTE_GALERIE.md. Ce qui change :
// - une vitre en volume (prisme « glass ») qui dépasse de 6 unités de la face avant : on la
//   voit déborder de profil et de trois quarts ;
// - render() rend aussi la place du reflet sur la vitre, calculée comme un reflet sur une
//   sphère : il glisse quand le robot tourne ou s'incline ;
// - le SVG (tools/build-lemegeton-svg-v4.mjs) donne à la vitre un contour en tonneau,
//   un assombrissement des bords et ce reflet.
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
const DEG = Math.PI / 180;

// --- vecteurs ---
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const f1 = (n) => (Math.round(n * 10) / 10).toString();

// --- volumes ---
/**
 * Prisme : un profil convexe [[z, y], …] tiré le long de x, de x0 à x1. Faces : "x0", "x1"
 * (les flancs) et "e0", "e1", … : la bande de l'arête qui part du point i du profil.
 */
export function prism(profile, x0, x1, fill, decor = {}, { grain = fill === K.wood } = {}) {
  const faces = [
    { key: "x0", pts: profile.map(([z, y]) => [x0, y, z]) },
    { key: "x1", pts: profile.map(([z, y]) => [x1, y, z]) },
    ...profile.map(([z, y], i) => {
      const [z2, y2] = profile[(i + 1) % profile.length];
      return { key: `e${i}`, pts: [[x0, y, z], [x1, y, z], [x1, y2, z2], [x0, y2, z2]] };
    }),
  ];
  for (const face of faces) {
    face.fill = fill;
    face.grain = grain;
    const fr = decor[face.key];
    if (!fr) continue;
    // Un décor doit être dans le plan de sa face (sinon la face se dessine de travers).
    const n = cross(fr.u, fr.v);
    if (face.pts.some((p) => Math.abs(dot(sub(p, fr.o), n)) > 1e-6)) throw new Error(`Décor hors du plan de la face ${face.key}`);
    face.decor = fr;
  }
  return { kind: "poly", faces };
}
/** Pavé : arêtes e0 avant (z1), e1 dessus, e2 arrière, e3 dessous. */
export const box = (x0, x1, y0, y1, z0, z1, fill, decor, options) => prism([[z1, y0], [z1, y1], [z0, y1], [z0, y0]], x0, x1, fill, decor, options);
const ball = (c, r, extra = "") => ({ kind: "ball", c, r, extra });
/** Repère d'un décor : origine o (coin haut gauche), u vers la droite, v vers le bas. */
export const frame = (o, u, v, svg) => ({ o, u: unit(u), v: unit(v), svg });

function transform(part, fn) {
  const vec = (o, d) => sub(fn(add(o, d)), fn(o));
  if (part.kind === "ball") return { ...part, c: fn(part.c) };
  return {
    ...part,
    faces: part.faces.map((face) => ({
      ...face,
      pts: face.pts.map(fn),
      decor: face.decor && { ...face.decor, o: fn(face.decor.o), u: vec(face.decor.o, face.decor.u), v: vec(face.decor.o, face.decor.v) },
    })),
  };
}
const rotX = (pivot, a) => (p) => {
  const [x, y, z] = sub(p, pivot);
  return add(pivot, [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]);
};
const rotZ = (pivot, a) => (p) => {
  const [x, y, z] = sub(p, pivot);
  return add(pivot, [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]);
};
const shift = (d) => (p) => add(p, d);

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

// Clavier incliné (160 × 98.8) : 4 rangées de 8 touches, touches de fonction à droite.
function keyboard() {
  const fn = [[0, 0, 0, 0, 0, 0, K.green, K.yellow], [0, 0, 0, 0, 0, 0, 0, K.yellow], [0, 0, 0, 0, 0, 0, 0, K.orange], [0, 0, 0, 0, 0, 0, 0, K.orange]];
  const key = (x, y, w, color) => `<rect x="${x}" y="${y + 2}" width="${w}" height="11" rx="2.5" fill="${K.black}"/><rect x="${x}" y="${y}" width="${w}" height="11" rx="2.5" fill="${color || K.keyTop}" stroke="${K.black}" stroke-width=".8"/>`;
  let keys = "";
  fn.forEach((row, r) => row.forEach((color, c) => { keys += key(16 + c * 16.5, 22 + r * 15.5, 13, color); }));
  keys += key(16, 85, 13) + key(32.5, 85, 62) + key(98, 85, 13) + key(114.5, 85, 13) + key(131, 85, 13);
  return `<rect x="10" y="5" width="48" height="11" rx="2" fill="${K.black}" stroke="#6b6863" stroke-width="1"/>
<text x="34" y="13.4" font-family="Verdana, sans-serif" font-size="7" font-weight="700" fill="${K.plate}" text-anchor="middle" letter-spacing=".8">MINITEL</text>
<rect x="118" y="6" width="30" height="8" rx="2" fill="${K.dark}"/><circle class="lmg4-led" cx="143" cy="10" r="2" fill="${K.green}"/>
${keys}<rect class="lmg4-key-flash" x="115.5" y="22" width="13" height="11" rx="2.5" fill="#d8ff9a"/>`;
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

// --- projection ---
export function camera(yawDeg, pitchDeg, view = VIEW) {
  const s = view.scale ?? 1;
  const cy = Math.cos(yawDeg * DEG), sy = Math.sin(yawDeg * DEG);
  const cp = Math.cos(pitchDeg * DEG), sp = Math.sin(pitchDeg * DEG);
  const rot = ([x, y, z]) => {
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  };
  const proj = (p) => {
    const r = rot(p);
    return [view.cx + s * r[0], view.cy - s * r[1], r[2]];
  };
  const matrix = (o, u, v) => {
    const po = proj(o), ru = rot(u), rv = rot(v);
    return `matrix(${f1Precise(s * ru[0])} ${f1Precise(-s * ru[1])} ${f1Precise(s * rv[0])} ${f1Precise(-s * rv[1])} ${f1(po[0])} ${f1(po[1])})`;
  };
  return { rot, proj, matrix, s };
}
const f1Precise = (n) => (Math.round(n * 1000) / 1000).toString();
// Lumière en haut à gauche de l'observateur (repère de la vue).
const LIGHT = unit([-0.45, 0.6, 0.66]);

function newell(pts) {
  const n = [0, 0, 0];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  return unit(n);
}
const centroid = (pts) => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);

export function drawPart(part, cam) {
  if (part.kind === "ball") {
    const [x, y] = cam.proj(part.c);
    const r = part.r * cam.s;
    const core = part.extra === "antenna" ? `<circle class="lmg4-antenna-core" cx="${f1(x)}" cy="${f1(y)}" r="3.6" fill="${K.magenta}" filter="url(#lmg4-glow)"/>` : "";
    return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="url(#lmg4-ball)" stroke="${K.line}" stroke-width="1.6"/><circle cx="${f1(x - r * .3)}" cy="${f1(y - r * .35)}" r="${f1(r * .25)}" fill="#fff" fill-opacity=".18"/>${core}`;
  }
  const middle = centroid(part.faces.flatMap((face) => face.pts));
  let out = "";
  for (const face of part.faces) {
    let n = newell(face.pts);
    if (dot(n, sub(centroid(face.pts), middle)) < 0) n = mul(n, -1);
    const nv = cam.rot(n);
    if (nv[2] <= 0.015) continue;
    const projected = face.pts.map(cam.proj);
    const d = `M${projected.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L")}Z`;
    const light = Math.max(0, dot(nv, LIGHT));
    const shade = Math.min(.6, .62 * (1 - light));
    // Repère de la face : celui du décor, sinon u horizontal pour le fil du bois.
    let fr = face.decor;
    if (!fr) {
      const u = Math.abs(n[1]) > .9 ? [1, 0, 0] : unit(cross([0, 1, 0], n));
      fr = { o: face.pts[0], u, v: cross(n, u) };
    }
    // Coordonnées dans le repère (o, u, v) : u et v sont orthogonaux mais pas forcément
    // unitaires (robot réduit dans une scène), d'où la division par leur carré.
    const local = face.pts.map((p) => [dot(sub(p, fr.o), fr.u) / dot(fr.u, fr.u), dot(sub(p, fr.o), fr.v) / dot(fr.v, fr.v)]);
    const dl = `M${local.map(([a, b]) => `${f1(a)} ${f1(b)}`).join("L")}Z`;
    const grain = face.grain ? `<path d="${dl}" fill="url(#lmg4-grain)"/>` : "";
    out += `<g transform="${cam.matrix(fr.o, fr.u, fr.v)}"><path d="${dl}" fill="${face.fill}"/>${grain}${face.decor?.svg ?? ""}</g>`;
    out += `<path d="${d}" fill="#000" fill-opacity="${shade.toFixed(2)}" stroke="${K.line}" stroke-width="1.6" stroke-linejoin="round"/>`;
  }
  return out;
}

const arc = (cx, cy, r) => `M${f1(cx - .866 * r)} ${f1(cy - r / 2)}A${r} ${r} 0 0 1 ${f1(cx + .866 * r)} ${f1(cy - r / 2)}`;
const groupDepth = (parts, cam) => {
  const pts = parts.flatMap((part) => (part.kind === "ball" ? [part.c] : part.faces.flatMap((face) => face.pts)));
  return cam.rot(centroid(pts))[2];
};

/**
 * Une image du robot. Ordre de dessin : jambes (la plus lointaine d'abord), bras derrière le
 * corps, corps, bras devant, tête, écran (calque à part), antenne. Dans chaque groupe, les
 * pièces vont du bas vers le haut : la caméra est au-dessus (inclinaison ≥ 2°).
 */
export function render({ yaw = STILL.yaw, pitch = STILL.pitch, t = 0, still = false, view = VIEW, pose = null, motion = {} } = {}) {
  const cam = camera(yaw, Math.max(2, pitch), view);
  const model = buildModel(t, still, motion);
  if (pose) placeModel(model, pose);
  const ground = cam.proj([pose?.x ?? 0, 0, pose?.z ?? 0]);
  const size = pose?.scale ?? 1;
  const draw = (parts) => parts.map((part) => drawPart(part, cam)).join("");
  const bodyDepth = groupDepth(model.body, cam);
  const legs = [...model.legs].sort((a, b) => groupDepth(a, cam) - groupDepth(b, cam));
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
    + draw(model.body)
    + arms.filter(near).map((item) => draw(item.parts)).join("")
    + draw(head);
  const [bx, by] = cam.proj(model.antenna[2].c);
  const over = draw(model.antenna)
    + [16, 28, 40].map((r) => `<path class="lmg4-wave-arc" d="${arc(bx, by, r * cam.s * size)}" fill="none" stroke="${K.magenta}" stroke-width="5" stroke-linecap="round" filter="url(#lmg4-glow)"/>`).join("");
  return {
    under,
    over,
    reflet: reflet(cam, s, normal, facing),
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

/** Pose le robot dans une scène : taille, cap (degrés, 0 = face à +z), position (x, z) au sol. */
function placeModel(model, { x = 0, z = 0, heading = 0, scale = 1 }) {
  const c = Math.cos(heading * DEG) * scale, sn = Math.sin(heading * DEG) * scale;
  const fn = (p) => [x + p[0] * c + p[2] * sn, p[1] * scale, z - p[0] * sn + p[2] * c];
  const moveAll = (parts) => parts.map((part) => {
    const moved = transform(part, fn);
    if (moved.kind === "ball") moved.r = part.r * scale;
    return moved;
  });
  model.legs = model.legs.map(moveAll);
  model.arms = model.arms.map(moveAll);
  model.body = moveAll(model.body);
  model.head = moveAll(model.head);
  model.antenna = moveAll(model.antenna);
  const o = model.screen.o;
  model.screen = { o: fn(o), u: sub(fn(add(o, model.screen.u)), fn(o)), v: sub(fn(add(o, model.screen.v)), fn(o)) };
}

/** Écrit une image dans le SVG en place (calques .lmg4-under, .lmg4-over, groupe .lmg4-screen). */
export function paint(svg, options) {
  const frameOut = render(options);
  svg.querySelector(".lmg4-under").innerHTML = frameOut.under;
  svg.querySelector(".lmg4-over").innerHTML = frameOut.over;
  const screen = svg.querySelector(".lmg4-screen");
  const spot = svg.querySelector(".lmg4-reflet");
  spot?.setAttribute("transform", `translate(${f1(frameOut.reflet.x)} ${f1(frameOut.reflet.y)}) rotate(-18)`);
  spot?.setAttribute("opacity", frameOut.reflet.o.toFixed(2));
  if (frameOut.screen) {
    screen.setAttribute("transform", frameOut.screen);
    screen.removeAttribute("display");
  } else screen.setAttribute("display", "none");
}

/**
 * Plateau tournant dans la page : glisser (horizontal = tourner, vertical = incliner),
 * flèches du clavier, boutons de vue ; rotation lente tant qu'on n'y touche pas.
 * Sans mouvement (prefers-reduced-motion) : ni rotation seule, ni respiration.
 */
export function attach({ svg, button, figure, reduced }) {
  const state = { yaw: STILL.yaw, pitch: STILL.pitch, target: null, idleUntil: 0, dragging: null, visible: true, last: 0 };
  const bar = figure.querySelector("[data-robot-views]");
  const chips = [];
  const norm = (a) => ((a % 360) + 540) % 360 - 180;
  function mark() {
    for (const chip of chips) chip.setAttribute("aria-pressed", String(Math.abs(norm(state.yaw - Number(chip.dataset.yaw))) < 12));
  }
  function goTo(yaw) {
    state.target = state.yaw + norm(yaw - state.yaw);
    state.idleUntil = performance.now() + 9000;
    wake();
  }
  if (bar) {
    bar.replaceChildren();
    bar.hidden = false;
    for (const preset of PRESETS) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.dataset.yaw = String(preset.yaw);
      chip.textContent = preset.label;
      chip.addEventListener("click", () => goTo(preset.yaw));
      bar.append(chip);
      chips.push(chip);
    }
  }
  button.setAttribute("aria-label", "Changer l’humeur de Lemegéton (glisser ou flèches : tourner et incliner)");
  button.style.touchAction = "pan-y";

  let moved = 0;
  button.addEventListener("pointerdown", (event) => {
    state.dragging = { x: event.clientX, y: event.clientY };
    moved = 0;
    button.setPointerCapture?.(event.pointerId);
  });
  button.addEventListener("pointermove", (event) => {
    if (!state.dragging) return;
    const dx = event.clientX - state.dragging.x;
    const dy = event.clientY - state.dragging.y;
    state.dragging = { x: event.clientX, y: event.clientY };
    moved += Math.abs(dx) + Math.abs(dy);
    state.yaw -= dx * 0.6;
    state.pitch = Math.max(2, Math.min(38, state.pitch + dy * 0.25));
    state.target = null;
    state.idleUntil = performance.now() + 9000;
    wake();
  });
  const release = () => { state.dragging = null; };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  // Un glisser n'est pas un clic : il ne change pas l'humeur.
  button.addEventListener("click", (event) => {
    if (moved > 8) { event.stopImmediatePropagation(); event.preventDefault(); }
    moved = 0;
  }, true);
  button.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: 30, ArrowRight: -30 }[event.key];
    if (step) { goTo(state.yaw + step); event.preventDefault(); }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      state.pitch = Math.max(2, Math.min(38, state.pitch + (event.key === "ArrowUp" ? 6 : -6)));
      state.idleUntil = performance.now() + 9000;
      event.preventDefault();
      wake();
    }
  });

  let raf = 0;
  function tick(now) {
    raf = 0;
    if (!svg.isConnected) return;
    const dt = Math.min(.1, (now - (state.last || now)) / 1000);
    state.last = now;
    const moving = !reduced.matches;
    if (state.target !== null) {
      const gap = state.target - state.yaw;
      state.yaw += Math.abs(gap) < .5 ? gap : gap * Math.min(1, dt * 7);
      if (Math.abs(gap) < .5) state.target = null;
    } else if (moving && !state.dragging && now > state.idleUntil) state.yaw += dt * 16;
    paint(svg, { yaw: state.yaw, pitch: state.pitch, t: now / 1000, still: !moving });
    mark();
    if (state.visible && (moving || state.target !== null)) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      if (state.visible) wake();
    }).observe(svg);
  }
  reduced.addEventListener?.("change", wake);
  wake();
  return { goTo };
}
