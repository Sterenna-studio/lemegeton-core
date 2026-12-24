// État de l'atelier v2 (gallery/espace/v2/) : un seul objet JSON versionné, enregistré dans le
// navigateur (localStorage, clé « lemegeton.espace ») et rechargé à la visite. Rien ne part sur
// un serveur. Voir FEUILLE_DE_ROUTE_GALERIE.md, §2.4 ; la graine et les codes de partage
// viendront aux lots 9 (graine) et 10 (codes). Version 2 (lot 5) : la lumière de la pièce (allumée ou non). Version 3 (lot 6) : le type d'écran
// du robot (robot.ecran, identifiant du catalogue catalogues/ecrans.js). Version 4 (lot 7) : le
// clavier du torse (robot.clavier : { mode, auto }). Version 5 (lot 9) : le décor de la pièce
// (decor : { graine, sol, murs, tapis }) et la permission donnée à Leme de redécorer (decorateur).
// Version 6 (lot 11) : les objets posés (objets : [{ id, x, z, r }], cases et quarts de tour ; voir
// espace/objets.js). Ce qui est gagné n'est pas ici mais dans espace/inventaire.js.
// Version 9 : l'antenne du robot (robot.antenne : { mode, couleur, force }).
// Version 7 : la pièce de départ n'est plus vide, un objet de base y est posé (OBJETS_DEPART).
//
// Règles :
// - chaque changement de forme fait monter VERSION et ajoute une étape à MIGRATIONS : une
//   ancienne sauvegarde passe d'étape en étape jusqu'à la version courante, jamais perdue ;
// - une sauvegarde venue d'une version plus récente de la page (onglet resté ouvert sur
//   l'ancienne) n'est ni lue ni écrasée : on part de l'état par défaut sans rien enregistrer ;
// - une sauvegarde illisible est remplacée par l'état par défaut à la prochaine écriture.

import { ANTENNE_DEFAUT } from "../catalogues/antennes.js?v=5e8015ea94";

export const CLE = "lemegeton.espace";
export const VERSION = 9;

/** Objets posés dans la pièce de départ : un pouf, à gauche devant Lemegéton, sur une case libre. */
export const OBJETS_DEPART = [{ id: "pouf", x: 4, z: 9, r: 0 }];

export function etatParDefaut() {
  return { v: VERSION, piece: "v2", lumiere: true, decor: { graine: null, sol: "lames", murs: "vert", tapis: "canon" }, decorateur: false, objets: OBJETS_DEPART.map((o) => ({ ...o })), robot: { version: "v3bis", x: 0, z: 40, cap: 40, ecran: "crt", clavier: { mode: "repos", auto: false }, pieds: "jambes", antenne: { ...ANTENNE_DEFAUT } } };
}

/**
 * Étapes de migration : MIGRATIONS[n] fait passer un état de la version n à la version n + 1.
 * 1 → 2 (lot 5) : la lumière apparaît, allumée comme avant.
 * 2 → 3 (lot 6) : le type d'écran apparaît, cathodique comme avant.
 * 3 → 4 (lot 7) : le clavier du torse apparaît, éteint comme avant.
 * 4 → 5 (lot 9) : le décor apparaît, celui d'origine, sans graine ; Leme ne redécore pas.
 * 5 → 6 (lot 11) : les objets apparaissent ; la pièce n'en a aucun.
 * 6 → 7 : une pièce encore vide reçoit l'objet de base ; une pièce qui a des objets les garde.
 * 7 → 8 : les pieds apparaissent, des jambes comme avant.
 * 8 → 9 : l'antenne apparaît, allumée en magenta comme avant.
 */
const MIGRATIONS = {
  1: (etat) => ({ ...etat, lumiere: true }),
  2: (etat) => ({ ...etat, robot: { ...etat.robot, ecran: "crt" } }),
  3: (etat) => ({ ...etat, robot: { ...etat.robot, clavier: { mode: "repos", auto: false } } }),
  4: (etat) => ({ ...etat, decor: { graine: null, sol: "lames", murs: "vert", tapis: "canon" }, decorateur: false }),
  5: (etat) => ({ ...etat, objets: [] }),
  6: (etat) => ({ ...etat, objets: Array.isArray(etat.objets) && etat.objets.length ? etat.objets : OBJETS_DEPART.map((o) => ({ ...o })) }),
  7: (etat) => ({ ...etat, robot: { ...etat.robot, pieds: "jambes" } }),
  8: (etat) => ({ ...etat, robot: { ...etat.robot, antenne: { ...ANTENNE_DEFAUT } } }),
};

