// Catalogue des emotes de Lemegéton (lot 8 de FEUILLE_DE_ROUTE_GALERIE.md, I-06) : des données
// seulement. Ajouter une emote = ajouter une entrée ; le lecteur est gallery/espace/emotes.js.
//
// Chaque emote :
// - id, label (bouton), texte (annoncé pendant l'emote), touche (clavier de la pièce) ;
// - visage : une émotion du canon (canon/emotions.json), tenue le temps de l'emote ;
// - effet : coeurs, etincelles, notes, questions ou null (dessiné au-dessus de la tête) ;
// - duree (secondes) et cles : images clés { t, droit, gauche, tete, accroupi, saut }.
//   droit / gauche : { roll (écarter, 180 = vers le haut, négatif = vers l'intérieur), puis pitch
//   (lever devant), stretch (0 à 1, bras extensible) } en degrés ; tete : { lacet, tangage } ; accroupi (0 à 1) ; saut (unités).
//   Une valeur absente vaut 0 (le repos) ; entre deux clés, le passage est adouci.
//   La première et la dernière clé sont au repos : les bras partent et reviennent d'eux-mêmes.

export const EMOTES = [
  {
    id: "salut", label: "Saluer", texte: "Lemegéton vous salue.", touche: "1",
    visage: "joy", effet: null, duree: 2.6,
    cles: [
      { t: 0 },
      { t: .4, droit: { roll: 160 }, tete: { tangage: 6 } },
      { t: .7, droit: { roll: 128 }, tete: { tangage: 6 } },
      { t: 1, droit: { roll: 165 }, tete: { tangage: 6 } },
      { t: 1.3, droit: { roll: 128 }, tete: { tangage: 6 } },
      { t: 1.6, droit: { roll: 165 }, tete: { tangage: 6 } },
      { t: 1.9, droit: { roll: 140 } },
      { t: 2.6 },
    ],
  },
  {
    id: "danse", label: "Danser", texte: "Lemegéton danse.", touche: "2",
    visage: "excitement", effet: "notes", duree: 3.4,
    cles: [
      { t: 0 },
      { t: .4, droit: { roll: 140 }, gauche: { roll: 30 }, tete: { lacet: 15 }, accroupi: .45 },
      { t: .8, droit: { roll: 30 }, gauche: { roll: 140 }, tete: { lacet: -15 } },
      { t: 1.2, droit: { roll: 140 }, gauche: { roll: 30 }, tete: { lacet: 15 }, accroupi: .45 },
      { t: 1.6, droit: { roll: 30 }, gauche: { roll: 140 }, tete: { lacet: -15 } },
      { t: 2, droit: { pitch: 60, roll: 60 }, gauche: { pitch: 60, roll: 60 }, accroupi: .45 },
      { t: 2.4, droit: { roll: 150 }, gauche: { roll: 150 }, saut: 40 },
      { t: 2.8, droit: { roll: 150 }, gauche: { roll: 150 } },
      { t: 3.4 },
    ],
  },
  {
    id: "haussement", label: "Hausser les épaules", texte: "Lemegéton hausse les épaules.", touche: "3",
    visage: "confusion", effet: "questions", duree: 2,
    cles: [
      { t: 0 },
      { t: .35, droit: { pitch: 55, roll: 38 }, gauche: { pitch: 55, roll: 38 }, tete: { lacet: 12, tangage: 8 }, accroupi: .15 },
      { t: 1.4, droit: { pitch: 55, roll: 38 }, gauche: { pitch: 55, roll: 38 }, tete: { lacet: 12, tangage: 8 }, accroupi: .15 },
      { t: 2 },
    ],
  },
  {
    id: "coeur", label: "Faire un cœur", texte: "Lemegéton vous fait un cœur.", touche: "4",
    visage: "love", effet: "coeurs", duree: 2.8,
    cles: [
      { t: 0 },
      { t: .5, droit: { pitch: 78, roll: -30, stretch: .2 }, gauche: { pitch: 78, roll: -30, stretch: .2 }, tete: { tangage: -6 } },
      { t: 2.2, droit: { pitch: 78, roll: -30, stretch: .2 }, gauche: { pitch: 78, roll: -30, stretch: .2 }, tete: { tangage: -6 } },
      { t: 2.8 },
    ],
  },
  {
    id: "tada", label: "Ta-da !", texte: "Ta-da ! Lemegéton déploie ses bras.", touche: "5",
    visage: "surprise", effet: "etincelles", duree: 2.8,
    cles: [
      { t: 0 },
      { t: .25, accroupi: .5 },
      { t: .55, droit: { roll: 100, stretch: 1 }, gauche: { roll: 100, stretch: 1 }, tete: { tangage: 12 }, saut: 30 },
      { t: 2, droit: { roll: 100, stretch: 1 }, gauche: { roll: 100, stretch: 1 }, tete: { tangage: 12 } },
      { t: 2.8 },
    ],
  },
  {
    id: "etirement", label: "S’étirer", texte: "Lemegéton s’étire, ses bras s’allongent.", touche: "6",
    visage: "sleepy", effet: null, duree: 3.4,
    cles: [
      { t: 0 },
      { t: .9, droit: { roll: 172, stretch: .9 }, gauche: { roll: 172, stretch: .9 }, tete: { tangage: 20 } },
      { t: 2.2, droit: { roll: 165, stretch: 1 }, gauche: { roll: 165, stretch: 1 }, tete: { tangage: 22 } },
      { t: 3.4 },
    ],
  },
  {
    id: "attraper", label: "Attraper au loin", texte: "Lemegéton tend le bras, très loin.", touche: "7",
    visage: "surprise", effet: null, duree: 2.6,
    cles: [
      { t: 0 },
      { t: .6, droit: { pitch: 85, stretch: 1 }, tete: { tangage: -6 } },
      { t: 1.4, droit: { pitch: 85, roll: 10, stretch: 1 }, tete: { tangage: -6 } },
      { t: 1.8, droit: { pitch: 60, stretch: .4 } },
      { t: 2.6 },
    ],
  },
  {
    // Le bras gauche (côté des boutons) part devant lui, le coude plie l'avant-bras vers le haut
    // et le doigt appuie sur le bouton rouge de sa face, sans traverser la tête (bras en coude).
    id: "bouton", label: "Appuyer sur son bouton", texte: "Clic ! Lemegéton appuie lui-même sur le bouton rouge de son visage.", touche: "8",
    visage: "joy", effet: null, duree: 2.8, appui: [1.05, 1.45],
    cles: [
      { t: 0 },
      { t: .55, gauche: { pitch: 88, roll: 4, stretch: .5, coude: 20 }, tete: { tangage: -4 } },
      { t: .9, gauche: { pitch: 88, roll: 4, stretch: .5, coude: 88 }, tete: { tangage: -4 } },
      { t: 1.05, gauche: { pitch: 88, roll: 4, stretch: .5, coude: 105 }, tete: { tangage: -4 } },
      { t: 1.45, gauche: { pitch: 88, roll: 4, stretch: .5, coude: 105 }, tete: { tangage: -4 } },
      { t: 1.7, gauche: { pitch: 88, roll: 4, stretch: .5, coude: 70 } },
      { t: 2.2, gauche: { pitch: 60, roll: 4, stretch: .2, coude: 20 } },
      { t: 2.8 },
    ],
  },
];

