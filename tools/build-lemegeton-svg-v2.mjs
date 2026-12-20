// Génère gallery/lemegeton-v2.svg : Lemegéton v2, en quatre vues orthographiques (face,
// profil droit, dos, profil gauche) pour travailler la profondeur, d'après la fiche technique
// « concept 04 » (proportions en mm, ×4 unités) et le modèle texturé (02_SOURCES_3D) : épaules
// en boules noires, bras segmentés, et des jambes reliées au corps comme sur le modèle
// (articulation de hanche, tibia en bois, disque de cheville, botte à semelle sombre).
// La v1 (tools/build-lemegeton-svg.mjs) est gardée telle quelle pour voir l'évolution.
//
// Seul ou en <img>, le SVG tourne de vue en vue (écrasement horizontal = demi-tour) et fait
// défiler ses humeurs ; la page le pilote en JavaScript (data-mode="live", data-view).
// Toutes ses règles CSS sont préfixées par .lmg2 : la v1 et la v2 cohabitent dans une page.
// Usage : node tools/build-lemegeton-svg-v2.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { C, emotionIds, faceColors, faceIds, faceMarkup, gallery, versionPages } from "./lemegeton/common.mjs";

// Hauteurs de la fiche (mm) → y = 490 − 4 × mm. Sol à y = 490.
const GROUND = 490;
const y = (mm) => GROUND - 4 * mm;
const HEAD = { top: y(88), bottom: y(46) }; // 138..306
// Écran de face : 150 × 112 (4:3, comme un Minitel), centré sur x = 187 (boutons à droite).
const SCREEN = { x: 112, y: 166, w: 150, h: 112 };
const PX = 6;
const AXIS = SCREEN.x + SCREEN.w / 2; // 187
const LEFT_X = AXIS - PX - 9 * PX; // 127
const RIGHT_X = AXIS + PX; // 193
const EYE_Y = SCREEN.y + SCREEN.h / 2 - 4.5 * PX; // 195
// Regard borné à ±6 (un pixel d'œil) : x 121..253 et y 189..255 restent dans l'écran (règle 11).

const VIEWS = [["face", 6], ["droite", 3], ["dos", 3], ["gauche", 3]];
const VIEW_LABELS = { face: "Face", droite: "Profil droit", dos: "Dos", gauche: "Profil gauche" };

const stroke = `stroke="${C.line}" stroke-width="2" stroke-linejoin="round"`;
const arc = (cx, cy, r) => `M${(cx - .866 * r).toFixed(1)} ${cy - r / 2}A${r} ${r} 0 0 1 ${(cx + .866 * r).toFixed(1)} ${cy - r / 2}`;

// Antenne (vue de face, de dos et de profil : même silhouette, socle cylindrique).
const antenna = `
<g class="lmg2-antenna">
${[16, 28, 40].map((r) => `<path class="lmg2-wave-arc" d="${arc(200, 100, r)}" fill="none" stroke="${C.magenta}" stroke-width="5" stroke-linecap="round" filter="url(#lmg2-glow)"/>`).join("\n")}
<path d="M193 134 197 108h6l4 26z" fill="url(#lmg2-dark)" ${stroke}/>
<rect x="178" y="128" width="44" height="12" rx="4" fill="url(#lmg2-dark)" ${stroke}/>
<circle cx="200" cy="100" r="9" fill="url(#lmg2-ball)" ${stroke}/>
<circle class="lmg2-antenna-core" cx="200" cy="100" r="3.5" fill="${C.magenta}" filter="url(#lmg2-glow)"/>
</g>`;

