// Le panneau de la salle 3D, ouvert par le « i » sur le côté. Simple : comment il va et quelques
// envies à lui souffler. Avancé : tous les réglages, rangés en cinq onglets. Le contenu des onglets
// est dans espace/3d/index.html ; les boutons viennent de monde.js.
import { BESOINS } from "./vie.js?v=7eec0cbb04";

const el = (nom, plus = {}, ...dans) => { const e = Object.assign(document.createElement(nom), plus); e.append(...dans); return e; };

/** memo : { ouvert, avance } ; change() : un réglage du panneau a changé. */
export function construirePanneau(figure, memo, change = () => {}) {
  const panneau = figure.querySelector("[data-panneau]"), i = figure.querySelector("[data-panneau-i]"), simple = panneau.querySelector("[data-simple]"), avance = panneau.querySelector("[data-avance]");
  const etat = { ouvert: memo?.ouvert === true, avance: memo?.avance === true };
  const choix = [...panneau.querySelectorAll("[data-vue]")];
  function montrer() {
    panneau.hidden = !etat.ouvert; i.setAttribute("aria-expanded", String(etat.ouvert)); figure.classList.toggle("panneau-ouvert", etat.ouvert);
    simple.hidden = etat.avance; avance.hidden = !etat.avance;
    for (const b of choix) b.setAttribute("aria-pressed", String((b.dataset.vue === "avance") === etat.avance));
  }
  function ouvrir(oui, foyer = true) {
    etat.ouvert = oui; montrer(); change();
    if (foyer) (oui ? panneau.querySelector("[data-fermer]") : i).focus({ preventScroll: true });
  }
  i.addEventListener("click", () => ouvrir(!etat.ouvert));
  panneau.querySelector("[data-fermer]").addEventListener("click", () => ouvrir(false));
  panneau.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); ouvrir(false); } });
  for (const b of choix) b.addEventListener("click", () => { etat.avance = b.dataset.vue === "avance"; montrer(); change(); });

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
  i.hidden = false; montrer();
  return {
    etat, ouvrir,
    /** v : { besoins: { id: 0 à 100 }, pensee, etat } */
    vivre(v) {
      if (!etat.ouvert || etat.avance) return;
      for (const [id, m] of jauges) { const x = Math.round(v.besoins[id]); if (m.value !== x) m.value = x; }
      if (pensee.textContent !== v.pensee) pensee.textContent = v.pensee;
      if (etatVie.textContent !== v.etat) etatVie.textContent = v.etat;
    },
  };
}