// Hors du menu (lot 11) : le livre « +18 » de Lemegéton, qui n'est qu'un catalogue de cartes
// graphiques et de cartes mères. Quand il s'ennuie (immobile LECTURE.attente secondes), il le sort
// et le feuillette ; si on clique sur lui pendant ce temps, il le cache, gêné (GENE). Le livre est
// dessiné par gallery/espace/livre.js.
export const LECTURE = {
  id: "lecture", label: "Lire", texte: "Lemegéton sort discrètement un livre… « +18 » ?", touche: null,
  visage: "love", effet: null, duree: 9, attente: 30, reprise: 75,
  cles: [
    { t: 0 },
    { t: .8, droit: { pitch: 70, roll: -14 }, gauche: { pitch: 70, roll: -14 }, tete: { tangage: -14 } },
    { t: 4.4, droit: { pitch: 74, roll: -14 }, gauche: { pitch: 66, roll: -14 }, tete: { tangage: -16, lacet: 6 } },
    { t: 8.2, droit: { pitch: 70, roll: -14 }, gauche: { pitch: 70, roll: -14 }, tete: { tangage: -14 } },
    { t: 9 },
  ],
};

/**
 * Pages volées (pièce v2) : cliquer pendant sa lecture fait jaillir la double page vers vous, en
 * grand au milieu de l'image ; Leme se tourne, lance ses mains vers l'écran et les rattrape
 * (quatrième mur). Remplace GENE dans la pièce (GENE reste au catalogue).
 */
export const PAGES_VOLEES = {
  id: "pages-volees", label: "Pages volées", texte: "Hé ! Les pages du catalogue s’envolent vers vous… Lemegéton tend les bras pour les rattraper !", touche: null,
  visage: "surprise", effet: null, duree: 4.2,
  cles: [
    { t: 0, droit: { pitch: 70, roll: -14 }, gauche: { pitch: 70, roll: -14 } },
    { t: .5, droit: { pitch: 40, roll: 20, stretch: .1 }, gauche: { pitch: 40, roll: 20, stretch: .1 }, tete: { tangage: 10 } },
    { t: 1.4, droit: { pitch: 115, roll: 34, stretch: .4 }, gauche: { pitch: 115, roll: 34, stretch: .4 }, tete: { tangage: 16 } },
    { t: 2.5, droit: { pitch: 130, roll: 40, stretch: 1 }, gauche: { pitch: 130, roll: 40, stretch: 1 }, tete: { tangage: 20 } },
    { t: 3.1, droit: { pitch: 80, roll: -14, stretch: .2 }, gauche: { pitch: 80, roll: -14, stretch: .2 } },
    { t: 4.2 },
  ],
};

export const GENE = {
  id: "gene", label: "Gêné", texte: "Pris sur le fait ! Lemegéton cache le livre derrière son dos… ce n’était qu’un vieux catalogue de réclames d’ordinateurs.", touche: null,
  visage: "surprise", effet: null, duree: 3.2,
  cles: [
    { t: 0, droit: { pitch: 70, roll: -14 }, gauche: { pitch: 70, roll: -14 } },
    { t: .35, droit: { pitch: -40 }, gauche: { pitch: -40 }, tete: { lacet: 35, tangage: -10 }, accroupi: .25 },
    { t: 2.4, droit: { pitch: -40 }, gauche: { pitch: -40 }, tete: { lacet: 35, tangage: -10 }, accroupi: .25 },
    { t: 3.2 },
  ],
};
