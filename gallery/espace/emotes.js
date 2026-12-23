// Lecteur des emotes (lot 8 de FEUILLE_DE_ROUTE_GALERIE.md) : le catalogue est
// gallery/catalogues/emotes.js (données seulement). Sans DOM : pose à l'instant t, effets en
// chaînes SVG. piece.js le joue dans la pièce v2.

const doux = (k) => k * k * (3 - 2 * k);
const BRAS = ["pitch", "roll", "stretch", "coude"];

/** Valeurs d'une clé, à plat, absentes = 0. */
function aplatir(cle) {
  const bras = (b) => BRAS.map((nom) => b?.[nom] ?? 0);
  return [...bras(cle.droit), ...bras(cle.gauche), cle.tete?.lacet ?? 0, cle.tete?.tangage ?? 0, cle.accroupi ?? 0, cle.saut ?? 0];
}

/**
 * Pose d'une emote à l'instant t (secondes) : { armPoses: [droit, gauche], headYaw, headPitch,
 * crouch, jump } ; au-delà de la durée, le repos.
 */
export function pose(emote, t) {
  const cles = emote.cles;
  let i = cles.findIndex((cle) => cle.t > t);
  if (i === -1) i = cles.length - 1;
  const a = cles[Math.max(0, i - 1)], b = cles[i];
  const k = b.t > a.t ? doux(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)))) : 1;
  const va = aplatir(a), vb = aplatir(b);
  const v = va.map((x, n) => x + (vb[n] - x) * k);
  const bras = (o) => ({ pitch: v[o], roll: v[o + 1], stretch: v[o + 2], coude: v[o + 3] });
  return { armPoses: [bras(0), bras(4)], headYaw: v[8], headPitch: v[9], crouch: v[10], jump: v[11] };
}

/** Pose au repos (tout à 0). */
export const repos = () => pose({ cles: [{ t: 0 }] }, 0);

// Effets en pixels (règle Vidéotex : des carrés pleins), une rangée de texte = une ligne.
const MOTIFS = {
  coeurs: { couleur: "#ff3dff", lignes: [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."] },
  etincelles: { couleur: "#ffd400", lignes: ["...X...", "...X...", ".X.X.X.", "XXX.XXX", ".X.X.X.", "...X...", "...X..."] },
  notes: { couleur: "#00e5ff", lignes: ["..XXXX", "..X..X", "..X..X", "..X..X", "XXX.XX", "XXX.XX"] },
  questions: { couleur: "#ffd400", lignes: [".XXX.", "X...X", "...X.", "..X..", "..X..", ".....", "..X.."] },
};
function motif(nom, x, y, taille) {
  const { couleur, lignes } = MOTIFS[nom];
  const w = lignes[0].length, h = lignes.length;
  let d = "";
  lignes.forEach((ligne, r) => [...ligne].forEach((c, col) => {
    if (c === "X") d += `M${(x + (col - w / 2) * taille).toFixed(1)} ${(y + (r - h / 2) * taille).toFixed(1)}h${taille.toFixed(1)}v${taille.toFixed(1)}h-${taille.toFixed(1)}z`;
  }));
  return `<path d="${d}" fill="${couleur}"/>`;
}

/**
 * Effet d'une emote à l'instant t : des motifs qui montent au-dessus de la tête et s'effacent.
 * [x, y] : haut de la tête à l'écran ; taille : un pixel de motif. Sans hasard : la même emote
 * donne toujours le même effet.
 */
export function effets(emote, t, [x, y], taille = 4) {
  if (!emote.effet || t >= emote.duree) return "";
  const nombre = 5;
  let svg = "";
  for (let n = 0; n < nombre; n += 1) {
    const depart = .2 + n * (emote.duree - 1) / nombre;
    const k = (t - depart) / 1.1;
    if (k < 0 || k > 1) continue;
    const dx = Math.sin(n * 2.4) * 60 + Math.sin(k * 6 + n) * 8;
    const dy = -20 - k * 90;
    svg += `<g opacity="${(1 - k * k).toFixed(2)}" filter="url(#lmg3-glow)">${motif(emote.effet, x + dx, y + dy, taille * (.8 + .4 * Math.sin(n * 1.7) ** 2))}</g>`;
  }
  return svg;
}
