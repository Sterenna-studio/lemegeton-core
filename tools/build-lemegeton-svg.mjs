// Génère gallery/lemegeton.svg : Lemegéton de face, animé en CSS, d'après la fiche
// technique « concept 04 » (palette, proportions chibi) et la pose du salut.
// Les yeux sont des grilles de pixels écrites ici en texte : on décrit l'œil gauche,
// le droit est calculé par miroir (canon/VIDEOTEX.md, règle 7) ; chaque ligne d'un
// œil est peinte (règle 1). Les noms des émotions viennent de canon/emotions.json.
// Met aussi à jour les adresses versionnées (?v=) de gallery/index.html.
// Usage : node tools/build-lemegeton-svg.mjs
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const gallery = join(root, "gallery");
const canon = JSON.parse(readFileSync(join(root, "canon", "emotions.json"), "utf8"));

// Palette de la fiche technique (01_REFERENCES/TECHNICAL_SHEETS, concept 04).
const C = {
  wood: "#8c5a28", woodLight: "#b5773a", woodDark: "#5a3b1f", line: "#2a190b",
  metalLight: "#d9d9d9", metal: "#4a4a4a", black: "#111111",
  cyan: "#00e5ff", green: "#00c853", magenta: "#ff3dff", blue: "#007bff", red: "#e53935",
  keyGreen: "#69d400", keyYellow: "#ffc400", keyOrange: "#ff8a00",
};

// Écran : x 116..260, y 134..256. Yeux de 9 × 9 pixels de 6 unités, symétriques
// autour de x = 188 (centre de l'écran, décalé à gauche par la colonne de boutons).
const PX = 6;
const SCREEN = { x: 116, y: 134, w: 144, h: 122 };
const AXIS = SCREEN.x + SCREEN.w / 2; // 188
const EYE_W = 9 * PX;
const LEFT_X = AXIS - PX - EYE_W; // 128 : 6 unités d'écart de chaque côté de l'axe
const EYE_Y = 168;
export const GAZE_MAX = PX; // regard borné à ±6 : les yeux restent dans l'écran (règle 11)

