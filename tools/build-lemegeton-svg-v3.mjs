// Génère gallery/lemegeton-v3.svg : Lemegéton v3, pseudo-modèle 3D (gallery/lemegeton-v3.js),
// vu de trois quarts avant. Seul ou en <img>, il respire et fait défiler ses humeurs ; dans la
// page, le même module le fait tourner (glisser, flèches, boutons de vue).
// La v1 et la v2 sont gardées telles quelles pour voir l'évolution.
// Usage : node tools/build-lemegeton-svg-v3.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { C, emotionIds, faceColors, faceIds, faceMarkup, gallery, versionPages } from "./lemegeton/common.mjs";

const { SCREEN, STILL, VIEW, render } = await import(pathToFileURL(join(gallery, "lemegeton-v3.js")).href);

// Yeux : mêmes positions que la v2, dans le repère de l'écran (150 × 112).
const PX = 6;
const AXIS = SCREEN.w / 2;
const LEFT_X = AXIS - PX - 9 * PX; // 15
const RIGHT_X = AXIS + PX; // 81
const EYE_Y = SCREEN.h / 2 - 4.5 * PX; // 29

const still = render({ ...STILL, still: true });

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
  return `@keyframes lmg3-cycle-${id}{${frames.join("")}}.lmg3 .lmg-face-${id}{animation:lmg3-cycle-${id} ${total.toFixed(2)}s infinite}`;
}

const style = `
.lmg3 .lmg-face{opacity:0}.lmg3 .lmg-face-joy{opacity:1}
.lmg3 .lmg-eyes path{fill:${C.cyan}}
${faceColors().replace(/\.lmg-face-/g, ".lmg3 .lmg-face-")}
${faceIds.map(cycleKeyframes).filter(Boolean).join("\n")}
.lmg3:not([data-mode="live"]) .lmg3-bot{animation:lmg3-bob 3.4s ease-in-out infinite}
@keyframes lmg3-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.lmg3 .lmg3-wave-arc{animation:lmg3-signal 1.8s ease-out infinite;opacity:0}
.lmg3 .lmg3-wave-arc:nth-of-type(2){animation-delay:.3s}.lmg3 .lmg3-wave-arc:nth-of-type(3){animation-delay:.6s}
@keyframes lmg3-signal{0%{opacity:0}25%{opacity:1}70%,100%{opacity:0}}
.lmg3 .lmg3-antenna-core{animation:lmg3-pulse 1.8s ease-in-out infinite}
@keyframes lmg3-pulse{0%,100%{opacity:.55}30%{opacity:1}}
.lmg3 .lmg3-scan{animation:lmg3-scan 4.5s linear infinite}
@keyframes lmg3-scan{0%{transform:translateY(-30px)}100%{transform:translateY(${SCREEN.h + 30}px)}}
.lmg3 .lmg3-led{animation:lmg3-led 2.6s steps(1,end) infinite}
@keyframes lmg3-led{0%,70%{opacity:1}72%,78%{opacity:.2}80%,100%{opacity:1}}
.lmg3 .lmg3-key-flash{animation:lmg3-key 3.7s steps(1,end) infinite;opacity:0}
@keyframes lmg3-key{0%,62%{opacity:0}64%,70%{opacity:1}72%,100%{opacity:0}}
.lmg.lmg3[data-mode="live"] .lmg-face,.lmg.lmg3[data-mode="live"] .lmg-eyes{animation:none}
.lmg.lmg3[data-mode="live"] .lmg-face{opacity:0}
${emotionIds.map((id) => `.lmg.lmg3[data-emotion="${id}"] .lmg-face-${id}`).join(",")}{opacity:1}
.lmg.lmg3.lmg-blinking .lmg-face{opacity:0}.lmg.lmg3.lmg-blinking .lmg-face-blink{opacity:1}
.lmg.lmg3[data-mode="live"] .lmg-eyes{transition:transform .12s steps(2,end)}
.lmg3[data-emotion="fear"] .lmg-eyes path{animation:lmg3-shiver .18s steps(2,end) infinite}
@keyframes lmg3-shiver{50%{transform:translateX(2px)}}
.lmg3.lmg-truescreen .lmg-eyes{visibility:hidden}
@media (prefers-reduced-motion:reduce){.lmg3 *{animation:none!important;transition:none!important}.lmg3:not([data-mode="live"]) .lmg-face-joy{opacity:1}}
`.trim();

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW.width} ${VIEW.height}" class="lmg lmg3" data-emotion="joy" role="img" aria-labelledby="lmg3-title">
<!-- Lemegéton v3, pseudo-modèle 3D : généré par tools/build-lemegeton-svg-v3.mjs depuis gallery/lemegeton-v3.js, ne pas modifier à la main. -->
<title id="lmg3-title">Lemegéton v3, petit robot Minitel en bois en volume, vu de trois quarts avant</title>
<style>
${style}
</style>
<defs>
<pattern id="lmg3-grain" width="56" height="11" patternUnits="userSpaceOnUse"><path d="M0 3q14-2.2 28 0t28 0M0 8.5q10 1.6 22 0t34 .4" stroke="#5a3b1f" stroke-opacity=".32" stroke-width="1" fill="none"/></pattern>
<radialGradient id="lmg3-ball" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5a5955"/><stop offset=".5" stop-color="#262523"/><stop offset="1" stop-color="#0d0d0c"/></radialGradient>
<radialGradient id="lmg3-crt" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#0f3036"/><stop offset=".7" stop-color="#071416"/><stop offset="1" stop-color="#030809"/></radialGradient>
<linearGradient id="lmg3-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.cyan}" stop-opacity="0"/><stop offset=".5" stop-color="${C.cyan}" stop-opacity=".13"/><stop offset="1" stop-color="${C.cyan}" stop-opacity="0"/></linearGradient>
<pattern id="lmg3-lines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000" fill-opacity=".35"/></pattern>
<clipPath id="lmg3-screen"><rect x="0" y="0" width="${SCREEN.w}" height="${SCREEN.h}" rx="11"/></clipPath>
<filter id="lmg3-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g class="lmg3-bot">
<g class="lmg3-under">${still.under}</g>
<g class="lmg3-screen" transform="${still.screen}">
<g clip-path="url(#lmg3-screen)">
<rect class="lmg-screen-box" width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg3-crt)"/>
<g class="lmg-eyes" filter="url(#lmg3-glow)">
${faceIds.map((id) => faceMarkup(id, { leftX: LEFT_X, rightX: RIGHT_X, y: EYE_Y, px: PX })).join("\n")}
</g>
<rect width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg3-lines)"/>
<rect class="lmg3-scan" width="${SCREEN.w}" height="24" fill="url(#lmg3-band)"/>
<path d="M0 0h74l-44 32h-30z" fill="#fff" fill-opacity=".06"/>
</g>
</g>
<g class="lmg3-over">${still.over}</g>
</g>
</svg>
`;

writeFileSync(join(gallery, "lemegeton-v3.svg"), svg);
versionPages();
console.log(`gallery/lemegeton-v3.svg : ${(svg.length / 1024).toFixed(1)} Kio, trois quarts avant (${STILL.yaw}°, ${STILL.pitch}°), ${emotionIds.length} émotions + clignement`);