/** Nombre maximal d'objets posés dans la pièce. */
export const MAX_OBJETS = 40;

const identifiant = (valeur, defaut) => (typeof valeur === "string" && /^[a-z0-9-]{1,32}$/.test(valeur) ? valeur : defaut);
const nombre = (valeur, defaut) => (typeof valeur === "number" && Number.isFinite(valeur) ? valeur : defaut);

/** Remet d'aplomb un état de la version courante : champs manquants ou faux → valeurs par défaut. */
function nettoyer(etat) {
  const defaut = etatParDefaut();
  const robot = etat.robot && typeof etat.robot === "object" ? etat.robot : {};
  return {
    v: VERSION,
    piece: etat.piece === "v2" ? "v2" : defaut.piece,
    lumiere: typeof etat.lumiere === "boolean" ? etat.lumiere : defaut.lumiere,
    // Décor : des identifiants du catalogue (la pièce revient au premier choix s'ils n'y sont
    // pas), et la graine qui l'a tiré, s'il vient d'une graine (forme LMG-XXXX-XXXX).
    decor: {
      graine: typeof etat.decor?.graine === "string" && /^LMG-[2-9A-HJKMNP-TV-Z]{4}-[2-9A-HJKMNP-TV-Z]{4}$/.test(etat.decor.graine) ? etat.decor.graine : null,
      sol: identifiant(etat.decor?.sol, defaut.decor.sol),
      murs: identifiant(etat.decor?.murs, defaut.decor.murs),
      tapis: identifiant(etat.decor?.tapis, defaut.decor.tapis),
    },
    decorateur: etat.decorateur === true,
    // Objets posés : un identifiant (gardé même s'il n'est pas au catalogue de cette page : il peut
    // venir d'une version plus récente), une case entière et un quart de tour (0 à 3).
    objets: (Array.isArray(etat.objets) ? etat.objets : [])
      .filter((o) => o && typeof o === "object" && /^[a-z0-9-]{1,32}$/.test(o.id ?? "")
        && [o.x, o.z].every((c) => Number.isInteger(c) && c >= 0 && c < 64) && [0, 1, 2, 3].includes(o.r))
      .slice(0, MAX_OBJETS)
      .map(({ id, x, z, r }) => ({ id, x, z, r })),
    robot: {
      version: robot.version === "v3bis" ? "v3bis" : defaut.robot.version,
      x: nombre(robot.x, defaut.robot.x),
      z: nombre(robot.z, defaut.robot.z),
      cap: ((nombre(robot.cap, defaut.robot.cap) % 360) + 360) % 360,
      // Un identifiant de type d'écran ; la pièce revient au défaut s'il n'est pas au catalogue.
      ecran: typeof robot.ecran === "string" && /^[a-z0-9-]{1,32}$/.test(robot.ecran) ? robot.ecran : defaut.robot.ecran,
      // Mode du clavier (catalogues/claviers.js ; la pièce revient au défaut s'il n'y est pas).
      clavier: {
        mode: typeof robot.clavier?.mode === "string" && /^[a-z0-9-]{1,32}$/.test(robot.clavier.mode) ? robot.clavier.mode : defaut.robot.clavier.mode,
        auto: robot.clavier?.auto === true,
      },
      // Modèle de pieds (catalogues/pieds.js), même règle.
      pieds: identifiant(robot.pieds, defaut.robot.pieds),
      // Antenne : un mode de catalogues/antennes.js, une couleur #rrggbb, une force de 0 à 100.
      antenne: {
        mode: identifiant(robot.antenne?.mode, defaut.robot.antenne.mode),
        couleur: /^#[0-9a-f]{6}$/i.test(typeof robot.antenne?.couleur === "string" ? robot.antenne.couleur : "") ? robot.antenne.couleur : defaut.robot.antenne.couleur,
        force: Math.max(0, Math.min(100, nombre(robot.antenne?.force, defaut.robot.antenne.force))),
      },
    },
  };
}