// Bras de face / de dos : épaule en boule noire, bloc haut, coude, avant-bras cerclé, main en bois.
// Dessiné pointant vers le bas depuis l'épaule (0, 0), puis tourné vers l'extérieur.
const armDown = `
<rect x="-15" y="8" width="30" height="34" rx="6" fill="url(#lmg2-wood)" ${stroke}/>
<path d="M-15 25h30" stroke="${C.woodDark}" stroke-opacity=".6" fill="none"/>
<rect x="-12" y="40" width="24" height="9" rx="3" fill="url(#lmg2-dark)" ${stroke}/>
<rect x="-17" y="47" width="34" height="30" rx="7" fill="url(#lmg2-wood)" ${stroke}/>
<path d="M-17 56h34M-17 68h34" stroke="${C.woodDark}" stroke-opacity=".6" fill="none"/>
<rect x="-14" y="75" width="28" height="6" rx="2" fill="url(#lmg2-dark)" ${stroke}/>
<rect x="-16" y="79" width="32" height="20" rx="6" fill="url(#lmg2-wood)" ${stroke}/>
<g fill="url(#lmg2-wood)" ${stroke}><rect x="-16" y="95" width="8" height="15" rx="3.5"/><rect x="-7" y="96" width="8" height="17" rx="3.5"/><rect x="2" y="96" width="8" height="16" rx="3.5"/><rect x="11" y="83" width="8" height="15" rx="3.5" transform="rotate(-20 15 90)"/></g>
<circle r="20" fill="url(#lmg2-ball)" ${stroke}/>
<circle cx="-6" cy="-7" r="5" fill="#fff" fill-opacity=".18"/>`;

// Jambe de face / de dos, centrée sur x = 0 : hanche (sous le corps), tibia, cheville, botte.
// `back` : de dos, pas de repères orange sur la semelle mais un talon.
const leg = (back) => `
<rect x="-22" y="${y(22)}" width="44" height="16" rx="5" fill="url(#lmg2-dark)" ${stroke}/>
<path d="M-22 ${y(22) + 8}h44" stroke="#6b6863" fill="none" stroke-width="1.5"/>
<path d="M-20 ${y(18)}h40l4 38h-48z" fill="url(#lmg2-wood)" ${stroke}/>
<path d="M-20 ${y(18) + 12}h40" stroke="${C.woodDark}" stroke-opacity=".55" fill="none"/>
<g fill="#2b2620"><circle cx="-13" cy="${y(18) + 6}" r="2"/><circle cx="13" cy="${y(18) + 6}" r="2"/></g>
<path d="M-34 ${y(11) + 4}q0-8 8-8h52q8 0 8 8v30h-68z" fill="url(#lmg2-wood)" ${stroke}/>
<path d="M-34 ${y(11) + 16}h68" stroke="${C.woodLight}" stroke-opacity=".5" fill="none"/>
<rect x="-38" y="${GROUND - 12}" width="76" height="12" rx="3" fill="url(#lmg2-dark)" ${stroke}/>
${back ? `<rect x="-14" y="${GROUND - 20}" width="28" height="8" rx="2" fill="url(#lmg2-dark)" ${stroke}/>` : `<g fill="${C.keyOrange}" stroke="none"><rect x="-28" y="${GROUND - 9}" width="6" height="5" rx="1"/><rect x="22" y="${GROUND - 9}" width="6" height="5" rx="1"/></g>`}`;

// Bords biseautés : un trait clair en haut à gauche et sombre en bas à droite donnent le relief.
const bevel = (x, yy, w, h, r) => `<path d="M${x + r} ${yy + 3}h${w - 2 * r}M${x + 3} ${yy + r}v${h - 2 * r}" stroke="${C.woodLight}" stroke-opacity=".75" stroke-width="2" fill="none"/><path d="M${x + r} ${yy + h - 3}h${w - 2 * r}M${x + w - 3} ${yy + r}v${h - 2 * r}" stroke="${C.woodDark}" stroke-opacity=".7" stroke-width="2" fill="none"/>`;
const screws = (xs, ys) => `<g fill="#2b2620">${xs.flatMap((sx) => ys.map((sy) => `<circle cx="${sx}" cy="${sy}" r="3"/>`)).join("")}</g>`;

// Clavier de face : 4 rangées de 7 touches, touches de fonction colorées, barre d'espace.
function keyboard() {
  const colors = [
    [0, 0, 0, 0, 0, C.keyGreen, C.keyYellow],
    [0, 0, 0, 0, 0, 0, C.keyYellow],
    [0, 0, 0, 0, 0, 0, C.keyOrange],
  ];
  let keys = "";
  colors.forEach((row, r) => row.forEach((color, c) => {
    keys += `<rect x="${121 + c * 22}" y="${332 + r * 17}" width="18" height="13" rx="3" fill="${color || "url(#lmg2-key)"}"/>`;
  }));
  keys += `<rect x="121" y="383" width="18" height="13" rx="3" fill="url(#lmg2-key)"/><rect x="143" y="383" width="62" height="13" rx="3" fill="url(#lmg2-key)"/>`;
  for (const c of [4, 5, 6]) keys += `<rect x="${121 + c * 22}" y="383" width="18" height="13" rx="3" fill="url(#lmg2-key)"/>`;
  return `<g stroke="${C.black}" stroke-width="1.4">${keys}</g><rect class="lmg2-key-flash" x="231" y="332" width="18" height="13" rx="3" fill="#d8ff9a"/>`;
}

