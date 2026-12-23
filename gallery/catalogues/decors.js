// Catalogue des décors de la pièce v2 (lot 9 de FEUILLE_DE_ROUTE_GALERIE.md, I-13) : des données
// seulement. Le rendu est gallery/espace/decors.js, la graine gallery/espace/graine.js.
//
// Trois familles : le sol, les murs (papier peint au-dessus du lambris, qui reste en bois), le
// tapis. Le premier de chaque famille est la pièce d'origine, dessinée à l'identique.
//
// Motifs du sol : lames, chevrons, damier, moquette. Motifs des murs : rayures, pois, losanges.
// Motifs du tapis : canon (losanges aux couleurs du personnage), videotex (mosaïque G1), rayures ;
// le tapis « aucun » n'est pas posé.

export const SOLS = [
  { id: "lames", label: "Lames", couleur: "#a46b37", motif: "lames", trait: "#5a3b1f", grain: true },
  { id: "chevrons", label: "Chevrons", couleur: "#b07a45", motif: "chevrons", trait: "#5a3b1f", grain: true },
  { id: "damier", label: "Damier", couleur: "#d8cfb8", motif: "damier", trait: "#2a2a2e", grain: false },
  { id: "moquette", label: "Moquette", couleur: "#34405e", motif: "moquette", trait: "#56668f", grain: false },
];

export const MURS = [
  { id: "vert", label: "Vert sombre", couleur: "#26302d", motif: "rayures" },
  { id: "nuit", label: "Bleu nuit", couleur: "#1d2840", motif: "pois", trait: "#ffe9a8", opacite: .18 },
  { id: "bordeaux", label: "Bordeaux", couleur: "#3b1d27", motif: "losanges", trait: "#ffb3c8", opacite: .12 },
  { id: "creme", label: "Crème", couleur: "#b8ab8c", motif: "rayures", trait: "#5a3b1f", opacite: .07 },
];

export const TAPIS = [
  { id: "canon", label: "Losanges", couleur: "#4b2547", motif: "canon" },
  { id: "videotex", label: "Vidéotex", couleur: "#0b0b12", motif: "videotex" },
  { id: "rayures", label: "Rayures", couleur: "#1c3340", motif: "rayures" },
  { id: "aucun", label: "Sans tapis", motif: null },
];

/** Les familles, dans l'ordre où la graine les tire (ne pas changer l'ordre : même graine = même pièce). */
export const FAMILLES = [
  { cle: "sol", label: "Sol", choix: SOLS },
  { cle: "murs", label: "Murs", choix: MURS },
  { cle: "tapis", label: "Tapis", choix: TAPIS },
];

export const DECOR_DEFAUT = { sol: "lames", murs: "vert", tapis: "canon" };

/**
 * Leme décorateur : quand on le lui permet, Lemegéton tire une nouvelle graine toutes les
 * duree[0] à duree[1] secondes, jamais pendant qu'il bouge ; un changement de votre part repousse
 * le suivant d'autant.
 */
export const DECORATEUR = { duree: [45, 90] };
