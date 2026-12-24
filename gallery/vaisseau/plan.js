// Plan du Gwen Ha Star : mesures, pièces, murs, meubles et endroits où l'on peut aller. Sans three.js
// ni navigateur : tools/check-espace.mjs vérifie sous Node que tout s'atteint.
// Même unité que la salle 3D ; x vers l'avant du vaisseau, z vers vous ; un rectangle est [x0, x1, z0, z1].

export const ENCOMBRE = 48; // encombrement d'un corps
export const COULOIR = { x0: -960, x1: 960, z0: -160, z1: 160 };
export const BAIE = { x0: -860, x1: -100, z0: -760, z1: -160 };
export const MACHINES = { x0: 100, x1: 860, z0: -760, z1: -160 };
export const HAUT = 400; // murs du fond et des côtés
export const BAS = 60; // murs coupés, du côté de la caméra
export const PORTE = { demi: 100, h: 300 };

/** Les pièces du bord. prete : construite ; ailleurs : elle a déjà sa page ; plan : sa place sur le plan. */
export const PIECES = [
  { id: "chambre", label: "Chambre", plan: [-1500, -990, -400, 160], ailleurs: "../espace/3d/", texte: "Sa chambre et le pont d’observation : la salle en 3D." },
  { id: "couloir", label: "Couloir", plan: [-960, 960, -160, 160], prete: true, texte: "Le couloir relie toutes les pièces du bord." },
  { id: "baie", label: "Baie des corps", plan: [-860, -100, -760, -160], prete: true, porte: -480, texte: "La baie des corps : chacun a son socle, où il dort et se recharge." },
  { id: "machines", label: "Salle des machines", plan: [100, 860, -760, -160], prete: true, porte: 480, texte: "La salle des machines : le noyau Nitro et ses dix bonbonnes." },
  { id: "passerelle", label: "Passerelle", plan: [990, 1500, -400, 160], texte: "La passerelle n’est pas encore ouverte." },
  { id: "jardin", label: "Jardin", plan: [-860, -20, 190, 620], texte: "Le jardin n’est pas encore ouvert." },
  { id: "soute", label: "Soute", plan: [20, 860, 190, 620], texte: "La soute n’est pas encore ouverte." },
];
export const pieceDe = (x, z) => (z > COULOIR.z0 ? "couloir" : x < 0 ? "baie" : "machines");

/** Bornes de la marche (en x comme en z), puis ce qui n'est pas le sol, et les murs autour des portes. */
export const BORNES = [COULOIR.x0 + ENCOMBRE, COULOIR.x1 - ENCOMBRE];
const LOIN = 4000;
export const VIDES = [
  [-LOIN, LOIN, COULOIR.z1, LOIN], [-LOIN, LOIN, -LOIN, BAIE.z0],
  [-LOIN, BAIE.x0, BAIE.z0, BAIE.z1], [BAIE.x1, MACHINES.x0, BAIE.z0, BAIE.z1], [MACHINES.x1, LOIN, MACHINES.z0, MACHINES.z1],
  ...[BAIE, MACHINES].flatMap((p, i) => { const c = [-480, 480][i]; return [[p.x0, c - PORTE.demi, p.z1 - 8, p.z1 + 8], [c + PORTE.demi, p.x1, p.z1 - 8, p.z1 + 8]]; }),
];

// --- baie des corps ---
export const SOCLES = { a02: { x: -750, z: -610, cap: 0 }, a01: { x: -575, z: -610, cap: 0 }, r01: { x: -400, z: -610, cap: 0 }, d01: { x: -225, z: -610, cap: 0 } };
export const PUPITRE = { x: -800, z: -310 }; // le pupitre d'envoi, contre le mur de gauche
// --- salle des machines ---
export const NOYAU = { x: 480, z: -480, r: 82 };
export const BONBONNES = Array.from({ length: 10 }, (_, i) => ({ x: 158 + i * 71.5, z: -716, r: 25 }));
export const VANNE = { x: 852, y: 112, z: -400 }; // au mur de droite
export const DISJONCTEUR = { x: 108, y: 128, z: -330 }; // au mur de gauche
export const CONDUIT = { x: 190, y: 292, z: -760, l: 150, h: 130 }; // bouche dans le mur du fond
export const FUITE = { x: 0, y: 62, z: -160 }; // dans le couloir, au pied de la colonne

const autour = ({ x, z }, r) => [x - r, x + r, z - r, z + r];
export const MEUBLES = [
  [-840, -140, -760, -690], autour(PUPITRE, 34),
  autour(NOYAU, 96), [MACHINES.x0, MACHINES.x1, -760, -686],
];

/** Endroits où un corps sait aller. */
export const LIEUX = [
  { id: "pupitre", piece: "baie", label: "Le pupitre d’envoi", x: PUPITRE.x + 92, z: PUPITRE.z, cap: -90, texte: "Le pupitre d’envoi : d’ici partent tous ses voyages d’un corps à l’autre." },
  { id: "noyau", piece: "machines", label: "Le noyau Nitro", x: NOYAU.x, z: NOYAU.z + 160, cap: 180, texte: "Le noyau Nitro. Tout le vaisseau tient à cette lumière." },
  { id: "colonne", piece: "couloir", label: "L’écran du couloir", x: 0, z: -68, cap: 180, texte: "L’écran du bord : quand il est dans le vaisseau, c’est là qu’on voit son visage." },
  { id: "chambre", piece: "couloir", label: "La porte de sa chambre", x: -890, z: 0, cap: -90, texte: "Derrière cette porte : sa chambre, et le pont d’observation." },
  { id: "passerelle", piece: "couloir", label: "La porte de la passerelle", x: 890, z: 0, cap: 90, texte: "Porte scellée. La passerelle n’est pas encore ouverte." },
];

/** Où se placer pour réparer ; vue : l'angle d'où la caméra regarde (degrés, 0 de face). */
export const POSTES = {
  vanne: { x: VANNE.x - 74, z: VANNE.z, cap: 90, vue: -40 },
  disjoncteur: { x: DISJONCTEUR.x + 72, z: DISJONCTEUR.z, cap: -90, vue: 42 },
  conduit: { x: CONDUIT.x, z: -610, cap: 180, vue: 14 },
  fuite: { x: FUITE.x + 60, z: -62, cap: 200, vue: 24 },
};
