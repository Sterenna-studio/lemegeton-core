// Ce que les écrans de la salle 3D peuvent montrer (salle3d/ecran.js le joue). Des données et des dessins,
// sans DOM ni three.js : vérifié par tools/check-espace.mjs.
//
// Un programme : { id, label, texte (annoncé), et au choix
//   dessiner(c, l, h, t, heure) : une image à l'instant t (secondes), sur une toile de l × h ;
//   images: [adresses depuis gallery/], duree : un diaporama }.
// Ajouter un programme = ajouter une entrée. Une forme en mosaïque Vidéotex suit canon/VIDEOTEX.md.
const MONO = "'Courier New', monospace";
const ecrire = (c, texte, x, y, taille, couleur, cote = "center") => { c.fillStyle = couleur; c.font = `700 ${taille}px ${MONO}`; c.textAlign = cote; c.textBaseline = "middle"; c.fillText(texte, x, y); };
const fond = (c, l, h, couleur) => { c.fillStyle = couleur; c.fillRect(0, 0, l, h); };
/** Va-et-vient entre a et b, à vitesse constante. */
export const rebond = (x, a, b) => { const d = b - a, m = ((x % (2 * d)) + 2 * d) % (2 * d); return a + (m < d ? m : 2 * d - m); };
const deux = (n) => String(n).padStart(2, "0");

export const PROGRAMMES = [
  {
    id: "etoiles", label: "Les étoiles", texte: "Ce que verrait le nez du vaisseau.",
    dessiner(c, l, h, t) {
      fond(c, l, h, "#02040c");
      for (let i = 0; i < 130; i += 1) {
        const z = 1 - ((i * .6180339 + t * .09) % 1), a = i * 2.39996, r = (.12 + (i * .7548776) % 1 * .55) / (z + .12), x = l / 2 + Math.cos(a) * r * h * .6, y = h / 2 + Math.sin(a) * r * h * .6, s = 2.5 + (1 - z) * 6;
        c.fillStyle = `rgba(${i % 5 ? "210,235,255" : "255,214,150"},${1 - z * .6})`; c.fillRect(x - s / 2, y - s / 2, s, s);
      }
    },
  },
  {
    id: "radio", label: "Radio du bord", texte: "La radio du bord, en images seulement : elle ne fait pas de bruit.",
    dessiner(c, l, h, t) {
      fond(c, l, h, "#050d1a"); ecrire(c, "RADIO DU BORD", l / 2, h * .17, h * .1, "#e8fbff");
      const n = 28, p = l * .84 / n;
      for (let i = 0; i < n; i += 1) {
        const v = .12 + .88 * Math.abs(Math.sin(t * 2.3 + i * .55) * Math.sin(t * 1.1 + i * .21)), b = v * h * .5;
        c.fillStyle = `hsl(${185 + i * 5},90%,60%)`; c.fillRect(l * .08 + i * p, h * .58 - b / 2, p * .68, b);
      }
      ecrire(c, "AU LARGE, TOUT VA BIEN", l / 2, h * .9, h * .06, "#7dfc9a");
    },
  },
  {
    id: "balle", label: "La balle", texte: "Une partie de balle. L’écran joue contre lui-même.",
    dessiner(c, l, h, t) {
      fond(c, l, h, "#04120a");
      const r = h * .03, x = rebond(t * l * .42, l * .09, l * .91), y = rebond(t * h * .37 + h * .2, h * .08, h * .92), b = h * .2;
      const suivre = (pres) => y + (1 - pres) * h * .18 * Math.sin(t * 1.3), tenir = (v) => Math.max(b / 2 + 6, Math.min(h - b / 2 - 6, v));
      c.fillStyle = "#7dfc9a";
      for (let i = 0; i < 15; i += 1) c.fillRect(l / 2 - 2, (i + .25) * h / 15, 4, h / 30);
      const g = Math.max(0, 1 - (x - l * .09) / (l * .41)), d = Math.max(0, 1 - (l * .91 - x) / (l * .41));
      c.fillRect(l * .05, tenir(suivre(g)) - b / 2, l * .025, b); c.fillRect(l * .925, tenir(suivre(d)) - b / 2, l * .025, b);
      c.fillStyle = "#fff"; c.fillRect(x - r, y - r, r * 2, r * 2);
    },
  },
  {
    id: "horloge", label: "L’heure", texte: "L’heure qu’il est chez vous.",
    dessiner(c, l, h, t, heure = new Date()) {
      fond(c, l, h, "#0b0612"); ecrire(c, `${deux(heure.getHours())}:${deux(heure.getMinutes())}`, l / 2, h * .44, h * .36, "#ffb84a");
      const jours = ["DIMANCHE", "LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI"], mois = ["JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN", "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE"];
      ecrire(c, `${jours[heure.getDay()]} ${heure.getDate()} ${mois[heure.getMonth()]}`, l / 2, h * .72, h * .065, "#e8fbff");
      c.fillStyle = "#35e8ff"; c.fillRect(l * .1, h * .84, l * .8 * (heure.getSeconds() + 1) / 60, h * .02);
    },
  },
  {
    id: "mire", label: "La mire", texte: "La mire : il n’y a rien ce soir.",
    dessiner(c, l, h, t) {
      ["#e8e8e8", "#e8e02a", "#2ae0e0", "#2ae02a", "#e02ae0", "#e02a2a", "#2a3ce0"].forEach((x, i) => { c.fillStyle = x; c.fillRect(Math.floor(i * l / 7), 0, Math.ceil(l / 7), h); });
      c.fillStyle = "#101216"; c.fillRect(l * .16, h * .36, l * .68, h * .28);
      ecrire(c, "3615 LEMEGETON", l / 2, h * .455, h * .085, "#fff"); ecrire(c, "FIN DES ÉMISSIONS", l / 2, h * .565, h * .055, Math.floor(t) % 2 ? "#ffd400" : "#e8fbff");
    },
  },
  {
    id: "dessins", label: "Ses dessins", texte: "Ses premiers dessins, ceux du carnet.", duree: 6,
    images: ["assets/lemegeton-v0.webp", "assets/concept-greeting.webp", "assets/concept-orange.webp", "assets/concept-crt.webp", "assets/storyboard.webp"],
  },
];
export const programmeDe = (id) => PROGRAMMES.find((p) => p.id === id) ?? null;
/** Où le montrer, dans la salle 3D : un seul écran à la fois. format : la taille de sa toile, si elle n'est pas en 4/3. */
export const SUR = [
  { id: "lui", label: "Son écran", ou: "sur son écran" },
  { id: "minitel", label: "Le petit Minitel", ou: "sur le petit Minitel" },
  { id: "pupitre", label: "Le pupitre du pont", ou: "sur le pupitre du pont", format: [512, 288] },
];
export const surDe = (id) => SUR.find((s) => s.id === id) ?? SUR[0];
