// La vie de Lemegéton à bord du Gwen Ha Star, quand personne ne lui demande rien : ici, seulement des
// décisions, sans DOM ni three.js (essayées par tools/check-espace.mjs) ; navire.js les exécute avec les
// mêmes gestes que les boutons.
//
// Le visiteur passe toujours avant. De lui-même, Lemegéton ne touche ni à l'énergie, ni au cap, ni à la
// pesanteur, n'ouvre pas les caisses et ne découvre pas les traces : c'est au visiteur. Ce qu'il fait seul
// ne compte pas pour l'amitié. Une panne que personne ne prend, il finit par s'en occuper.
import { CAISSES, CORPS, besoin } from "./regles.js?v=9b38b44834";
import { LIEUX } from "./plan.js?v=1c5e42e11c";

/** Secondes laissées au visiteur quand il arrive ; après son dernier geste ; avant de réparer seul ; entre deux envies ; charge où il rentre, puis repart. */
export const RYTHME = { arrivee: 20, attente: 25, panne: 40, pause: [6, 16], faim: 22, plein: 92 };
const PENSEES = {
  arroser: ["Quelqu’un a soif, au jardin.", "Je passe voir les plantes."], recolter: ["C’est mûr ! J’y vais."], balle: ["Mini-Titan me regarde. Il veut jouer."],
  souvenir: ["Je repense à cette escale.", "Je vais voir mes souvenirs."], trace: ["L’équipage me manque un peu."], corps: ["Et si je changeais de corps ?", "Je file ailleurs."],
  danse: ["Personne ne regarde ? Je danse."], tada: ["Un petit entraînement."], rentrer: ["Je suis fatigué. Direction mon socle."], panne: ["Personne ? Je m’en occupe."],
};
const LIEU = { noyau: "Je vais écouter le noyau.", colonne: "Je vais voir où nous en sommes.", bassin: "Je vais compter les poissons.", menhir: "Un peu de Bretagne, ça fait du bien.", table: "Où irons-nous, ensuite ?", fauteuil: "Je vérifie que son fauteuil est encore chaud.", chambre: "Je passe devant chez moi." };

/**
 * m : { actif, charge, jardin, bacs, titan (libre), souvenirs, traces, baie }.
 * Tout ce qui est possible, avec son poids : [{ faire, id, poids }].
 */
export function envies(m) {
  const l = [], corps = m.actif !== "navire", bras = ["a02", "a01"].includes(m.actif);
  if (!corps) return m.baie ? CORPS.filter((c) => c.id !== "navire").map((c) => ({ faire: "corps", id: c.id, poids: 1 })) : [];
  if (m.jardin) {
    m.bacs.forEach((b, i) => { const q = besoin(b); if (q === "arroser" ? bras || m.actif === "d01" : q && bras) l.push({ faire: q, id: i, poids: 2.2 }); });
    if (bras && m.titan) l.push({ faire: "balle", poids: 1.4 });
  }
  for (const id of m.souvenirs) if (CAISSES.includes(id)) l.push({ faire: "souvenir", id, poids: 1.6 / m.souvenirs.size });
  for (const id of m.traces) l.push({ faire: "trace", id, poids: 1.2 / m.traces.size });
  const lieux = LIEUX.filter((x) => LIEU[x.id]); for (const x of lieux) l.push({ faire: "lieu", id: x.id, poids: 3 / lieux.length });
  if (bras) l.push({ faire: "danse", poids: .5 }, { faire: "tada", poids: .3 });
  if (m.baie) for (const c of CORPS) if (c.id !== m.actif && c.id !== "navire") l.push({ faire: "corps", id: c.id, poids: .25 });
  return l;
}

export function creerVieBord({ libre = true, hasard = Math.random } = {}) {
  let geste = RYTHME.arrivee, attente = 4, panne = 0, derniers = [], charge = false;
  const cle = (e) => `${e.faire}:${e.id ?? ""}`, tirer = (l) => l[Math.min(l.length - 1, Math.floor(hasard() * l.length))];
  return {
    get libre() { return libre; }, set libre(v) { libre = v; attente = 1; geste = 0; charge = false; },
    /** Le visiteur a fait quelque chose : on lui laisse la main. */
    visiteur() { geste = RYTHME.attente; panne = 0; charge = false; },
    /** Une image. m.pret : rien en cours ; m.panne : une panne attend. Rend { faire, id, pensee } ou null. */
    vivre(dt, m) {
      if (!libre) return null;
      geste = Math.max(0, geste - dt); panne = m.panne ? panne + dt : 0;
      if (!m.pret || geste > 0) return null;
      if (m.panne) { if (panne < RYTHME.panne) return null; panne = 0; return { faire: "panne", pensee: tirer(PENSEES.panne) }; }
      if ((attente -= dt) > 0) return null;
      if (charge) { if (m.charge < RYTHME.plein && m.baie) return null; charge = false; }
      attente = RYTHME.pause[0] + (RYTHME.pause[1] - RYTHME.pause[0]) * hasard();
      if (m.actif !== "navire" && m.charge < RYTHME.faim && m.baie) { charge = true; return { faire: "rentrer", pensee: tirer(PENSEES.rentrer) }; }
      if (m.actif === "navire" && hasard() < .8) return null; // être le vaisseau lui plaît : il y reste
      const l = envies(m).map((e) => ({ ...e, poids: e.poids * (derniers[0] === cle(e) ? 0 : derniers.includes(cle(e)) ? .08 : 1) * (derniers[0]?.startsWith(`${e.faire}:`) && e.faire !== "lieu" ? .3 : 1) }));
      if (!l.length) return null;
      let k = hasard() * l.reduce((s, e) => s + e.poids, 0), e = l.at(-1); for (const x of l) if ((k -= x.poids) <= 0) { e = x; break; }
      derniers = [cle(e), ...derniers].slice(0, 6);
      return { faire: e.faire, id: e.id, pensee: e.faire === "lieu" ? LIEU[e.id] : tirer(PENSEES[e.faire]) };
    },
  };
}
