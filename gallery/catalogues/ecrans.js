// Catalogue des types d'écran de Lemegéton (lot 6 de FEUILLE_DE_ROUTE_GALERIE.md, I-09) : des
// données seulement. Le rendu est gallery/espace/ecrans.js ; la pièce v2 l'applique à l'écran du
// robot (la v3 et son SVG restent figés : rien n'y est réécrit, tout passe par une feuille de style
// et quelques éléments ajoutés à la volée).
//
// Chaque type :
// - id, label (bouton), texte (annoncé au changement) ;
// - fond : couleur du fond de la vitre, ou null pour garder le dégradé cathodique d'origine ;
// - yeux : couleur des yeux, ou { emotion: couleur, defaut } ; null = couleurs d'origine ;
// - lueur (halo des yeux), lignes (opacité des lignes de balayage, null = d'origine),
//   balayage (bande qui défile), reflet (reflet de la vitre) ;
// - grille : quadrillage des caractères Vidéotex (cellules de 2 × 3 pixels d'œil) ;
// - bandeau : ligne de texte en haut de l'écran, { texte, couleur, fond }, ou null ;
// - lumiere : ce que l'écran projette dans la pièce éteinte (lot 5) : couleur, force (0 à 1),
//   portee (taille de la flaque, 1 = d'origine) et ambiance (part du noir levée dans toute la pièce).

const VIDEOTEX = { noir: "#000000", rouge: "#ff2a2a", vert: "#2aff2a", jaune: "#ffff2a", bleu: "#4a5cff", magenta: "#ff2aff", cyan: "#2affff", blanc: "#ffffff" };

export const ECRANS = [
  {
    id: "crt", label: "Cathodique", texte: "Écran cathodique : celui de la fiche, yeux cyan.",
    fond: null, yeux: null, lueur: true, lignes: null, balayage: true, reflet: true, grille: false, bandeau: null,
    lumiere: { couleur: "#00e5ff", force: 1, portee: 1, ambiance: 0 },
  },
  {
    id: "minitel-1b", label: "Minitel 1B", texte: "Écran du Minitel 1B : monochrome, lignes marquées.",
    fond: "#141714", yeux: "#e4ebe2", lueur: true, lignes: .6, balayage: true, reflet: true, grille: false, bandeau: null,
    lumiere: { couleur: "#dfe8e0", force: .9, portee: 1, ambiance: 0 },
  },
  {
    id: "videotex", label: "Vidéotex couleur", texte: "Écran Vidéotex couleur : huit couleurs, mosaïque et bandeau 3615.",
    fond: VIDEOTEX.noir,
    yeux: { joy: VIDEOTEX.jaune, sadness: VIDEOTEX.bleu, surprise: VIDEOTEX.cyan, anger: VIDEOTEX.rouge, fear: VIDEOTEX.blanc, disgust: VIDEOTEX.vert, confusion: VIDEOTEX.magenta, love: VIDEOTEX.magenta, sleepy: VIDEOTEX.bleu, excitement: VIDEOTEX.jaune, defaut: VIDEOTEX.jaune },
    lueur: false, lignes: .25, balayage: false, reflet: true, grille: true,
    bandeau: { texte: "3615 LEMEGETON", couleur: VIDEOTEX.jaune, fond: VIDEOTEX.bleu },
    lumiere: { couleur: "#ffe36a", force: .8, portee: 1, ambiance: 0 },
  },
  {
    id: "oled", label: "OLED", texte: "Écran OLED : noir profond, yeux nets, sans lignes ni reflet.",
    fond: "#000000", yeux: { love: "#ff4fd8", excitement: "#ffd84a", defaut: "#e8fbff" }, lueur: false, lignes: 0, balayage: false, reflet: false, grille: false, bandeau: null,
    lumiere: { couleur: "#cfefff", force: .55, portee: .8, ambiance: 0 },
  },
  {
    id: "lampe", label: "Lampe", texte: "Mode lampe : l’écran brille si fort qu’il éclaire la pièce.",
    fond: "#f4fcff", yeux: "#10303a", lueur: false, lignes: 0, balayage: false, reflet: true, grille: false, bandeau: null,
    lumiere: { couleur: "#fff6dc", force: 1, portee: 2.4, ambiance: .45 },
  },
];

/** Type par défaut : l'écran d'origine. */
export const ECRAN_DEFAUT = "crt";
