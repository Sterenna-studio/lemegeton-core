// Catalogue de l'antenne lumineuse : une tige et une boule de verre qui s'éclaire de l'intérieur.
// Des données seulement ; le calcul est salle3d/antenne.js, le dessin salle3d/antenne3d.js.
//
// Types : eteinte ; fixe (votre couleur) ; souffle (votre couleur, qui monte et descend) ;
// arc (toutes les teintes, « tours » par seconde) ; humeur (la couleur de son visage).
export const ANTENNES = [
  { id: "eteinte", label: "Éteinte", texte: "Antenne éteinte : une simple boule de verre.", type: "eteinte" },
  { id: "fixe", label: "Fixe", texte: "Antenne allumée, dans la couleur choisie.", type: "fixe" },
  { id: "souffle", label: "Respiration", texte: "L’antenne respire doucement, dans la couleur choisie.", type: "souffle", periode: 3.2, bas: .15 },
  { id: "arc", label: "Arc-en-ciel", texte: "L’antenne passe par toutes les couleurs.", type: "arc", tours: .12 },
  { id: "humeur", label: "Selon son humeur", texte: "L’antenne prend la couleur de son humeur.", type: "humeur" },
];

export const HUMEURS = { joy: "#00e5ff", love: "#ff3dff", anger: "#ff2a1a", excitement: "#ffd400", sadness: "#2f7bff", defaut: "#00e5ff" };

export const ANTENNE_DEFAUT = { mode: "fixe", couleur: "#ff3dff", force: 60 };
