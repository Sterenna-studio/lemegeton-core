// Accueil : la v0, l'illustration « Salut, Minitel » détourée (assets/lemegeton-v0.webp).
// Une image n'a pas de pièces : ses parties sont découpées par des contours, ses éclats par une grille.
import { ASSEMBLAGE, DUREE_ASSEMBLAGE, DUREE_ECLAT, alphaEclat, animer, ecart, eclat, sortie } from "./mouvement.js?v=09e1b192e9";

const COTE = 900; // l'image est carrée
const MARGE = .3; // le canvas déborde du cadre : les pièces volent autour
const U = COTE / 460; // une unité des mouvements, en pixels de l'image
/** Contours des parties, de l'arrière vers l'avant. */
const CONTOURS = {
  "jambe-gauche": [[262, 700], [355, 715], [410, 706], [410, 900], [205, 900], [205, 800], [245, 800]],
  "jambe-droite": [[432, 704], [665, 672], [672, 900], [432, 900]],
  corps: [[218, 500], [300, 498], [575, 474], [612, 480], [612, 560], [680, 640], [680, 684], [355, 728], [240, 698], [240, 650], [218, 632]],
  "bras-gauche": [[150, 445], [195, 430], [238, 436], [238, 500], [190, 500], [190, 575], [222, 570], [226, 630], [243, 650], [243, 800], [85, 800], [85, 445]],
  "bras-droit": [[606, 490], [665, 478], [660, 270], [900, 270], [900, 560], [606, 560]],
  tete: [[110, 130], [345, 146], [430, 146], [652, 130], [652, 474], [575, 484], [300, 508], [238, 502], [238, 436], [195, 430], [150, 446], [110, 400]],
  antenne: [[290, 0], [460, 0], [460, 110], [432, 152], [343, 152], [290, 110]],
};
const milieuDe = (points) => [0, 1].map((i) => (Math.min(...points.map((p) => p[i])) + Math.max(...points.map((p) => p[i]))) / 2);

export async function creerIllustration(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  canvas.className = "hero-toile";
  let k = 1, marge = 0;
  function cadrer() {
    const boite = canvas.parentNode.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), cote = Math.min(boite.width, boite.height);
    canvas.width = Math.round(boite.width * (1 + 2 * MARGE) * dpr); canvas.height = Math.round(boite.height * (1 + 2 * MARGE) * dpr);
    k = cote * dpr / COTE; marge = [(canvas.width - COTE * k) / 2, (canvas.height - COTE * k) / 2];
  }
  const vider = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, canvas.width, canvas.height); };
  /** Repère de l'image, décalé de (x, y) et tourné de r degrés autour de (px, py). */
  function repere(px, py, x = 0, y = 0, r = 0) {
    c.setTransform(k, 0, 0, k, marge[0], marge[1]);
    c.translate(px + x * U, py + y * U); c.rotate(r * Math.PI / 180); c.translate(-px, -py);
  }
  const entier = () => { cadrer(); vider(); repere(0, 0); c.drawImage(image, 0, 0, COTE, COTE); };
  return {
    canvas, entier,
    async assembler() {
      cadrer();
      const liste = Object.entries(CONTOURS).map(([nom, points]) => ({ nom, points, m: milieuDe(points) }));
      await animer(DUREE_ASSEMBLAGE, (ms) => {
        vider();
        for (const { nom, points, m } of liste) {
          if (ms < ASSEMBLAGE[nom].debut) continue;
          const e = ecart(nom, ms);
          c.save(); c.globalAlpha = e.alpha; repere(...m, e.x, e.y, e.r);
          c.beginPath(); points.forEach((p) => c.lineTo(...p)); c.closePath(); c.clip();
          c.drawImage(image, 0, 0, COTE, COTE); c.restore();
        }
      });
      entier();
    },
    async exploser() {
      cadrer();
      const N = 12, t = COTE / N, e = image.naturalWidth / COTE;
      const tuiles = Array.from({ length: N * N }, (_, i) => {
        const x = (i % N) * t, y = Math.floor(i / N) * t;
        return { x, y, b: eclat(x + t / 2, y + t / 2, COTE / 2, COTE * .55), retard: Math.random() * 260 };
      });
      await animer(DUREE_ECLAT + 260, (ms) => {
        vider();
        for (const { x, y, b, retard } of tuiles) {
          const q = sortie(ms - retard), alpha = alphaEclat(q);
          if (!alpha) continue;
          c.globalAlpha = alpha; repere(x + t / 2, y + t / 2, b.x * q, b.y * q, b.r * q);
          c.drawImage(image, x * e, y * e, t * e, t * e, x, y, t + .6, t + .6);
        }
      });
    },
  };
}
