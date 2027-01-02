// Ce dont la salle 3D se souvient d'une visite à l'autre : décor, tête, objets déplacés, ballon,
// lumière, clavier, antenne, pieds, humeur, besoins et place de Lemegéton, le programme à l'écran (jamais un fichier du visiteur), le panneau « i » et l'hologramme du pont. Gardé dans ce navigateur
// (localStorage, clé à part de la pièce v2, qui n'est jamais écrite ici) ; rien ne part sur un serveur.
//
// La pièce v2 reste le point de départ. Pour le décor, l'écran, la lumière et le clavier, « vu » garde
// ce que valait la v2 à l'enregistrement : si elle a changé depuis, c'est elle qui l'emporte (le
// dernier choix gagne). Un objet déplacé ici garde sa place tant qu'il n'a pas bougé dans la v2.
// Sans DOM ni three.js : testé par tools/check-espace.mjs.
import { surDe } from "../catalogues/programmes.js?v=1eb2b20667";

export const CLE_SALLE = "lemegeton.salle3d";
export const VERSION_SALLE = 1;
const MAX = 40;

const stockageParDefaut = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const objet = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const id = (v) => (typeof v === "string" && /^[a-z0-9-]{1,32}$/i.test(v) ? v : null);
const nombre = (v) => (typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e5 ? v : null);
const bool = (v) => (typeof v === "boolean" ? v : null);
const place = (v) => { const p = objet(v), x = nombre(p.x), z = nombre(p.z), r = nombre(p.r ?? 0); return x === null || z === null || r === null ? null : { x, z, r }; };

/** Un objet de la pièce v2, reconnaissable d'une visite à l'autre : ce qu'il est et la case où il est. */
export const origine = (o) => `${o.id}|${o.x}|${o.z}|${o.r}`;

/** Ce que la salle reprend de la v2, sous la forme gardée ici. */
const deLaV2 = (etat) => ({
  decor: { sol: etat.decor.sol, murs: etat.decor.murs, tapis: etat.decor.tapis },
  ecran: etat.robot.ecran, lumiere: etat.lumiere !== false,
  clavier: { mode: etat.robot.clavier?.mode ?? null, auto: etat.robot.clavier?.auto === true },
});

/** Lit la mémoire : { memo, ecriture } ; memo est null s'il n'y en a pas, ecriture faux si elle vient d'une page plus récente. */
export function lireSalle(stockage = stockageParDefaut()) {
  let brut = null;
  try {
    if (!stockage) return { memo: null, ecriture: false };
    brut = JSON.parse(stockage.getItem(CLE_SALLE) ?? "null");
  } catch { return { memo: null, ecriture: true }; }
  if (!brut || typeof brut !== "object" || !Number.isInteger(brut.v) || brut.v < 1) return { memo: null, ecriture: true };
  if (brut.v > VERSION_SALLE) return { memo: null, ecriture: false };
  return { memo: brut, ecriture: true };
}

/** L'état de départ de la salle : la mémoire quand elle vaut encore, sinon la pièce v2 ; null : rien à reprendre. */
export function departSalle(etat, memo) {
  const v2 = deLaV2(etat), m = objet(memo), vu = objet(m.vu), d = objet(m.decor), c = objet(m.clavier), a = objet(m.antenne);
  const garde = (cle) => memo && JSON.stringify(vu[cle]) === JSON.stringify(v2[cle]);
  return {
    decor: garde("decor") ? { sol: id(d.sol) ?? v2.decor.sol, murs: id(d.murs) ?? v2.decor.murs, tapis: id(d.tapis) ?? v2.decor.tapis } : v2.decor,
    ecran: garde("ecran") ? id(m.ecran) ?? v2.ecran : v2.ecran,
    lumiere: garde("lumiere") ? bool(m.lumiere) ?? v2.lumiere : v2.lumiere,
    clavier: garde("clavier") ? { mode: id(c.mode) ?? v2.clavier.mode, auto: c.auto === true } : v2.clavier,
    objets: (Array.isArray(m.objets) ? m.objets : []).slice(0, MAX).map(objet).filter((o) => typeof o.origine === "string")
      .map((o) => ({ origine: o.origine, place: place(o.place), coupes: (Array.isArray(o.coupes) ? o.coupes : []).slice(0, 8).map((x) => x === true) })),
    ballon: place(m.ballon), robot: place(m.robot), pieds: id(m.pieds), humeur: id(m.humeur),
    antenne: id(a.mode) && /^#[0-9a-f]{6}$/i.test(a.couleur) && nombre(a.force) !== null ? { mode: a.mode, couleur: a.couleur, force: Math.max(0, Math.min(100, a.force)) } : null,
    vie: m.vie ? { libre: bool(objet(m.vie).libre) ?? true, besoins: objet(objet(m.vie).besoins) } : null,
    panneau: m.panneau ? { ouvert: objet(m.panneau).ouvert === true, vue: ["simple", "missions", "avance"].includes(objet(m.panneau).vue) ? m.panneau.vue : objet(m.panneau).avance === true ? "avance" : "simple" } : null,
    programme: m.programme ? { id: id(objet(m.programme).id), sur: surDe(objet(m.programme).sur).id } : null,
    holo: m.holo ? { id: id(objet(m.holo).id), grand: objet(m.holo).grand === true, projette: objet(m.holo).projette !== false } : null,
  };
}

/** Le texte à garder ; s : l'état de la salle, sous la forme rendue par departSalle(). */
export const texteSalle = (etat, s) => JSON.stringify({ v: VERSION_SALLE, vu: deLaV2(etat), ...s });

export function ecrireSalle(texte, stockage = stockageParDefaut()) {
  try { stockage?.setItem(CLE_SALLE, texte); return Boolean(stockage); } catch { return false; }
}

/** Tout oublier : la salle repart de la pièce v2. */
export function oublierSalle(stockage = stockageParDefaut()) {
  try { stockage?.removeItem(CLE_SALLE); } catch { /* rien à faire */ }
}
