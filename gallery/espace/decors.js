// Rendu des décors de la pièce v2 (lot 9) : le catalogue est gallery/catalogues/decors.js. Chaque
// fonction rend le dessin d'une face (texte SVG, dans le repère de la face) ; le premier choix de
// chaque famille redonne, au caractère près, la pièce d'origine.

const CYAN = "#00e5ff";
const MAGENTA = "#ff3dff";
const JAUNE = "#ffd400";
// Opacité écrite comme dans la pièce d'origine (« .035 » plutôt que « 0.035 »).
const op = (x) => String(x).replace(/^0\./, ".");

/** Le plateau du sol (face du dessus d'une pièce de demi-côté R, rebord de 16 compris). */
export function sol(choix, R) {
  const cote = 2 * R + 16;
  if (choix.motif === "lames") {
    const lames = Array.from({ length: 13 }, (_, i) => `M0 ${i * 66}H${2 * R}`).join("")
      + Array.from({ length: 13 }, (_, i) => Array.from({ length: 4 }, (_, j) => `M${(j * 240 + (i % 2) * 120 + 60) % (2 * R)} ${i * 66}v66`).join("")).join("");
    return `<path d="${lames}" stroke="${choix.trait}" stroke-opacity=".55" stroke-width="2" fill="none"/>`;
  }
  if (choix.motif === "chevrons") {
    // Bâtons rompus : des rangées de lames en zigzag, alternées d'une rangée à l'autre.
    let d = "";
    for (let y = 0; y < cote; y += 48) for (let x = 0; x < cote; x += 48) d += `M${x} ${y}l24 24l24 -24M${x + 24} ${y + 24}v24`;
    return `<path d="${d}" stroke="${choix.trait}" stroke-opacity=".55" stroke-width="2" fill="none"/>`;
  }
  if (choix.motif === "damier") {
    const c = cote / 8;
    let cases = "";
    for (let i = 0; i < 8; i += 1) for (let j = 0; j < 8; j += 1) if ((i + j) % 2) cases += `<rect x="${(j * c).toFixed(1)}" y="${(i * c).toFixed(1)}" width="${c.toFixed(1)}" height="${c.toFixed(1)}"/>`;
    return `<g fill="${choix.trait}" fill-opacity=".9">${cases}</g><path d="${Array.from({ length: 9 }, (_, i) => `M0 ${(i * c).toFixed(1)}H${cote}M${(i * c).toFixed(1)} 0V${cote}`).join("")}" stroke="#000" stroke-opacity=".25" stroke-width="2"/>`;
  }
  // Moquette : un semis de points.
  let points = "";
  for (let y = 12; y < cote; y += 24) for (let x = 12 + (y % 48 ? 12 : 0); x < cote; x += 24) points += `<circle cx="${x}" cy="${y}" r="2.5"/>`;
  return `<g fill="${choix.trait}" fill-opacity=".7">${points}</g>`;
}

/** Un mur : lambris en bois (toujours le même) et papier peint au-dessus, largeur w, hauteur h. */
export function mur(choix, w, h, K) {
  const lambris = `<rect y="${h - 130}" width="${w}" height="130" fill="${K.wood}"/><rect y="${h - 130}" width="${w}" height="130" fill="url(#lmg3-grain)"/>
<rect y="${h - 138}" width="${w}" height="12" fill="#7a4d22" stroke="${K.line}" stroke-width="2"/>
<g stroke="#5a3b1f" stroke-opacity=".6" stroke-width="2">${Array.from({ length: Math.floor(w / 120) }, (_, i) => `<path d="M${60 + i * 120} ${h - 126}v122"/>`).join("")}</g>`;
  const trait = choix.trait ?? "#fff";
  const opacite = op(choix.opacite ?? .035);
  const haut = h - 138;
  if (choix.motif === "rayures") {
    return `${lambris}
<g stroke="${trait}" stroke-opacity="${opacite}" stroke-width="18">${Array.from({ length: Math.floor(w / 48) }, (_, i) => `<path d="M${i * 48 + 12} 0v${haut}"/>`).join("")}</g>`;
  }
  if (choix.motif === "pois") {
    let pois = "";
    for (let y = 30; y < haut - 10; y += 44) for (let x = 24 + (y % 88 ? 22 : 0); x < w; x += 44) pois += `<circle cx="${x}" cy="${y}" r="4"/>`;
    return `${lambris}
<g fill="${trait}" fill-opacity="${opacite}">${pois}</g>`;
  }
  // Losanges.
  let d = "";
  for (let y = 36; y < haut - 20; y += 60) for (let x = 30 + (y % 120 ? 30 : 0); x < w; x += 60) d += `M${x} ${y - 16}l12 16l-12 16l-12 -16z`;
  return `${lambris}
<path d="${d}" fill="${trait}" fill-opacity="${opacite}"/>`;
}

/** Le dessus du tapis (largeur w, profondeur p) ; rien pour « aucun ». */
export function tapis(choix, w, p) {
  if (choix.motif === "canon") {
    return `<rect x="14" y="14" width="352" height="332" rx="10" fill="none" stroke="${CYAN}" stroke-opacity=".7" stroke-width="5"/>
<rect x="34" y="34" width="312" height="292" rx="6" fill="none" stroke="${MAGENTA}" stroke-opacity=".55" stroke-width="3"/>
<g fill="${CYAN}" fill-opacity=".35">${Array.from({ length: 6 }, (_, i) => `<rect x="${70 + i * 42}" y="160" width="26" height="26" transform="rotate(45 ${83 + i * 42} 173)"/>`).join("")}</g>`;
  }
  if (choix.motif === "videotex") {
    // Mosaïque à la manière des caractères G1 : des pavés en huit couleurs, un cadre jaune.
    const couleurs = ["#ff2a2a", "#2aff2a", "#ffe62a", "#4a7cff", "#ff2aff", "#2affff", "#ffffff"];
    let pavés = "";
    for (let i = 0; i < 9; i += 1) {
      for (let j = 0; j < 10; j += 1) {
        const k = (i * 7 + j * 3 + i * j) % 11;
        if (k < couleurs.length) pavés += `<rect x="${30 + j * 32}" y="${30 + i * 33}" width="${k % 2 ? 32 : 16}" height="${k % 3 ? 22 : 33}" fill="${couleurs[k]}"/>`;
      }
    }
    return `<rect x="12" y="12" width="${w - 24}" height="${p - 24}" fill="none" stroke="${JAUNE}" stroke-width="6"/><g fill-opacity=".8">${pavés}</g>`;
  }
  // Rayures aux couleurs de l'écran.
  const bandes = [CYAN, MAGENTA, JAUNE, MAGENTA, CYAN];
  return `<g fill-opacity=".6">${bandes.map((c, i) => `<rect x="20" y="${40 + i * 60}" width="${w - 40}" height="34" rx="6" fill="${c}"/>`).join("")}</g>`;
}