const faceView = `
<g class="lmg2-view lmg2-view-face" data-view="face" data-label="${VIEW_LABELS.face}">
${[[98, 14], [302, -14]].map(([x, angle]) => `<g transform="translate(${x} 336) rotate(${angle})${angle < 0 ? " scale(-1 1)" : ""}">${armDown}</g>`).join("\n")}
<g transform="translate(158 0)">${leg(false)}</g><g transform="translate(242 0)">${leg(false)}</g>
<rect x="108" y="${y(43)}" width="184" height="90" rx="12" fill="url(#lmg2-wood)" ${stroke}/>
${bevel(108, y(43), 184, 90, 12)}
${keyboard()}
<rect x="170" y="${HEAD.bottom - 4}" width="60" height="16" rx="4" fill="url(#lmg2-dark)" ${stroke}/>
<g class="lmg2-head">
${antenna}
<rect x="80" y="196" width="10" height="34" rx="3" fill="url(#lmg2-wood-side)" ${stroke}/><rect x="310" y="196" width="10" height="34" rx="3" fill="url(#lmg2-wood-side)" ${stroke}/>
<rect x="86" y="${HEAD.top}" width="228" height="${HEAD.bottom - HEAD.top}" rx="26" fill="url(#lmg2-wood)" ${stroke}/>
${bevel(86, HEAD.top, 228, HEAD.bottom - HEAD.top, 26)}
<rect x="94" y="${HEAD.top + 8}" width="212" height="${HEAD.bottom - HEAD.top - 16}" rx="20" fill="none" stroke="${C.woodDark}" stroke-opacity=".45" stroke-width="1.5"/>
<path d="M120 152c30 8 70-4 110 4M104 290c40-6 90 2 140-4" stroke="${C.woodDark}" stroke-opacity=".35" fill="none" stroke-width="1.5"/>
<rect x="100" y="154" width="174" height="136" rx="18" fill="url(#lmg2-metal)" ${stroke}/>
<rect x="108" y="162" width="158" height="120" rx="13" fill="#151816" stroke="${C.green}" stroke-opacity=".75" stroke-width="2"/>
<g clip-path="url(#lmg2-screen)" stroke="none">
<rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg2-crt)"/>
<g class="lmg-eyes" filter="url(#lmg2-glow)">
${faceIds.map((id) => faceMarkup(id, { leftX: LEFT_X, rightX: RIGHT_X, y: EYE_Y, px: PX })).join("\n")}
</g>
<rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}" fill="url(#lmg2-lines)"/>
<rect class="lmg2-scan" x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="24" fill="url(#lmg2-band)"/>
<path d="M${SCREEN.x} ${SCREEN.y}h74l-44 32h-30z" fill="#fff" fill-opacity=".06"/>
</g>
<g stroke-width="1.5" stroke="${C.line}">
${[0, 1, 2].map((i) => `<rect x="282" y="${172 + i * 21}" width="20" height="15" rx="3" fill="url(#lmg2-key)"/>`).join("")}
<rect x="282" y="235" width="20" height="15" rx="3" fill="${C.blue}"/>
<rect x="282" y="256" width="20" height="15" rx="3" fill="${C.red}"/>
</g>
<circle class="lmg2-led" cx="292" cy="263.5" r="3" fill="#ffb3b0" filter="url(#lmg2-glow)"/>
${screws([98, 302], [HEAD.top + 12, HEAD.bottom - 12])}
</g>
</g>`;

