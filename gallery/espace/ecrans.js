// Rendu des types d'écran (lot 6 de FEUILLE_DE_ROUTE_GALERIE.md) : le catalogue est
// gallery/catalogues/ecrans.js. Sans DOM : une feuille de style et les éléments ajoutés à la
// vitre, en chaînes. La pièce v2 pose data-ecran="…" sur le SVG ; le type par défaut n'écrit
// aucune règle, l'écran reste alors celui de la v3.
//
// La vitre fait 150 × 112 ; les yeux y sont dessinés en pixels de 6 (x ≡ 3, y ≡ 5 modulo 6).

const EMOTIONS = ["joy", "sadness", "surprise", "anger", "fear", "disgust", "confusion", "love", "sleepy", "excitement"];

/** Feuille de style de tous les types (préfixe lmg3, celui du SVG où dessine la v3bis). */
export function style(ecrans) {
  let css = "";
  for (const e of ecrans) {
    const s = `.lmg3[data-ecran="${e.id}"]`;
    if (e.fond) css += `${s} .lmg-screen-box{fill:${e.fond}}`;
    if (typeof e.yeux === "string") css += `${s} .lmg-eyes path{fill:${e.yeux}}`;
    else if (e.yeux) {
      // Couleur par émotion (le visage affiché porte data-emotion), sinon la couleur par défaut.
      css += `${s} .lmg-eyes path{fill:${e.yeux.defaut}}`;
      for (const emotion of [...EMOTIONS, "blink"]) {
        const couleur = e.yeux[emotion === "blink" ? "defaut" : emotion];
        if (couleur) css += `${s} .lmg-eyes .lmg-face-${emotion} path{fill:${couleur}}`;
      }
    }
    if (!e.lueur) css += `${s} .lmg-eyes{filter:none}`;
    // Lignes de balayage : celles d'origine sont à .35 ; au-dessous on les atténue, au-dessus une
    // seconde couche s'ajoute (extras).
    if (e.lignes !== null && e.lignes !== undefined && e.lignes < .35) css += `${s} .lmg3-screen rect[fill="url(#lmg3-lines)"]{opacity:${(e.lignes / .35).toFixed(3)}}`;
    if (!e.balayage) css += `${s} .lmg3-scan{display:none}`;
    if (!e.reflet) css += `${s} .lmg3-screen>g>path{display:none}`;
    css += `.lmg3:not([data-ecran="${e.id}"]) .esp-ecran-${e.id}{display:none}`;
  }
  return css;
}

/** Éléments ajoutés à la vitre (quadrillage, bandeau), un groupe par type, cachés hors de leur type. */
export function extras(ecrans) {
  return ecrans.map((e) => {
    let svg = "";
    if (e.lignes > .35) svg += `<rect width="150" height="112" fill="url(#lmg3-lines)" opacity="${((e.lignes - .35) / .35).toFixed(3)}"/>`;
    if (e.grille) {
      // Cellules de caractère G1 : 2 × 3 pixels d'œil (12 × 18), alignées sur les yeux.
      let d = "";
      for (let x = 3; x <= 150; x += 12) d += `M${x} 0v112`;
      for (let y = 5; y <= 112; y += 18) d += `M0 ${y}h150`;
      svg += `<path d="${d}" stroke="#fff" stroke-opacity=".07" stroke-width=".8" fill="none"/>`;
    }
    if (e.bandeau) {
      const { texte, couleur, fond } = e.bandeau;
      if (fond) svg += `<rect x="0" y="0" width="150" height="17" fill="${fond}"/>`;
      svg += `<text x="75" y="12.5" font-family="Courier New, monospace" font-size="11" font-weight="700" letter-spacing="1" fill="${couleur}" text-anchor="middle">${texte}</text>`;
    }
    return svg ? `<g class="esp-ecran-${e.id}" pointer-events="none">${svg}</g>` : "";
  }).join("");
}

/** Lumière projetée par un type d'écran dans la pièce éteinte (lumiere.js). */
export const lumiereDe = (ecran) => ecran?.lumiere ?? { couleur: "#00e5ff", force: 1, portee: 1, ambiance: 0 };
