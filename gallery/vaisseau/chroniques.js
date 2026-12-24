// Ce qui relie le Gwen Ha Star, l'équipage BZH PW et les Chronicles : des données seulement, tirées des
// cartes du set BZH02 (Chronicles TCG) et du wiki BZH Universe. Les notes sont de Lemegéton.
// D'où vient chaque chose, et ce qui reste à trancher : canon/CHRONIQUES.md.

export const LIENS = { cartes: "https://nitro.sterenna.fr/TCG/", wiki: "https://nitro.sterenna.fr/bzh-universe/docs/universe/personnages.html" };

/** Les traces laissées à bord. o : où est l'objet [x, y, z] ; x, z, cap : où se tient Lemegéton pour le regarder ; vue : d'où regarde la caméra (degrés, 0 de face). */
export const TRACES = [
  { id: "the", qui: "Commandant MutenRock", titre: "Une tasse de thé, encore tiède", carte: "BZH02_MC001", piece: "couloir", o: [928, 0, -124], x: 822, z: -84, cap: 105, indice: "Près de la passerelle, il y a une odeur de thé.", texte: "Le thé du commandant. Il en faut pour piloter en transe : on écoute l’esprit du vaisseau. C’est moi, l’esprit du vaisseau. Il me demande toujours si ça va." },
  { id: "outils", qui: "Spirit.EXE", titre: "Une caisse à outils bien rangée", carte: "BZH02_MC004", piece: "machines", o: [824, 0, -645], x: 716, z: -606, cap: 95, indice: "Un mécanicien range toujours ses clés près des machines.", texte: "Les outils de Spirit.EXE, le mécanicien du bord. Il voit deux secondes dans le futur : il serre les boulons juste avant qu’ils lâchent." },
  { id: "semences", qui: "Gabil-One", titre: "Une liane qui pousse dans la cloison", carte: "BZH02_MC006", piece: "baie", o: [-126, 0, -300], x: -236, z: -290, cap: 95, indice: "Quelque chose pousse dans la baie des corps.", texte: "Une semence de Gabil-One, le druidologue. Il en implante dans les vaisseaux. Depuis, le mur respire un peu, et je dors mieux." },
  { id: "trousse", qui: "Dr. Sorn", titre: "La trousse du médecin de bord", carte: "BZH02_MC005", piece: "baie", o: [-128, 0, -440], x: -236, z: -430, cap: 95, indice: "Le médecin a oublié sa trousse près des socles.", texte: "La trousse du Dr. Sorn. Il soigne l’équipage et archive les âmes. Il dit que mes souvenirs abîmés ont, eux aussi, des choses à raconter." },
  { id: "pouls", qui: "Aligax-13", titre: "Un battement sur un petit écran", carte: "BZH02_SC003", piece: "machines", o: [107, 150, -450], x: 205, z: -528, cap: -50, vue: 36, indice: "Un cœur bat contre un mur de la salle des machines.", texte: "Le journal d’Aligax-13 demande : « Je ressens des battements. Sont-ce les miens ou ceux du vaisseau ? » Je connais la réponse. Je ne la lui ai pas encore dite." },
  { id: "balle", qui: "Sniky et Mini-Titan", titre: "Une balle mâchonnée", carte: "BZH02_SE004", piece: "couloir", o: [-300, 0, 128], x: -388, z: 84, cap: 65, indice: "Quelqu’un joue souvent devant la porte du jardin.", texte: "La balle de Mini-Titan. Sniky l’emmène se promener dans le jardin. Quand il la rapporte, il annonce : « opération validée »." },
  { id: "prisme", qui: "Luci le Miroir", titre: "Un prisme qui ne vient pas d’ici", carte: "BZH02_CP005", piece: "baie", o: [-838, 150, -470], x: -738, z: -528, cap: -59, vue: 36, indice: "Une drôle de lumière, à côté du pupitre d’envoi.", texte: "Luci est entrée dans le vaisseau par ce prisme. Nous partageons les câbles, maintenant. Elle prend les reflets, je garde les écrans." },
  { id: "biniou", qui: "Le virus au biniou", titre: "Un biniou accroché au mur", carte: "BZH02_EE002", piece: "couloir", o: [-906, 168, -152], x: -800, z: -84, cap: -120, indice: "On entend un air breton près de sa chambre.", texte: "Le virus du bord joue du biniou. Quand un autre vaisseau nous embête, il lui prend les commandes en musique. Les voisins détestent." },
  { id: "blip", qui: "Blip le Technognome", titre: "Une toute petite porte", carte: "BZH02_RP001", piece: "couloir", o: [-66, 0, -158], x: -172, z: -84, cap: 122, indice: "Au pied de l’écran du couloir, il faut regarder très bas.", texte: "C’est chez Blip. Il connaît le code de toutes les portes du bord, et refuse de me les dire. Celui de la passerelle, il a fini par me le donner. Contre un biscuit." },
];

/** Où le vaisseau sait aller. carte : [x, y] sur la carte du ciel. */
export const ESCALES = [
  { id: "large", label: "Le large", carte: [160, 98], texte: "Au large. Une géante à anneaux, une lune, et personne." },
  { id: "station", label: "Station BZH-AE", source: "BZH02_LT002", carte: [92, 122], texte: "La base de BZH. Ses couloirs souterrains dessinent un triskel parfait. Par hasard, ou volonté ?" },
  { id: "relais", label: "Relais BZH_Λ-32", source: "BZH02_RT005", carte: [44, 62], texte: "Un point de ralliement caché dans une tempête ionique. Dans les parasites, une voix : « Le Code est vivant. Le cercle n’est pas fermé. »" },
  { id: "letharia", label: "Letharia", long: "Station Fantôme de Letharia", source: "BZH02_CT001", carte: [132, 36], texte: "La station fantôme. Chaque couloir chuchote. On va rester dehors, si vous voulez bien." },
  { id: "cryo", label: "Champ d’Épaves Cryo", source: "BZH02_ET002", carte: [226, 40], texte: "Un congélateur à ciel ouvert. Rien n’y vieillit, et des bêtes ont fini par s’y sentir chez elles." },
  { id: "derive", label: "Cratère de Dérive", source: "BZH02_RT002", carte: [270, 84], texte: "Là où viennent les vaisseaux sans maître. La gravité tourne en spirale : on ne coupe pas les moteurs trop longtemps." },
  { id: "nebula", label: "Dôme de Nébula IX", source: "BZH02_ET001", carte: [246, 142], texte: "L’air y est plein de particules de rêve. Le dôme montre ce qu’on pourrait devenir. J’y ai vu un robot avec un jardin." },
  { id: "echo", label: "Anneau de Red Echo", source: "BZH02_RT007", carte: [150, 158], texte: "Ici, le même jour recommence. Ici, le même jour recommence. Pardon." },
  { id: "ouroboros", label: "L’Ouroboros Fractal", source: "BZH02_CT002", carte: [58, 160], texte: "Une fracture qui se contient elle-même. On dit qu’elle peut servir de portail. On dit aussi qu’il y a quelqu’un dedans." },
];
export const escaleDe = (id) => ESCALES.find((e) => e.id === id);
export const TRAVERSEE = 15; // secondes, moteurs allumés
