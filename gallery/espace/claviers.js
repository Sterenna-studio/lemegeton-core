// Rendu des modes du clavier du torse (lot 7 de FEUILLE_DE_ROUTE_GALERIE.md) : le catalogue est
// gallery/catalogues/claviers.js. Sans DOM : l'état des touches à l'instant t, pour la v3bis
// (motion.keys), et la décision du mode auto.
//
// Les 27 touches de lettres sont rangées 6, 7, 7, 7 (la 7e touche de la première rangée est une
// touche de fonction). Les touches de fonction ne prennent jamais les couleurs d'un mode.

/** Rangée et colonne d'une touche de lettres (indice 0 à 26). */
export const place = (i) => (i < 6 ? [0, i] : [1 + Math.floor((i - 6) / 7), (i - 6) % 7]);

const teinte = (h) => `hsl(${((h % 360) + 360) % 360.0} 100% 58%)`;

/**
 * Indice de la touche de lettres qui répond à une touche tapée (simulation) : sa place dans le
 * texte du mode « lettres » si c'est une lettre, sinon une touche fixe tirée de son nom. Rien
 * n'est gardé du texte tapé.
 */
export function toucheDe(cle, texte = "AZERTYUIOPQSDFGHJKLMWXCVBN?") {
  if (cle.length === 1) {
    const i = texte.indexOf(cle.toUpperCase());
    if (i !== -1) return i;
  }
  let h = 0;
  for (const c of cle) h = (h * 31 + c.charCodeAt(0)) % 27;
  return h;
}

/**
 * État des touches pour un mode à l'instant t (secondes) : { lettres: [27], fonction: [5] },
 * ou null quand rien ne change (mode repos sans frappe). frappes : { lettres: Map(indice → instant),
 * fonction: Map(indice → instant) } des touches tapées sur la page (simulation seulement).
 */
export function touches(mode, t, frappes = null) {
  const lettres = Array(27).fill(null);
  const fonction = Array(5).fill(null);
  if (mode.type === "lettres") {
    for (let i = 0; i < 27; i += 1) lettres[i] = { l: mode.texte_touches[i], lc: mode.couleur };
  } else if (mode.type === "rvb") {
    for (let i = 0; i < 27; i += 1) {
      const [r, c] = place(i);
      lettres[i] = { c: teinte(t * mode.vitesse * 360 + (c + r) * mode.ecart) };
    }
  } else if (mode.type === "pixel") {
    const image = mode.images[Math.floor(t / mode.pas) % mode.images.length];
    for (let i = 0; i < 27; i += 1) {
      const [r, c] = place(i);
      const pixel = image[r][c];
      if (pixel && pixel !== ".") lettres[i] = { c: mode.palette[pixel] ?? mode.palette.X };
    }
  } else if (mode.type === "simulation" && frappes) {
    for (const [i, instant] of frappes.lettres) if (t - instant < mode.duree) lettres[i] = { c: mode.couleur, p: true };
    // Touches de fonction : enfoncées dans leur propre couleur, jamais celle du mode.
    for (const [i, instant] of frappes.fonction) if (t - instant < mode.duree) fonction[i] = { p: true };
  }
  if (lettres.every((x) => !x) && fonction.every((x) => !x)) return null;
  return { lettres, fonction };
}

/** Couleur dominante allumée (pour la lumière dans la pièce éteinte), ou null. */
export function lueur(mode, t) {
  if (mode.type === "lettres") return mode.couleur;
  if (mode.type === "rvb") return teinte(t * mode.vitesse * 360 + 60);
  if (mode.type === "pixel") return Object.values(mode.palette)[0];
  return null;
}

/**
 * Mode auto : rend { mode, prochain } à l'instant t (secondes). Pendant la période de respect
 * (après un choix de l'utilisateur), le mode choisi reste ; ensuite, Leme en change toutes les
 * duree[0] à duree[1] secondes, sans reprendre le même. hasard : nombre entre 0 et 1.
 */
export function auto(AUTO, { mode, prochain, respecte }, t, hasard) {
  if (t < respecte || t < prochain) return { mode, prochain: Math.max(prochain, respecte) };
  const choix = AUTO.choix.filter((id) => id !== mode);
  return {
    mode: choix[Math.floor(hasard * choix.length) % choix.length],
    prochain: t + AUTO.duree[0] + hasard * (AUTO.duree[1] - AUTO.duree[0]),
  };
}
