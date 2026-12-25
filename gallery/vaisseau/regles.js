// Les règles du Gwen Ha Star, sans DOM ni three.js (essayées par tools/check-espace.mjs) : les corps de
// Lemegéton, l'énergie du bord, les pannes, l'envoi d'un corps à l'autre, et ce que le vaisseau retient.
//
// Rien n'est jamais perdu : une panne qui attend coûte de l'énergie, pas davantage, et le temps
// s'arrête quand la page est fermée ou cachée.
import { ESCALES, TRACES } from "./chroniques.js?v=9b2aafdcdb";
import { BACS, BORNES, COULOIR, ENCOMBRE, NOYAU, PIECES, SOCLES, VIDES, pieceDe } from "./plan.js?v=1c5e42e11c";

const borne = (x, a, b) => Math.max(a, Math.min(b, x));

// --- les corps ---
/** sait : les pannes qu'il répare ; vitesse : unités par seconde. */
export const CORPS = [
  { id: "a02", ref: "LMG-A02", label: "L’animé", fichier: "lemegeton-a02.glb", vitesse: 165, sait: ["vanne", "disjoncteur"], role: "De vraies mains : il ferme les vannes et relève les disjoncteurs." },
  { id: "a01", ref: "LMG-A01", label: "Le premier", fichier: "lemegeton-rig.glb", vitesse: 150, sait: ["disjoncteur"], role: "Son corps d’origine : il marche partout et relève les disjoncteurs." },
  { id: "r01", ref: "LMG-R01", label: "Le roulant", fichier: "lemegeton-reel.glb", vitesse: 260, sait: ["fuite"], role: "Le plus rapide. Ses capteurs trouvent les fuites qu’on ne voit pas." },
  { id: "d01", ref: "LMG-D01", label: "Le drone", vitesse: 230, vole: true, sait: ["conduit"], role: "Petit et volant : le seul à passer dans les conduits." },
  { id: "navire", ref: "Gwen Ha Star", label: "Le vaisseau", sait: ["programme"], role: "Partout à la fois : il voit d’en haut et relance les programmes du bord." },
];
export const corpsDe = (id) => CORPS.find((c) => c.id === id);

// --- l'énergie ---
export const REGIMES = [
  { id: "veille", label: "Veille", donne: 3, stabilite: 1.2, pannes: .5, texte: "Noyau en veille : il se repose, et redevient stable." },
  { id: "normal", label: "Normal", donne: 6, stabilite: .25, pannes: 1, texte: "Noyau en régime normal." },
  { id: "pousse", label: "Poussé", donne: 9, stabilite: -.7, pannes: 1.7, texte: "Noyau poussé : beaucoup d’énergie, mais il devient instable." },
];
/** Dans l'ordre où le bord les coupe quand l'énergie manque : le dernier d'abord. */
export const RESEAUX = [
  { id: "couloir", label: "Couloir, passerelle, soute", cout: 1, sans: "Le couloir, la passerelle et la soute sont dans le noir, les portes s’ouvrent à la main." },
  { id: "baie", label: "Baie des corps", cout: 2, sans: "Sans énergie, la baie n’envoie plus et ne recharge plus." },
  { id: "machines", label: "Salle des machines", cout: 1, sans: "La salle des machines n’a plus que la lueur du noyau." },
  { id: "jardin", label: "Jardin", cout: 1, sans: "Le jardin s’endort : rien n’y pousse dans le noir, mais rien n’y meurt." },
  { id: "propulsion", label: "Propulsion", cout: 3, sans: "Moteurs coupés : le vaisseau dérive." },
];
/** Le réseau qui éclaire une pièce : la passerelle et la soute sont branchées sur celui du couloir, le dernier que le bord coupe. */
export const reseauDe = (piece) => (["passerelle", "soute"].includes(piece) ? "couloir" : piece);
export const BONBONNES_MAX = 10, PERTE = 2; // une panne coûte deux unités
const REMPLIR = 1 / 24, STABLE_MINI = 25; // bonbonne par unité et par seconde

