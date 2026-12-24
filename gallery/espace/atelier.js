// L'atelier des animations (gallery/espace/atelier/) : un banc d'essai pour comparer deux
// animations côte à côte (lecture, ralenti, curseur de temps, vues, clés, collisions), puis la
// bibliothèque de toutes les animations de la version en volume, en vignettes qui bougent.
// Les données viennent de ./animations.js ; le robot est la v3bis (robots/v3bis.js), peint dans
// des copies de lemegeton-v3.svg (son écran et ses visages). Rien n'est enregistré.

import * as robot from "../robots/v3bis.js?v=e3e25d8aea";
import { BIBLIOTHEQUE, FAMILLES, animation, collisions, decrireCle, poseA } from "./animations.js?v=f719a7a842";
import { effets as effetsEmote } from "./emotes.js?v=7f59ede212";
import { LIVRE_18, etatLecture, piecesLivre } from "./livre-volume.js?v=a4f9f5fe4e";
import { groupDepth } from "../moteur/rendu.js?v=fb14ff9fd7";
import { transform } from "../moteur/geometrie.js?v=d755555dd4";

/** Cadre des robots : celui du studio, plus haut que la v3 pour les gestes au-dessus de la tête. */
export const VIEW = { width: 400, height: 560, cx: 200, cy: 505, scale: .84 };
export const VUES = [
  { id: "face", yaw: 0, label: "Face" },
  { id: "trois-quarts", yaw: 32, label: "Trois-quarts" },
  { id: "profil", yaw: 90, label: "Profil" },
  { id: "dos", yaw: 180, label: "Dos" },
];
export const VITESSES = [.25, .5, 1];
const SVG_NS = "http://www.w3.org/2000/svg";
const STYLE = ".lmg3-appui .lmg3-bouton{fill:#ffcfc9;transform-box:fill-box;transform-origin:center;transform:scale(.8)}.lmg3-appui .lmg3-led{fill:#fff;filter:url(#lmg3-glow)}";

/** Une scène : une copie du SVG de la v3, avec un calque pour le livre et un pour les effets. */
function scene(modele, label) {
  const svg = modele.cloneNode(true);
  svg.querySelector("title")?.remove();
  svg.removeAttribute("aria-labelledby");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  svg.setAttribute("viewBox", `0 0 ${VIEW.width} ${VIEW.height}`);
  svg.dataset.mode = "live";
  const style = document.createElementNS(SVG_NS, "style");
  style.textContent = STYLE;
  svg.prepend(style);
  const calque = (avant) => {
    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("pointer-events", "none");
    if (avant) svg.querySelector(".lmg3-under").before(g); else svg.append(g);
    return g;
  };
  return { svg, livreDerriere: calque(true), livreDevant: calque(false), effets: calque(false) };
}

/** Peint l'animation a à l'instant t (secondes) dans la scène s, vue sous l'angle yaw. */
function peindre(s, a, t, yaw, souffle) {
  const motion = poseA(a, t);
  s.svg.dataset.emotion = t > 0 && t < a.duree ? a.visage : "joy";
  s.svg.classList.toggle("lmg3-appui", Boolean(a.appui && t >= a.appui[0] && t < a.appui[1]));
  robot.paint(s.svg, { yaw, pitch: 10, view: VIEW, t: souffle, still: false, motion });
  // Le livre pendant « Lire » (comme au studio) : il l'ouvre et le feuillette entre ses mains.
  let livre = "", devant = false;
  if (a.livre) {
    const montre = Math.min(1, t / .5, (a.duree - t) / .4);
    if (montre > 0) {
      const cam = robot.camera(yaw, 10, VIEW);
      const haut = (motion.jump ?? 0) - robot.descente(motion.crouch, motion.roues, motion.jets, motion.patins);
      const parts = piecesLivre(etatLecture(t, a.duree), LIVRE_18, robot.K)
        .map((part) => transform(part, (p) => [p[0] * montre, p[1] * montre + 190 + haut, p[2] * montre + 122]));
      livre = parts.map((part) => [groupDepth([part], cam), part]).sort((x, y) => x[0] - y[0]).map(([, part]) => robot.drawPart(part, cam)).join("");
      devant = groupDepth(parts, cam) >= cam.rot([0, 250 + haut, 0])[2];
    }
  }
  s.livreDevant.innerHTML = devant ? livre : "";
  s.livreDerriere.innerHTML = devant ? "" : livre;
  if (a.emote?.effet && t > 0 && t < a.duree) {
    const cam = robot.camera(yaw, 10, VIEW);
    const sommet = cam.proj([0, 430 + (motion.jump ?? 0) - robot.descente(motion.crouch, motion.roues, motion.jets, motion.patins), 0]);
    s.effets.innerHTML = effetsEmote(a.emote, t, sommet, 4.2);
  } else if (s.effets.firstChild) s.effets.replaceChildren();
}

const el = (tag, attrs = {}, texte = "") => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (texte) e.textContent = texte;
  return e;
};
const secondes = (x) => `${x.toFixed(2).replace(".", ",")} s`;

