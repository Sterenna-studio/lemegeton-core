// Le jeu de la salle 3D : des données seulement. Les règles sont dans salle3d/jeu.js, ce qui se passe
// dans la pièce est signalé par salle3d/monde.js.
//
// Une mission : id (jamais renommé, il est enregistré), titre, demande (ce que Lemegéton en dit),
// aide (comment faire), fait (ce qui la fait avancer), combien, amitie (points gagnés) et, au besoin :
// mains (il faut LMG-A02), record (on garde la meilleure valeur au lieu d'additionner), unite,
// si : « portable » (il y a un objet à porter) ou « libre » (il vit sa vie).
// Les trois premières qui restent sont proposées ensemble ; les autres comptent déjà. Aucune ne se perd, aucune n'a de délai.
export const MISSIONS = [
  { id: "connaissance", titre: "Faire connaissance", demande: "On ne se connaît pas encore… une caresse ?", aide: "Cliquez sur lui, doucement.", fait: "caresse", combien: 3, amitie: 10 },
  { id: "bonjour", titre: "Dire bonjour", demande: "Quelqu’un me dit bonjour ?", aide: "Demandez-lui de saluer, dans le panneau.", fait: "geste:salut", combien: 1, amitie: 10 },
  { id: "partie", titre: "Première partie", demande: "On joue au ballon, tous les deux ?", aide: "Cliquez sur le ballon, puis là où il doit le lancer.", fait: "lancer", combien: 3, amitie: 15, mains: true },
  { id: "panier", titre: "Un panier !", demande: "Vous avez vu le panier, sur la garde-robe ?", aide: "Cliquez sur le panier, et tirez quand le repère passe dans le vert.", fait: "panier", combien: 1, amitie: 15, mains: true },
  { id: "ranger", titre: "Un coin à soi", demande: "Et si on changeait les meubles de place ?", aide: "Cliquez sur un objet, puis là où il doit le poser.", fait: "poser", combien: 1, amitie: 15, mains: true, si: "portable" },
  { id: "etoiles", titre: "À la belle étoile", demande: "Les étoiles sont plus belles dans le noir.", aide: "Éteignez la lumière, puis envoyez-le au hublot.", fait: "etoiles-nuit", combien: 1, amitie: 15 },
  { id: "patins", titre: "Premiers patins", demande: "J’aimerais bien patiner avec vous.", aide: "Mettez-lui ses patins et faites-le avancer.", fait: "patine", combien: 15, unite: "s", amitie: 15, mains: true },
  { id: "rire", titre: "Le faire rire", demande: "Vous savez où je suis chatouilleux ?", aide: "À vous de trouver… mais sans insister trop.", fait: "rire", combien: 1, amitie: 15, si: "libre" },
  { id: "tete", titre: "Nouvelle tête", demande: "Je me demande de quoi j’aurais l’air avec une autre tête.", aide: "Choisissez-lui un autre écran.", fait: "tete", combien: 1, amitie: 15, mains: true },
  { id: "decor", titre: "Comme chez vous", demande: "Cette pièce manque un peu de vous.", aide: "Changez le sol, les murs ou le tapis.", fait: "decor", combien: 1, amitie: 10 },
  { id: "telescope", titre: "Voir de plus près", demande: "Il y a une planète, là-bas. On va voir ?", aide: "Envoyez-le au télescope, sur le pont.", fait: "lieu:telescope", combien: 1, amitie: 10 },
  { id: "hologramme", titre: "Montre-moi", demande: "La table du pont sait montrer plein de choses. On essaie ?", aide: "Sur le pont, changez d’hologramme avec les flèches, puis cliquez dedans.", fait: "hologramme-point", combien: 3, amitie: 10 },
  { id: "vol", titre: "Décollage", demande: "Et si on prenait un peu de hauteur ?", aide: "Rétroréacteurs aux pieds, faites-le voler.", fait: "vole", combien: 15, unite: "s", amitie: 20, mains: true },
  { id: "serie", titre: "Trois d’affilée", demande: "Trois paniers de suite… vous en êtes capable ?", aide: "Au panier, sans en rater un seul.", fait: "serie", combien: 3, record: true, amitie: 25, mains: true },
  { id: "apesanteur", titre: "La tête à l’envers", demande: "Une caresse en apesanteur, ça doit être quelque chose.", aide: "Coupez la gravité, et attrapez-le au vol.", fait: "caresse-vol", combien: 1, amitie: 20 },
];

/** Les niveaux d'amitié ; cadeau : { type : « antenne », « objet » ou « geste », id, label }. */
export const NIVEAUX = [
  { points: 0, nom: "Inconnus" },
  { points: 30, nom: "Copains", cadeau: { type: "antenne", id: "battement", label: "l’antenne « Battement de cœur »" } },
  { points: 80, nom: "Complices", cadeau: { type: "objet", id: "trophee", label: "le trophée" } },
  { points: 140, nom: "Inséparables", cadeau: { type: "geste", id: "joie", label: "le geste « Sauter de joie »" } },
  { points: 200, nom: "Pour la vie", cadeau: { type: "objet", id: "borne", label: "la borne d’arcade" } },
];

/** Ce qui rapproche aussi, un point à la fois, jusqu'à JOUR points par jour. */
export const PETITS_RIENS = ["caresse", "lancer", "poser", "panier", "reparer", "trace", "escale", "recolte", "titan", "barre", "souvenir"];
export const JOUR = 10;

export const ANTENNE_CADEAU = { id: "battement", label: "Battement de cœur", texte: "L’antenne bat comme un cœur, dans la couleur choisie.", type: "souffle", periode: .95, bas: .06 };
export const GESTE_CADEAU = {
  id: "joie", label: "Sauter de joie", texte: "Lemegéton saute de joie !", touche: null, visage: "excitement", effet: "etincelles", duree: 2.7,
  cles: [
    { t: 0 }, { t: .3, accroupi: .6 },
    { t: .6, droit: { roll: 160 }, gauche: { roll: 160 }, saut: 55 }, { t: .95, droit: { roll: 120 }, gauche: { roll: 120 }, accroupi: .5 },
    { t: 1.25, droit: { roll: 165 }, gauche: { roll: 165 }, saut: 60 }, { t: 1.6, droit: { roll: 120 }, gauche: { roll: 120 }, accroupi: .5 },
    { t: 1.95, droit: { roll: 165, stretch: .5 }, gauche: { roll: 165, stretch: .5 }, tete: { tangage: 10 } }, { t: 2.7 },
  ],
};
/** Où un objet gagné apparaît dans la salle 3D, tant qu'il n'est pas posé dans la pièce v2 (cases de la v2) ; la première place libre. */
export const PLACES_CADEAUX = { trophee: [{ x: 13, z: 12, r: 3 }, { x: 13, z: 13, r: 3 }, { x: 12, z: 13, r: 2 }], borne: [{ x: 0, z: 5, r: 1 }, { x: 0, z: 4, r: 1 }, { x: 0, z: 3, r: 1 }] };
