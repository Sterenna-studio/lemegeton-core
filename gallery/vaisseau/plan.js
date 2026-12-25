// Plan du Gwen Ha Star : mesures, pièces, murs, meubles et endroits où l'on peut aller. Sans three.js
// ni navigateur : tools/check-espace.mjs vérifie sous Node que tout s'atteint.
// Même unité que la salle 3D ; x vers l'avant du vaisseau, z vers vous ; un rectangle est [x0, x1, z0, z1].

export const ENCOMBRE = 48; // encombrement d'un corps
export const COULOIR = { x0: -960, x1: 960, z0: -160, z1: 160 };
export const BAIE = { x0: -860, x1: -100, z0: -760, z1: -160 };
export const MACHINES = { x0: 100, x1: 860, z0: -760, z1: -160 };
export const JARDIN = { x0: -860, x1: -20, z0: 160, z1: 620 };
export const SOUTE = { x0: 20, x1: 860, z0: 160, z1: 620 };
export const PASSERELLE = { x0: 960, x1: 1640, z0: -470, z1: 160 };
export const HAUT = 400; // murs du fond et des côtés
export const BAS = 60; // murs coupés, du côté de la caméra
export const PORTE = { demi: 100, h: 300 };

/** Les pièces du bord. prete : construite ; ailleurs : elle a déjà sa page ; plan : sa place sur le plan. */
export const PIECES = [
  { id: "chambre", label: "Chambre", plan: [-1500, -990, -400, 160], ailleurs: "../espace/3d/", texte: "Sa chambre et le pont d’observation : la salle en 3D." },
  { id: "couloir", label: "Couloir", plan: [-960, 960, -160, 160], prete: true, texte: "Le couloir relie toutes les pièces du bord." },
  { id: "baie", label: "Baie des corps", plan: [-860, -100, -760, -160], prete: true, porte: -480, texte: "La baie des corps : chacun a son socle, où il dort et se recharge." },
  { id: "machines", label: "Salle des machines", plan: [100, 860, -760, -160], prete: true, porte: 480, texte: "La salle des machines : le noyau Nitro et ses dix bonbonnes." },
  { id: "passerelle", label: "Passerelle", plan: [960, 1640, -470, 160], prete: true, texte: "La passerelle : la barre, la table des étoiles, et tout le ciel devant." },
  { id: "jardin", label: "Jardin", plan: [-860, -20, 160, 620], prete: true, porte: -440, texte: "Le jardin, sous sa serre : ce qui y pousse nourrit les bonbonnes." },
  { id: "soute", label: "Soute", plan: [20, 860, 160, 620], prete: true, porte: 440, texte: "La soute : une caisse par escale, et un souvenir dans chaque casier." },
];
export const pieceDe = (x, z) => (x > COULOIR.x1 ? "passerelle" : z > COULOIR.z1 ? (x > 0 ? "soute" : "jardin") : z > COULOIR.z0 ? "couloir" : x < 0 ? "baie" : "machines");