// --- les pannes ---
export const PANNES = {
  vanne: { label: "Une vanne fuit", ou: "machines", duree: 4.2, texte: "Une vanne s’est ouverte dans la salle des machines. Il faut de vraies mains.", fini: "Vanne refermée." },
  disjoncteur: { label: "Un disjoncteur a sauté", ou: "machines", duree: 2.6, texte: "Un disjoncteur a sauté dans la salle des machines.", fini: "Disjoncteur relevé." },
  fuite: { label: "Une fuite invisible", ou: "couloir", duree: 4, texte: "De l’énergie s’échappe dans le couloir, mais on ne voit rien. Il faut des capteurs.", fini: "Fuite trouvée, et colmatée." },
  conduit: { label: "Un conduit est bouché", ou: "machines", duree: 5, texte: "Un conduit est bouché. Seul un petit corps y passe.", fini: "Conduit dégagé." },
  programme: { label: "Un programme a planté", ou: "navire", duree: 3, texte: "Un programme du bord a planté. Il faut entrer dans le vaisseau.", fini: "Programme relancé." },
};
/** Le corps à envoyer : celui où il est s'il sait faire, sinon le premier qui sait. */
export const corpsPour = (panne, actif) => (corpsDe(actif)?.sait.includes(panne) ? actif : CORPS.find((c) => c.sait.includes(panne)).id);

export const etatNeuf = () => ({
  regime: "normal", reseau: { couloir: true, baie: true, machines: true, jardin: true, propulsion: false },
  cellules: 6, stabilite: 80, panne: null, prochaine: 30, derniere: null, reparations: 0,
});
export const regimeDe = (e) => REGIMES.find((r) => r.id === e.regime);
export const donne = (e) => Math.max(0, regimeDe(e).donne - (e.panne ? PERTE : 0));
export const demande = (e) => RESEAUX.reduce((s, r) => s + (e.reseau[r.id] ? r.cout : 0), 0);

/** Fait passer dt secondes ; hasard : () => [0, 1[. Rend ce qui vient d'arriver, à annoncer. */
export function passer(e, dt, hasard = Math.random) {
  const faits = [], r = regimeDe(e), reste = donne(e) - demande(e);
  e.cellules = borne(e.cellules + reste * REMPLIR * dt, 0, BONBONNES_MAX);
  if (reste < 0 && e.cellules <= 0) {
    // Plus de réserve : le bord coupe un réseau, en commençant par le moins utile.
    const coupe = [...RESEAUX].reverse().find((x) => e.reseau[x.id]);
    e.reseau[coupe.id] = false; e.cellules = .15; // de quoi ne pas tout couper d'un coup
    faits.push({ id: "coupure", reseau: coupe.id });
  }
  e.stabilite = borne(e.stabilite + (r.stabilite - (e.panne ? .3 : 0)) * dt, STABLE_MINI - 1, 100);
  if (e.regime === "pousse" && e.stabilite <= STABLE_MINI) { e.regime = "normal"; faits.push({ id: "retour-normal" }); }
  if (!e.panne) {
    e.prochaine -= dt * r.pannes;
    if (e.prochaine <= 0) {
      // Jamais deux fois la même de suite, pour changer de corps.
      const choix = Object.keys(PANNES).filter((p) => p !== e.derniere);
      e.panne = e.derniere = choix[Math.min(choix.length - 1, Math.floor(hasard() * choix.length))];
      e.prochaine = 70 + hasard() * 60;
      faits.push({ id: "panne", panne: e.panne });
    }
  }
  return faits;
}
/** Répare si ce corps sait faire : vrai si c'est fait. */
export function reparer(e, corps) {
  if (!e.panne || !corpsDe(corps)?.sait.includes(e.panne)) return false;
  e.panne = null; e.reparations += 1; e.stabilite = borne(e.stabilite + 20, 0, 100);
  return true;
}