/**
 * Fait passer un état lu (objet quelconque) à la version courante.
 * Rend { etat, statut } avec statut « ok », « migre » (ancienne version), « plus-recent »
 * (version inconnue, plus récente : etat est alors l'état par défaut) ou « illisible ».
 */
export function migrer(brut) {
  if (!brut || typeof brut !== "object" || !Number.isInteger(brut.v) || brut.v < 1) return { etat: etatParDefaut(), statut: "illisible" };
  if (brut.v > VERSION) return { etat: etatParDefaut(), statut: "plus-recent" };
  let etat = brut;
  for (let v = brut.v; v < VERSION; v += 1) {
    const etape = MIGRATIONS[v];
    if (!etape) return { etat: etatParDefaut(), statut: "illisible" };
    etat = { ...etape(etat), v: v + 1 };
  }
  return { etat: nettoyer(etat), statut: brut.v < VERSION ? "migre" : "ok" };
}

/** Accès au stockage du navigateur (absent ou refusé : navigation privée stricte, etc.). */
function stockageParDefaut() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/**
 * Lit la sauvegarde. Rend { etat, statut, ecriture } : statut « vide » s'il n'y en a pas,
 * sinon celui de migrer() ; ecriture est faux si l'on ne doit pas écrire (plus récente,
 * ou stockage indisponible).
 */
export function charger(stockage = stockageParDefaut()) {
  if (!stockage) return { etat: etatParDefaut(), statut: "indisponible", ecriture: false };
  let texte = null;
  try { texte = stockage.getItem(CLE); } catch { return { etat: etatParDefaut(), statut: "indisponible", ecriture: false }; }
  if (texte === null) return { etat: etatParDefaut(), statut: "vide", ecriture: true };
  let brut = null;
  try { brut = JSON.parse(texte); } catch { /* illisible */ }
  const { etat, statut } = migrer(brut);
  return { etat, statut, ecriture: statut !== "plus-recent" };
}

/** Enregistre l'état ; rend vrai si c'est fait. */
export function sauver(etat, stockage = stockageParDefaut()) {
  if (!stockage) return false;
  try {
    stockage.setItem(CLE, JSON.stringify(nettoyer(etat)));
    return true;
  } catch {
    return false;
  }
}

/** Oublie la sauvegarde. */
export function effacer(stockage = stockageParDefaut()) {
  try { stockage?.removeItem(CLE); } catch { /* rien à faire */ }
}

/**
 * Pièce mise de côté (lot 10) : avant d'ouvrir une pièce reçue (code collé ou lien), la sauvegarde
 * en cours est copiée sous CLE_AVANT, pour pouvoir y revenir. Une seule copie : la plus récente
 * ouverture ne l'écrase pas si elle existe déjà (on revient toujours à sa propre pièce).
 */
export const CLE_AVANT = "lemegeton.espace.avant";

/** Met la sauvegarde en cours de côté ; rend vrai s'il y a une pièce à laquelle revenir. */
export function mettreDeCote(stockage = stockageParDefaut()) {
  try {
    if (!stockage) return false;
    if (stockage.getItem(CLE_AVANT) !== null) return true;
    const texte = stockage.getItem(CLE);
    if (texte === null) return false;
    stockage.setItem(CLE_AVANT, texte);
    return true;
  } catch {
    return false;
  }
}

/** Y a-t-il une pièce mise de côté ? */
export function aDeCote(stockage = stockageParDefaut()) {
  try { return stockage?.getItem(CLE_AVANT) != null; } catch { return false; }
}

/** Remet la pièce mise de côté à sa place (la page doit ensuite la recharger) ; rend vrai si c'est fait. */
export function reprendreDeCote(stockage = stockageParDefaut()) {
  try {
    const texte = stockage?.getItem(CLE_AVANT);
    if (texte == null) return false;
    stockage.setItem(CLE, texte);
    stockage.removeItem(CLE_AVANT);
    return true;
  } catch {
    return false;
  }
}

/** Garde la pièce ouverte : la copie mise de côté est oubliée. */
export function oublierDeCote(stockage = stockageParDefaut()) {
  try { stockage?.removeItem(CLE_AVANT); } catch { /* rien à faire */ }
}
