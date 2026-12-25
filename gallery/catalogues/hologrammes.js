// Ce que la table holographique du pont d'observation sait montrer : des données seulement. Le dessin
// est dans salle3d/holo.js, une fonction par hologramme, du même nom que son id.
//
// Un hologramme : id (jamais renommé, il est enregistré), label, texte (ce qu'on en dit à l'allumage),
// et, au besoin, points : { id, label, texte } à cliquer dans l'image.
export const HOLOGRAMMES = [
  { id: "systeme", label: "Le système", texte: "Le système, tel qu’on le voit d’ici. Cliquez sur un astre.", points: [
    { id: "etoile", label: "Étoile", texte: "L’étoile. C’est elle qui éclaire le pont, de derrière la vitre." },
    { id: "bleue", label: "Planète bleue", texte: "La planète bleue : des océans, des nuages. On la voit aussi par le hublot de sa chambre." },
    { id: "geante", label: "Géante à anneaux", texte: "La géante et ses anneaux : de la glace et de la poussière, bien rangées. Le télescope est braqué dessus." },
    { id: "lune", label: "Lune", texte: "La lune : des cratères, et pas un bruit." },
  ] },
  { id: "nef", label: "Le Gwen Ha Star", texte: "Le Gwen Ha Star, vu de dehors. Cliquez sur une pièce.", points: [
    { id: "chambre", label: "Chambre", texte: "Sa chambre, à la poupe. Le pont d’observation est juste à côté : vous y êtes." },
    { id: "baie", label: "Baie des corps", texte: "La baie des corps : chacun a son socle, où il dort et se recharge." },
    { id: "machines", label: "Machines", texte: "La salle des machines : le noyau Nitro et ses dix bonbonnes." },
    { id: "jardin", label: "Jardin", texte: "Le jardin, sous sa serre : ce qui y pousse nourrit les bonbonnes." },
    { id: "passerelle", label: "Passerelle", texte: "La passerelle, au nez du vaisseau : la barre, la table des étoiles, et tout le ciel devant." },
  ] },
  { id: "leme", label: "Lemegéton en direct", texte: "Lui-même, en direct : l’hologramme fait tout ce qu’il fait. Cliquez dessus, il salue." },
  { id: "plan", label: "Le plan de la salle", texte: "La salle et le pont, en petit. Cliquez sur le plan : il y va." },
  { id: "escales", label: "Les escales", texte: "La carte des escales du Gwen Ha Star. Cliquez sur un point ; en jaune, là où est le vaisseau." },
  { id: "visage", label: "Son visage", texte: "Son visage, en grand. Cliquez dessus : il change d’humeur." },
];
