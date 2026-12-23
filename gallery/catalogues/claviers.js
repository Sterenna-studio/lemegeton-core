// Catalogue des modes du clavier du torse (lot 7 de FEUILLE_DE_ROUTE_GALERIE.md, I-11) : des
// données seulement. Le rendu est gallery/espace/claviers.js.
//
// Le clavier a 27 touches de lettres (4 rangées : 6, 7, 7, 7) et 5 touches de fonction colorées,
// à part : elles ne prennent jamais les couleurs des modes, et ne s'allument que pour leur
// fonction. La rangée du bas et la barre d'espace ne changent jamais.
//
// Types de mode :
// - repos : le clavier d'origine ;
// - lettres : des lettres projetées sur les touches (texte, couleur) ;
// - rvb : un arc-en-ciel qui défile (vitesse en tours par seconde, ecart de teinte par colonne) ;
// - pixel : une animation dont les touches sont les pixels (images de 4 lignes : 6 touches sur la
//   première, 7 sur les autres ; « . » éteint, sinon une lettre de la palette), une image toutes les « pas » secondes ;
// - simulation : les touches suivent celles que vous tapez sur la page (rien n'est gardé).
// Le mode auto (AUTO) choisit lui-même parmi « choix », et respecte un choix de l'utilisateur
// pendant « respect » secondes avant de reprendre la main.

const COULEURS = { R: "#ff2a2a", V: "#2aff2a", B: "#4a7cff", J: "#ffe62a", M: "#ff2aff", C: "#2affff", W: "#ffffff", O: "#ff8a00", G: "#69d400" };

export const MODES = [
  { id: "repos", label: "Clavier éteint", texte: "Clavier d’origine.", type: "repos" },
  {
    id: "lettres", label: "Lettres", texte: "Les lettres s’allument sur les touches.", type: "lettres",
    texte_touches: "AZERTYUIOPQSDFGHJKLMWXCVBN?", couleur: "#00e5ff",
  },
  { id: "rvb", label: "RVB", texte: "Clavier RVB : un arc-en-ciel défile.", type: "rvb", vitesse: .35, ecart: 32 },
  {
    id: "pixel", label: "Pixel art", texte: "Pixel art monochrome : un cœur bat sur le clavier.", type: "pixel", pas: .45,
    palette: { X: COULEURS.G },
    images: [
      [".XX.XX", ".XXXXX.", "..XXX..", "...X..."],
      ["..X.X.", "..XXX..", "...X...", "......."],
    ],
  },
  {
    id: "pixel-couleur", label: "Pixel art couleur", texte: "Pixel art couleur : Lemegéton se dessine sur son clavier.", type: "pixel", pas: .3,
    palette: COULEURS,
    images: [
      [".C...C.", "C.C.C.C", ".......", "..MMM.."],
      [".C...C.", "C.C.C.C", ".......", "..MMM.."],
      [".......", "CCC.CCC", ".......", "..MMM.."],
      ["J......", ".J.....", "..J....", "...J..."],
      ["...J...", "....J..", ".....J.", "......J"],
      ["RRRRRRR", "OOOOOOO", "JJJJJJJ", "VVVVVVV"],
      ["OOOOOOO", "JJJJJJJ", "VVVVVVV", "BBBBBBB"],
      ["JJJJJJJ", "VVVVVVV", "BBBBBBB", "MMMMMMM"],
    ],
  },
  { id: "simulation", label: "Votre clavier", texte: "Le clavier de Lemegéton suit les touches que vous tapez sur la page (rien n’est gardé).", type: "simulation", couleur: "#d8ff9a", duree: .22 },
];

/** Mode auto : Leme change de mode seul, sauf pendant « respect » secondes après votre choix. */
export const AUTO = { choix: ["lettres", "rvb", "pixel", "pixel-couleur"], duree: [14, 26], respect: 60 };

/**
 * Touches de fonction (à part) : la touche que chaque touche du vrai clavier allume en simulation
 * (indices 0 à 4 : vert, jaune, jaune, orange, orange), avec leur nom sur le Minitel.
 */
export const FONCTION = {
  Enter: { touche: 0, nom: "Envoi" },
  Backspace: { touche: 1, nom: "Correction" },
  Escape: { touche: 2, nom: "Annulation" },
  ArrowUp: { touche: 3, nom: "Retour" },
  ArrowDown: { touche: 4, nom: "Suite" },
};

export const CLAVIER_DEFAUT = "repos";
