// Génère gallery/lemegeton-v5.svg : Lemegéton v5, la v4 avec plus de relief et des parties
// séparables (gallery/lemegeton-v5.js), vu de trois quarts avant. Copie de
// tools/build-lemegeton-svg-v4.mjs, qui reste en place, comme les versions d'avant. Chaque
// partie (tête, antenne, corps, bras, jambes) est un groupe <g data-partie="…">.
// Usage : node tools/build-lemegeton-svg-v5.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { C, emotionIds, faceColors, faceIds, faceMarkup, gallery, versionPages } from "./lemegeton/common.mjs";

const { SCREEN, STILL, TEXTURE, VIEW, matriceTexture, render } = await import(pathToFileURL(join(gallery, "lemegeton-v5.js")).href);

// Yeux : mêmes positions que la v2, dans le repère de l'écran (150 × 112).
const PX = 6;
const AXIS = SCREEN.w / 2;
const LEFT_X = AXIS - PX - 9 * PX; // 15
const RIGHT_X = AXIS + PX; // 81
const EYE_Y = SCREEN.h / 2 - 4.5 * PX; // 29

const still = render({ ...STILL, still: true });

// Contour de la vitre en tonneau : bords bombés vers l'extérieur, coins rentrés de 4 unités.
function barrel(w, h, b = 4, r = 16) {
  return `M${r} ${b}Q${w / 2} ${-b} ${w - r} ${b}Q${w - b} ${b} ${w - b} ${r}Q${w + b} ${h / 2} ${w - b} ${h - r}`
    + `Q${w - b} ${h - b} ${w - r} ${h - b}Q${w / 2} ${h + b} ${r} ${h - b}Q${b} ${h - b} ${b} ${h - r}Q${-b} ${h / 2} ${b} ${r}Q${b} ${b} ${r} ${b}Z`;
}
const GLASS = barrel(SCREEN.w, SCREEN.h);

// Carte de la bosse pour la texture de l'écran : b = sin(π t) du haut au bas de la vitre (le
// profil du prisme « glass »), dans le canal rouge. Le filtre en tire le déplacement.
const carte = `<svg xmlns="http://www.w3.org/2000/svg" width="${SCREEN.w}" height="${SCREEN.h}"><linearGradient id="b" x1="0" y1="0" x2="0" y2="1">${Array.from({ length: 17 }, (_, i) => {
  const v = Math.round(255 * Math.sin(Math.PI * i / 16));
  return `<stop offset="${(i / 16).toFixed(4)}" stop-color="rgb(${v},${v},${v})"/>`;
}).join("")}</linearGradient><rect width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#b)"/></svg>`;
const TEXTURE_FILTRE = `<filter id="lmg5-texture" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="-20" y="-20" width="${SCREEN.w + 40}" height="${SCREEN.h + 40}" color-interpolation-filters="sRGB">
<feImage href="data:image/svg+xml,${encodeURIComponent(carte)}" x="0" y="0" width="${SCREEN.w}" height="${SCREEN.h}" preserveAspectRatio="none" result="carte"/>
<feColorMatrix in="carte" type="matrix" values="${matriceTexture(still.bombe)}" result="deplacement"/>
<feDisplacementMap in="SourceGraphic" in2="deplacement" scale="${TEXTURE}" xChannelSelector="R" yChannelSelector="G"/>
</filter>`;

