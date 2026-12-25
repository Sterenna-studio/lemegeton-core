// Le tableau de bord du Gwen Ha Star : ses corps, l'énergie, le plan ; et l'alerte quand quelque chose
// tombe en panne. Le contenu fixe est dans index.html ; navire.js fournit l'état et les commandes.
import { ESCALES, LIENS, TRACES, escaleDe } from "./chroniques.js?v=405646fb30";
import { BACS, LIEUX, PIECES } from "./plan.js?v=1c5e42e11c";
import { BONBONNES_MAX, CAISSES, CORPS, enAttente, PANNES, REGIMES, RESEAUX, corpsDe, besoin, corpsPour, demande, donne, reseauDe, surSocle } from "./regles.js?v=9b38b44834";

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
  const vivre = puce("Vivre sa vie à bord", () => o.laisserVivre());
  $("gestes").append(vivre, rentrer, ...o.gestes.map((g) => puce(g.label, () => o.jouer(g))));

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

  // --- le jardin ---
  const bacs = BACS.map((b, i) => { const n = puce(b.nom, () => o.jardiner("bac", i)); $("bacs").append(n); return n; }), balle = puce("Lancer la balle à Mini-Titan", () => o.jardiner("balle"));
  $("bacs").append(balle);

  // --- la soute ---
  const caisses = CAISSES.map((id, i) => { const n = puce("", () => o.revoir(i)); return [id, n]; }), rangement = puce("", o.ranger), levier = puce("", o.baisserLevier);
  $("casiers").append(rangement, ...caisses.map((x) => x[1]), levier);

  // --- dehors, et la carte du ciel ---
  const carte = $("ciel"), etoiles = new Map(), voyages = new Map(), trajet = svg("line", { class: "navire-trajet" }), nef = svg("path", { class: "navire-nef", d: "M8 0L-6 5L-3 0L-6 -5Z" });
  for (let k = 0; k < 60; k += 1) carte.append(svg("circle", { class: "navire-etoile", cx: k * 97 % 320, cy: k * 61 % 190, r: .5 + k % 3 * .3 }));
  carte.append(trajet);
  for (const e of ESCALES) {
    const g = svg("g", { class: "navire-escale" }, svg("circle", { class: "navire-escale__zone", cx: e.carte[0], cy: e.carte[1], r: 17 }), svg("circle", { class: "navire-escale__point", cx: e.carte[0], cy: e.carte[1], r: 5 }), svg("text", { x: e.carte[0], y: e.carte[1] + 17 }, e.label));
    g.addEventListener("click", () => o.partir(e.id)); carte.append(g); etoiles.set(e.id, g);
    const b = puce(e.label, () => o.partir(e.id)); $("escales").append(b); voyages.set(e.id, b);
  }
  carte.append(nef);
  const sortir = [...figure.querySelectorAll("[data-dehors]")]; for (const b of sortir) b.addEventListener("click", () => o.voirDehors());

  const barres = [$("barre"), $("barre2")]; for (const b of barres) b.addEventListener("click", () => o.tenirBarre());

  // --- le journal de bord ---
  const pages = new Map();
  for (const t of TRACES) {
    const titre = el("strong"), qui = el("em"), mot = el("p"), b = puce("", () => o.regarder(t.id)), li = el("li", { className: "navire-corps" }, el("div", {}, qui), titre, mot, el("div", { className: "navire-corps__bas" }, b));
    $("journal").append(li); pages.set(t.id, { li, titre, qui, mot, b, lu: null });
  }
  $("cartes").href = LIENS.cartes; $("wiki").href = LIENS.wiki;

  // --- l'alerte et le petit cadran ---
  const alerte = $("alerte"), agir = $("agir"), hud = $("hud");
  agir.addEventListener("click", o.intervenir);
  let vu = 0;
  function maj(tout = false) {
    const t = performance.now(); if (!tout && t - vu < 400) return; vu = t;
    const s = o.etat(), e = s.energie, d = donne(e), p = demande(e), pris = !!(s.envoi || s.travail);
    const actuel = corpsDe(s.actif), la = s.corps[s.actif];
    texte(hud.children[0], s.envoi ? "En voyage…" : la ? `${actuel.ref} · ${Math.round(la.charge)} %` : actuel.ref);
    texte(hud.children[2], s.route ? `Vers ${ESCALES.find((x) => x.id === s.route.vers).label} · ${Math.round(s.route.k * 100)} %${s.barre && s.barre.vus ? ` · ${s.barre.passes}/${s.barre.vus}` : ""}` : ESCALES.find((x) => x.id === s.escale).label);
    for (const b of sortir) texte(b, s.dehors ? "Rentrer à bord" : "Voir dehors");
    texte(hud.children[1], `Énergie ${d} / ${p} · réserve ${Math.round(e.cellules)}`); hud.classList.toggle("navire-hud--manque", d < p);
    for (const b of barres) { texte(b, s.tient ? "Lâcher la barre" : "Prendre la barre"); b.disabled = pris; } barres[0].hidden = s.dehors || !(s.tient || s.route);
    alerte.hidden = !e.panne;
    if (e.panne) {
      const qui = corpsPour(e.panne, s.actif), cle = `${e.panne}|${qui}|${s.actif}|${s.panneEnCours}`;
      if (alerte.dataset.cle !== cle) {
        alerte.dataset.cle = cle; texte(alerte.querySelector("strong"), PANNES[e.panne].label);
        texte(agir, s.panneEnCours ? "Il s’en occupe…" : qui === s.actif ? "S’en occuper" : `Envoyer ${corpsDe(qui).ref}`);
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
    const ou = ESCALES.find((x) => x.id === s.escale), la2 = s.route && ESCALES.find((x) => x.id === s.route.vers), [ax, ay] = ou.carte, [bx, by] = la2?.carte ?? ou.carte, k2 = s.route?.k ?? 0;
    for (const [n, v] of Object.entries({ x1: ax, y1: ay, x2: bx, y2: by })) trajet.setAttribute(n, v);
    nef.setAttribute("transform", `translate(${(ax + (bx - ax) * k2).toFixed(1)} ${(ay + (by - ay) * k2 - (s.route ? 0 : 12)).toFixed(1)}) rotate(${s.route ? Math.round(Math.atan2(by - ay, bx - ax) * 57.3) : 0})`);
    for (const [id, b] of voyages) { presse(b, !s.route && id === s.escale); b.disabled = !!s.route; const g = etoiles.get(id); g.classList.toggle("navire-escale--vue", o.escales.has(id)); }
    texte($("escale"), s.route ? (s.energie.reseau.propulsion ? `En route vers ${la2.long ?? la2.label}…` : "Moteurs coupés : rallumez la propulsion pour repartir.") : `${ou.long ?? ou.label}. ${ou.texte}`);
    texte($("anneaux"), s.anneaux ? `Anneaux traversés : ${s.anneaux}.` : "");
    texte($("decompte"), `${o.traces.size} trace${o.traces.size > 1 ? "s" : ""} sur ${TRACES.length}, ${o.escales.size} escale${o.escales.size > 1 ? "s" : ""} sur ${ESCALES.length}.`);
    for (const t of TRACES) {
      const p = pages.get(t.id), lu = o.traces.has(t.id); p.b.disabled = pris; if (p.lu === lu) continue; p.lu = lu;
      p.li.classList.toggle("navire-corps--ici", lu); texte(p.qui, lu ? t.qui : "Quelqu’un de l’équipage"); texte(p.titre, lu ? t.titre : "À découvrir"); texte(p.mot, lu ? `«\u00a0${t.texte}\u00a0»` : t.indice); texte(p.b, lu ? "Y retourner" : "Aller voir");
    }
    s.jardin.bacs.forEach((b, i) => { const q = besoin(b); texte(bacs[i], `${BACS[i].nom} · ${q === "recolter" ? "mûr !" : q === "arroser" ? "a soif" : `${Math.floor(b.pousse * 100)} %`}`); presse(bacs[i], q === "recolter"); bacs[i].disabled = pris; }); balle.disabled = pris;
    texte($("recoltes"), s.energie.reseau.jardin ? `Une récolte rend 1,5 bonbonne. Récoltes : ${s.jardin.recoltes}.` : "Le jardin est éteint : rien n’y pousse.");
    const attend = enAttente(o.escales, o.souvenirs).length; texte(rangement, s.port ? "Porter la caisse à son casier" : attend ? `Ranger une caisse · ${attend}` : "Aucune caisse à ranger"); rangement.disabled = pris || !(attend || s.port); presse(rangement, attend > 0);
    for (const [id, b] of caisses) { const la = o.souvenirs.has(id); texte(b, la ? escaleDe(id).souvenir.nom : `${escaleDe(id).label} · vide`); b.disabled = pris; }
    texte(levier, s.pesanteur ? "Couper la pesanteur" : "Remettre la pesanteur"); levier.disabled = pris;
    texte($("souvenirs"), `Souvenirs : ${o.souvenirs.size} sur ${CAISSES.length}. Chaque nouvelle escale laisse une caisse au monte-charge.`);
    presse(vivre, s.vie);
    rentrer.disabled = s.actif === "navire" || pris;
    for (const [r, b] of regimes) presse(b, e.regime === r.id);
    for (const [r, b] of reseaux) presse(b, e.reseau[r.id]);
    stable.value = Math.round(e.stabilite); reserve.value = Math.round(e.cellules * 10) / 10;
    texte($("bilan"), `Le noyau donne ${d}, le bord prend ${p}${e.panne ? " (la panne coûte 2)" : ""}. ${d > p ? "Les bonbonnes se remplissent." : d < p ? "Les bonbonnes se vident." : "Juste ce qu’il faut."}`);
    texte($("compte"), `Réparations : ${e.reparations}. Votre amitié : ${s.amitie.toLowerCase()}.`);
    for (const [id, g] of blocs) g.classList.toggle("navire-piece--eteinte", !e.reseau[reseauDe(id)]);
    for (const [id, q] of points) { const c = s.corps[id]; q.setAttribute("cx", Math.round(c.x)); q.setAttribute("cy", Math.round(c.z)); q.setAttribute("class", id === s.actif ? "navire-point navire-point--ici" : "navire-point"); }
  }
  return { maj, ouvrir };
}
