// L'amitié et les missions de la salle 3D : les règles, sans DOM ni three.js (essayées par
// tools/check-espace.mjs). L'amitié ne baisse jamais : une absence ne coûte rien.
// Gardé dans ce navigateur, à part du reste : remettre la salle à zéro n'efface pas l'amitié.
import { JOUR, MISSIONS, NIVEAUX, PETITS_RIENS, PLACES_CADEAUX } from "../catalogues/missions.js?v=dc1bf53379";
import { chevauche, emprise } from "../espace/objets.js?v=1997f7978b";

export const CLE_JEU = "lemegeton.amitie";
const entier = (v, max = 1e6) => (Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
const parDefaut = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** Les objets gagnés qui ne sont pas posés dans la pièce v2, à leur place dans la salle ; objets : ceux de la v2. */
export function placesCadeaux(possedes, objets, catalogue, R) {
  const pris = objets.map((o) => [catalogue.find((x) => x.id === o.id), o]).filter(([c]) => c).map(([c, o]) => emprise(c, o, R)), places = [];
  for (const [id, choix] of Object.entries(PLACES_CADEAUX)) {
    if (!possedes.includes(id) || objets.some((o) => o.id === id)) continue;
    const c = catalogue.find((x) => x.id === id), p = choix.find((q) => !pris.some((r) => chevauche(r, emprise(c, q, R))));
    if (p) { places.push({ id, ...p }); pris.push(emprise(c, p, R)); }
  }
  return places;
}

export function creerJeu({ stockage = parDefaut(), jour = aujourdhui } = {}) {
  let brut = null, ecriture = true;
  try { brut = JSON.parse(stockage?.getItem(CLE_JEU) ?? "null"); } catch { /* abîmé : on recommence */ }
  if (!brut || typeof brut !== "object") brut = {};
  if (brut.v > 1) { brut = {}; ecriture = false; } // écrit par une page plus récente : on n'y touche pas
  const e = {
    points: entier(brut.points), paniers: entier(brut.paniers), record: entier(brut.record),
    faites: MISSIONS.filter((m) => Array.isArray(brut.faites) && brut.faites.includes(m.id)).map((m) => m.id),
    progres: Object.fromEntries(MISSIONS.map((m) => [m.id, entier(brut.progres?.[m.id], m.combien)]).filter(([, n]) => n)),
    jour: { date: String(brut.jour?.date ?? "").slice(0, 10), points: entier(brut.jour?.points, JOUR) },
  };
  let serie = 0;
  const partiel = new Map(); // les secondes entamées
  const niveau = () => NIVEAUX.findLastIndex((n) => e.points >= n.points);
  const sauver = () => { if (ecriture) try { stockage?.setItem(CLE_JEU, JSON.stringify({ v: 1, ...e })); } catch { /* stockage refusé */ } };
  /** Les missions proposées ; ctx : { portable, libre }. */
  const actives = (ctx = {}) => MISSIONS.filter((m) => !e.faites.includes(m.id) && (!m.si || ctx[m.si] !== false)).slice(0, 3);

  /**
   * Quelque chose vient d'arriver, voulu par le visiteur. Rend les nouvelles :
   * { mission } réussie, { niveau, cadeau } atteint.
   */
  function evenement(nom, valeur = 1) {
    const avant = niveau(), nouvelles = [];
    let change = false;
    // Toutes comptent, même pas encore proposées : un exploit fait en avance n'est pas à refaire.
    for (const m of MISSIONS) {
      if (m.fait !== nom || e.faites.includes(m.id)) continue;
      const n = (partiel.get(m.id) ?? 0) + valeur, plein = Math.floor(n + 1e-9);
      if (!m.record) partiel.set(m.id, n - plein);
      const la = Math.min(m.combien, m.record ? Math.max(e.progres[m.id] ?? 0, valeur) : (e.progres[m.id] ?? 0) + plein);
      if (la === (e.progres[m.id] ?? 0)) continue;
      e.progres[m.id] = la; change = true;
      if (la >= m.combien) { e.faites.push(m.id); delete e.progres[m.id]; e.points += m.amitie; nouvelles.push({ mission: m }); }
    }
    if (PETITS_RIENS.includes(nom)) {
      const d = jour();
      if (e.jour.date !== d) e.jour = { date: d, points: 0 };
      if (e.jour.points < JOUR) { e.jour.points += 1; e.points += 1; change = true; }
    }
    for (let i = avant + 1; i <= niveau(); i += 1) nouvelles.push({ niveau: NIVEAUX[i], cadeau: NIVEAUX[i].cadeau });
    if (change) sauver();
    return nouvelles;
  }

  return {
    actives, evenement, niveau,
    get points() { return e.points; }, get paniers() { return e.paniers; }, get record() { return e.record; }, get serie() { return serie; },
    get faites() { return e.faites.length; },
    progres: (m) => e.progres[m.id] ?? 0,
    /** A-t-on reçu ce cadeau ? */
    a: (id) => NIVEAUX.slice(0, niveau() + 1).some((n) => n.cadeau?.id === id),
    cadeaux: (type) => NIVEAUX.slice(0, niveau() + 1).map((n) => n.cadeau).filter((c) => c?.type === type).map((c) => c.id),
    /** Un tir au panier : rend les nouvelles, comme evenement(). */
    tir(reussi) {
      serie = reussi ? serie + 1 : 0;
      if (!reussi) return [];
      e.paniers += 1; e.record = Math.max(e.record, serie); sauver();
      return [...evenement("panier"), ...evenement("serie", serie)];
    },
    finPartie() { serie = 0; },
  };
}