// Œil gauche (côté extérieur = gauche). Une ligne vide au milieu d'un œil serait un trou :
// les seules ouvertures voulues sont le centre de « surprise » (pupille) et le creux du « ^ ».
const SHAPES = {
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
const FACES = {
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
const emotionIds = canon.emotions.map((emotion) => emotion.id);
for (const id of emotionIds) if (!FACES[id]) throw new Error(`émotion du canon sans visage : ${id}`);

const mirror = (rows) => rows.map((row) => [...row].reverse().join(""));
function eyePath(rows, x0) {
  let d = "";
  rows.forEach((row, r) => {
    for (const match of row.matchAll(/#+/g)) d += `M${x0 + match.index * PX} ${EYE_Y + r * PX}h${match[0].length * PX}v${PX}h-${match[0].length * PX}z`;
  });
  return d;
}
const RIGHT_X = 2 * AXIS - LEFT_X - EYE_W; // 194
function faceMarkup(id) {
  const face = FACES[id];
  const left = SHAPES[face.left];
  const right = mirror(SHAPES[face.right ?? face.left]);
  const label = canon.emotions.find((emotion) => emotion.id === id)?.label.fr ?? "Clignement";
  return `<g class="lmg-face lmg-face-${id}" data-emotion="${id}" data-label="${label}"><path d="${eyePath(left, LEFT_X)}${eyePath(right, RIGHT_X)}"/></g>`;
}

// Cycle autonome (fichier ouvert seul ou dans une balise <img>) : la page, elle,
// pilote les yeux en JavaScript et coupe ce cycle (data-mode="live").
const CYCLE = [
  ["joy", 3], ["blink", .16], ["joy", 2.2], ["surprise", 1.4], ["joy", 1.6], ["blink", .16],
  ["love", 2.4], ["joy", 1.8], ["confusion", 1.8], ["blink", .16], ["joy", 2], ["excitement", 1.8],
  ["joy", 1.4], ["sleepy", 2.4], ["blink", .16], ["joy", 1],
];
const total = CYCLE.reduce((sum, [, seconds]) => sum + seconds, 0);
const pct = (seconds) => +(seconds / total * 100).toFixed(3);
function cycleKeyframes(id) {
  const stops = [];
  let t = 0;
  for (const [face, seconds] of CYCLE) {
    if (face === id) stops.push([pct(t), pct(t + seconds)]);
    t += seconds;
  }
  if (!stops.length) return "";
  const frames = ["0%{opacity:0}"];
  for (const [a, b] of stops) frames.push(`${a}%{opacity:${a === 0 ? 1 : 0}}`, `${+(a + .001).toFixed(3)}%{opacity:1}`, `${b}%{opacity:1}`, `${+(b + .001).toFixed(3)}%{opacity:0}`);
  if (stops[0][0] === 0) frames[0] = "0%{opacity:1}";
  frames.push("100%{opacity:0}");
  return `@keyframes lmg-cycle-${id}{${frames.join("")}}.lmg-face-${id}{animation:lmg-cycle-${id} ${total.toFixed(2)}s infinite}`;
}

const faceIds = [...emotionIds, "blink"];
const style = `
.lmg-face{opacity:0}.lmg-face-joy{opacity:1}
.lmg-eyes path{fill:${C.cyan}}
${Object.entries(FACES).filter(([, face]) => face.color).map(([id, face]) => `.lmg-face-${id} path{fill:${face.color}}`).join("")}
${faceIds.map(cycleKeyframes).filter(Boolean).join("\n")}
.lmg-eyes{animation:lmg-gaze ${total.toFixed(2)}s steps(1,end) infinite}
@keyframes lmg-gaze{0%{transform:none}14%{transform:translate(-${PX / 2}px,0)}22%{transform:translate(${PX / 2}px,0)}30%{transform:none}56%{transform:translate(0,-${PX / 2}px)}64%{transform:none}86%{transform:translate(0,${PX / 2}px)}96%{transform:none}}
.lmg-bot{animation:lmg-bob 3.2s ease-in-out infinite}
@keyframes lmg-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.lmg-head{transform-origin:200px 296px;animation:lmg-tilt 6.4s ease-in-out infinite}
@keyframes lmg-tilt{0%,100%{transform:rotate(0)}25%{transform:rotate(-2deg)}75%{transform:rotate(1.5deg)}}
.lmg-shadow{transform-origin:200px 480px;animation:lmg-shadow 3.2s ease-in-out infinite}
@keyframes lmg-shadow{0%,100%{transform:scaleX(1);opacity:.42}50%{transform:scaleX(.92);opacity:.3}}
.lmg-forearm{transform-origin:339px 296px;animation:lmg-wave 4.8s ease-in-out infinite}
@keyframes lmg-wave{0%,58%,100%{transform:rotate(0)}8%,24%,40%{transform:rotate(-16deg)}16%,32%,48%{transform:rotate(12deg)}}
.lmg-wave-arc{animation:lmg-signal 1.8s ease-out infinite;opacity:0}
.lmg-wave-arc:nth-of-type(2){animation-delay:.3s}.lmg-wave-arc:nth-of-type(3){animation-delay:.6s}
@keyframes lmg-signal{0%{opacity:0}25%{opacity:1}70%,100%{opacity:0}}
.lmg-antenna-core{animation:lmg-pulse 1.8s ease-in-out infinite}
@keyframes lmg-pulse{0%,100%{opacity:.55}30%{opacity:1}}
.lmg-scan{animation:lmg-scan 4.5s linear infinite}
@keyframes lmg-scan{0%{transform:translateY(-30px)}100%{transform:translateY(${SCREEN.h + 30}px)}}
.lmg-led{animation:lmg-led 2.6s steps(1,end) infinite}
@keyframes lmg-led{0%,70%{opacity:1}72%,78%{opacity:.25}80%,100%{opacity:1}}
.lmg-key-flash{animation:lmg-key 3.7s steps(1,end) infinite;opacity:0}
@keyframes lmg-key{0%,62%{opacity:0}64%,70%{opacity:1}72%,100%{opacity:0}}
.lmg[data-mode="live"] .lmg-face,.lmg[data-mode="live"] .lmg-eyes{animation:none}
.lmg[data-mode="live"] .lmg-face{opacity:0}
${emotionIds.map((id) => `.lmg[data-emotion="${id}"] .lmg-face-${id}`).join(",")}{opacity:1}
.lmg.lmg-blinking .lmg-face{opacity:0}.lmg.lmg-blinking .lmg-face-blink{opacity:1}
.lmg[data-mode="live"] .lmg-eyes{transition:transform .12s steps(2,end)}
.lmg[data-emotion="fear"] .lmg-eyes path{animation:lmg-shiver .18s steps(2,end) infinite}
@keyframes lmg-shiver{50%{transform:translateX(2px)}}
.lmg[data-emotion="excitement"] .lmg-bot{animation-duration:.8s}
.lmg[data-emotion="sleepy"] .lmg-bot{animation-duration:6s}
@media (prefers-reduced-motion:reduce){.lmg *{animation:none!important;transition:none!important}.lmg:not([data-mode="live"]) .lmg-face-joy{opacity:1}}
`.trim();

// Arcs du signal, centrés sur la boule de l'antenne (200, 58), de -150° à -30°.
const arc = (r) => `M${(200 - .866 * r).toFixed(1)} ${58 - r / 2}A${r} ${r} 0 0 1 ${(200 + .866 * r).toFixed(1)} ${58 - r / 2}`;

// Clavier : 4 rangées de 7 touches, colonne de touches de fonction, barre d'espace.
let keys = "";
for (let row = 0; row < 4; row += 1) {
  for (let col = 0; col < 7; col += 1) keys += `<rect x="${126 + col * 15}" y="${338 + row * 14}" width="12" height="10" rx="2"/>`;
}
const fnKeys = [[C.keyGreen, C.keyYellow], [C.keyOrange, C.keyYellow], [C.keyOrange, C.keyOrange], [C.metal, C.metal]];
let fn = "";
fnKeys.forEach(([a, b], row) => {
  fn += `<rect x="236" y="${338 + row * 14}" width="18" height="10" rx="2" fill="${a}"/><rect x="258" y="${338 + row * 14}" width="18" height="10" rx="2" fill="${b}"/>`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" class="lmg" data-emotion="joy" role="img" aria-labelledby="lmg-title">
<!-- Lemegéton animé : généré par tools/build-lemegeton-svg.mjs, ne pas modifier à la main. -->
<title id="lmg-title">Lemegéton, petit robot Minitel en bois, salue de la main ; ses yeux pixel changent d'humeur sur l'écran</title>
<style>
${style}
</style>
<defs>
<linearGradient id="lmg-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.woodLight}"/><stop offset=".55" stop-color="${C.wood}"/><stop offset="1" stop-color="#6e4520"/></linearGradient>
<linearGradient id="lmg-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a9a96"/><stop offset=".45" stop-color="#6a6a66"/><stop offset="1" stop-color="${C.metal}"/></linearGradient>
<linearGradient id="lmg-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c4a46"/><stop offset="1" stop-color="#262522"/></linearGradient>
<radialGradient id="lmg-crt" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#0f3036"/><stop offset=".7" stop-color="#071416"/><stop offset="1" stop-color="#030809"/></radialGradient>
<linearGradient id="lmg-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.cyan}" stop-opacity="0"/><stop offset=".5" stop-color="${C.cyan}" stop-opacity=".13"/><stop offset="1" stop-color="${C.cyan}" stop-opacity="0"/></linearGradient>
<pattern id="lmg-lines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000" fill-opacity=".35"/></pattern>
<clipPath id="lmg-screen"><rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}" rx="13"/></clipPath>
<filter id="lmg-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<ellipse class="lmg-shadow" cx="200" cy="480" rx="112" ry="10" fill="#000" opacity=".42"/>
<g class="lmg-bot" stroke="${C.line}" stroke-width="2" stroke-linejoin="round">
<g class="lmg-legs">
<rect x="142" y="408" width="40" height="40" rx="6" fill="url(#lmg-wood)"/><rect x="218" y="408" width="40" height="40" rx="6" fill="url(#lmg-wood)"/>
<circle cx="146" cy="430" r="5" fill="url(#lmg-dark)"/><circle cx="254" cy="430" r="5" fill="url(#lmg-dark)"/>
<path d="M132 452q0-10 10-10h40q10 0 12 10l2 16h-66z" fill="url(#lmg-wood)"/><path d="M206 452q2-10 12-10h40q10 0 10 10v16h-66z" fill="url(#lmg-wood)"/>
<rect x="128" y="466" width="70" height="8" rx="3" fill="url(#lmg-dark)"/><rect x="202" y="466" width="70" height="8" rx="3" fill="url(#lmg-dark)"/>
</g>
<g class="lmg-arm-left" transform="rotate(8 104 334)">
<circle cx="104" cy="334" r="16" fill="url(#lmg-dark)"/>
<rect x="70" y="340" width="36" height="36" rx="8" fill="url(#lmg-wood)"/>
<rect x="72" y="374" width="32" height="10" rx="3" fill="url(#lmg-metal)"/>
<rect x="67" y="382" width="42" height="36" rx="8" fill="url(#lmg-wood)"/>
<rect x="69" y="416" width="38" height="30" rx="8" fill="url(#lmg-dark)"/>
<path d="M78 428h20M78 436h20" stroke="#18171a" fill="none"/>
</g>
<g class="lmg-arm-right">
<circle cx="296" cy="334" r="16" fill="url(#lmg-dark)"/>
<rect x="0" y="-17" width="58" height="34" rx="9" fill="url(#lmg-wood)" transform="translate(296 334) rotate(-40)"/>
<g class="lmg-forearm">
<rect x="322" y="236" width="34" height="60" rx="8" fill="url(#lmg-wood)"/>
<rect x="320" y="228" width="38" height="10" rx="3" fill="url(#lmg-metal)"/>
<rect x="308" y="203" width="10" height="22" rx="4" fill="url(#lmg-dark)" transform="rotate(-28 313 214)"/>
<rect x="319" y="174" width="9" height="26" rx="4" fill="url(#lmg-dark)"/><rect x="330" y="168" width="9" height="32" rx="4" fill="url(#lmg-dark)"/>
<rect x="341" y="170" width="9" height="30" rx="4" fill="url(#lmg-dark)"/><rect x="352" y="178" width="9" height="24" rx="4" fill="url(#lmg-dark)"/>
<rect x="316" y="196" width="46" height="34" rx="8" fill="url(#lmg-dark)"/>
</g>
<circle cx="339" cy="296" r="13" fill="url(#lmg-metal)"/>
</g>
<g class="lmg-body">
<rect x="104" y="300" width="192" height="114" rx="18" fill="url(#lmg-wood)"/>
<path d="M120 308h160" stroke="${C.woodLight}" stroke-opacity=".6" fill="none"/>
<path d="M112 360c30-6 50 4 80-2M206 396c26-4 46 2 76-4" stroke="${C.woodDark}" stroke-opacity=".45" fill="none"/>
<rect x="118" y="316" width="164" height="88" rx="8" fill="#3a2513" fill-opacity=".55"/>
<rect x="124" y="321" width="44" height="12" rx="2" fill="${C.black}"/>
<text x="146" y="330" font-family="Verdana, sans-serif" font-size="7.5" fill="${C.metalLight}" stroke="none" text-anchor="middle" letter-spacing=".5">MINITEL</text>
<g fill="url(#lmg-dark)" stroke-width="1.2">${keys}${fn}<rect x="140" y="394" width="80" height="7" rx="2"/></g>
<rect class="lmg-key-flash" x="236" y="338" width="18" height="10" rx="2" fill="#d8ff9a" stroke="none"/>
</g>
<rect x="168" y="286" width="64" height="20" rx="4" fill="url(#lmg-dark)"/>
<path d="M178 292v8M190 292v8M202 292v8M214 292v8" stroke="#141312" fill="none"/>
<g class="lmg-head">
<g class="lmg-antenna">
<path class="lmg-wave-arc" d="${arc(16)}" fill="none" stroke="${C.magenta}" stroke-width="5" stroke-linecap="round" filter="url(#lmg-glow)"/>
<path class="lmg-wave-arc" d="${arc(28)}" fill="none" stroke="${C.magenta}" stroke-width="5" stroke-linecap="round" filter="url(#lmg-glow)"/>
<path class="lmg-wave-arc" d="${arc(40)}" fill="none" stroke="${C.magenta}" stroke-width="5" stroke-linecap="round" filter="url(#lmg-glow)"/>
<rect x="197" y="62" width="6" height="38" rx="2" fill="url(#lmg-metal)"/>
<rect x="184" y="96" width="32" height="11" rx="3" fill="url(#lmg-dark)"/>
<circle cx="200" cy="58" r="8" fill="#222"/>
<circle class="lmg-antenna-core" cx="200" cy="58" r="3.5" fill="${C.magenta}" stroke="none" filter="url(#lmg-glow)"/>
</g>
<rect x="94" y="110" width="224" height="184" rx="28" fill="${C.woodDark}"/>
<rect x="88" y="104" width="224" height="184" rx="28" fill="url(#lmg-wood)"/>
<path d="M98 150c20 10 6 40 2 70M300 140c-6 14 4 30-2 44M120 278c40-6 90 4 150-4" stroke="${C.woodDark}" stroke-opacity=".4" fill="none"/>
<path d="M112 112h176" stroke="${C.woodLight}" stroke-opacity=".7" fill="none"/>
<rect x="102" y="120" width="172" height="150" rx="20" fill="url(#lmg-metal)"/>
<rect x="112" y="130" width="152" height="130" rx="15" fill="#151816" stroke="${C.green}" stroke-opacity=".75" stroke-width="2"/>
<g clip-path="url(#lmg-screen)" stroke="none">
<rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg-crt)"/>
<g class="lmg-eyes" filter="url(#lmg-glow)">
${faceIds.map(faceMarkup).join("\n")}
</g>
<rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg-lines)"/>
<rect class="lmg-scan" x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="26" fill="url(#lmg-band)"/>
<path d="M${SCREEN.x} ${SCREEN.y}h70l-40 34h-30z" fill="#fff" fill-opacity=".05"/>
</g>
<g stroke-width="1.5">
<rect x="282" y="140" width="18" height="14" rx="3" fill="url(#lmg-dark)"/>
<rect x="282" y="160" width="18" height="14" rx="3" fill="url(#lmg-dark)"/>
<rect x="282" y="180" width="18" height="14" rx="3" fill="url(#lmg-dark)"/>
<rect x="282" y="200" width="18" height="14" rx="3" fill="${C.blue}"/>
<rect x="282" y="220" width="18" height="14" rx="3" fill="url(#lmg-dark)"/>
<circle class="lmg-led" cx="291" cy="227" r="3.2" fill="${C.red}" stroke="none" filter="url(#lmg-glow)"/>
</g>
<g fill="#2b2620" stroke="none"><circle cx="100" cy="118" r="3"/><circle cx="300" cy="118" r="3"/><circle cx="100" cy="276" r="3"/><circle cx="300" cy="276" r="3"/></g>
</g>
</g>
</svg>
`;

const out = join(gallery, "lemegeton.svg");
writeFileSync(out, svg);

// Adresses versionnées : Cloudflare garde .js, .css et les images plusieurs jours.
const version = (file) => createHash("sha256").update(readFileSync(file, "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 10);
const indexPath = join(gallery, "index.html");
let html = readFileSync(indexPath, "utf8");
for (const name of ["lemegeton.svg", "styles.css", "app.js"]) {
  const pattern = new RegExp(`\\./${name.replace(".", "\\.")}(\\?v=[0-9a-f]+)?"`, "g");
  html = html.replace(pattern, `./${name}?v=${version(join(gallery, name))}"`);
}
writeFileSync(indexPath, html);
console.log(`gallery/lemegeton.svg : ${(svg.length / 1024).toFixed(1)} Kio, ${emotionIds.length} émotions + clignement, cycle de ${total.toFixed(1)} s`);
