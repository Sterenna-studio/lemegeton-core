// Plan de la salle en vraie 3D : mesures, passages, meubles fixes et endroits où Lemegéton sait
// aller. Sans three.js ni navigateur : tools/check-espace.mjs vérifie sous Node que tout s'atteint.
// Repère de la pièce v2 : x à droite, z vers vous ; un rectangle au sol est [x0, x1, z0, z1].

export const R = 420; // demi-côté de la pièce
export const MUR = 520; // hauteur des murs
export const EPAIS = 16;
export const CORPS = 48; // encombrement du robot
/** Porte du mur de droite, vers le pont d'observation : z0 à z1, hauteur. */
export const PORTE = { z0: -120, z1: 80, h: 330 };
export const SOCLE = { x: 270, z: 190 };
/** Pont d'observation (x0 à x1, z0 à z1) ; le couloir va du mur de droite à x0. */
export const PONT = { x0: 520, x1: 1560, z0: -540, z1: 500 };
export const CENTRE = { x: (PONT.x0 + PONT.x1) / 2, z: (PONT.z0 + PONT.z1) / 2 };
export const TELESCOPE = { x: 1290, z: -285 };
export const TABLE = { ...CENTRE, r: 84 };
/** Le pupitre qui règle la table, tourné vers elle. */
export const PUPITRE = { x: 715, z: 305 };
/** Banquette en arc autour du centre (degrés, de l'axe x vers l'axe z), et l'anneau de sol en verre. */
export const BANQUETTE = { r0: 372, r1: 440, a0: 14, a1: 76 };
export const VERRE = { r0: 215, r1: 300 };
export const BANC = { x: 950, z: -400 };

/** Bornes de la marche (en x comme en z), et le vide autour de la pièce, du couloir et du pont. */
export const BORNES = [Math.min(-R, PONT.z0) + CORPS, PONT.x1 - CORPS];
export const VIDES = [
  [-2000, -R, -2000, 2000],
  [-R, PONT.x0, -2000, -R], [-R, PONT.x0, R, 2000],
  [R, PONT.x0, -2000, PORTE.z0], [R, PONT.x0, PORTE.z1, 2000],
  [PONT.x0, PONT.x1, -2000, PONT.z0], [PONT.x0, PONT.x1, PONT.z1, 2000],
];
/** Plateau du bureau, et le Minitel posé dessus : sa place, puis ce qu'il occupe autour (du dos au bord du clavier). */
export const BUREAU = [150, 390, -410, -234];
export const PLATEAU = 114; // hauteur du dessus : sous ses épaules (132), pour qu'il pose les mains sur les touches
export const MINITEL = { x: 248, z: -312, cote: 60, dos: 97, devant: 72 };
/** Meubles fixes de la pièce : bureau, caisses, plante, garde-robe. */
export const MEUBLES = [[150, 390, -R, -227], [-R, -270, -R, -270], [300, 380, -200, -120], [-R, -318, 10, 230]];
/** Pont : télescope, table, pupitre, banc, banquette, plantes, et les coins coupés de l'octogone. */
export const PLANTES_PONT = [[612, -215, 7], [612, 175, 19], [1450, -190, 31], [1130, -440, 43]];
const autour = ({ x, z }, r) => [x - r, x + r, z - r, z + r];
const coupe = (PONT.x1 - PONT.x0) / 2 * (1 - Math.tan(Math.PI / 8));
export const POSES_PONT = [
  autour(TELESCOPE, 34), autour(TABLE, TABLE.r), autour(PUPITRE, 44), [BANC.x - 95, BANC.x + 95, BANC.z - 32, BANC.z + 32],
  ...Array.from({ length: 7 }, (_, i) => { const a = (BANQUETTE.a0 + (i + .5) * (BANQUETTE.a1 - BANQUETTE.a0) / 7) * Math.PI / 180, r = (BANQUETTE.r0 + BANQUETTE.r1) / 2; return autour({ x: CENTRE.x + Math.cos(a) * r, z: CENTRE.z + Math.sin(a) * r }, 34); }),
  ...PLANTES_PONT.map(([x, z]) => autour({ x, z }, 34)),
];
export const MEUBLES_PONT = [
  ...POSES_PONT,
  ...[[0, 0], [1, 0], [0, 1], [1, 1]].flatMap(([sx, sz]) => [[1, .33], [.66, .66], [.33, 1]].map(([a, b]) => {
    const w = coupe * a, d = coupe * b;
    return [sx ? PONT.x1 - w : PONT.x0, sx ? PONT.x1 : PONT.x0 + w, sz ? PONT.z1 - d : PONT.z0, sz ? PONT.z1 : PONT.z0 + d];
  })),
];

/** Endroits où Lemegéton sait aller : place, cap, et ce qu'on en dit. */
export const LIEUX = [
  { id: "socle", label: "Se recharger", x: SOCLE.x, z: SOCLE.z, cap: 20, texte: "Lemegéton se recharge sur son socle." },
  { id: "minitel", label: "Le Minitel", x: 244, z: -176, cap: 180, texte: "Lemegéton tape sur le Minitel : 3615 LEMEGETON." },
  { id: "hublot", label: "Le hublot", x: -150, z: -320, cap: 190, texte: "Lemegéton regarde passer les étoiles." },
  { id: "garde-robe", label: "La garde-robe", x: -262, z: 120, cap: -90, texte: "Lemegéton change de tête." },
  { id: "pont", label: "Le pont d’observation", x: 1290, z: -120, cap: 145, texte: "Le pont d’observation : une planète, ses anneaux, et le silence." },
  { id: "holo", label: "La table holographique", x: TABLE.x - 186, z: TABLE.z, cap: 90, texte: "Lemegéton consulte la table. Cliquez dans l’hologramme." },
  { id: "pupitre", label: "Le pupitre", x: PUPITRE.x + 95, z: PUPITRE.z - 95, cap: -45, texte: "Lemegéton règle la table holographique." },
  { id: "telescope", label: "Le télescope", x: TELESCOPE.x - 88, z: TELESCOPE.z + 62, cap: 125, texte: "Lemegéton observe la planète au télescope." },
];
