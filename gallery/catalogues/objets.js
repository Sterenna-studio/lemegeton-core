// Catalogue des objets de l'atelier (lot 11 de FEUILLE_DE_ROUTE_GALERIE.md, I-14) : des données
// seulement. Le rendu, l'emprise et les collisions sont dans gallery/espace/objets.js ; ce que
// l'on possède (les objets gagnés) dans gallery/espace/inventaire.js.
//
// Ajouter un meuble ou une déco = ajouter une entrée ici, sans toucher au code :
//
//   {
//     id: "commode",                 // [a-z0-9-], unique, jamais renommé (il est enregistré)
//     label: "Commode",              // bouton de l'inventaire
//     categorie: "meuble",           // "meuble" ou "deco" (rangement des boutons)
//     origine: "base",               // "base" : libre ; "a-gagner" : à débloquer (gagner(id))
//     taille: [2, 1],                // emprise en cases de 60 unités : largeur (x), profondeur (z)
//     blocs: [                        // des pavés, en unités, dans l'emprise (0 à 60 × taille)
//       { de: [0, 0, 0], a: [120, 100, 60], couleur: "bois", face: "tiroirs", cotes: "planches", dessus: "plateau" },
//     ],
//   }
//
// - couleur : "bois", "sombre", "beige", "cyan", "magenta", "jaune", "vert", "rouge", "or", ou "#rrggbb" ;
// - face (le devant, côté +z avant rotation), cotes (les trois autres côtés), dessus : un motif de
//   espace/objets.js (MOTIFS : tiroirs, livres, planches, porte, caisse, ecran, borne, cadran,
//   plateau, terre, coussin, coupe) ; absent, la face reste unie ;
// - y vers le haut ; l'objet tourne par quarts de tour autour du centre de son emprise.
// Un objet « a-gagner » est montré verrouillé dans l'inventaire ; une page ou un jeu le débloque
// en envoyant à la pièce l'évènement lmg-gagner { id } (voir le README).

export const CASE = 60;

/** Pieds d'un plateau : quatre pavés fins aux coins (x0 à x1, z0 à z1, hauteur h). */
const pieds = (x0, x1, z0, z1, h, e = 8, couleur = "bois") => [[x0, z0], [x1 - e, z0], [x0, z1 - e], [x1 - e, z1 - e]]
  .map(([x, z]) => ({ de: [x, 0, z], a: [x + e, h, z + e], couleur }));

export const OBJETS = [
  {
    id: "caisse", label: "Caisse", categorie: "meuble", origine: "base", taille: [1, 1],
    blocs: [{ de: [4, 0, 4], a: [56, 56, 56], couleur: "bois", face: "caisse", cotes: "caisse" }],
  },
  {
    id: "tabouret", label: "Tabouret", categorie: "meuble", origine: "base", taille: [1, 1],
    blocs: [...pieds(12, 48, 12, 48, 52, 6), { de: [8, 52, 8], a: [52, 62, 52], couleur: "rouge" }],
  },
  {
    id: "table-basse", label: "Table basse", categorie: "meuble", origine: "base", taille: [2, 1],
    blocs: [...pieds(10, 110, 10, 50, 48), { de: [4, 48, 4], a: [116, 58, 56], couleur: "bois", dessus: "plateau" }],
  },
  {
    id: "commode", label: "Commode", categorie: "meuble", origine: "base", taille: [2, 1],
    blocs: [{ de: [4, 0, 6], a: [116, 100, 54], couleur: "bois", face: "tiroirs", cotes: "planches", dessus: "plateau" }],
  },
  {
    id: "etagere", label: "Étagère", categorie: "meuble", origine: "base", taille: [2, 1],
    blocs: [{ de: [4, 0, 10], a: [116, 230, 54], couleur: "bois", face: "livres", cotes: "planches" }],
  },
  {
    id: "minitel", label: "Minitel", categorie: "deco", origine: "base", taille: [1, 1],
    blocs: [
      { de: [6, 0, 10], a: [54, 10, 54], couleur: "sombre" },
      { de: [8, 10, 6], a: [52, 56, 50], couleur: "beige", face: "ecran" },
    ],
  },
  {
    id: "lampadaire", label: "Lampadaire", categorie: "deco", origine: "base", taille: [1, 1],
    blocs: [
      { de: [16, 0, 16], a: [44, 8, 44], couleur: "sombre" },
      { de: [27, 8, 27], a: [33, 180, 33], couleur: "sombre" },
      { de: [12, 180, 12], a: [48, 220, 48], couleur: "jaune" },
    ],
  },
  {
    id: "plante-haute", label: "Plante haute", categorie: "deco", origine: "base", taille: [1, 1],
    blocs: [
      { de: [12, 0, 12], a: [48, 50, 48], couleur: "bois", dessus: "terre" },
      { de: [26, 50, 26], a: [34, 130, 34], couleur: "vert" },
      { de: [10, 100, 22], a: [50, 112, 38], couleur: "vert" },
      { de: [22, 125, 10], a: [38, 137, 50], couleur: "vert" },
    ],
  },
  {
    id: "pouf", label: "Pouf", categorie: "deco", origine: "base", taille: [1, 1],
    blocs: [{ de: [8, 0, 8], a: [52, 36, 52], couleur: "magenta", dessus: "coussin" }],
  },
  {
    id: "livre-18", label: "Livre « +18 »", categorie: "deco", origine: "base", taille: [1, 1],
    blocs: [{ de: [14, 0, 10], a: [46, 8, 52], couleur: "#b3122e", dessus: "couverture18" }],
  },
  // À gagner : verrouillés dans l'inventaire tant qu'on ne les a pas obtenus.
  {
    id: "trophee", label: "Trophée", categorie: "deco", origine: "a-gagner", taille: [1, 1],
    blocs: [
      { de: [10, 0, 10], a: [50, 60, 50], couleur: "sombre", face: "plateau" },
      { de: [16, 60, 16], a: [44, 110, 44], couleur: "or", face: "coupe" },
    ],
  },
  {
    id: "borne", label: "Borne d’arcade", categorie: "meuble", origine: "a-gagner", taille: [1, 1],
    blocs: [
      { de: [4, 0, 8], a: [56, 200, 52], couleur: "sombre", face: "borne", cotes: "planches" },
    ],
  },
];
