// Bibliothèque des animations de Lemegéton (page atelier, gallery/espace/atelier/) : toutes les
// animations de la version en volume (v3bis) au même format, pour les montrer, les comparer et
// les tester. Sans DOM : la pose à l'instant t, les clés, les collisions des bras.
// Sources : catalogues/emotes.js (gestes, livre), catalogues/tetes.js (garde-robe) ; les
// mouvements (marche, course, accroupi, saut) reprennent les réglages de la pièce v2 (piece.js).

import { EMOTES, GENE, LECTURE, PAGES_VOLEES } from "../catalogues/emotes.js?v=09103b2be0";
import { GARDE_ROBE } from "../catalogues/tetes.js?v=c4d3468dbf";
import { pose as poseEmote } from "./emotes.js?v=7f59ede212";
import { levee } from "./tetes.js?v=c7f34c1ba1";
import { brasDansTete } from "../robots/v3bis.js?v=71c82587d2";

/** Familles, dans l'ordre de la page. */
export const FAMILLES = [
  { id: "gestes", label: "Gestes", texte: "Les emotes, jouées par les chiffres dans la pièce v2." },
  { id: "livre", label: "Le livre « +18 »", texte: "La lecture, et ce qui arrive quand on le surprend." },
  { id: "garde-robe", label: "Garde-robe", texte: "Changer de tête : il la soulève de son cou." },
  { id: "mouvements", label: "Mouvements", texte: "Se déplacer : marcher, courir, s’accroupir, sauter, rouler, patiner, voler." },
];

// Réglages des mouvements, comme dans la pièce v2.
const SAUT = { hauteur: 90, duree: .62, elan: .16 };
const doux = (k) => k * k * (3 - 2 * k);

const geste = (e, famille, source) => ({
  id: e.id, label: e.label, famille, source, duree: e.duree, touche: e.touche ?? null, visage: e.visage ?? "joy",
  texte: e.texte, emote: e, cles: e.cles, appui: e.appui ?? null, livre: e.id === LECTURE.id,
});
const mouvement = (id, label, duree, texte, fn) => ({
  id, label, famille: "mouvements", source: "espace/piece.js (réglages de la pièce v2)", duree, touche: null, visage: "joy", texte, mouvement: fn, cles: null, boucle: true,
});

export const BIBLIOTHEQUE = [
  ...EMOTES.map((e) => geste(e, "gestes", "catalogues/emotes.js · EMOTES")),
  geste(LECTURE, "livre", "catalogues/emotes.js · LECTURE"),
  geste(PAGES_VOLEES, "livre", "catalogues/emotes.js · PAGES_VOLEES"),
  geste(GENE, "livre", "catalogues/emotes.js · GENE"),
  {
    id: "garde-robe", label: "Changer de tête", famille: "garde-robe", source: "catalogues/tetes.js · GARDE_ROBE.geste",
    duree: GARDE_ROBE.geste.duree, touche: null, visage: "excitement", texte: "Il soulève sa tête à deux mains, la pose dans sa case et en remet une autre.",
    emote: GARDE_ROBE.geste, cles: GARDE_ROBE.geste.cles, levee: true,
  },
  mouvement("marche", "Marcher", 1.2, "Flèches ou ZQSD : les jambes et les bras en opposition, le pas rebondit.",
    (t, d) => ({ walk: 1, phase: t / d * 2 * Math.PI })),
  mouvement("course", "Courir", .9, "Maj : la foulée s’allonge, le buste penche en avant.",
    (t, d) => ({ walk: 1, run: 1, phase: t / d * 2 * Math.PI })),
  mouvement("accroupi", "S’accroupir", 2.4, "C : les jambes se tassent, les bras partent devant.",
    (t, d) => ({ crouch: doux(Math.min(1, Math.sin(t / d * Math.PI) * 1.6)) })),
  mouvement("saut", "Sauter (avec élan)", 1.3, "Espace : il fléchit un instant les genoux, puis décolle et se réceptionne.",
    (t) => {
      if (t < SAUT.elan) return { crouch: .45 * Math.sin(Math.PI / 2 * t / SAUT.elan) };
      const k = (t - SAUT.elan) / SAUT.duree;
      if (k < 1) { const jump = 4 * SAUT.hauteur * k * (1 - k); return { jump, air: Math.min(1, jump / 40) }; }
      const r = (t - SAUT.elan - SAUT.duree) / .25;
      return { crouch: r < 1 ? .6 * Math.sin(Math.PI * r) : 0 };
    }),
  mouvement("roulettes", "Passer sur roulettes", 3.2, "P : les roulettes sortent sous les semelles, puis les jambes se rétractent ; et retour.",
    (t, d) => ({ roues: Math.max(0, Math.min(1, t < d / 2 ? (t - .3) / .6 : (d - .3 - t) / .6)) })),
  mouvement("rouler", "Rouler", 2.4, "Sur roulettes : buste en arrière au départ, en avant au freinage.",
    (t, d) => ({ roues: 1, roule: 6 * Math.PI * doux(t / d), penche: -5 * Math.sin(2 * Math.PI * t / d) })),
  mouvement("patins", "Chausser ses patins", 3.2, "P : un patin à quatre roues sort sous chaque semelle ; il garde ses jambes ; et retour.",
    (t, d) => ({ patins: Math.max(0, Math.min(1, t < d / 2 ? (t - .3) / .6 : (d - .3 - t) / .6)) })),
  mouvement("patiner", "Patiner", 2.4, "Sur patins : un pied pousse sur le côté et revient levé, l’autre glisse ; le buste passe de l’un à l’autre.",
    (t, d) => ({ patins: 1, foulee: 1, crouch: .3, penche: 6, phase: 4 * Math.PI * t / d, roule: 6 * Math.PI * t / d })),
  mouvement("reacteurs", "Décoller et se poser", 5, "P : les tuyères sortent sous les semelles, les flammes s’allument, il monte ; il se pose avant de les rentrer.",
    (t, d) => {
      const borne = (k) => Math.max(0, Math.min(1, k));
      const jets = Math.min(borne((t - .2) / .6), borne((d - .2 - t) / .6));
      const vol = doux(Math.min(borne((t - .9) / .9), borne((d - .9 - t) / 1.1)));
      const feu = Math.min(borne((t - .75) / .2), borne((d - .85 - t) / .2));
      return { jets, jump: 46 * vol, poussee: feu * (t < 1.8 ? .85 : t < d - 2 ? .6 : .4) };
    }),
  mouvement("voler", "Voler", 3, "Rétroréacteurs : tout le corps se penche vers l’avant pour avancer, se redresse pour freiner.",
    (t, d) => {
      const s = Math.sin(2 * Math.PI * t / d);
      return { jets: 1, jump: 46 + 5 * Math.sin(4 * Math.PI * t / d), penche: s > 0 ? 14 * s : 8 * s, poussee: .6 + .25 * Math.abs(s) };
    }),
];

