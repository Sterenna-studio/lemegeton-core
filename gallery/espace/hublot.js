// Le hublot de la pièce v2 : Lemegéton est dans un vaisseau inconnu, et la fenêtre du mur du fond
// donne sur l'espace. Sans DOM : le dessin (dans le repère du décor du mur, à la place de
// l'ancienne fenêtre de nuit, même cadre de 250 × 200) et sa feuille de style, en chaînes.
// Deux couches d'étoiles défilent (la plus proche plus vite), une nébuleuse, et de temps en
// temps une planète qui passe ou une étoile filante. Avec le mouvement réduit, tout est figé
// (règle .esp * de piece.js) : on voit le ciel étoilé, sans planète.
// piece.js y ajoute les secousses du vaisseau (voir SECOUSSES).

/** Cadre du hublot dans le décor du mur du fond (mêmes mesures que la fenêtre d'avant). */
export const HUBLOT = { x: 110, y: 80, w: 250, h: 200, vue: { x: 12, y: 12, w: 226, h: 176 } };
/** Secousses du vaisseau : une toutes les min à max secondes, qui dure duree secondes. */
export const SECOUSSES = { min: 35, max: 80, duree: .9 };
/**
 * Longue secousse (une fois sur trois environ) : le vaisseau tremble longuement, puis la gravité
 * disparaît pendant duree secondes : Leme monte jusqu'à hauteur et flotte, les objets lévitent
 * (de 20 à 50) ; puis tout retombe. longue : durée du tremblement, en secondes.
 */
export const APESANTEUR = { chance: .35, longue: 2.2, duree: 11, hauteur: 90, monte: 2.5 };

// Étoiles tirées d'une suite fixe (la même à chaque visite) : x, y, rayon, éclat.
function etoiles(n, graine, rayon) {
  let s = graine;
  const hasard = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: n }, () => [hasard() * HUBLOT.vue.w, hasard() * HUBLOT.vue.h, rayon[0] + hasard() * (rayon[1] - rayon[0]), .45 + hasard() * .55]);
}
// Une couche qui boucle : les étoiles, puis les mêmes décalées d'une largeur de vue.
const couche = (liste, couleur) => [0, HUBLOT.vue.w].map((dx) => liste.map(([x, y, r, o]) => `<circle cx="${(x + dx).toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${couleur}" opacity="${o.toFixed(2)}"/>`).join("")).join("");

