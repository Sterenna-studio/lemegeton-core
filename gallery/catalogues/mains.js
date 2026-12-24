// Catalogue des mains de LMG-A02 : des données seulement. Le dessin est dans salle3d/mains3d.js.
//
// Une main (degrés) : a et b, les deux phalanges de l'index, du majeur et du petit doigt (0 : tendu,
// 90 : replié vers la paume) ; pouce : 0 sur le côté, 80 devant la paume ; pouceb : son bout ;
// tourne : la main autour de l'avant-bras (90 : paume vers le bas, bras tendu devant lui ;
// −90 : vers le haut) ; plie : le poignet, vers la paume.
const main = (a, b, pouce, pouceb, plus = {}) => ({ a, b, pouce, pouceb, tourne: 0, plie: 0, ...plus });
export const MAINS = {
  repos: main([14, 18, 22], [20, 24, 28], 22, 18),
  ouverte: main([-6, -2, -6], [0, 0, 0], -8, -10),
  poing: main([84, 86, 84], [92, 92, 92], 66, 48),
  un: main([0, 84, 84], [0, 92, 92], 62, 50),
  deux: main([-4, 0, 84], [0, 0, 92], 66, 52),
  trois: main([-6, 0, -4], [0, 0, 0], 70, 45),
  pouce: main([84, 86, 84], [92, 92, 92], -10, -36),
  pince: main([44, 16, 10], [34, 20, 14], 66, 12),
  saisie: main([34, 36, 34], [40, 42, 40], 52, 24),
  plate: main([4, 4, 4], [6, 6, 6], 4, 0),
  balle: main([30, 32, 30], [34, 36, 34], 44, 6),
  presse: main([58.8, 86, 86], [29.9, 92, 92], 62, 50, { tourne: -80.5, plie: 28.7 }), // l'index sur le bouton rouge
  livre: main([46, 48, 46], [34, 36, 34], 6, 10),
};

/** Main de chaque geste du catalogue commun (emotes.js) : [droite, gauche]. */
export const MAINS_DES_GESTES = {
  salut: ["ouverte", "repos"], danse: ["poing", "poing"], haussement: ["ouverte", "ouverte"], coeur: ["saisie", "saisie"],
  tada: ["ouverte", "ouverte"], etirement: ["ouverte", "ouverte"], attraper: ["saisie", "repos"], bouton: ["repos", "presse"], lecture: ["livre", "livre"],
};

/**
 * Gestes de LMG-A02, faits avec les mains. Même forme que catalogues/emotes.js, et en plus
 * mains : [{ t, droite, gauche }], la main tenue à partir de t (absente : au repos).
 */
const devant = { pitch: 62, roll: 14, coude: 84 };
export const GESTES_MAINS = [
  {
    id: "pouce", label: "Pouce levé", texte: "Lemegéton lève le pouce : c’est bon !", visage: "joy", duree: 2.6,
    cles: [{ t: 0 }, { t: .5, droit: { pitch: 72, roll: 16, coude: 26, stretch: .12 }, tete: { tangage: 6 } }, { t: 2, droit: { pitch: 72, roll: 16, coude: 26, stretch: .12 }, tete: { tangage: 6, lacet: -6 } }, { t: 2.6 }],
    mains: [{ t: .15, droite: "pouce" }, { t: 2.2 }],
  },
  {
    id: "victoire", label: "V de la victoire", texte: "Lemegéton fait le V de la victoire.", visage: "excitement", duree: 2.8,
    cles: [{ t: 0 }, { t: .5, droit: { pitch: 58, roll: 34, coude: 96 }, tete: { lacet: -8, tangage: 6 } }, { t: 2.2, droit: { pitch: 58, roll: 34, coude: 96 }, tete: { lacet: -8, tangage: 6 } }, { t: 2.8 }],
    mains: [{ t: .15, droite: "deux", tourne: 78 }, { t: 2.3 }],
  },
  {
    id: "compter", label: "Compter jusqu’à trois", texte: "Un… deux… trois !", visage: "joy", duree: 4,
    cles: [{ t: 0 }, { t: .5, droit: devant }, { t: 3.4, droit: devant }, { t: 4 }],
    mains: [{ t: .1, droite: "poing", tourne: 78 }, { t: .8, droite: "un", tourne: 78 }, { t: 1.6, droite: "deux", tourne: 78 }, { t: 2.4, droite: "trois", tourne: 78 }, { t: 3.5 }],
  },
  {
    id: "montrer", label: "Montrer du doigt", texte: "Là-bas ! Lemegéton montre du doigt.", visage: "surprise", duree: 2.8,
    cles: [{ t: 0 }, { t: .45, droit: { pitch: 88, roll: 34, stretch: .5 }, tete: { lacet: -30 } }, { t: 2.2, droit: { pitch: 88, roll: 34, stretch: .5 }, tete: { lacet: -30 } }, { t: 2.8 }],
    mains: [{ t: .1, droite: "un", tourne: 40 }, { t: 2.3 }],
  },
  {
    id: "bravo", label: "Applaudir", texte: "Bravo ! Lemegéton applaudit.", visage: "excitement", duree: 3, frappe: [.6, 2.5],
    cles: [{ t: 0 }, { t: .5 }, { t: 2.6 }, { t: 3 }],
    mains: [{ t: .1, droite: "plate", gauche: "plate" }, { t: 2.6 }],
  },
];
