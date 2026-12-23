// Catalogue des pieds de Lemegéton (issue #48) : des données seulement. Le rendu est dans
// robots/v3bis.js (motion.roues, motion.jets, motion.patins), la conduite dans espace/piece.js.
//
// Chaque modèle : id, label (bouton), texte (annoncé au changement), roues (jambes rétractées,
// roulettes sorties), patins (les jambes restent, il pousse d'un pied puis de l'autre) et, pour
// ce qui roule ou vole, glisse :
// - vitesse : par rapport à la marche ; accel et frein : unités de la pièce par seconde² ;
// - virage : degrés par seconde ; energie : dépense par rapport à la marche.
// vol, pour ce qui vole (unités du robot) : hauteur du vol bas ; coup : ce qu'un coup de gaz y
// ajoute ; pose : secondes sans rien faire avant de se poser ; relance : énergie (%) à retrouver
// après une panne sèche.
export const PIEDS = [
  { id: "jambes", label: "Jambes", texte: "Lemegéton est de nouveau sur ses jambes.", roues: false, glisse: null },
  { id: "roulettes", label: "Roulettes", texte: "Lemegéton rentre ses jambes : il roule !", roues: true, glisse: { vitesse: 1.6, accel: 420, frein: 380, virage: 260, energie: .5 } },
  { id: "patins", label: "Patins", texte: "Lemegéton chausse ses patins : il pousse, et il glisse !", roues: false, patins: true, glisse: { vitesse: 1.75, accel: 260, frein: 210, virage: 230, energie: .75 } },
  { id: "reacteurs", label: "Rétroréacteurs", texte: "Lemegéton sort ses rétroréacteurs : décollage !", roues: false, glisse: { vitesse: 1.9, accel: 300, frein: 260, virage: 210, energie: 1 }, vol: { hauteur: 46, coup: 110, pose: 8, relance: 12 } },
];
export const piedsDe = (id) => PIEDS.find((p) => p.id === id) ?? PIEDS[0];
