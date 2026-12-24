// Lumière de l'atelier v2 (lot 5 de FEUILLE_DE_ROUTE_GALERIE.md, I-12).
// Lumière allumée : rien n'est dessiné, la pièce reste celle d'avant. Éteinte : un voile de nuit
// couvre toute l'image, percé par un masque là où une source éclaire, avec une lueur colorée
// par-dessus (mélange « screen »). Sources :
// - l'écran du robot : sa vitre est découpée exactement dans le voile (l'écran reste lisible),
//   un halo autour, et une flaque de lumière au sol devant lui ;
// - l'antenne (petite lueur magenta) ;
// - le socle de recharge, la fenêtre (clair de lune sur le sol), l'écran du Minitel du bureau.
// Les chaînes SVG se calculent ici sans DOM ; piece.js les pose (calque .esp-nuit).

export const NUIT = { couleur: "#020612", opacite: .9 };
const CYAN = "#00e5ff", LUNE = "#9cc4ff", MAGENTA = "#ff3dff";
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const points = (cam, pts) => pts.map((p) => cam.proj(p)).map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

/** Définitions du calque de nuit : dégradés, flou, masque (ses trous vont dans .esp-trous-*). */
export function definitions(view) {
  const trou = (id, couleur, fort) => `<radialGradient id="${id}"><stop offset="0" stop-color="${couleur}" stop-opacity="${fort}"/><stop offset=".55" stop-color="${couleur}" stop-opacity="${fort * .45}"/><stop offset="1" stop-color="${couleur}" stop-opacity="0"/></radialGradient>`;
  return `<defs>${trou("esp-trou", "#000", 1)}${trou("esp-lueur-cyan", CYAN, .5)}${trou("esp-lueur-magenta", MAGENTA, .6)}
<filter id="esp-flou" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
<mask id="esp-nuit-masque" maskUnits="userSpaceOnUse" x="0" y="0" width="${view.width}" height="${view.height}">
<rect width="${view.width}" height="${view.height}" fill="#fff"/><g class="esp-trous-fixes"></g><g class="esp-trous-robot"></g></mask></defs>
<rect class="esp-voile" width="${view.width}" height="${view.height}" fill="${NUIT.couleur}" fill-opacity="${NUIT.opacite}" mask="url(#esp-nuit-masque)"/>
<g class="esp-lueurs" style="mix-blend-mode:screen"><g class="esp-lueurs-fixes"></g><g class="esp-lueurs-robot"></g></g>`;
}

/** Tache ronde au sol (cercle de rayon r à la hauteur y), vue par la caméra. */
function tache(cam, [x, y, z], r, pitch, fill, opacite = 1) {
  const [cx, cy] = cam.proj([x, y, z]);
  return `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(r * cam.s)}" ry="${f1(r * cam.s * Math.sin(pitch * Math.PI / 180))}" fill="${fill}" opacity="${opacite.toFixed(2)}"/>`;
}
const rond = (cam, p, r, fill, opacite = 1) => {
  const [cx, cy] = cam.proj(p);
  return `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * cam.s)}" fill="${fill}" opacity="${opacite.toFixed(2)}"/>`;
};

/**
 * Sources fixes de la pièce : { trous, lueurs }. piece : { R, WALL, PAD, pitch } (mêmes
 * mesures que scene() dans piece.js : fenêtre et Minitel y sont posés au même endroit).
 */
export function sourcesFixes(cam, { R, WALL, PAD, pitch, hublot = true }) {
  // Vitre de la fenêtre (mur du fond, décor posé à x = −R − 16 + 110, y = WALL − 80).
  const x0 = -R - 16 + 110 + 12, x1 = x0 + 226, yHaut = WALL - 80 - 12, yBas = yHaut - 176;
  const vitre = points(cam, [[x0, yHaut, -R + 1], [x1, yHaut, -R + 1], [x1, yBas, -R + 1], [x0, yBas, -R + 1]]);
  // Clair de lune : la lumière tombe en biais sur le sol, devant la fenêtre.
  const lune = points(cam, [[x0 + 10, 1, -R + 20], [x1 - 10, 1, -R + 20], [x1 + 30, 1, -R + 250], [x0 + 50, 1, -R + 250]]);
  // Écran du Minitel du bureau (face avant à z = −292, vitre de 92 × 70).
  const minitel = points(cam, [[221, 267, -291], [313, 267, -291], [313, 197, -291], [221, 197, -291]]);
  // Le hublot (hublot : son mur est dessiné) n'éclaire que s'il se voit.
  const trous = (hublot ? `<polygon points="${vitre}" fill="#000"/>`
    + `<polygon points="${lune}" fill="#000" opacity=".85" filter="url(#esp-flou)"/>` : "")
    + `<polygon points="${minitel}" fill="#000"/>`
    + rond(cam, [267, 232, -270], 110, "url(#esp-trou)", .75)
    + tache(cam, [PAD.x, 10, PAD.z], 120, pitch, "url(#esp-trou)", .9);
  const lueurs = (hublot ? `<polygon points="${lune}" fill="${LUNE}" opacity=".3" filter="url(#esp-flou)"/>`
    + `<polygon points="${vitre}" fill="${LUNE}" opacity=".12"/>` : "")
    + rond(cam, [267, 232, -270], 100, "url(#esp-lueur-cyan)", .6)
    + tache(cam, [PAD.x, 10, PAD.z], 110, pitch, "url(#esp-lueur-cyan)", .9);
  return { trous, lueurs };
}

