// Accueil : assembler ou faire exploser un Lemegéton en SVG (v1, v2 et v3).
import { DUREE_ASSEMBLAGE, DUREE_ECLAT, alphaEclat, animer, ecart, eclat, sortie } from "./mouvement.js?v=09e1b192e9";

/** Milieu d'un élément, transformation comprise, dans le repère de son parent. */
function milieu(el) {
  try {
    const b = el.getBBox(), m = el.parentNode.getCTM().inverse().multiply(el.getCTM());
    const p = new DOMPoint(b.x + b.width / 2, b.y + b.height / 2).matrixTransform(m);
    return { x: p.x, y: p.y, l: b.width, h: b.height };
  } catch { return { x: 200, y: 250, l: 0, h: 0 }; }
}
/** Origine des transformations de l'élément, dans le repère de son parent. */
function origine(el) {
  const s = getComputedStyle(el), [x = 0, y = 0] = s.transformOrigin.split(" ").map(parseFloat);
  if (s.transformBox !== "fill-box") return { x, y };
  const b = el.getBBox();
  return { x: x + b.x, y: y + b.y };
}
/** Décale un élément de (x, y) et le tourne de r degrés autour du pivot, par-dessus son attribut transform. */
function placer({ el, o }, pivot, x, y, r, alpha) {
  const a = r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), px = pivot.x - o.x, py = pivot.y - o.y;
  el.style.translate = `${x + px - (c * px - s * py)}px ${y + py - (s * px + c * py)}px`;
  el.style.rotate = `${r}deg`;
  el.style.opacity = String(alpha);
}
const reposer = (el) => { el.style.translate = el.style.rotate = el.style.opacity = ""; };

const racine = (svg) => svg.querySelector(".lmg2-view-face") ?? svg.querySelector(".lmg-bot") ?? svg.querySelector(".lmg3-bot");

/** Les sept parties du robot : { nom: [éléments] }. */
export function parties(svg) {
  const p = { "jambe-gauche": [], "jambe-droite": [], corps: [], "bras-gauche": [], "bras-droit": [], tete: [], antenne: [] };
  const cote = (el, nom) => p[`${nom}-${milieu(el).x < 200 ? "gauche" : "droite"}`].push(el);
  const v3 = svg.querySelector(".lmg3-under");
  if (v3) {
    // v3 : ses faces sont à plat, toujours dans le même ordre pour la pose de départ.
    const faces = [...v3.children].slice(1);
    p["jambe-gauche"] = faces.slice(0, 32); p["jambe-droite"] = faces.slice(32, 64);
    p["bras-gauche"] = faces.slice(64, 120); p.corps = faces.slice(120, 134);
    p["bras-droit"] = faces.slice(134, 190); p.tete = [...faces.slice(190), svg.querySelector(".lmg3-screen")];
    p.antenne = [...svg.querySelector(".lmg3-over").children];
    return p;
  }
  for (const el of racine(svg).children) {
    if (el.matches("style, defs, title")) continue;
    if (el.matches(".lmg-head, .lmg2-head")) {
      for (const e of el.children) p[e.matches(".lmg-antenna, .lmg2-antenna") ? "antenne" : "tete"].push(e);
    } else if (el.matches(".lmg-legs")) for (const e of el.children) cote(e, "jambe");
    else if (el.matches(".lmg-body")) p.corps.push(el);
    else {
      const { x, y } = milieu(el);
      if (x < 125) p["bras-gauche"].push(el); else if (x > 275) p["bras-droit"].push(el);
      else if (y > 398) cote(el, "jambe"); else p.corps.push(el);
    }
  }
  return p;
}

const ombre = (svg) => svg.querySelector(".lmg-shadow, .lmg2-shadow, .lmg3-shadow");

export async function assembler(svg) {
  const liste = Object.entries(parties(svg)).filter(([, els]) => els.length).map(([nom, els]) => {
    const m = els.map(milieu), min = (f) => Math.min(...m.map(f)), max = (f) => Math.max(...m.map(f));
    return { nom, els: els.map((el) => ({ el, o: origine(el) })), pivot: { x: (min((b) => b.x) + max((b) => b.x)) / 2, y: (min((b) => b.y) + max((b) => b.y)) / 2 } };
  });
  const sol = ombre(svg);
  await animer(DUREE_ASSEMBLAGE, (ms) => {
    for (const { nom, els, pivot } of liste) {
      const e = ecart(nom, ms);
      for (const el of els) placer(el, pivot, e.x, e.y, e.r, e.alpha);
    }
    if (sol) sol.style.opacity = String(Math.min(1, ms / 700));
  });
  for (const { els } of liste) for (const { el } of els) reposer(el);
  if (sol) sol.style.opacity = "";
}

/** Tous les petits éléments partent chacun de leur côté. */
export function exploser(svg) {
  const elements = [];
  for (const el of racine(svg).children) {
    if (el.matches(".lmg-head, .lmg2-head, .lmg-body, .lmg-legs, .lmg3-under, .lmg3-over")) elements.push(...el.children); else elements.push(el);
  }
  const vue = svg.viewBox.baseVal;
  const liste = elements.filter((el) => !el.matches("style, defs, title")).map((el, i) => {
    const m = milieu(el);
    return { el: { el, o: origine(el) }, m, b: eclat(m.x, m.y, vue.width / 2, vue.height * .55), retard: Math.min(i * 6, 420) };
  });
  const sol = ombre(svg);
  return animer(DUREE_ECLAT + 420, (ms) => {
    for (const { el, m, b, retard } of liste) {
      const k = sortie(ms - retard);
      placer(el, m, b.x * k, b.y * k, b.r * k, alphaEclat(k));
    }
    if (sol) sol.style.opacity = String(Math.max(0, 1 - ms / 500));
  });
}