// --- le jardin ---
/** Une plante mûrit en MURIR secondes de lumière et d'eau ; un arrosage dure ARROSAGE secondes. Rien ne meurt. */
export const MURIR = 200, ARROSAGE = 110, RECOLTE = 1.5; // bonbonnes par récolte
export const jardinNeuf = () => ({ bacs: [[.55, .6], [1, 0], [.2, 0], [.75, .3]].map(([pousse, eau]) => ({ pousse, eau })), recoltes: 0 });
/** Rend les bacs qui viennent de mûrir. */
export function pousser(jardin, dt, allume) {
  if (!allume) return [];
  return jardin.bacs.flatMap((b, i) => {
    if (b.pousse >= 1 || b.eau <= 0) return [];
    b.pousse = borne(b.pousse + Math.min(dt, b.eau * ARROSAGE) / MURIR, 0, 1); b.eau = borne(b.eau - dt / ARROSAGE, 0, 1);
    return b.pousse >= 1 ? [i] : [];
  });
}
/** Ce qu'un bac demande : « recolter », « arroser », ou rien. */
export const besoin = (b) => (b.pousse >= 1 ? "recolter" : b.eau < .25 ? "arroser" : null);
export const SOINS = { arroser: { duree: 3, fini: "Arrosé." }, recolter: { duree: 2.6, fini: "Récolte faite, les bonbonnes se remplissent." }, balle: { duree: .7 } };
/** Qui sait faire : arroser, le drone le peut aussi ; récolter et lancer demandent des bras. */
const JARDINIERS = { arroser: ["a02", "a01", "d01"], recolter: ["a02", "a01"], balle: ["a02", "a01"] };
export const jardinierPour = (quoi, actif) => (JARDINIERS[quoi].includes(actif) ? actif : JARDINIERS[quoi][0]);
export function soignerBac(jardin, energie, i) {
  const b = jardin.bacs[i], quoi = besoin(b);
  if (quoi === "arroser") b.eau = 1;
  if (quoi === "recolter") { b.pousse = 0; b.eau = 0; jardin.recoltes += 1; energie.cellules = borne(energie.cellules + RECOLTE, 0, BONBONNES_MAX); }
  return quoi;
}

// --- tenir la barre ---
/** Un anneau toutes les « ecart » secondes ; le traverser, à « rayon » près, rend un peu d'énergie. Raté : rien de perdu. */
export const ANNEAUX = { ecart: 1.5, rayon: .32, rend: .2, elan: .35 };
/** Où est l'anneau i, de -1 à 1 : [droite, haut]. */
export const anneau = (i) => [.72 * Math.sin(i * .85 + .4), .5 * Math.sin(i * .62 + 2)];
const PILOTES = ["a02", "a01", "navire"]; // il faut des mains, ou être le vaisseau
export const pilotePour = (actif) => (PILOTES.includes(actif) ? actif : PILOTES[0]);
export const barreNeuve = () => ({ x: 0, y: 0, t: 0, angle: 0, elan: 0, passes: 0, vus: 0 });
/** Fait passer dt secondes ; ordre : [droite, haut], de -1 à 1. Rend true (anneau traversé), false (raté) ou null. */
export function barrer(b, dt, ordre, poussee = 1) {
  const vit = 1.35;
  b.x = borne(b.x + borne(ordre[0], -1, 1) * vit * dt, -1.1, 1.1); b.y = borne(b.y + borne(ordre[1], -1, 1) * vit * dt, -.9, .9);
  b.angle += (borne(ordre[0], -1, 1) * 1.1 - b.angle) * (1 - Math.exp(-dt * 6));
  const i = Math.floor(b.t / ANNEAUX.ecart); b.t += dt * poussee;
  let fait = null;
  if (Math.floor(b.t / ANNEAUX.ecart) > i) { const [x, y] = anneau(i); fait = Math.hypot(x - b.x, y - b.y) <= ANNEAUX.rayon; b.vus += 1; if (fait) b.passes += 1; }
  b.elan = borne(b.elan + (fait ? .34 : fait === false ? -.34 : 0), 0, 1);
  return fait;
}