export const animation = (id) => BIBLIOTHEQUE.find((a) => a.id === id) ?? BIBLIOTHEQUE[0];

/** Mouvement du robot (options de buildModel / render) pour l'animation a à l'instant t. */
export function poseA(a, t) {
  const te = Math.max(0, Math.min(a.duree, t));
  if (a.mouvement) return a.mouvement(te, a.duree);
  const p = poseEmote(a.emote, te);
  const actif = p.armPoses.some((b) => Math.abs(b.pitch) + Math.abs(b.roll) + Math.abs(b.stretch) + Math.abs(b.coude) > .01);
  const motion = { armPoses: actif ? p.armPoses : null, headYaw: p.headYaw, headPitch: p.headPitch, crouch: p.crouch, jump: p.jump };
  if (a.levee) {
    const l = levee(a.emote, te);
    if (Math.abs(l[0]) + Math.abs(l[1]) + Math.abs(l[2]) > .01) motion.headLift = l;
  }
  return motion;
}

/**
 * Collisions demandées par l'animation : le nombre d'instants (pas de 1/50 s) où un bras posé
 * entrerait dans la tête. Le rendu les dégage (degager, v3bis) ; ici on compte ce qu'il corrige.
 * La tête portée à la main (garde-robe) n'est pas comptée : les bras la tiennent.
 */
export function collisions(a, pas = .02) {
  if (a.mouvement) return 0;
  let n = 0;
  for (let t = 0; t <= a.duree + 1e-9; t += pas) {
    const m = poseA(a, t);
    if (!m.armPoses || m.headLift) continue;
    if (m.armPoses.some((b, i) => brasDansTete(b, i === 0 ? -1 : 1, m.headYaw, m.headPitch))) n += 1;
  }
  return n;
}

/** Une clé en texte court : « droit 88/4/.5 coude 105 · tête ↕-4 ». */
export function decrireCle(cle) {
  const bras = (nom, b) => (b ? `${nom} ${["pitch", "roll", "stretch", "coude"].filter((k) => b[k] !== undefined).map((k) => `${k} ${b[k]}`).join(", ")}` : "");
  const tete = cle.tete ? `tête${cle.tete.lacet !== undefined ? ` lacet ${cle.tete.lacet}` : ""}${cle.tete.tangage !== undefined ? ` tangage ${cle.tete.tangage}` : ""}` : "";
  const parts = [bras("droit", cle.droit), bras("gauche", cle.gauche), tete,
    cle.accroupi ? `accroupi ${cle.accroupi}` : "", cle.saut ? `saut ${cle.saut}` : "", cle.levee ? `tête levée [${cle.levee.join(", ")}]` : ""].filter(Boolean);
  return parts.length ? parts.join(" · ") : "repos";
}