// Humeurs du SVG seul (même cycle que la v2, en continu).
const CYCLE = [["joy", 1.6], ["blink", .16], ["joy", 1.2], ["love", 1.6], ["joy", 1.44], ["surprise", 3], ["joy", 2], ["blink", .16], ["joy", 2], ["excitement", 2], ["joy", .84], ["sleepy", 2.2], ["joy", 2.8]];
const total = CYCLE.reduce((sum, [, seconds]) => sum + seconds, 0);
function cycleKeyframes(id) {
  const pct = (seconds) => +(seconds / total * 100).toFixed(3);
  const stops = [];
  let t = 0;
  for (const [face, seconds] of CYCLE) {
    if (face === id) stops.push([pct(t), pct(t + seconds)]);
    t += seconds;
  }
  if (!stops.length) return "";
  const frames = [stops[0][0] === 0 ? "0%{opacity:1}" : "0%{opacity:0}"];
  for (const [a, b] of stops) frames.push(`${a}%{opacity:${a === 0 ? 1 : 0}}`, `${+(a + .001).toFixed(3)}%{opacity:1}`, `${b}%{opacity:1}`, `${+(b + .001).toFixed(3)}%{opacity:0}`);
  frames.push("100%{opacity:0}");
  return `@keyframes lmg5-cycle-${id}{${frames.join("")}}.lmg5 .lmg-face-${id}{animation:lmg5-cycle-${id} ${total.toFixed(2)}s infinite}`;
}