// Le miroir du profil gauche est sur un groupe intérieur : le CSS anime transform sur .lmg2-view.
// Profil droit : Lemegéton regarde vers la droite (x croissant), on voit son côté droit.
// Profondeurs : tête 50 mm (x 100..300), corps en trapèze (clavier incliné vers l'avant),
// botte 44 mm. Le bras proche passe devant le corps ; la jambe éloignée est cachée.
const profile = (side) => `
<g class="lmg2-view lmg2-view-${side}" data-view="${side}" data-label="${VIEW_LABELS[side]}"><g${side === "gauche" ? ` transform="translate(400 0) scale(-1 1)"` : ""}>
<g transform="translate(206 0)">
<rect x="-22" y="${y(22)}" width="44" height="16" rx="5" fill="url(#lmg2-dark)" ${stroke}/>
<path d="M-20 ${y(18)}h40l2 38h-44z" fill="url(#lmg2-wood-side)" ${stroke}/>
<path d="M-20 ${y(18) + 12}h40" stroke="${C.woodDark}" stroke-opacity=".55" fill="none"/>
<path d="M-42 ${GROUND - 4}v-30q0-6 6-6h58l26 18q6 4 6 10v8z" fill="url(#lmg2-wood-side)" ${stroke}/>
<path d="M-40 ${GROUND - 22}h62" stroke="${C.woodLight}" stroke-opacity=".45" fill="none"/>
<rect x="-46" y="${GROUND - 12}" width="104" height="12" rx="3" fill="url(#lmg2-dark)" ${stroke}/>
<circle cx="0" cy="${y(11) - 2}" r="14" fill="url(#lmg2-ball)" ${stroke}/>
<circle cx="0" cy="${y(11) - 2}" r="6" fill="${C.wood}" ${stroke}/>
</g>
<path d="M146 ${y(43)}h104l24 82q2 8-6 8h-122q-6 0-6-6v-78q0-6 6-6z" fill="url(#lmg2-wood-side)" ${stroke}/>
<g fill="url(#lmg2-key)" stroke="${C.black}" stroke-width="1.2">
${[0, 1, 2, 3].map((r) => `<path d="M${254 + r * 5.6} ${334 + r * 17}l8 -2 3 11 -8 2z"/>`).join("")}
</g>
<g stroke="${C.black}" stroke-width="1.2"><path d="M252 ${y(43) + 4}l7-2 2 7-7 2z" fill="${C.keyGreen}"/></g>
${bevel(140, y(43), 110, 90, 8).replace(/stroke-opacity=".75"/, 'stroke-opacity=".4"')}
<rect x="176" y="${HEAD.bottom - 4}" width="48" height="16" rx="4" fill="url(#lmg2-dark)" ${stroke}/>
<g class="lmg2-head">
${antenna}
<rect x="100" y="${HEAD.top}" width="200" height="${HEAD.bottom - HEAD.top}" rx="22" fill="url(#lmg2-wood-side)" ${stroke}/>
${bevel(100, HEAD.top, 200, HEAD.bottom - HEAD.top, 22)}
<path d="M150 ${HEAD.top + 2}v${HEAD.bottom - HEAD.top - 4}M166 ${HEAD.top + 2}v${HEAD.bottom - HEAD.top - 4}" stroke="${C.woodDark}" stroke-opacity=".55" stroke-width="2" fill="none"/>
<rect x="186" y="196" width="34" height="34" rx="6" fill="url(#lmg2-wood)" ${stroke}/>
<circle cx="203" cy="213" r="6" fill="url(#lmg2-dark)"/>
<path d="M300 154h10q4 0 4 4v128q0 4-4 4h-10z" fill="url(#lmg2-metal)" ${stroke}/>
<path class="lmg2-glass" d="M314 166q8 56 0 112" fill="none" stroke="${C.cyan}" stroke-opacity=".55" stroke-width="3" filter="url(#lmg2-glow)"/>
<g stroke="${C.line}" stroke-width="1.2">${[172, 193, 214].map((by) => `<rect x="300" y="${by}" width="6" height="15" rx="1.5" fill="url(#lmg2-key)"/>`).join("")}<rect x="300" y="235" width="6" height="15" rx="1.5" fill="${C.blue}"/><rect x="300" y="256" width="6" height="15" rx="1.5" fill="${C.red}"/></g>
${screws([110, 290], [HEAD.top + 12, HEAD.bottom - 12])}
</g>
<g transform="translate(206 336) rotate(-4)">
<rect x="-14" y="8" width="28" height="34" rx="6" fill="url(#lmg2-wood-side)" ${stroke}/>
<rect x="-11" y="40" width="22" height="9" rx="3" fill="url(#lmg2-dark)" ${stroke}/>
<rect x="-15" y="47" width="30" height="30" rx="7" fill="url(#lmg2-wood-side)" ${stroke}/>
<path d="M-15 56h30M-15 68h30" stroke="${C.woodDark}" stroke-opacity=".6" fill="none"/>
<rect x="-13" y="75" width="26" height="6" rx="2" fill="url(#lmg2-dark)" ${stroke}/>
<path d="M-15 79h28q6 0 6 6v12q0 8-8 8h-20q-6 0-6-6z" fill="url(#lmg2-wood-side)" ${stroke}/>
<rect x="12" y="82" width="9" height="16" rx="4" fill="url(#lmg2-wood)" ${stroke}/>
<circle r="20" fill="url(#lmg2-ball)" ${stroke}/>
<circle cx="-6" cy="-7" r="5" fill="#fff" fill-opacity=".18"/>
</g>
</g></g>`;

