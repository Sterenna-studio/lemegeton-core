// Catalogue des pieds de Lemegéton (issue #48) : des données seulement. Le rendu est dans
// robots/v3bis.js (motion.roues), la conduite dans espace/piece.js. Les rétroréacteurs et les
// patins viendront ici.
//
// Chaque modèle : id, label (bouton), texte (annoncé au changement), roues (jambes rétractées,
// roulettes sorties) et, pour ce qui roule, glisse :
// - vitesse : par rapport à la marche ; accel et frein : unités de la pièce par seconde² ;
// - virage : degrés par seconde ; energie : dépense par rapport à la marche.
export const PIEDS = [
  { id: "jambes", label: "Jambes", texte: "Lemegéton est de nouveau sur ses jambes.", roues: false, glisse: null },
  { id: "roulettes", label: "Roulettes", texte: "Lemegéton rentre ses jambes : il roule !", roues: true, glisse: { vitesse: 1.6, accel: 420, frein: 380, virage: 260, energie: .5 } },
];
export const piedsDe = (id) => PIEDS.find((p) => p.id === id) ?? PIEDS[0];