/** Le hublot, dans le repère du décor du mur (K : couleurs du robot, pour le trait). */
export function hublot(K) {
  const { x, y, w, h, vue } = HUBLOT;
  const rivets = [];
  for (let i = 0; i < 9; i += 1) rivets.push([14 + i * (w - 28) / 8, 6], [14 + i * (w - 28) / 8, h - 6]);
  for (let i = 1; i < 6; i += 1) rivets.push([6, 6 + i * (h - 12) / 6], [w - 6, 6 + i * (h - 12) / 6]);
  return `<g class="esp-hublot" transform="translate(${x} ${y})">
<defs><clipPath id="esp-hublot-vue"><rect x="${vue.x}" y="${vue.y}" width="${vue.w}" height="${vue.h}" rx="16"/></clipPath>
<linearGradient id="esp-hublot-fond" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#03040c"/><stop offset=".6" stop-color="#0a0d26"/><stop offset="1" stop-color="#170a26"/></linearGradient>
<radialGradient id="esp-hublot-neb1"><stop offset="0" stop-color="#ff3dff" stop-opacity=".32"/><stop offset="1" stop-color="#ff3dff" stop-opacity="0"/></radialGradient>
<radialGradient id="esp-hublot-neb2"><stop offset="0" stop-color="#00e5ff" stop-opacity=".22"/><stop offset="1" stop-color="#00e5ff" stop-opacity="0"/></radialGradient>
<radialGradient id="esp-hublot-pa" cx=".35" cy=".35"><stop offset="0" stop-color="#f6c27a"/><stop offset=".7" stop-color="#b86a2c"/><stop offset="1" stop-color="#4a230d"/></radialGradient>
<radialGradient id="esp-hublot-pb" cx=".35" cy=".35"><stop offset="0" stop-color="#9fe8ff"/><stop offset=".7" stop-color="#2f6fd0"/><stop offset="1" stop-color="#0d1c4a"/></radialGradient>
<linearGradient id="esp-hublot-reflet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<rect width="${w}" height="${h}" rx="26" fill="#40464b" stroke="${K.line}" stroke-width="4"/>
<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="22" fill="none" stroke="#6b737a" stroke-width="2"/>
<g fill="#7d868d" stroke="${K.line}" stroke-width=".8">${rivets.map(([rx, ry]) => `<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="2.4"/>`).join("")}</g>
<g clip-path="url(#esp-hublot-vue)">
<rect x="${vue.x}" y="${vue.y}" width="${vue.w}" height="${vue.h}" fill="url(#esp-hublot-fond)"/>
<ellipse cx="70" cy="70" rx="90" ry="50" fill="url(#esp-hublot-neb1)"/><ellipse cx="180" cy="150" rx="80" ry="45" fill="url(#esp-hublot-neb2)"/>
<g transform="translate(${vue.x} ${vue.y})">
<g class="esp-etoiles-loin">${couche(etoiles(34, 7, [.5, 1.1]), "#cfd8ff")}</g>
<g class="esp-etoiles-pres">${couche(etoiles(14, 91, [1.1, 2]), "#ffffff")}</g>
<g class="esp-planete-a"><circle r="30" fill="url(#esp-hublot-pa)"/><ellipse rx="52" ry="9" fill="none" stroke="#e7c38f" stroke-opacity=".75" stroke-width="3" transform="rotate(-14)"/><path d="M-30 4a30 30 0 0 0 60 0" fill="none" stroke="#4a230d" stroke-opacity=".35" stroke-width="5"/></g>
<g class="esp-planete-b"><circle r="13" fill="url(#esp-hublot-pb)"/></g>
<path class="esp-filante" d="M0 0l-34 14" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0"/>
</g>
<rect x="${vue.x}" y="${vue.y}" width="${vue.w}" height="${vue.h}" fill="url(#esp-hublot-reflet)"/>
</g>
<rect x="${vue.x}" y="${vue.y}" width="${vue.w}" height="${vue.h}" rx="16" fill="none" stroke="${K.line}" stroke-width="4"/>
</g>`;
}

/** Animations du hublot et de la secousse (à mettre dans le SVG de la pièce). */
export function style() {
  const w = HUBLOT.vue.w;
  return `.esp .esp-etoiles-loin{animation:esp-defile 46s linear infinite}
.esp .esp-etoiles-pres{animation:esp-defile 19s linear infinite}
@keyframes esp-defile{to{transform:translateX(-${w}px)}}
.esp .esp-planete-a{transform:translate(300px,60px);animation:esp-planete-a 74s linear infinite}
@keyframes esp-planete-a{0%{transform:translate(300px,60px)}38%{transform:translate(-80px,96px)}38.01%,100%{transform:translate(300px,60px)}}
.esp .esp-planete-b{transform:translate(300px,30px);animation:esp-planete-b 53s linear -21s infinite}
@keyframes esp-planete-b{0%{transform:translate(300px,30px)}24%{transform:translate(-40px,52px)}24.01%,100%{transform:translate(300px,30px)}}
.esp .esp-filante{animation:esp-filante 13s linear -4s infinite}
@keyframes esp-filante{0%{transform:translate(200px,10px);opacity:0}1%{opacity:.9}4%{transform:translate(110px,48px);opacity:0}100%{transform:translate(110px,48px);opacity:0}}
.esp.esp-secousse{animation:esp-secousse ${SECOUSSES.duree}s linear}
.esp.esp-secousse-longue{animation:esp-secousse ${(APESANTEUR.longue / 3).toFixed(3)}s linear 3}
@keyframes esp-secousse{0%,100%{transform:none}10%{transform:translate(-7px,3px) rotate(-.5deg)}22%{transform:translate(6px,-4px) rotate(.45deg)}34%{transform:translate(-5px,-2px) rotate(-.3deg)}48%{transform:translate(4px,3px) rotate(.25deg)}64%{transform:translate(-2px,1px)}80%{transform:translate(1px,-1px)}}`;
}