/**
 * Rétroréacteurs : chaque flamme (deux boules, tuyère et pointe, posées dans la pièce) perce la
 * nuit et rougit le sol sous lui.
 */
function lueursFlammes(cam, flammes, taille, pitch) {
  if (!flammes) return { trous: "", lueurs: "" };
  let trous = "", lueurs = `<radialGradient id="esp-lueur-feu"><stop offset="0" stop-color="#ff8a00" stop-opacity=".6"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient>`;
  for (const [base, bout] of flammes) {
    const long = base.c[1] - bout.c[1];
    const milieu = base.c.map((v, i) => (v + Math.max(i === 1 ? 0 : -Infinity, bout.c[i])) / 2);
    const sol = [base.c[0], 0, base.c[2]];
    const pres = Math.max(0, 1 - base.c[1] / (260 * taille));
    trous += rond(cam, milieu, 30 * taille + long * .7, "url(#esp-trou)", 1) + tache(cam, sol, 130 * taille, pitch, "url(#esp-trou)", .8 * pres);
    lueurs += tache(cam, sol, 150 * taille, pitch, "url(#esp-lueur-feu)", .8 * pres);
  }
  return { trous, lueurs };
}

/**
 * Sources du robot : { trous, lueurs }. robot : { x, z, y (saut), lacet (cap + tête, degrés),
 * taille, hauteur (haut de l'écran au-dessus du sol, unités de la pièce), antenne ([x, y, z]),
 * ecran (matrix() de la vitre, ou null si elle ne se voit pas), face (0 à 1 : écran tourné vers
 * la caméra), lumiere (type d'écran, lot 6 : { couleur, force, portee }), clavier (lot 7 : null ou
 * { couleur, point : [x, y, z] du milieu du clavier }), boule (lumière de l'antenne : { c, k }) }.
 */
export function sourcesRobot(cam, { x, z, lacet, taille, hauteur, antenne, ecran, face, pitch, lumiere = { couleur: CYAN, force: 1, portee: 1 }, clavier = null, flammes = null, boule = null }) {
  const { couleur, force, portee } = lumiere;
  const a = lacet * Math.PI / 180;
  // Flaque devant lui : l'écran éclaire le sol dans la direction où il regarde.
  const sol = [x + Math.sin(a) * 120 * taille, 0, z + Math.cos(a) * 120 * taille];
  const tete = [x + Math.sin(a) * 40 * taille, hauteur, z + Math.cos(a) * 40 * taille];
  const vitre = ecran ? `<rect width="150" height="112" rx="11" transform="${ecran}" fill="#000"/>` : "";
  const feu = lueursFlammes(cam, flammes, taille, pitch);
  const trous = tache(cam, sol, 170 * taille * portee, pitch, "url(#esp-trou)", .85 * force)
    + rond(cam, tete, 150 * taille * Math.sqrt(portee), "url(#esp-trou)", (.2 + .6 * face) * force)
    + rond(cam, antenne, 30 * taille, "url(#esp-trou)", boule ? Math.min(1, boule.k * 1.35) : .8)
    + vitre + feu.trous;
  // Lueur à la couleur de l'écran (son propre dégradé, réécrit à chaque image).
  const degrade = `<radialGradient id="esp-lueur-ecran"><stop offset="0" stop-color="${couleur}" stop-opacity=".5"/><stop offset=".55" stop-color="${couleur}" stop-opacity=".22"/><stop offset="1" stop-color="${couleur}" stop-opacity="0"/></radialGradient>${boule ? `<radialGradient id="esp-lueur-antenne"><stop offset="0" stop-color="${boule.c}" stop-opacity=".8"/><stop offset=".3" stop-color="${boule.c}" stop-opacity=".35"/><stop offset="1" stop-color="${boule.c}" stop-opacity="0"/></radialGradient>` : ""}`;
  const lueurs = degrade + feu.lueurs + tache(cam, sol, 160 * taille * portee, pitch, "url(#esp-lueur-ecran)", .8 * force)
    + rond(cam, tete, 130 * taille * Math.sqrt(portee), "url(#esp-lueur-ecran)", (.25 + .35 * face) * force)
    + (boule ? rond(cam, antenne, (30 + 40 * boule.k) * taille, "url(#esp-lueur-antenne)", boule.k) : rond(cam, antenne, 26 * taille, "url(#esp-lueur-magenta)", .9));
  if (!clavier) return { trous, lueurs };
  // Clavier allumé (lot 7) : une petite lueur de sa couleur sur le torse.
  const lueurClavier = `<radialGradient id="esp-lueur-clavier"><stop offset="0" stop-color="${clavier.couleur}" stop-opacity=".45"/><stop offset="1" stop-color="${clavier.couleur}" stop-opacity="0"/></radialGradient>`;
  return {
    trous: trous + rond(cam, clavier.point, 95 * taille, "url(#esp-trou)", .55),
    lueurs: lueurs + lueurClavier + rond(cam, clavier.point, 90 * taille, "url(#esp-lueur-clavier)", .8),
  };
}