// --- la soute ---
/** Les escales qui laissent un souvenir, une par casier ; celle dont la caisse attend au monte-charge, ou null. */
export const CAISSES = ESCALES.filter((e) => e.souvenir).map((e) => e.id);
export const enAttente = (escales, souvenirs) => CAISSES.filter((id) => escales.has(id) && !souvenirs.has(id));

// --- la charge des corps ---
export const FAIBLE = 15;
/** Charge après dt secondes ; allant : 0 à l'arrêt, 1 à pleine vitesse. Un corps vide avance encore, lentement. */
export function charger(charge, dt, { eveille = false, allant = 0, socle = false } = {}) {
  if (socle) return borne(charge + 7 * dt, 0, 100);
  return borne(charge - (eveille ? .08 + .45 * allant : 0) * dt, 0, 100);
}
export const allure = (charge) => (charge > FAIBLE ? 1 : .55);
export const surSocle = (id, p) => { const s = SOCLES[id]; return !!s && Math.hypot(p.x - s.x, p.z - s.z) < 40; };

// --- l'envoi d'un corps à l'autre ---
export const PHASES = { endort: .9, reveille: 1.1 }; // secondes
export const CHEMIN_HAUT = 330;
/** Peut-il partir ? Rend la raison du refus, ou null. */
export function refus(e, de, vers) {
  if (de === vers) return "Il y est déjà.";
  if (!e.reseau.baie) return "La baie des corps n’a plus d’énergie : rallumez-la pour qu’il puisse voyager.";
  return null;
}
/** Le trajet de la lumière dans les câbles : des points [x, y, z], de l'écran quitté à l'écran rejoint. */
export function cables(de, vers) {
  const bout = (p) => {
    if (!p) return [[NOYAU.x, 190, NOYAU.z], [NOYAU.x, CHEMIN_HAUT, NOYAU.z], [480, CHEMIN_HAUT, COULOIR.z0]];
    const piece = PIECES.find((q) => q.id === pieceDe(p.x, p.z));
    return [[p.x, 175, p.z], [p.x, CHEMIN_HAUT, p.z], ...(piece.porte ? [[piece.porte, CHEMIN_HAUT, p.z], [piece.porte, CHEMIN_HAUT, COULOIR.z0]] : [[p.x, CHEMIN_HAUT, COULOIR.z0]])];
  };
  const l = [...bout(de), ...bout(vers).reverse()];
  return l.filter((p, i) => !i || Math.hypot(...p.map((v, k) => v - l[i - 1][k])) > 1);
}

// --- ce que le vaisseau retient, dans ce navigateur ---
export const CLE_VAISSEAU = "lemegeton.vaisseau", VERSION = 1;
const parDefaut = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const nombre = (v, a, b, d) => (Number.isFinite(v) ? borne(v, a, b) : d);
const dehors = (p) => p.x < BORNES[0] || p.x > BORNES[1] || VIDES.some(([a, b, c, d]) => p.x > a - ENCOMBRE + 1 && p.x < b + ENCOMBRE - 1 && p.z > c - ENCOMBRE + 1 && p.z < d + ENCOMBRE - 1);