const backView = `
<g class="lmg2-view lmg2-view-dos" data-view="dos" data-label="${VIEW_LABELS.dos}">
<g transform="translate(158 0)">${leg(true)}</g><g transform="translate(242 0)">${leg(true)}</g>
<rect x="108" y="${y(43)}" width="184" height="90" rx="12" fill="url(#lmg2-wood)" ${stroke}/>
${bevel(108, y(43), 184, 90, 12)}
<rect x="152" y="334" width="96" height="30" rx="4" fill="${C.black}" stroke="#6b6863" stroke-width="1.5"/>
<text x="200" y="347" font-family="Verdana, sans-serif" font-size="9" fill="${C.metalLight}" text-anchor="middle" letter-spacing=".6">LEMEGETON</text>
<text x="200" y="359" font-family="Verdana, sans-serif" font-size="7" fill="${C.metalLight}" text-anchor="middle" letter-spacing=".6">MINITEL BOT</text>
<rect x="158" y="374" width="84" height="16" rx="3" fill="url(#lmg2-dark)" ${stroke}/>
<g fill="${C.black}"><circle cx="176" cy="382" r="3.5"/><circle cx="192" cy="382" r="3.5"/><rect x="204" y="378" width="26" height="8" rx="2"/></g>
${[[98, 14], [302, -14]].map(([x, angle]) => `<g transform="translate(${x} 336) rotate(${angle})${angle < 0 ? " scale(-1 1)" : ""}">${armDown}</g>`).join("\n")}
<rect x="170" y="${HEAD.bottom - 4}" width="60" height="16" rx="4" fill="url(#lmg2-dark)" ${stroke}/>
<g class="lmg2-head">
${antenna}
<rect x="80" y="196" width="10" height="34" rx="3" fill="url(#lmg2-wood-side)" ${stroke}/><rect x="310" y="196" width="10" height="34" rx="3" fill="url(#lmg2-wood-side)" ${stroke}/>
<rect x="86" y="${HEAD.top}" width="228" height="${HEAD.bottom - HEAD.top}" rx="26" fill="url(#lmg2-wood)" ${stroke}/>
${bevel(86, HEAD.top, 228, HEAD.bottom - HEAD.top, 26)}
<rect x="94" y="${HEAD.top + 8}" width="212" height="${HEAD.bottom - HEAD.top - 16}" rx="20" fill="none" stroke="${C.woodDark}" stroke-opacity=".45" stroke-width="1.5"/>
<rect x="138" y="182" width="124" height="82" rx="10" fill="${C.woodDark}" fill-opacity=".55" ${stroke}/>
<g fill="${C.black}">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="148" y="${190 + i * 12}" width="104" height="7" rx="3.5"/>`).join("")}</g>
${screws([98, 302], [HEAD.top + 12, HEAD.bottom - 12])}
</g>
</g>`;

// Cycle autonome des vues : chaque vue s'écrase à l'horizontale avant de laisser la suivante.
const viewTotal = VIEWS.reduce((sum, [, seconds]) => sum + seconds, 0);
const P = (seconds) => +(seconds / viewTotal * 100).toFixed(3);
function viewKeyframes() {
  let t = 0;
  const rules = [];
  for (const [id, seconds] of VIEWS) {
    const a = P(t), b = P(t + seconds), turn = P(.35);
    const frames = a === 0
      ? [`0%{opacity:1;transform:scaleX(.12)}`, `${turn}%{opacity:1;transform:none}`, `${+(b - turn).toFixed(3)}%{opacity:1;transform:none}`, `${b}%{opacity:1;transform:scaleX(.12)}`, `${+(b + .01).toFixed(3)}%,100%{opacity:0;transform:scaleX(.12)}`]
      : [`0%,${+(a - .01).toFixed(3)}%{opacity:0;transform:scaleX(.12)}`, `${a}%{opacity:1;transform:scaleX(.12)}`, `${+(a + turn).toFixed(3)}%{opacity:1;transform:none}`, `${+(b - turn).toFixed(3)}%{opacity:1;transform:none}`, `${b}%{opacity:1;transform:scaleX(.12)}`, `${+(b + .01).toFixed(3)}%,100%{opacity:0;transform:scaleX(.12)}`];
    rules.push(`@keyframes lmg2-view-${id}{${frames.join("")}}.lmg2 .lmg2-view-${id}{animation:lmg2-view-${id} ${viewTotal}s infinite}`);
    t += seconds;
  }
  return rules.join("\n");
}

// Humeurs pendant la vue de face (6 s par tour de 15 s).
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
  return `@keyframes lmg2-cycle-${id}{${frames.join("")}}.lmg2 .lmg-face-${id}{animation:lmg2-cycle-${id} ${total.toFixed(2)}s infinite}`;
}

const style = `
.lmg2 .lmg-face{opacity:0}.lmg2 .lmg-face-joy{opacity:1}
.lmg2 .lmg-eyes path{fill:${C.cyan}}
${faceColors().replace(/\.lmg-face-/g, ".lmg2 .lmg-face-")}
${faceIds.map(cycleKeyframes).filter(Boolean).join("\n")}
.lmg2 .lmg2-view{transform-origin:200px 300px;opacity:0}
.lmg2 .lmg2-view-face{opacity:1}
${viewKeyframes()}
.lmg2 .lmg2-bot{animation:lmg2-bob 3.4s ease-in-out infinite}
@keyframes lmg2-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.lmg2 .lmg2-head{transform-origin:200px 306px;animation:lmg2-tilt 6.8s ease-in-out infinite}
@keyframes lmg2-tilt{0%,100%{transform:rotate(0)}30%{transform:rotate(-1.5deg)}70%{transform:rotate(1.2deg)}}
.lmg2 .lmg2-shadow{transform-origin:200px 492px;animation:lmg2-shadow 3.4s ease-in-out infinite}
@keyframes lmg2-shadow{0%,100%{transform:scaleX(1);opacity:.42}50%{transform:scaleX(.93);opacity:.3}}
.lmg2 .lmg2-wave-arc{animation:lmg2-signal 1.8s ease-out infinite;opacity:0}
.lmg2 .lmg2-wave-arc:nth-of-type(2){animation-delay:.3s}.lmg2 .lmg2-wave-arc:nth-of-type(3){animation-delay:.6s}
@keyframes lmg2-signal{0%{opacity:0}25%{opacity:1}70%,100%{opacity:0}}
.lmg2 .lmg2-antenna-core{animation:lmg2-pulse 1.8s ease-in-out infinite}
@keyframes lmg2-pulse{0%,100%{opacity:.55}30%{opacity:1}}
.lmg2 .lmg2-scan{animation:lmg2-scan 4.5s linear infinite}
@keyframes lmg2-scan{0%{transform:translateY(-30px)}100%{transform:translateY(${SCREEN.h + 30}px)}}
.lmg2 .lmg2-glass{animation:lmg2-pulse 2.4s ease-in-out infinite}
.lmg2 .lmg2-led{animation:lmg2-led 2.6s steps(1,end) infinite}
@keyframes lmg2-led{0%,70%{opacity:1}72%,78%{opacity:.2}80%,100%{opacity:1}}
.lmg2 .lmg2-key-flash{animation:lmg2-key 3.7s steps(1,end) infinite;opacity:0}
@keyframes lmg2-key{0%,62%{opacity:0}64%,70%{opacity:1}72%,100%{opacity:0}}
.lmg.lmg2[data-mode="live"] .lmg-face,.lmg.lmg2[data-mode="live"] .lmg-eyes,.lmg.lmg2[data-mode="live"] .lmg2-view{animation:none}
.lmg.lmg2[data-mode="live"] .lmg-face{opacity:0}
${emotionIds.map((id) => `.lmg.lmg2[data-emotion="${id}"] .lmg-face-${id}`).join(",")}{opacity:1}
.lmg.lmg2.lmg-blinking .lmg-face{opacity:0}.lmg.lmg2.lmg-blinking .lmg-face-blink{opacity:1}
.lmg.lmg2[data-mode="live"] .lmg-eyes{transition:transform .12s steps(2,end)}
.lmg.lmg2[data-mode="live"] .lmg2-view{opacity:0;transform:scaleX(.12);transition:transform .16s ease-in,opacity 0s .16s}
${VIEWS.map(([id]) => `.lmg.lmg2[data-view="${id}"] .lmg2-view-${id}`).join(",")}{opacity:1;transform:none;transition:transform .16s .16s ease-out,opacity 0s .16s}
.lmg2[data-emotion="fear"] .lmg-eyes path{animation:lmg2-shiver .18s steps(2,end) infinite}
@keyframes lmg2-shiver{50%{transform:translateX(2px)}}
.lmg2[data-emotion="excitement"] .lmg2-bot{animation-duration:.8s}
.lmg2[data-emotion="sleepy"] .lmg2-bot{animation-duration:6s}
.lmg2.lmg-truescreen .lmg-eyes{visibility:hidden}
@media (prefers-reduced-motion:reduce){.lmg2 *{animation:none!important;transition:none!important}.lmg2:not([data-mode="live"]) .lmg2-view-face,.lmg2:not([data-mode="live"]) .lmg-face-joy{opacity:1;transform:none}}
`.trim();

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 510" class="lmg lmg2" data-emotion="joy" data-view="face" role="img" aria-labelledby="lmg2-title">
<!-- Lemegéton v2, quatre vues : généré par tools/build-lemegeton-svg-v2.mjs, ne pas modifier à la main. -->
<title id="lmg2-title">Lemegéton v2, petit robot Minitel en bois, vu tour à tour de face, de profil droit, de dos et de profil gauche</title>
<style>
${style}
</style>
<defs>
<linearGradient id="lmg2-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.woodLight}"/><stop offset=".55" stop-color="${C.wood}"/><stop offset="1" stop-color="#6e4520"/></linearGradient>
<linearGradient id="lmg2-wood-side" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a06633"/><stop offset=".6" stop-color="#7a4d22"/><stop offset="1" stop-color="#5e3b1c"/></linearGradient>
<linearGradient id="lmg2-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a9a96"/><stop offset=".45" stop-color="#6a6a66"/><stop offset="1" stop-color="${C.metal}"/></linearGradient>
<linearGradient id="lmg2-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c4a46"/><stop offset="1" stop-color="#232220"/></linearGradient>
<linearGradient id="lmg2-key" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4946"/><stop offset="1" stop-color="#1c1b1a"/></linearGradient>
<radialGradient id="lmg2-ball" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5a5955"/><stop offset=".5" stop-color="#262523"/><stop offset="1" stop-color="#0d0d0c"/></radialGradient>
<radialGradient id="lmg2-crt" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#0f3036"/><stop offset=".7" stop-color="#071416"/><stop offset="1" stop-color="#030809"/></radialGradient>
<linearGradient id="lmg2-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.cyan}" stop-opacity="0"/><stop offset=".5" stop-color="${C.cyan}" stop-opacity=".13"/><stop offset="1" stop-color="${C.cyan}" stop-opacity="0"/></linearGradient>
<pattern id="lmg2-lines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000" fill-opacity=".35"/></pattern>
<clipPath id="lmg2-screen"><rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}" rx="11"/></clipPath>
<filter id="lmg2-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<ellipse class="lmg2-shadow" cx="200" cy="492" rx="124" ry="10" fill="#000" opacity=".42"/>
<g class="lmg2-bot">
${faceView}
${profile("droite")}
${backView}
${profile("gauche")}
</g>
</svg>
`;

writeFileSync(join(gallery, "lemegeton-v2.svg"), svg);
versionPages();
console.log(`gallery/lemegeton-v2.svg : ${(svg.length / 1024).toFixed(1)} Kio, 4 vues (${viewTotal} s), ${emotionIds.length} émotions + clignement`);
