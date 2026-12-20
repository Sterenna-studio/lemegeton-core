// Garde-robe de têtes (lot 12 de FEUILLE_DE_ROUTE_GALERIE.md) : le catalogue est
// gallery/catalogues/tetes.js. Sans DOM : la façade du meuble en chaîne SVG, et la levée de la
// tête pendant le changement. piece.js pose le meuble dans la pièce v2 et y joue le changement.

const doux = (k) => k * k * (3 - 2 * k);

/** Couleurs d'une petite tête rangée : le fond et les yeux de son type d'écran. */
function couleurs(ecran) {
  const fond = ecran.fond ?? "#06343a";
  const yeux = typeof ecran.yeux === "string" ? ecran.yeux : ecran.yeux?.defaut ?? "#00e5ff";
  return { fond, yeux };
}

/** Une petite tête (boîtier en bois, écran, deux yeux en pixels), centrée en (cx, bas). */
function petiteTete(ecran, cx, bas, K) {
  const { fond, yeux } = couleurs(ecran);
  const x = cx - 36, y = bas - 54;
  let svg = `<rect x="${x}" y="${y}" width="72" height="54" rx="7" fill="${K.wood}" stroke="${K.line}" stroke-width="2.5"/>`;
  svg += `<rect x="${x + 8}" y="${y + 7}" width="56" height="38" rx="4" fill="${fond}" stroke="${K.line}" stroke-width="1.5"/>`;
  // Yeux : deux blocs de 2 × 3 pixels, comme ceux du grand écran (règle Vidéotex : des carrés pleins).
  for (const ox of [x + 20, x + 44]) {
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 2; c += 1) svg += `<rect x="${ox - 4 + c * 4}" y="${y + 18 + r * 4}" width="4" height="4" fill="${yeux}"/>`;
  }
  if (ecran.bandeau) svg += `<rect x="${x + 8}" y="${y + 7}" width="56" height="6" fill="${ecran.bandeau.fond ?? fond}"/>`;
  svg += `<rect x="${cx - 6}" y="${y - 6}" width="12" height="6" fill="${K.dark}"/>`;
  return svg;
}

/**
 * Façade du meuble (largeur l, hauteur h, en unités de la pièce) : un fronton, puis une case par
 * tête ; la case de la tête portée (porte, un id d'écran) reste vide.
 */
export function meuble(ecrans, porte, K, { largeur: l, hauteur: h, colonnes, rangees }) {
  const haut = 40, marge = 10;
  const cw = (l - 2 * marge) / colonnes, ch = (h - haut - marge) / rangees;
  let svg = `<rect x="3" y="3" width="${l - 6}" height="${h - 6}" fill="none" stroke="${K.line}" stroke-width="3"/>`;
  svg += `<rect x="${marge}" y="8" width="${l - 2 * marge}" height="${haut - 14}" rx="3" fill="#efe8d6" stroke="${K.line}" stroke-width="2"/>`;
  svg += `<text x="${l / 2}" y="${haut - 12}" font-family="Verdana, sans-serif" font-size="14" font-weight="700" fill="${K.red}" text-anchor="middle" letter-spacing="2">TÊTES</text>`;
  for (let i = 0; i < colonnes * rangees; i += 1) {
    const cx = marge + (i % colonnes) * cw, cy = haut + Math.floor(i / colonnes) * ch;
    svg += `<rect x="${cx + 3}" y="${cy + 3}" width="${cw - 6}" height="${ch - 6}" fill="#2b2017" stroke="${K.line}" stroke-width="2"/>`;
    const ecran = ecrans[i];
    if (!ecran) continue;
    const milieu = cx + cw / 2, bas = cy + ch - 16;
    if (ecran.id === porte) svg += `<rect x="${milieu - 36}" y="${bas - 54}" width="72" height="54" rx="7" fill="none" stroke="#7a6650" stroke-width="2" stroke-dasharray="6 5"/>`;
    else svg += petiteTete(ecran, milieu, bas, K);
    svg += `<text x="${milieu}" y="${cy + ch - 5}" font-family="Verdana, sans-serif" font-size="9" fill="#efe8d6" text-anchor="middle">${ecran.label}</text>`;
  }
  return svg;
}

/** Levée de la tête à l'instant t du geste : [dx, dy, dz], entre les clés, adoucie ; 0 hors du geste. */
export function levee(geste, t) {
  const cles = geste.cles;
  let i = cles.findIndex((cle) => cle.t > t);
  if (i === -1) i = cles.length - 1;
  const a = cles[Math.max(0, i - 1)], b = cles[i];
  const k = b.t > a.t ? doux(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)))) : 1;
  const va = a.levee ?? [0, 0, 0], vb = b.levee ?? [0, 0, 0];
  return va.map((x, n) => x + (vb[n] - x) * k);
}