const style = `
.lmg5 .lmg-face{opacity:0}.lmg5 .lmg-face-joy{opacity:1}
.lmg5 .lmg-eyes path{fill:${C.cyan}}
${faceColors().replace(/\.lmg-face-/g, ".lmg5 .lmg-face-")}
${faceIds.map(cycleKeyframes).filter(Boolean).join("\n")}
.lmg5:not([data-mode="live"]) .lmg5-bot{animation:lmg5-bob 3.4s ease-in-out infinite}
@keyframes lmg5-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.lmg5 .lmg5-wave-arc{animation:lmg5-signal 1.8s ease-out infinite;opacity:0}
.lmg5 .lmg5-wave-arc:nth-of-type(2){animation-delay:.3s}.lmg5 .lmg5-wave-arc:nth-of-type(3){animation-delay:.6s}
@keyframes lmg5-signal{0%{opacity:0}25%{opacity:1}70%,100%{opacity:0}}
.lmg5 .lmg5-antenna-core{animation:lmg5-pulse 1.8s ease-in-out infinite}
@keyframes lmg5-pulse{0%,100%{opacity:.55}30%{opacity:1}}
.lmg5 .lmg5-scan{animation:lmg5-scan 4.5s linear infinite}
@keyframes lmg5-scan{0%{transform:translateY(-30px)}100%{transform:translateY(${SCREEN.h + 30}px)}}
.lmg5 .lmg5-led{animation:lmg5-led 2.6s steps(1,end) infinite}
@keyframes lmg5-led{0%,70%{opacity:1}72%,78%{opacity:.2}80%,100%{opacity:1}}
.lmg5 .lmg5-key-flash{animation:lmg5-key 3.7s steps(1,end) infinite;opacity:0}
@keyframes lmg5-key{0%,62%{opacity:0}64%,70%{opacity:1}72%,100%{opacity:0}}
.lmg.lmg5[data-mode="live"] .lmg-face,.lmg.lmg5[data-mode="live"] .lmg-eyes{animation:none}
.lmg.lmg5[data-mode="live"] .lmg-face{opacity:0}
${emotionIds.map((id) => `.lmg.lmg5[data-emotion="${id}"] .lmg-face-${id}`).join(",")}{opacity:1}
.lmg.lmg5.lmg-blinking .lmg-face{opacity:0}.lmg.lmg5.lmg-blinking .lmg-face-blink{opacity:1}
.lmg.lmg5[data-mode="live"] .lmg-eyes{transition:transform .12s steps(2,end)}
.lmg5[data-emotion="fear"] .lmg-eyes path{animation:lmg5-shiver .18s steps(2,end) infinite}
@keyframes lmg5-shiver{50%{transform:translateX(2px)}}
.lmg5.lmg-truescreen .lmg-eyes{visibility:hidden}
@media (prefers-reduced-motion:reduce){.lmg5 *{animation:none!important;transition:none!important}.lmg5:not([data-mode="live"]) .lmg-face-joy{opacity:1}}
`.trim();

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW.width} ${VIEW.height}" class="lmg lmg5" data-emotion="joy" role="img" aria-labelledby="lmg5-title">
<!-- Lemegéton v5, relief et parties séparées : généré par tools/build-lemegeton-svg-v5.mjs depuis gallery/lemegeton-v5.js, ne pas modifier à la main. -->
<title id="lmg5-title">Lemegéton v5, petit robot Minitel en bois en relief, à l’écran bombé, vu de trois quarts avant</title>
<style>
${style}
</style>
<defs>
<pattern id="lmg5-grain" width="56" height="11" patternUnits="userSpaceOnUse"><path d="M0 3q14-2.2 28 0t28 0M0 8.5q10 1.6 22 0t34 .4" stroke="#5a3b1f" stroke-opacity=".32" stroke-width="1" fill="none"/></pattern>
<radialGradient id="lmg5-ball" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5a5955"/><stop offset=".5" stop-color="#262523"/><stop offset="1" stop-color="#0d0d0c"/></radialGradient>
<radialGradient id="lmg5-crt" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#0f3036"/><stop offset=".7" stop-color="#071416"/><stop offset="1" stop-color="#030809"/></radialGradient>
<linearGradient id="lmg5-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.cyan}" stop-opacity="0"/><stop offset=".5" stop-color="${C.cyan}" stop-opacity=".13"/><stop offset="1" stop-color="${C.cyan}" stop-opacity="0"/></linearGradient>
<pattern id="lmg5-lines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000" fill-opacity=".35"/></pattern>
<clipPath id="lmg5-screen"><rect x="0" y="0" width="${SCREEN.w}" height="${SCREEN.h}" rx="11"/></clipPath>
<clipPath id="lmg5-verre"><path d="${GLASS}"/></clipPath>
<radialGradient id="lmg5-bombe" cx=".5" cy=".5" r=".62"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
<radialGradient id="lmg5-lueur"><stop offset="0" stop-color="#e8fffb" stop-opacity=".34"/><stop offset=".45" stop-color="#bff7ee" stop-opacity=".12"/><stop offset="1" stop-color="#bff7ee" stop-opacity="0"/></radialGradient>
${TEXTURE_FILTRE}
<filter id="lmg5-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g class="lmg5-bot">
<g class="lmg5-under">${still.under}</g>
<g class="lmg5-screen" transform="${still.screen}">
<g clip-path="url(#lmg5-verre)">
<g class="lmg5-texture" filter="url(#lmg5-texture)">
<rect class="lmg-screen-box" width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg5-crt)"/>
<g class="lmg-eyes" filter="url(#lmg5-glow)">
${faceIds.map((id) => faceMarkup(id, { leftX: LEFT_X, rightX: RIGHT_X, y: EYE_Y, px: PX })).join("\n")}
</g>
<rect width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg5-lines)"/>
<rect class="lmg5-scan" width="${SCREEN.w}" height="24" fill="url(#lmg5-band)"/>
</g>
<rect width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg5-bombe)"/>
<g class="lmg5-reflet" transform="translate(${still.reflet.x.toFixed(1)} ${still.reflet.y.toFixed(1)}) rotate(-18)" opacity="${still.reflet.o.toFixed(2)}"><ellipse rx="38" ry="21" fill="url(#lmg5-lueur)"/><ellipse cx="-6" cy="-4" rx="9" ry="3.6" fill="#fff" fill-opacity=".22"/></g>
</g>
<path class="lmg5-bord" d="M0 0H${SCREEN.w}V${SCREEN.h}H0Z${GLASS}" fill="#151816" fill-rule="evenodd"/>
<path d="${GLASS}" fill="none" stroke="#050706" stroke-width="2.4" stroke-opacity=".85"/>
</g>
<g class="lmg5-over">${still.over}</g>
</g>
</svg>
`;

writeFileSync(join(gallery, "lemegeton-v5.svg"), svg);
versionPages();
console.log(`gallery/lemegeton-v5.svg : ${(svg.length / 1024).toFixed(1)} Kio, 7 parties, trois quarts avant (${STILL.yaw}°, ${STILL.pitch}°), ${emotionIds.length} émotions + clignement`);
