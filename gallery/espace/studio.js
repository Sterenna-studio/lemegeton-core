// Le studio de Lemegéton (gallery/espace/studio/) : Lemegéton en gros plan, sans la pièce, pour
// montrer simplement ce qu'il sait faire. On le fait tourner (glisser, flèches, boutons de vue),
// et un panneau à onglets joue ses effets : humeurs, gestes (catalogues/emotes.js), types d'écran
// (catalogues/ecrans.js), modes du clavier du torse (catalogues/claviers.js), antenne
// (catalogues/antennes.js), lumière, saut.
// Mêmes modules que la pièce v2 (piece.js), qui reste l'atelier complet ; ici rien n'est
// enregistré : chaque visite repart de l'écran cathodique, lumière allumée.
// Chargé par robot.js (data-robot-volume) sur la figure qui porte lemegeton-v3.svg ; robot.js
// garde les yeux qui suivent le pointeur, le clic qui change d'humeur, le true screen et la bouche.

import * as robot from "../robots/v3bis.js?v=e3e25d8aea";
import { LIVRE_18, etatLecture, piecesLivre } from "./livre-volume.js?v=a4f9f5fe4e";
import { groupDepth } from "../moteur/rendu.js?v=fb14ff9fd7";
import { transform } from "../moteur/geometrie.js?v=d755555dd4";
import { EMOTES, LECTURE } from "../catalogues/emotes.js?v=09103b2be0";
import { PIEDS, piedsDe } from "../catalogues/pieds.js?v=70b074007e";
import { effets as effetsEmote, pose as poseEmote, repos as reposEmote } from "./emotes.js?v=7f59ede212";
import { ECRANS, ECRAN_DEFAUT } from "../catalogues/ecrans.js?v=1415bc02b3";
import { extras as ecranExtras, lumiereDe, style as ecranStyle } from "./ecrans.js?v=14644976df";
import { ANTENNES, ANTENNE_DEFAUT } from "../catalogues/antennes.js?v=5e8015ea94";
import { lumiereAntenne, modeAntenne, reglagesAntenne } from "./antenne-reglages.js?v=6dd3b10845";
import { CLAVIER_DEFAUT, FONCTION, MODES } from "../catalogues/claviers.js?v=92b4b21427";
import { lueur as lueurClavier, toucheDe, touches } from "./claviers.js?v=b171356f2c";

/** Cadre du studio : plus haut que celui de la v3, pour les effets au-dessus de la tête. */
export const VIEW = { width: 400, height: 560, cx: 200, cy: 505, scale: .84 };
export const VUES = [
  { id: "face", yaw: 0, label: "Face" },
  { id: "trois-quarts", yaw: 32, label: "Trois-quarts" },
  { id: "profil", yaw: 90, label: "Profil" },
  { id: "dos", yaw: 180, label: "Dos" },
];
const SAUT = { hauteur: 90, duree: .62 };
const SVG_NS = "http://www.w3.org/2000/svg";
const norm = (a) => ((a % 360) + 540) % 360 - 180;

