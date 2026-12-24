// Le tableau de bord du Gwen Ha Star : ses corps, l'énergie, le plan ; et l'alerte quand quelque chose
// tombe en panne. Le contenu fixe est dans index.html ; navire.js fournit l'état et les commandes.
import { LIEUX, PIECES } from "./plan.js?v=6afd950763";
import { BONBONNES_MAX, CORPS, PANNES, REGIMES, RESEAUX, corpsDe, corpsPour, demande, donne, surSocle } from "./regles.js?v=24bc757862";

const el = (nom, plus = {}, ...dans) => { const { data, ...o } = plus, e = Object.assign(document.createElement(nom), o); Object.assign(e.dataset, data); e.append(...dans); return e; };
const svg = (nom, plus = {}, ...dans) => { const e = document.createElementNS("http://www.w3.org/2000/svg", nom); for (const [k, v] of Object.entries(plus)) e.setAttribute(k, v); e.append(...dans); return e; };
const texte = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const presse = (e, oui) => { if (e.getAttribute("aria-pressed") !== String(oui)) e.setAttribute("aria-pressed", String(oui)); };
const puce = (label, fait) => el("button", { type: "button", className: "robot-chip", textContent: label, onclick: fait });

export function construireTableau(figure, o) {
  const $ = (n) => figure.querySelector(`[data-${n}]`), panneau = $("panneau"), i = $("panneau-i");
  // --- ouvrir, fermer, changer de vue ---
  const choix = [...panneau.querySelectorAll("[data-onglet]")], vues = [...panneau.querySelectorAll("[data-page]")];
  const montrer = (nom) => { for (const b of choix) presse(b, b.dataset.onglet === nom); for (const v of vues) v.hidden = v.dataset.page !== nom; };
  function ouvrir(oui = panneau.hidden) {
    panneau.hidden = !oui; i.setAttribute("aria-expanded", String(oui)); figure.classList.toggle("panneau-ouvert", oui);
    o.cadrer(); maj(true); (oui ? $("fermer") : i).focus({ preventScroll: true });
  }
  i.addEventListener("click", () => ouvrir()); $("fermer").addEventListener("click", () => ouvrir(false));
  panneau.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); ouvrir(false); } });
  for (const b of choix) b.addEventListener("click", () => montrer(b.dataset.onglet));
  montrer("corps");

  // --- les corps ---
  const cartes = new Map();
  for (const c of CORPS) {
    const ou = el("span"), jauge = el("meter", { min: 0, max: 100, low: 16, high: 60, optimum: 100, value: 100, ariaLabel: `Charge de ${c.ref}` }), va = puce("S’y envoyer", () => o.envoyer(c.id));
    va.setAttribute("aria-label", `Envoyer Lemegéton dans ${c.ref}`);
    const li = el("li", { className: "navire-corps" }, el("div", {}, el("strong", { textContent: c.ref }), el("em", { textContent: c.label })), el("p", { textContent: c.role }), el("div", { className: "navire-corps__bas" }, ou, ...(c.id === "navire" ? [] : [jauge]), va));
    $("liste-corps").append(li); cartes.set(c.id, { li, ou, jauge, va });
  }
  const rentrer = puce("Retourner sur son socle", o.rentrer);
  $("gestes").append(rentrer, ...o.gestes.map((g) => puce(g.label, () => o.jouer(g))));

  // --- l'énergie ---
  const regimes = REGIMES.map((r) => [r, puce(`${r.label} · ${r.donne}`, () => o.regler("regime", r.id))]), reseaux = RESEAUX.map((r) => [r, puce(`${r.label} · ${r.cout}`, () => o.regler("reseau", r.id))]);
  $("regimes").append(...regimes.map((x) => x[1])); $("reseaux").append(...reseaux.map((x) => x[1]));
  const mesure = (label, max, bas, haut) => { const m = el("meter", { min: 0, max, low: bas, high: haut, optimum: max, ariaLabel: label }); $("mesures").append(el("label", {}, el("span", { textContent: label }), m)); return m; };
  const stable = mesure("Stabilité", 100, 35, 60), reserve = mesure("Bonbonnes", BONBONNES_MAX, 2, 5);

  // --- le plan ---
  const plan = $("plan"), points = new Map(), blocs = new Map();
  for (const p of PIECES) {
    const [x0, x1, z0, z1] = p.plan, g = svg("g", { class: `navire-piece${p.prete ? "" : p.ailleurs ? " navire-piece--ailleurs" : " navire-piece--fermee"}` }), mot = svg("text", { x: (x0 + x1) / 2, y: (z0 + z1) / 2 + 20 }, p.label);
    g.append(svg("rect", { x: x0 + 8, y: z0 + 8, width: x1 - x0 - 16, height: z1 - z0 - 16, rx: 26 }), mot);
    if (p.prete) { g.addEventListener("click", () => o.versPiece(p.id)); blocs.set(p.id, g); }
    plan.append(g);
  }
  for (const c of CORPS) if (c.id !== "navire") { const q = svg("circle", { r: 30 }); q.append(svg("title", {}, c.ref)); plan.append(q); points.set(c.id, q); }
  $("lieux").append(...PIECES.filter((p) => p.prete).map((p) => puce(p.label, () => o.versPiece(p.id))), ...LIEUX.map((l) => puce(l.label, () => o.visiter(l))), puce("Vue de départ", o.vueDepart));

  // --- l'alerte et le petit cadran ---
  const alerte = $("alerte"), agir = $("agir"), hud = $("hud");
  agir.addEventListener("click", o.intervenir);
  let vu = 0;
  function maj(tout = false) {
    const t = performance.now(); if (!tout && t - vu < 400) return; vu = t;
    const s = o.etat(), e = s.energie, d = donne(e), p = demande(e), pris = !!(s.envoi || s.travail);
    const actuel = corpsDe(s.actif), la = s.corps[s.actif];
    texte(hud.children[0], s.envoi ? "En voyage…" : la ? `${actuel.ref} · ${Math.round(la.charge)} %` : actuel.ref);
    texte(hud.children[1], `Énergie ${d} / ${p} · réserve ${Math.round(e.cellules)}`); hud.classList.toggle("navire-hud--manque", d < p);
    alerte.hidden = !e.panne;
    if (e.panne) {
      const qui = corpsPour(e.panne, s.actif), cle = `${e.panne}|${qui}|${s.actif}|${!!s.travail}`;
      if (alerte.dataset.cle !== cle) {
        alerte.dataset.cle = cle; texte(alerte.querySelector("strong"), PANNES[e.panne].label);
        texte(agir, s.travail ? "Il s’en occupe…" : qui === s.actif ? "S’en occuper" : `Envoyer ${corpsDe(qui).ref}`);
      }
      agir.disabled = pris;
    }
    if (panneau.hidden) return;
    for (const c of CORPS) {
      const k = cartes.get(c.id), q = s.corps[c.id], ici = s.actif === c.id;
      k.li.classList.toggle("navire-corps--ici", ici); k.va.disabled = ici || pris; texte(k.va, ici ? "Il est ici" : "S’y envoyer");
      texte(k.ou, c.id === "navire" ? "Partout à bord" : surSocle(c.id, q) ? "Sur son socle" : "Loin de son socle");
      const v = Math.round(q?.charge ?? 100); if (k.jauge.value !== v) k.jauge.value = v;
    }
    rentrer.disabled = s.actif === "navire" || pris;
    for (const [r, b] of regimes) presse(b, e.regime === r.id);
    for (const [r, b] of reseaux) presse(b, e.reseau[r.id]);
    stable.value = Math.round(e.stabilite); reserve.value = Math.round(e.cellules * 10) / 10;
    texte($("bilan"), `Le noyau donne ${d}, le bord prend ${p}${e.panne ? " (la panne coûte 2)" : ""}. ${d > p ? "Les bonbonnes se remplissent." : d < p ? "Les bonbonnes se vident." : "Juste ce qu’il faut."}`);
    texte($("compte"), `Réparations : ${e.reparations}. Votre amitié : ${s.amitie.toLowerCase()}.`);
    for (const [id, g] of blocs) g.classList.toggle("navire-piece--eteinte", !e.reseau[id]);
    for (const [id, q] of points) { const c = s.corps[id]; q.setAttribute("cx", Math.round(c.x)); q.setAttribute("cy", Math.round(c.z)); q.setAttribute("class", id === s.actif ? "navire-point navire-point--ici" : "navire-point"); }
  }
  return { maj, ouvrir };
}
