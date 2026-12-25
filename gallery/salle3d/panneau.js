// Le panneau de la salle 3D, ouvert par le « i » sur le côté. Simple : comment il va et quelques
// envies à lui souffler. Missions : votre amitié et ce qu'il aimerait faire avec vous. Avancé : tous les réglages, rangés en cinq onglets. Le contenu des onglets
// est dans espace/3d/index.html ; les boutons viennent de monde.js.
import { BESOINS } from "./vie.js?v=0e6f252db3";

const el = (nom, plus = {}, ...dans) => { const e = Object.assign(document.createElement(nom), plus); e.append(...dans); return e; };

/** memo : { ouvert, vue } ; change() : un réglage du panneau a changé. */
export function construirePanneau(figure, memo, change = () => {}) {
  const panneau = figure.querySelector("[data-panneau]"), i = figure.querySelector("[data-panneau-i]"), avance = panneau.querySelector("[data-avance]");
  const etat = { ouvert: memo?.ouvert === true, vue: memo?.vue ?? "simple" };
  const vues = { simple: panneau.querySelector("[data-simple]"), missions: panneau.querySelector("[data-missions]"), avance };
  const choix = [...panneau.querySelectorAll("[data-vue]")];
  function montrer() {
    panneau.hidden = !etat.ouvert; i.setAttribute("aria-expanded", String(etat.ouvert)); figure.classList.toggle("panneau-ouvert", etat.ouvert);
    for (const [nom, v] of Object.entries(vues)) v.hidden = nom !== etat.vue;
    for (const b of choix) b.setAttribute("aria-pressed", String(b.dataset.vue === etat.vue));
    if (etat.ouvert && etat.vue === "missions") figure.classList.remove("a-du-neuf");
  }
  function ouvrir(oui, foyer = true) {
    etat.ouvert = oui; montrer(); change();
    if (foyer) (oui ? panneau.querySelector("[data-fermer]") : i).focus({ preventScroll: true });
  }
  i.addEventListener("click", () => ouvrir(!etat.ouvert));
  panneau.querySelector("[data-fermer]").addEventListener("click", () => ouvrir(false));
  panneau.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); ouvrir(false); } });
  for (const b of choix) b.addEventListener("click", () => { etat.vue = b.dataset.vue; montrer(); change(); });

  // Les onglets du panneau avancé.
  const pages = [...avance.querySelectorAll("[data-page]")], barre = el("div", { className: "salle3d-onglets" });
  barre.setAttribute("role", "group"); barre.setAttribute("aria-label", "Réglages à afficher");
  const page = (p) => pages.forEach((q, k) => { q.hidden = q !== p; barre.children[k].setAttribute("aria-pressed", String(q === p)); });
  for (const p of pages) barre.append(el("button", { type: "button", textContent: p.dataset.page, onclick: () => { page(p); avance.scrollTop = 0; } }));
  avance.prepend(barre); page(pages[0]);

  // Ses jauges.
  const jauges = new Map(), zone = panneau.querySelector("[data-besoins]");
  for (const b of [{ id: "energie", label: "Énergie" }, ...BESOINS]) {
    const m = el("meter", { min: 0, max: 100, low: 25, high: 60, optimum: 100, value: 100 }), l = el("label", {}, el("span", { textContent: b.label }), m);
    zone.append(l); jauges.set(b.id, m);
  }
  const pensee = panneau.querySelector("[data-pensee]"), etatVie = panneau.querySelector("[data-etat-vie]");
  // Ses missions.
  const amitie = panneau.querySelector("[data-amitie]"), liste = panneau.querySelector("[data-liste-missions]"), scores = panneau.querySelector("[data-scores]");
  let vu = "";
  i.hidden = false; montrer();
  return {
    etat, ouvrir,
    /** v : { besoins: { id: 0 à 100 }, pensee, etat } */
    vivre(v) {
      if (!etat.ouvert || etat.vue !== "simple") return;
      for (const [id, m] of jauges) { const x = Math.round(v.besoins[id]); if (m.value !== x) m.value = x; }
      if (pensee.textContent !== v.pensee) pensee.textContent = v.pensee;
      if (etatVie.textContent !== v.etat) etatVie.textContent = v.etat;
    },
    /** j : { niveau, points, suivant (niveau d'après ou null), depart, missions: [{ titre, demande, aide, n, combien, unite }], faites, total, scores } */
    missions(j) {
      const cle = JSON.stringify(j);
      if (cle === vu) return;
      vu = cle;
      amitie.replaceChildren(el("strong", { textContent: j.niveau }), el("span", { textContent: j.suivant ? `Encore ${j.suivant.points - j.points} points avant « ${j.suivant.nom} »` : "Le plus haut niveau d’amitié" }),
        el("meter", { min: 0, max: 100, value: j.suivant ? 100 * (j.points - j.depart) / (j.suivant.points - j.depart) : 100, ariaLabel: "Amitié" }));
      liste.replaceChildren(...j.missions.map((m) => el("li", {}, el("strong", { textContent: m.titre }), el("em", { textContent: `« ${m.demande} »` }), el("span", { textContent: m.aide }),
        ...(m.combien > 1 ? [el("div", { className: "salle3d-progres" }, el("meter", { min: 0, max: m.combien, value: m.n, ariaLabel: `Avancée : ${m.titre}` }), el("small", { textContent: `${m.n} / ${m.combien}${m.unite ? ` ${m.unite}` : ""}` }))] : []))));
      if (!j.missions.length) liste.append(el("li", { textContent: "Toutes ses missions sont faites. Il est très fier de vous deux." }));
      scores.textContent = j.scores;
    },
    /** Une mission vient d'être réussie : un point sur le « i » jusqu'à ce qu'on aille voir. */
    duNeuf() { if (!etat.ouvert || etat.vue !== "missions") figure.classList.add("a-du-neuf"); },
  };
}