/** Pastille d'un type d'écran : son fond et deux yeux de sa couleur. */
function pastilleEcran(e) {
  const fond = e.fond ?? "#0b2a30";
  const yeux = typeof e.yeux === "string" ? e.yeux : e.yeux?.joy ?? e.yeux?.defaut ?? "#00e5ff";
  return `<svg viewBox="0 0 40 30" aria-hidden="true"><rect width="40" height="30" rx="5" fill="${fond}" stroke="#5fae66" stroke-width="1.5"/><rect x="9" y="11" width="7" height="7" fill="${yeux}"/><rect x="24" y="11" width="7" height="7" fill="${yeux}"/></svg>`;
}
/** Pastille d'un mode du clavier : une rangée de touches à ses couleurs. */
function pastilleClavier(m) {
  const couleurs = {
    repos: ["#45433f"], lettres: ["#00e5ff"], rvb: ["#ff2a2a", "#ffe62a", "#2aff2a", "#2affff", "#4a7cff", "#ff2aff"],
    pixel: ["#69d400", "#45433f"], "pixel-couleur": ["#ff2aff", "#ffe62a", "#2affff"], simulation: ["#45433f", "#d8ff9a", "#45433f"],
  }[m.id] ?? ["#45433f"];
  return `<svg viewBox="0 0 40 30" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<rect x="${2 + (i % 3) * 13}" y="${4 + Math.floor(i / 3) * 12}" width="10" height="9" rx="2" fill="${couleurs[i % couleurs.length]}"/>`).join("")}</svg>`;
}
/** Pastille d'un mode de l'antenne : la tige et la boule, à ses couleurs. */
function pastilleAntenne(m, couleur) {
  const c = { eteinte: "none", arc: "url(#studio-arc)", humeur: "#00e5ff" }[m.id] ?? couleur;
  return `<svg viewBox="0 0 40 30" aria-hidden="true">${m.id === "arc" ? `<linearGradient id="studio-arc"><stop offset=".15" stop-color="#ff2a2a"/><stop offset=".4" stop-color="#ffe62a"/><stop offset=".6" stop-color="#2aff7a"/><stop offset=".85" stop-color="#4a7cff"/></linearGradient>` : ""}<rect x="19" y="17" width="2" height="13" fill="#a9adb0"/>${m.id === "souffle" ? `<circle cx="20" cy="11" r="10.5" fill="${c}" opacity=".3"/>` : ""}<circle cx="20" cy="11" r="7.5" fill="${c}" stroke="#dff3fb" stroke-opacity=".7"/><ellipse cx="17.4" cy="8" rx="2.2" ry="1.3" fill="#fff" opacity=".8"/></svg>`;
}

export async function attach({ svg, button, figure, reduced }) {
  svg.setAttribute("viewBox", `0 0 ${VIEW.width} ${VIEW.height}`);
  svg.classList.add("studio-svg");
  const couche = (nom, apres) => {
    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", nom);
    g.setAttribute("pointer-events", "none");
    apres.after(g);
    return g;
  };
  // Halo de l'écran dans la pénombre, derrière le robot ; effets des gestes par-dessus tout.
  const halo = document.createElementNS(SVG_NS, "g");
  halo.setAttribute("class", "studio-halo");
  halo.setAttribute("pointer-events", "none");
  svg.querySelector(".lmg3-under").before(halo);
  // Pénombre : le halo de l'antenne, par-dessus le robot assombri.
  const haloAntenne = couche("studio-antenne", svg.querySelector(".lmg3-over"));
  const effetsCouche = couche("studio-effets", svg.querySelector(".lmg3-over"));
  // Le livre en volume (geste « Lire ») : derrière le robot ou devant lui, selon la vue.
  const livreDerriere = document.createElementNS(SVG_NS, "g");
  livreDerriere.setAttribute("pointer-events", "none");
  svg.querySelector(".lmg3-under").before(livreDerriere);
  const livreDevant = couche("studio-livre", svg.querySelector(".lmg3-over"));
  // Types d'écran : une feuille de style et des éléments ajoutés à la vitre (comme la pièce v2).
  const styleEcrans = document.createElementNS(SVG_NS, "style");
  styleEcrans.textContent = `${ecranStyle(ECRANS)}.studio-svg .lmg3-under,.studio-svg .lmg3-over{transition:filter .5s}.lmg3-appui .lmg3-bouton{fill:#ffcfc9;transform-box:fill-box;transform-origin:center;transform:scale(.8)}.lmg3-appui .lmg3-led{fill:#fff;filter:url(#lmg3-glow)}`;
  svg.prepend(styleEcrans);
  svg.querySelector(".lmg3-screen > g")?.insertAdjacentHTML("beforeend", ecranExtras(ECRANS));

  const state = {
    yaw: 32, pitch: 10, cible: null, auto: false, glisse: null, bouge: 0,
    emote: null, geste: reposEmote(), saut: null, accroupi: 0, veutAccroupi: false, pieds: PIEDS[0].id, roues: 0, jets: 0, patins: 0, vol: 0, poussee: 0,
    ecran: ECRANS.find((e) => e.id === ECRAN_DEFAUT), clavier: MODES.find((m) => m.id === CLAVIER_DEFAUT), antenne: { ...ANTENNE_DEFAUT },
    lumiere: true, nuit: 0, last: 0, raf: 0, visible: true,
  };
  const frappes = { lettres: new Map(), fonction: new Map() };
  const mood = figure.querySelector("[data-robot-mood]");
  const repos = mood?.textContent ?? "";
  let parole = 0;
  const dire = (texte, tenir = 0) => {
    if (!mood) return;
    mood.textContent = texte;
    clearTimeout(parole);
    if (tenir) parole = setTimeout(() => { mood.textContent = repos; }, tenir);
  };
  const humeur = (emotion, duree = 0) => svg.dispatchEvent(new CustomEvent("lmg-humeur", { detail: { emotion, duree } }));

  // --- tuiles : un bouton par choix, marqué quand il est actif ---
  const tuile = (zone, { label, sous = "", pastille = "", data = {} }, onClick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "studio-tuile";
    b.setAttribute("aria-pressed", "false");
    for (const [k, v] of Object.entries(data)) b.dataset[k] = v;
    b.innerHTML = `${pastille ? `<span class="studio-tuile__pastille">${pastille}</span>` : ""}<span class="studio-tuile__label"></span>${sous ? `<span class="studio-tuile__sous"></span>` : ""}`;
    b.querySelector(".studio-tuile__label").textContent = label;
    if (sous) b.querySelector(".studio-tuile__sous").textContent = sous;
    b.addEventListener("click", onClick);
    zone?.append(b);
    return b;
  };
  const marquer = (liste, actif) => liste.forEach((b) => b.setAttribute("aria-pressed", String(actif(b))));
  const zone = (nom) => figure.querySelector(`[data-studio="${nom}"]`);

  // Humeurs : les visages du SVG (canon), avec la couleur de leurs yeux.
  const zoneHumeurs = zone("humeurs");
  const visages = [...svg.querySelectorAll(".lmg-face[data-emotion]")].filter((f) => f.dataset.emotion !== "blink");
  const tuilesHumeur = visages.map((face) => {
    const couleur = getComputedStyle(face.querySelector("path") ?? face).fill || "#00e5ff";
    return tuile(zoneHumeurs, { label: face.dataset.label, pastille: `<svg viewBox="0 0 40 30" aria-hidden="true"><rect x="8" y="10" width="8" height="8" fill="${couleur}"/><rect x="24" y="10" width="8" height="8" fill="${couleur}"/></svg>`, data: { emotion: face.dataset.emotion } }, () => {
      arreterEmote();
      humeur(face.dataset.emotion);
      marquer(tuilesHumeur, (b) => b === tuilesHumeur.find((x) => x.dataset.emotion === face.dataset.emotion));
      dire(`Humeur : ${face.dataset.label}`, 2500);
    });
  });

  // Gestes : les emotes du catalogue (touches 1 à 7).
  const zoneGestes = zone("gestes");
  const tuilesGeste = [...EMOTES, LECTURE].map((e) => tuile(zoneGestes, { label: e.label, sous: e.touche ? `touche ${e.touche}` : e === LECTURE ? "le livre « +18 »" : "", data: { emote: e.id } }, () => jouerEmote(e)));
  function jouerEmote(e) {
    state.emote = { e, t0: performance.now() };
    humeur(e.visage, e.duree * 1000);
    marquer(tuilesHumeur, () => false);
    marquer(tuilesGeste, (b) => b.dataset.emote === e.id);
    dire(e.texte);
    reveiller();
  }
  function arreterEmote() {
    if (!state.emote) return;
    state.emote = null;
    marquer(tuilesGeste, () => false);
    dire(repos);
  }

  // Écrans : les types du catalogue.
  const zoneEcrans = zone("ecrans");
  const tuilesEcran = ECRANS.map((e) => tuile(zoneEcrans, { label: e.label, pastille: pastilleEcran(e), data: { ecran: e.id } }, () => choisirEcran(e)));
  function choisirEcran(e) {
    state.ecran = e;
    if (e.id === ECRAN_DEFAUT) delete svg.dataset.ecran; else svg.dataset.ecran = e.id;
    marquer(tuilesEcran, (b) => b.dataset.ecran === e.id);
    dire(e.texte, 3500);
    reveiller();
  }

  // Clavier du torse : ses modes.
  const zoneClavier = zone("clavier");
  const tuilesClavier = MODES.map((m) => tuile(zoneClavier, { label: m.label, pastille: pastilleClavier(m), data: { clavier: m.id } }, () => {
    state.clavier = m;
    marquer(tuilesClavier, (b) => b.dataset.clavier === m.id);
    dire(m.texte, 3500);
    reveiller();
  }));
  // Antenne : ses modes, sa couleur, sa luminosité.
  const zoneAntenne = zone("antenne");
  const tuilesAntenne = ANTENNES.map((m) => tuile(zoneAntenne, { label: m.label, pastille: pastilleAntenne(m, state.antenne.couleur), data: { antenne: m.id } }, () => {
    changerAntenne({ ...state.antenne, mode: m.id });
    dire(m.texte, 3500);
  }));
  function changerAntenne(a) {
    if (a.couleur !== state.antenne.couleur) tuilesAntenne.forEach((b, i) => { b.querySelector(".studio-tuile__pastille").innerHTML = pastilleAntenne(ANTENNES[i], a.couleur); });
    state.antenne = a;
    marquer(tuilesAntenne, (b) => b.dataset.antenne === modeAntenne(a.mode).id);
    reveiller();
  }
  const zoneReglages = zone("antenne-reglages");
  if (zoneReglages) reglagesAntenne(zoneReglages, () => state.antenne, changerAntenne);
  // Avec le mouvement réduit, on redessine quand l'humeur change la couleur de l'antenne.
  new MutationObserver(() => { if (state.antenne.mode === "humeur") reveiller(); }).observe(svg, { attributeFilter: ["data-emotion"] });
  // « Votre clavier » : les touches tapées sur la page enfoncent celles du torse (rien n'est gardé).
  document.addEventListener("keydown", (event) => {
    if (state.clavier.type !== "simulation" || event.key === " " || ["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "Tab"].includes(event.key)) return;
    const t = performance.now() / 1000;
    const fonction = FONCTION[event.key];
    if (fonction) frappes.fonction.set(fonction.touche, t);
    else frappes.lettres.set(toucheDe(event.key, MODES.find((m) => m.type === "lettres").texte_touches), t);
    reveiller();
  });

  // Ambiance : lumière ou pénombre (seuls l'écran, le clavier et l'antenne éclairent), saut, accroupi.
  const zoneAmbiance = zone("ambiance");
  const tuilesLumiere = [
    tuile(zoneAmbiance, { label: "Lumière", sous: "le studio éclairé", data: { lumiere: "on" } }, () => lumiere(true)),
    tuile(zoneAmbiance, { label: "Pénombre", sous: "ses lumières éclairent", data: { lumiere: "off" } }, () => lumiere(false)),
  ];
  function lumiere(on) {
    state.lumiere = on;
    figure.toggleAttribute("data-nuit", !on);
    marquer(tuilesLumiere, (b) => b.dataset.lumiere === (on ? "on" : "off"));
    dire(on ? "Lumière." : "Pénombre : l’écran, le clavier et l’antenne éclairent Lemegéton.", 3000);
    reveiller();
  }
  const actions = figure.querySelector("[data-studio=\"actions\"]");
  const boutonSaut = tuile(actions, { label: "Sauter", sous: "Espace" }, () => sauter());
  boutonSaut.removeAttribute("aria-pressed");
  const boutonAccroupi = tuile(actions, { label: "S’accroupir", sous: "C" }, () => accroupir());
  function sauter() {
    if (state.saut) return;
    state.saut = performance.now();
    reveiller();
  }
  // Pieds (catalogues/pieds.js) : une tuile par modèle, un second appui rend ses jambes ; P : le suivant.
  const tuilesPieds = PIEDS.slice(1).map((p) => {
    const b = tuile(actions, { label: p.label, sous: "P" }, () => chausser(p.id));
    b.dataset.pieds = p.id;
    b.setAttribute("aria-pressed", "false");
    return b;
  });
  function chausser(id) {
    state.pieds = id === state.pieds ? PIEDS[0].id : id;
    marquer(tuilesPieds, (b) => b.dataset.pieds === state.pieds);
    reveiller();
  }
  function accroupir(v = !state.veutAccroupi) {
    state.veutAccroupi = v;
    boutonAccroupi.setAttribute("aria-pressed", String(v));
    reveiller();
  }

  // Vues : boutons, glisser sur le robot (horizontal : tourner, vertical : incliner), flèches.
  const zoneVues = figure.querySelector("[data-studio=\"vues\"]");
  const tuilesVue = VUES.map((v) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "robot-chip";
    b.dataset.yaw = String(v.yaw);
    b.textContent = v.label;
    b.addEventListener("click", () => { state.cible = state.yaw + norm(v.yaw - state.yaw); reveiller(); });
    zoneVues?.append(b);
    return b;
  });
  const boutonAuto = document.createElement("button");
  boutonAuto.type = "button";
  boutonAuto.className = "robot-chip";
  boutonAuto.textContent = "Tourner seul";
  boutonAuto.setAttribute("aria-pressed", "false");
  boutonAuto.addEventListener("click", () => {
    state.auto = !state.auto;
    boutonAuto.setAttribute("aria-pressed", String(state.auto));
    reveiller();
  });
  zoneVues?.append(boutonAuto);
  button.setAttribute("aria-label", "Lemegéton : un clic change son humeur ; glisser ou flèches pour le tourner");
  button.style.touchAction = "pan-y";
  button.addEventListener("pointerdown", (event) => {
    state.glisse = { x: event.clientX, y: event.clientY };
    state.bouge = 0;
    button.setPointerCapture?.(event.pointerId);
  });
  button.addEventListener("pointermove", (event) => {
    if (!state.glisse) return;
    const dx = event.clientX - state.glisse.x, dy = event.clientY - state.glisse.y;
    state.glisse = { x: event.clientX, y: event.clientY };
    state.bouge += Math.abs(dx) + Math.abs(dy);
    state.yaw -= dx * .6;
    state.pitch = Math.max(2, Math.min(34, state.pitch + dy * .25));
    state.cible = null;
    reveiller();
  });
  const lacher = () => { state.glisse = null; };
  button.addEventListener("pointerup", lacher);
  button.addEventListener("pointercancel", lacher);
  // Un glisser n'est pas un clic : il ne change pas l'humeur.
  button.addEventListener("click", (event) => {
    if (state.bouge > 8) { event.stopImmediatePropagation(); event.preventDefault(); }
    state.bouge = 0;
  }, true);
  button.addEventListener("keydown", (event) => {
    const pas = { ArrowLeft: 30, ArrowRight: -30 }[event.key];
    if (pas) { state.cible = (state.cible ?? state.yaw) + pas; event.preventDefault(); reveiller(); }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      state.pitch = Math.max(2, Math.min(34, state.pitch + (event.key === "ArrowUp" ? 6 : -6)));
      event.preventDefault();
      reveiller();
    }
  });
  // Raccourcis du studio, quand on n'écrit pas ailleurs et hors « Votre clavier » : 1 à 7, Espace, C.
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.("input, textarea, [contenteditable]")) return;
    // Seulement depuis le robot ou la page : sur un bouton, Espace doit l'activer.
    if (document.activeElement !== button && document.activeElement !== document.body) return;
    const emote = EMOTES.find((e) => e.touche === event.key);
    if (emote) { jouerEmote(emote); event.preventDefault(); return; }
    if (state.clavier.type === "simulation") return;
    if (event.key === " ") { sauter(); event.preventDefault(); }
    if (event.key === "c" || event.key === "C") accroupir();
    if (event.key === "p" || event.key === "P") chausser(PIEDS[(PIEDS.indexOf(piedsDe(state.pieds)) + 1) % PIEDS.length].id);
  });

  // --- onglets du panneau ---
  const onglets = [...figure.querySelectorAll("[role=tab][data-onglet]")];
  const montrer = (onglet) => {
    for (const o of onglets) {
      const actif = o === onglet;
      o.setAttribute("aria-selected", String(actif));
      o.tabIndex = actif ? 0 : -1;
      const panneau = figure.querySelector(`#${o.getAttribute("aria-controls")}`);
      if (panneau) panneau.hidden = !actif;
    }
  };
  onglets.forEach((o, i) => {
    o.addEventListener("click", () => montrer(o));
    o.addEventListener("keydown", (event) => {
      const pas = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!pas) return;
      const suivant = onglets[(i + pas + onglets.length) % onglets.length];
      montrer(suivant);
      suivant.focus();
      event.preventDefault();
    });
  });
  if (onglets.length) montrer(onglets[0]);
  figure.querySelector("[data-studio-panneau]")?.removeAttribute("hidden");
  marquer(tuilesEcran, (b) => b.dataset.ecran === state.ecran.id);
  marquer(tuilesClavier, (b) => b.dataset.clavier === state.clavier.id);
  marquer(tuilesAntenne, (b) => b.dataset.antenne === state.antenne.mode);
  marquer(tuilesLumiere, (b) => b.dataset.lumiere === "on");

  // --- image ---
  function peindre(now) {
    const t = now / 1000;
    const dt = Math.min(.1, (now - (state.last || now)) / 1000);
    state.last = now;
    const doux = reduced.matches ? 1 : Math.min(1, dt * 14);
    if (state.cible !== null) {
      const ecart = state.cible - state.yaw;
      state.yaw += Math.abs(ecart) < .5 || reduced.matches ? ecart : ecart * Math.min(1, dt * 6);
      if (Math.abs(state.cible - state.yaw) < .5) state.cible = null;
    } else if (state.auto && !state.glisse && !reduced.matches) state.yaw += dt * 18;
    // Geste : la pose du moment, adoucie pour revenir au repos.
    let voulu = reposEmote();
    if (state.emote) {
      const te = (now - state.emote.t0) / 1000;
      if (te >= state.emote.e.duree) arreterEmote(); else voulu = poseEmote(state.emote.e, te);
    }
    const appui = state.emote?.e.appui;
    const tAppui = state.emote ? (now - state.emote.t0) / 1000 : 0;
    svg.classList.toggle("lmg3-appui", Boolean(appui && tAppui >= appui[0] && tAppui < appui[1]));
    const g = state.geste;
    g.armPoses.forEach((bras, i) => { for (const k of ["pitch", "roll", "stretch", "coude"]) bras[k] = (bras[k] ?? 0) + ((voulu.armPoses[i][k] ?? 0) - (bras[k] ?? 0)) * doux; });
    for (const k of ["headYaw", "headPitch", "crouch", "jump"]) g[k] += (voulu[k] - g[k]) * doux;
    const geste = g.armPoses.some((b) => Math.abs(b.pitch) + Math.abs(b.roll) + Math.abs(b.stretch) + Math.abs(b.coude) > .01)
      || Math.abs(g.headYaw) + Math.abs(g.headPitch) + g.crouch + g.jump > .01;
    const pasRoues = reduced.matches ? 1 : dt / .6;
    state.roues += Math.max(-pasRoues, Math.min(pasRoues, (piedsDe(state.pieds).roues && !state.jets && !state.patins ? 1 : 0) - state.roues));
    state.patins += Math.max(-pasRoues, Math.min(pasRoues, (piedsDe(state.pieds).patins && !state.roues && !state.jets ? 1 : 0) - state.patins));
    // Rétroréacteurs : les tuyères sortent, il décolle ; il se pose avant de les rentrer.
    const volant = piedsDe(state.pieds).vol;
    if (volant || state.vol === 0) state.jets += Math.max(-pasRoues, Math.min(pasRoues, (volant && !state.roues && !state.patins ? 1 : 0) - state.jets));
    const altitude = volant && state.jets >= 1 ? volant.hauteur : 0;
    state.vol += (altitude - state.vol) * (reduced.matches ? 1 : Math.min(1, dt * 3));
    if (!altitude && state.vol < .5) state.vol = 0;
    state.poussee += ((altitude ? .6 + .3 * (1 - state.vol / altitude) + (state.saut ? .2 : 0) : state.vol > 0 ? .35 : 0) - state.poussee) * (reduced.matches ? 1 : Math.min(1, dt * 10));
    if (state.poussee < .01) state.poussee = 0;
    state.accroupi += ((state.veutAccroupi ? 1 : 0) - state.accroupi) * doux;
    let saut = 0;
    if (state.saut) {
      const k = (now - state.saut) / 1000 / SAUT.duree;
      if (k >= 1) state.saut = null; else saut = 4 * SAUT.hauteur * k * (1 - k);
    }
    const tAnim = reduced.matches && state.clavier.type !== "simulation" ? 0 : t;
    const keys = touches(state.clavier, tAnim, frappes);
    const crouch = Math.min(1, state.accroupi + (geste ? g.crouch : 0));
    const jump = saut + (geste ? g.jump : 0) + state.vol + (reduced.matches ? 0 : Math.sin(t * 2.3) * .08 * state.vol);
    const abaisse = robot.descente(crouch, state.roues, state.jets, state.patins);
    const image = robot.render({
      yaw: state.yaw, pitch: state.pitch, view: VIEW, t, still: reduced.matches,
      motion: {
        crouch, roues: state.roues, patins: state.patins, jets: state.jets, poussee: state.poussee, jump, air: Math.min(1, saut / 40),
        headYaw: geste ? g.headYaw : 0, headPitch: geste ? g.headPitch : 0,
        armPoses: geste ? g.armPoses : null, keys,
        antenne: lumiereAntenne(state.antenne, reduced.matches ? 0 : t, svg.dataset.emotion),
      },
    });
    svg.querySelector(".lmg3-under").innerHTML = image.under;
    svg.querySelector(".lmg3-over").innerHTML = image.over;
    const ecran = svg.querySelector(".lmg3-screen");
    if (image.screen) { ecran.setAttribute("transform", image.screen); ecran.removeAttribute("display"); } else ecran.setAttribute("display", "none");
    for (const b of tuilesVue) b.setAttribute("aria-pressed", String(Math.abs(norm(state.yaw - Number(b.dataset.yaw))) < 12));

    // Pénombre : le robot s'assombrit, l'écran garde son éclat, un halo de sa couleur derrière lui.
    state.nuit += ((state.lumiere ? 0 : 1) - state.nuit) * (reduced.matches ? 1 : Math.min(1, dt * 3));
    if (Math.abs(state.nuit - (state.lumiere ? 0 : 1)) < .005) state.nuit = state.lumiere ? 0 : 1;
    const sombre = state.nuit > 0 ? `brightness(${(1 - .62 * state.nuit).toFixed(3)})` : "";
    for (const c of [svg.querySelector(".lmg3-under"), svg.querySelector(".lmg3-over")]) c.style.filter = sombre;
    haloAntenne.innerHTML = state.nuit > 0 ? `<g opacity="${state.nuit.toFixed(3)}">${image.halo}</g>` : "";
    if (state.nuit > 0) {
      const cam = robot.camera(state.yaw, Math.max(2, state.pitch), VIEW);
      const face = Math.max(0, Math.cos(state.yaw * Math.PI / 180));
      const lum = lumiereDe(state.ecran);
      const [ex, ey] = cam.proj([0, 300 + jump - abaisse, 40]);
      const [kx, ky] = cam.proj([0, 150 + jump - abaisse, 50]);
      const clav = lueurClavier(state.clavier, tAnim);
      const o = (x) => (x * state.nuit).toFixed(3);
      halo.innerHTML = `<defs><radialGradient id="studio-halo-ecran"><stop offset="0" stop-color="${lum.couleur}" stop-opacity=".55"/><stop offset="1" stop-color="${lum.couleur}" stop-opacity="0"/></radialGradient>${clav ? `<radialGradient id="studio-halo-clavier"><stop offset="0" stop-color="${clav}" stop-opacity=".45"/><stop offset="1" stop-color="${clav}" stop-opacity="0"/></radialGradient>` : ""}</defs>`
        + `<ellipse cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" rx="${(150 * lum.portee).toFixed(0)}" ry="${(130 * lum.portee).toFixed(0)}" fill="url(#studio-halo-ecran)" opacity="${o(lum.force * (.35 + .65 * face))}"/>`
        + (clav ? `<ellipse cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" rx="110" ry="80" fill="url(#studio-halo-clavier)" opacity="${o(face)}"/>` : "");
    } else if (halo.firstChild) halo.replaceChildren();

    // Livre : pendant « Lire », il l'ouvre et le feuillette entre ses mains.
    let livre = "", devant = false;
    if (state.emote?.e.id === LECTURE.id) {
      const te = (now - state.emote.t0) / 1000;
      const montre = Math.min(1, te / .5, (LECTURE.duree - te) / .4);
      if (montre > 0) {
        const cam = robot.camera(state.yaw, state.pitch, VIEW);
        const haut = jump - abaisse;
        const parts = piecesLivre(etatLecture(te, LECTURE.duree), LIVRE_18, robot.K)
          .map((part) => transform(part, (p) => [p[0] * montre, p[1] * montre + 190 + haut, p[2] * montre + 122]));
        // Du plus loin au plus proche : la couverture passe devant le bloc de pages, ou l'inverse.
        livre = parts.map((part) => [groupDepth([part], cam), part]).sort((a, b) => a[0] - b[0]).map(([, part]) => robot.drawPart(part, cam)).join("");
        devant = groupDepth(parts, cam) >= cam.rot([0, 250 + haut, 0])[2];
      }
    }
    livreDevant.innerHTML = devant ? livre : "";
    livreDerriere.innerHTML = devant ? "" : livre;

    // Effets du geste (cœurs, notes…) au-dessus de la tête.
    if (state.emote) {
      const cam = robot.camera(state.yaw, Math.max(2, state.pitch), VIEW);
      const sommet = cam.proj([0, 430 + jump - abaisse, 0]);
      effetsCouche.innerHTML = effetsEmote(state.emote.e, (now - state.emote.t0) / 1000, sommet, 4.2);
    } else if (effetsCouche.firstChild) effetsCouche.replaceChildren();

    const frappeRecente = [...frappes.lettres.values(), ...frappes.fonction.values()].some((instant) => t - instant < .5);
    const occupe = state.cible !== null || state.glisse || state.auto || state.emote || state.saut || geste
      || state.roues !== (piedsDe(state.pieds).roues ? 1 : 0) || state.patins !== (piedsDe(state.pieds).patins ? 1 : 0) || state.jets !== (volant ? 1 : 0) || state.vol !== altitude || state.poussee || Math.abs(state.accroupi - (state.veutAccroupi ? 1 : 0)) > .005 || (state.nuit > 0 && state.nuit < 1) || frappeRecente
      || ["rvb", "pixel"].includes(state.clavier.type);
    // Sans mouvement réduit, il respire toujours ; avec, on ne redessine que si quelque chose change.
    return !reduced.matches || occupe;
  }
  function boucle(now) {
    state.raf = 0;
    if (!svg.isConnected) return;
    if (peindre(now) && state.visible) state.raf = requestAnimationFrame(boucle);
  }
  function reveiller() {
    if (!state.raf) state.raf = requestAnimationFrame(boucle);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { state.visible = entry.isIntersecting; if (state.visible) reveiller(); }).observe(svg);
  }
  reduced.addEventListener?.("change", reveiller);
  reveiller();
  return { jouerEmote, choisirEcran, lumiere };
}