/** Rend { actif, corps: { id: { x, z, cap, charge } }, energie, escale, traces, escales, souvenirs, vie (il vit seul : oui, non, ou jamais choisi), ecriture }, toujours valable. */
export function lire(stockage = parDefaut()) {
  let b = null, ecriture = true;
  try { b = JSON.parse(stockage?.getItem(CLE_VAISSEAU) ?? "null"); } catch { /* abîmé : on recommence */ }
  if (!b || typeof b !== "object") b = {};
  if (b.v > VERSION) { b = {}; ecriture = false; } // écrit par une page plus récente : on n'y touche pas
  const n = etatNeuf(), g = b.energie ?? {};
  const energie = {
    regime: REGIMES.some((r) => r.id === g.regime) ? g.regime : n.regime,
    reseau: Object.fromEntries(RESEAUX.map((r) => [r.id, typeof g.reseau?.[r.id] === "boolean" ? g.reseau[r.id] : n.reseau[r.id]])),
    cellules: nombre(g.cellules, 0, BONBONNES_MAX, n.cellules), stabilite: nombre(g.stabilite, STABLE_MINI, 100, n.stabilite),
    panne: Object.hasOwn(PANNES, g.panne ?? "") ? g.panne : null, prochaine: nombre(g.prochaine, 12, 130, n.prochaine),
    derniere: Object.hasOwn(PANNES, g.derniere ?? "") ? g.derniere : null, reparations: Math.floor(nombre(g.reparations, 0, 1e6, 0)),
  };
  const corps = Object.fromEntries(Object.entries(SOCLES).map(([id, s]) => {
    const m = b.corps?.[id], p = { x: nombre(m?.x, -2000, 2000, s.x), z: nombre(m?.z, -2000, 2000, s.z), cap: nombre(m?.cap, -360, 360, s.cap), charge: nombre(m?.charge, 0, 100, 100) };
    return [id, dehors(p) ? { ...s, charge: p.charge } : p];
  }));
  // Le journal : les traces de l'équipage déjà regardées, les escales déjà faites, et où est le vaisseau.
  const connus = (l, d) => new Set((Array.isArray(l) ? l : []).filter((id) => d.some((x) => x.id === id)));
  const escale = ESCALES.some((e) => e.id === b.escale) ? b.escale : "large";
  const neuf = jardinNeuf(), jardin = { bacs: BACS.map((_, i) => { const m = b.jardin?.bacs?.[i], n0 = neuf.bacs[i]; return { pousse: nombre(m?.pousse, 0, 1, n0.pousse), eau: nombre(m?.eau, 0, 1, n0.eau) }; }), recoltes: Math.floor(nombre(b.jardin?.recoltes, 0, 1e6, 0)) };
  return { actif: corpsDe(b.actif) ? b.actif : "a02", corps, energie, jardin, anneaux: Math.floor(nombre(b.anneaux, 0, 1e6, 0)), escale, traces: connus(b.traces, TRACES), escales: connus(b.escales, ESCALES).add(escale), souvenirs: new Set([...connus(b.souvenirs, ESCALES)].filter((id) => CAISSES.includes(id))), vie: typeof b.vie === "boolean" ? b.vie : null, ecriture };
}
export function ecrire({ actif, corps, energie, jardin = jardinNeuf(), anneaux = 0, escale = "large", traces = [], escales = [], souvenirs = [], vie = null }, stockage = parDefaut()) {
  const a = (v) => Math.round(v * 10) / 10;
  try {
    stockage?.setItem(CLE_VAISSEAU, JSON.stringify({
      v: VERSION, vie, actif, anneaux, escale, traces: [...traces], escales: [...escales], souvenirs: [...souvenirs], corps: Object.fromEntries(Object.entries(corps).map(([id, c]) => [id, { x: a(c.x), z: a(c.z), cap: a(c.cap), charge: a(c.charge) }])),
      jardin: { recoltes: jardin.recoltes, bacs: jardin.bacs.map((b) => ({ pousse: Math.round(b.pousse * 1000) / 1000, eau: Math.round(b.eau * 1000) / 1000 })) },
      energie: { ...energie, cellules: Math.round(energie.cellules * 100) / 100, stabilite: a(energie.stabilite), prochaine: a(energie.prochaine) },
    }));
  } catch { /* stockage plein ou refusé : la visite continue sans mémoire */ }
}