/** Bornes de la marche (en x comme en z), puis ce qui n'est pas le sol, et les murs autour des portes. */
export const BORNES = [COULOIR.x0 + ENCOMBRE, PASSERELLE.x1 - ENCOMBRE];
const LOIN = 4000;
export const VIDES = [
  [-LOIN, JARDIN.x0, JARDIN.z0, LOIN], [JARDIN.x1, SOUTE.x0, JARDIN.z0, LOIN], [SOUTE.x1, LOIN, SOUTE.z0, LOIN], [-LOIN, LOIN, JARDIN.z1, LOIN],
  [JARDIN.x0, -440 - PORTE.demi, JARDIN.z0 - 8, JARDIN.z0 + 8], [-440 + PORTE.demi, JARDIN.x1, JARDIN.z0 - 8, JARDIN.z0 + 8],
  [SOUTE.x0, 440 - PORTE.demi, SOUTE.z0 - 8, SOUTE.z0 + 8], [440 + PORTE.demi, SOUTE.x1, SOUTE.z0 - 8, SOUTE.z0 + 8], [-LOIN, LOIN, -LOIN, BAIE.z0],
  [-LOIN, BAIE.x0, BAIE.z0, BAIE.z1], [BAIE.x1, MACHINES.x0, BAIE.z0, BAIE.z1], [MACHINES.x1, PASSERELLE.x0, MACHINES.z0, MACHINES.z1],
  [PASSERELLE.x0, LOIN, -LOIN, PASSERELLE.z0], [PASSERELLE.x0 - 8, PASSERELLE.x0 + 8, -160, -PORTE.demi], [PASSERELLE.x0 - 8, PASSERELLE.x0 + 8, PORTE.demi, 160],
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

// --- jardin ---
/** px : où se tenir pour soigner le bac. Chaque plante vient des sources (canon/CHRONIQUES.md). */
export const BACS = [
  { id: "champignons", nom: "Champignons", x: -800, z: 300, px: -696, cap: -90, texte: "Des champignons lumineux de la forêt profonde." },
  { id: "lianes", nom: "Lianes", x: -800, z: 470, px: -696, cap: -90, texte: "Des lianes de la Neon Forest. Elles murmurent, la nuit." },
  { id: "rose", nom: "Roses de métal", x: -80, z: 300, px: -184, cap: 90, texte: "Des roses de métal, le symbole d’Aligax." },
  { id: "germe", nom: "Germes", x: -80, z: 470, px: -184, cap: 90, texte: "Des germes technologiques. Ils battent, comme un cœur." },
];
export const ARBRE = { x: -604, z: 245 }, MENHIR = { x: -276, z: 245 }, BASSIN = { x: -440, z: 530, r: 70 }, NICHE = { x: -225, z: 575 };
export const LANCER = { x: -440, z: 330 }; // d'où il lance la balle

// --- passerelle ---
export const BARRE = { x: 1510, z: -40, px: 1430 }; // px : où se tient celui qui la tient
export const TABLE = { x: 1165, z: -290 }, FAUTEUIL = { x: 1330, z: -200 };

// --- soute ---
/** Le monte-charge (pz : où se tenir), et la caisse qu'il apporte : demi-côté, hauteur, et où les mains la tiennent. */
export const QUAI = { x: 640, z: 500, pz: 424, y: 6 };
export const CAISSE = { demi: 23, h: 42, y: 22 };
/** Un casier par escale, dans l'ordre de chroniques.js ; h : hauteur du socle, pz : où se tenir. */
export const CASIERS = [72, 148, 224, 300, 580, 656, 732, 808].map((x) => ({ x, z: 205, h: 30, pz: 290 }));
export const LEVIER = { x: 850, z: 400, px: 776 };

const autour = ({ x, z }, r) => [x - r, x + r, z - r, z + r];
export const MEUBLES = [
  [-840, -140, -760, -690], autour(PUPITRE, 34),
  ...BACS.map(({ x, z }) => [x - 34, x + 34, z - 72, z + 72]), autour(ARBRE, 22), autour(MENHIR, 30), autour(BASSIN, 74), autour(NICHE, 36),
  [960, 1435, -470, -400], [1435, 1640, -470, -250], [1575, 1640, -250, 160], autour(BARRE, 28), autour(TABLE, 70), autour(FAUTEUIL, 40),
  autour(QUAI, 24), ...CASIERS.map(({ x, z }) => [x - 33, x + 33, z - 33, z + 33]), [36, 186, 500, 606], [235, 335, 545, 606], [784, 856, 542, 612], [830, 860, 366, 434],
  autour(NOYAU, 96), [MACHINES.x0, MACHINES.x1, -760, -686],
];

/** Endroits où un corps sait aller. */
export const LIEUX = [
  { id: "pupitre", piece: "baie", label: "Le pupitre d’envoi", x: PUPITRE.x + 92, z: PUPITRE.z, cap: -90, texte: "Le pupitre d’envoi : d’ici partent tous ses voyages d’un corps à l’autre." },
  { id: "noyau", piece: "machines", label: "Le noyau Nitro", x: NOYAU.x, z: NOYAU.z + 160, cap: 180, texte: "Le noyau Nitro. Tout le vaisseau tient à cette lumière." },
  { id: "colonne", piece: "couloir", label: "L’écran du couloir", x: 0, z: -68, cap: 180, texte: "L’écran du bord : quand il est dans le vaisseau, c’est là qu’on voit son visage." },
  { id: "chambre", piece: "couloir", label: "La porte de sa chambre", x: -890, z: 0, cap: -90, texte: "Derrière cette porte : sa chambre, et le pont d’observation." },
  { id: "bassin", piece: "jardin", label: "Le bassin", x: BASSIN.x, z: 392, cap: 0, texte: "Deux poissons de lumière. Il les compte à chaque fois." },
  { id: "menhir", piece: "jardin", label: "Le menhir", x: MENHIR.x, z: 345, cap: 180, texte: "Un vrai morceau de Bretagne, emporté dans les étoiles." },
  { id: "quai", piece: "soute", label: "Le monte-charge", x: QUAI.x, z: QUAI.pz, cap: 0, texte: "Le monte-charge. Chaque nouvelle escale y laisse une caisse." },
  { id: "barre", piece: "passerelle", label: "La barre", x: BARRE.px, z: BARRE.z, cap: 90, texte: "La barre. Le commandant pilote en transe, en écoutant l’esprit du vaisseau. Lui n’a qu’à s’écouter penser." },
  { id: "table", piece: "passerelle", label: "La table des étoiles", x: TABLE.x - 126, z: TABLE.z, cap: 90, texte: "La table des étoiles : cliquez sur un point pour mettre le cap dessus." },
  { id: "fauteuil", piece: "passerelle", label: "Le fauteuil du commandant", x: FAUTEUIL.x - 40, z: FAUTEUIL.z + 100, cap: 160, texte: "La place du commandant. Il ne s’y assoit jamais : il la garde au chaud." },
];

/** Où se placer pour réparer ; vue : l'angle d'où la caméra regarde (degrés, 0 de face). */
export const POSTES = {
  vanne: { x: VANNE.x - 74, z: VANNE.z, cap: 90, vue: -40 },
  disjoncteur: { x: DISJONCTEUR.x + 72, z: DISJONCTEUR.z, cap: -90, vue: 42 },
  conduit: { x: CONDUIT.x, z: -610, cap: 180, vue: 14 },
  fuite: { x: FUITE.x + 60, z: -62, cap: 200, vue: 24 },
};