export async function demarrer(racine = document) {
  const banc = racine.querySelector("[data-atelier-banc]");
  const biblio = racine.querySelector("[data-atelier-biblio]");
  if (!banc || !biblio) return null;
  const reponse = await fetch(racine.querySelector("[data-atelier-modele]").getAttribute("href"));
  const modele = new DOMParser().parseFromString(await reponse.text(), "image/svg+xml").documentElement;
  const reduit = matchMedia("(prefers-reduced-motion: reduce)");
  const etat = { t: 0, lecture: !reduit.matches, vitesse: 1, yaw: 32, last: 0, raf: 0 };
  const collis = new Map(BIBLIOTHEQUE.map((a) => [a.id, collisions(a)]));
  const params = new URLSearchParams(location.search);

  // --- Banc d'essai : deux postes, A et B ---
  const postes = ["a", "b"].map((nom, i) => {
    const zone = banc.querySelector(`[data-poste="${nom}"]`);
    const s = scene(modele, `Lemegéton, poste ${nom.toUpperCase()}`);
    zone.querySelector("[data-poste-scene]").append(s.svg);
    const choix = zone.querySelector("select");
    for (const f of FAMILLES) {
      const groupe = el("optgroup", { label: f.label });
      for (const a of BIBLIOTHEQUE.filter((x) => x.famille === f.id)) groupe.append(el("option", { value: a.id }, a.label));
      choix.append(groupe);
    }
    const poste = { nom, zone, s, choix, a: animation(params.get(nom) ?? (i === 0 ? "bouton" : "salut")) };
    choix.value = poste.a.id;
    choix.addEventListener("change", () => choisir(poste, choix.value));
    return poste;
  });
  const curseur = banc.querySelector("[data-atelier-temps]");
  const temps = banc.querySelector("[data-atelier-chrono]");
  const reperes = banc.querySelector("[data-atelier-reperes]");
  const boutonLecture = banc.querySelector("[data-atelier-lecture]");
  const longueur = () => Math.max(...postes.map((p) => p.a.duree));

  function fiche(poste) {
    const a = poste.a;
    const info = poste.zone.querySelector("[data-poste-info]");
    const n = collis.get(a.id);
    info.innerHTML = "";
    const ligne = (terme, valeur) => { info.append(el("dt", {}, terme), el("dd", {}, valeur)); };
    ligne("Durée", secondes(a.duree) + (a.boucle ? " (en boucle)" : ""));
    ligne("Touche", a.touche ? `${a.touche} (pièce v2)` : "—");
    ligne("Clés", a.cles ? String(a.cles.length) : "mouvement calculé");
    ligne("Collisions bras/tête", a.mouvement ? "—" : n ? `${n} instants corrigés (1/50 s)` : "aucune");
    ligne("Source", a.source);
    poste.zone.querySelector("[data-poste-texte]").textContent = a.texte;
    const liste = poste.zone.querySelector("[data-poste-cles]");
    liste.innerHTML = "";
    for (const cle of a.cles ?? []) {
      const li = el("li");
      const b = el("button", { type: "button", title: "Aller à cette clé" }, secondes(cle.t));
      b.addEventListener("click", () => { etat.lecture = false; aller(cle.t); });
      li.append(b, el("span", {}, decrireCle(cle)));
      liste.append(li);
    }
    liste.hidden = !a.cles;
  }
  function dessinerReperes() {
    reperes.innerHTML = "";
    const L = longueur();
    postes.forEach((poste) => {
      for (const cle of poste.a.cles ?? []) {
        const r = el("span", { class: `anim-repere anim-repere--${poste.nom}`, title: `${poste.nom.toUpperCase()} · ${secondes(cle.t)}` });
        r.style.left = `${(cle.t / L) * 100}%`;
        reperes.append(r);
      }
    });
  }
  function choisir(poste, id) {
    poste.a = animation(id);
    poste.choix.value = poste.a.id;
    fiche(poste);
    dessinerReperes();
    const url = new URL(location.href);
    url.searchParams.set(poste.nom, poste.a.id);
    history.replaceState(null, "", url);
    aller(0);
  }
  function aller(t) {
    etat.t = Math.max(0, Math.min(longueur(), t));
    majBanc(performance.now());
  }
  function majBanc(now) {
    for (const poste of postes) {
      // Une animation plus courte que l'autre attend au repos ; les mouvements bouclent.
      const t = poste.a.boucle ? etat.t % poste.a.duree : Math.min(etat.t, poste.a.duree);
      peindre(poste.s, poste.a, t, etat.yaw, now / 1000);
    }
    curseur.max = String(Math.round(longueur() * 1000));
    const affiche = Math.min(etat.t, longueur());
    curseur.value = String(Math.round(affiche * 1000));
    temps.textContent = `${secondes(affiche)} / ${secondes(longueur())}`;
    boutonLecture.textContent = etat.lecture ? "Pause" : "Lecture";
    boutonLecture.setAttribute("aria-pressed", String(etat.lecture));
  }
  boutonLecture.addEventListener("click", () => {
    if (!etat.lecture && etat.t >= longueur()) etat.t = 0;
    etat.lecture = !etat.lecture;
    etat.last = 0;
    majBanc(performance.now());
    reveiller();
  });
  curseur.addEventListener("input", () => { etat.lecture = false; aller(Number(curseur.value) / 1000); });
  const vitesses = banc.querySelector("[data-atelier-vitesses]");
  for (const v of VITESSES) {
    const b = el("button", { type: "button", class: "robot-chip", "aria-pressed": String(v === etat.vitesse) }, `×${String(v).replace(".", ",")}`);
    b.addEventListener("click", () => { etat.vitesse = v; vitesses.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); });
    vitesses.append(b);
  }
  const vues = banc.querySelector("[data-atelier-vues]");
  for (const v of VUES) {
    const b = el("button", { type: "button", class: "robot-chip", "aria-pressed": String(v.yaw === etat.yaw) }, v.label);
    b.addEventListener("click", () => { etat.yaw = v.yaw; vues.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); majBanc(performance.now()); });
    vues.append(b);
  }
  banc.querySelector("[data-atelier-echanger]")?.addEventListener("click", () => {
    const [a, b] = [postes[0].a.id, postes[1].a.id];
    choisir(postes[0], b);
    choisir(postes[1], a);
  });
  postes.forEach(fiche);
  dessinerReperes();

  // --- Bibliothèque : une vignette par animation, rangées par famille ---
  const vignettes = [];
  for (const f of FAMILLES) {
    const section = el("section", { class: "anim-famille", "aria-labelledby": `famille-${f.id}` });
    section.append(el("h3", { id: `famille-${f.id}` }, f.label), el("p", {}, f.texte));
    const grille = el("div", { class: "anim-grille" });
    for (const a of BIBLIOTHEQUE.filter((x) => x.famille === f.id)) {
      const carte = el("article", { class: "anim-carte", "data-animation": a.id });
      const s = scene(modele, `Lemegéton : ${a.label}`);
      const cadre = el("div", { class: "anim-carte__scene" });
      cadre.append(s.svg);
      const n = collis.get(a.id);
      const meta = [secondes(a.duree), a.touche ? `touche ${a.touche}` : "", a.mouvement ? "mouvement" : `${a.cles.length} clés`, n ? `${n} corrigés` : ""].filter(Boolean).join(" · ");
      const actions = el("div", { class: "anim-carte__actions" });
      for (const p of postes) {
        const b = el("button", { type: "button", class: "robot-chip" }, `Voir en ${p.nom.toUpperCase()}`);
        b.addEventListener("click", () => { choisir(p, a.id); etat.lecture = true; etat.last = 0; reveiller(); banc.scrollIntoView({ behavior: reduit.matches ? "auto" : "smooth", block: "start" }); });
        actions.append(b);
      }
      carte.append(cadre, el("h4", {}, a.label), el("p", { class: "anim-carte__meta" }, meta), actions);
      grille.append(carte);
      vignettes.push({ a, s, visible: false, carte });
    }
    section.append(grille);
    biblio.append(section);
  }
  // Vignettes : seulement celles à l'écran, une image sur trois (assez pour voir le geste).
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entrees) => {
      for (const e of entrees) { const v = vignettes.find((x) => x.carte === e.target); if (v) v.visible = e.isIntersecting; }
      reveiller();
    });
    vignettes.forEach((v) => obs.observe(v.carte));
  } else vignettes.forEach((v) => { v.visible = true; });
  // Mouvement réduit : chaque vignette montre son geste à mi-course, immobile.
  const figer = () => vignettes.forEach((v) => peindre(v.s, v.a, v.a.duree * .45, 32, 0));
  figer();

  let image = 0;
  function boucle(now) {
    etat.raf = 0;
    const dt = etat.last ? Math.min(.1, (now - etat.last) / 1000) : 0;
    etat.last = now;
    if (etat.lecture) {
      etat.t += dt * etat.vitesse;
      if (etat.t > longueur() + .6) etat.t = 0; // une courte pause au repos, puis on recommence
    }
    majBanc(now);
    image += 1;
    if (!reduit.matches && image % 3 === 0) {
      for (const v of vignettes) if (v.visible) peindre(v.s, v.a, (now / 1000) % (v.a.duree + .6), 32, now / 1000);
    }
    if (etat.lecture || !reduit.matches) etat.raf = requestAnimationFrame(boucle);
  }
  function reveiller() { if (!etat.raf) { etat.last = 0; etat.raf = requestAnimationFrame(boucle); } }
  reduit.addEventListener?.("change", () => { if (reduit.matches) figer(); reveiller(); });
  majBanc(performance.now());
  reveiller();
  return { postes, etat, choisir, aller };
}

if (typeof document !== "undefined" && document.querySelector("[data-atelier-banc]")) demarrer();
