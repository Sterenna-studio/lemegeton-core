// Accueil, FIG. 01 : Lemegéton passe par toutes ses versions, de l'illustration (v0) au vrai robot.
// Chaque version s'assemble partie par partie, reste un moment, explose, et laisse la place à la suivante.
// On choisit une version par ses boutons (la boucle s'arrête alors) ; elle attend aussi quand on
// manipule le robot, quand la figure n'est pas visible, et ne joue pas avec le mouvement réduit.
import { assembler, exploser } from "./dessin.js?v=4afe186123";
import { creerIllustration } from "./illustration.js?v=25f6bab315";

// Anciennes adresses : la galerie et la rotation étaient sur l’accueil.
if (["#galerie", "#rotation"].includes(location.hash)) location.replace(`./carnet/${location.hash}`);

const figure = document.querySelector("[data-accueil]");
const legende = figure.querySelector("[data-robot-mood]");
const barre = figure.querySelector("[data-etapes]");
const lecture = figure.querySelector("[data-lecture]");
const reduit = matchMedia("(prefers-reduced-motion: reduce)");
const adresse = (id) => new URL(figure.getAttribute(`data-${id}`), document.baseURI).href;

// La v3 garde un écouteur sur ce réglage : la boucle la recrée à chaque tour, on ne lui en donne que la valeur.
const reglage = { get matches() { return reduit.matches; } };
let illustration = null, volume = null;

const dessin = (id, label, texte, duree, module) => ({
  id, label, texte, duree,
  preparer: () => fetch(adresse(id)),
  async entrer(remplace, anime) {
    const r = await window.LemegetonRobot.mount(figure, { src: adresse(id), replace: remplace, text: texte, volume: module && adresse(module), reduced: reglage, arrivee: anime ? assembler : null });
    if (!r) throw new Error(`${id} : dessin indisponible`);
    await r.pret;
    return {
      noeud: r.button,
      async partir() {
        // On fait exploser une copie : la v3 redessine ses calques à chaque image tant qu'elle est en page.
        const copie = r.svg.cloneNode(true); r.svg.replaceWith(copie);
        await exploser(copie);
      },
      fin: () => r.detruire(),
    };
  },
});

function bouton(toile, label) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "hero-robot robot-live"; b.setAttribute("aria-label", label); b.append(toile);
  return b;
}
async function ouvrirVolume() {
  volume ??= (async () => {
    const [{ creerVolume }, svgV3] = await Promise.all([import("./volume.js?v=32a033a513"), fetch(adresse("v3")).then((r) => r.text())]);
    return creerVolume({ svgV3, calme: () => reduit.matches });
  })();
  return volume;
}
const modele = (id, label, texte, duree, cle) => ({
  id, label, texte, duree,
  preparer: async () => (await ouvrirVolume()).charger(cle),
  async entrer(remplace, anime) {
    const v = await ouvrirVolume();
    await v.charger(cle);
    const b = bouton(v.canvas, "Changer l’humeur de Lemegéton (glisser ou flèches : le tourner)"), arret = new AbortController(), { signal } = arret;
    b.style.touchAction = "pan-y";
    let x0 = null, bouge = 0;
    b.addEventListener("pointerdown", (e) => { x0 = e.clientX; bouge = 0; b.setPointerCapture(e.pointerId); });
    b.addEventListener("pointermove", (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = e.clientX; bouge += Math.abs(d); v.tourner(d * .6); });
    for (const nom of ["pointerup", "pointercancel"]) b.addEventListener(nom, () => { x0 = null; });
    b.addEventListener("click", () => { if (bouge < 8) legende.textContent = `Humeur : ${v.humeurSuivante()}`; bouge = 0; });
    b.addEventListener("keydown", (e) => { const d = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (d) { v.tourner(d); e.preventDefault(); } });
    const borne = (n) => Math.max(-1, Math.min(1, n));
    window.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      v.regarder(borne((e.clientX - r.left - r.width / 2) / (r.width * 1.2)), borne((e.clientY - r.top - r.height * .35) / (r.height * 1.2)));
    }, { passive: true, signal });
    window.addEventListener("resize", () => v.cadrer(), { signal });
    remplace.replaceWith(b); legende.textContent = texte;
    await v.entrer(cle, anime);
    return { noeud: b, partir: () => v.partir(), fin() { arret.abort(); v.arreter(); } };
  },
});

const ETAPES = [
  {
    id: "v0", label: "v0", texte: "Version 0 : l’illustration de départ", duree: 5000,
    preparer: async () => (illustration ??= await creerIllustration(figure.querySelector("[data-v0]").src)),
    async entrer(remplace, anime) {
      await this.preparer();
      const d = document.createElement("div"), arret = new AbortController();
      d.className = "hero-robot"; d.setAttribute("role", "img"); d.setAttribute("aria-label", "Lemegéton, petit robot Minitel en bois, salue de la main : l’illustration de départ");
      d.append(illustration.canvas); remplace.replaceWith(d); legende.textContent = this.texte;
      window.addEventListener("resize", illustration.entier, { signal: arret.signal });
      if (anime) await illustration.assembler(); else illustration.entier();
      return { noeud: d, partir: () => illustration.exploser(), fin: () => arret.abort() };
    },
  },
  dessin("v1", "v1", "Version 1 : le premier salut", 7000),
  dessin("v2", "v2", "Version 2 : quatre vues, glissez pour le tourner", 7000),
  dessin("v3", "v3", "Version 3 : en volume, glissez pour le tourner", 9000, "v3-module"),
  modele("3d", "LMG-A02", "LMG-A02, en vraie 3D : articulé jusqu’au bout des doigts, glissez pour le tourner", 13000, "a02"),
  modele("robot", "LMG-R01", "LMG-R01, le vrai robot, à moteurs : encore à l’étude", 13000, "vrai"),
];

let index = -1, scene = null, occupe = false, voulu = null, joue = !reduit.matches, ecoule = 0, touche = 0, visible = true;
const boutons = ETAPES.map((e, i) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "robot-chip"; b.textContent = e.label; b.title = e.texte; b.setAttribute("aria-label", e.texte);
  b.addEventListener("click", () => { jouer(false); legende.setAttribute("aria-live", "polite"); aller(i); });
  barre.append(b);
  return b;
});
barre.hidden = false;

function jouer(oui) {
  joue = oui && !reduit.matches; ecoule = 0;
  lecture.hidden = reduit.matches;
  lecture.textContent = joue ? "Pause" : "Lecture";
  if (joue) legende.setAttribute("aria-live", "off");
}
async function aller(i) {
  if (occupe) { voulu = i; return; }
  if (i === index) return;
  occupe = true;
  const etape = ETAPES[i], anime = !reduit.matches;
  boutons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
  const pret = Promise.resolve(etape.preparer()).then(() => true, () => false);
  let reussi = true;
  if (await pret) {
    if (scene && anime) await scene.partir();
    const ancien = scene?.noeud ?? figure.querySelector("[data-v0]");
    scene?.fin();
    try { scene = await etape.entrer(ancien, anime); index = i; } catch (erreur) { console.warn("Accueil :", erreur); reussi = false; }
  } else reussi = false;
  if (!reussi) { // version indisponible (pas de WebGL, réseau) : elle sort de la boucle
    boutons[i].hidden = true; etape.absente = true;
    boutons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === index)));
    if (!figure.querySelector(".hero-robot")?.isConnected) index = -1;
  }
  occupe = false; ecoule = 0;
  ETAPES[suivante()]?.preparer?.()?.catch?.(() => {});
  if (voulu !== null) { const v = voulu; voulu = null; aller(v); } else if (!reussi && joue) aller(suivante(i));
}
function suivante(de = index) {
  for (let n = 1; n <= ETAPES.length; n += 1) { const i = (de + n + ETAPES.length) % ETAPES.length; if (!ETAPES[i].absente) return i; }
  return 0;
}

lecture.addEventListener("click", () => { jouer(!joue); if (joue && !occupe) aller(suivante()); });
reduit.addEventListener("change", () => jouer(!reduit.matches));
figure.addEventListener("pointerdown", () => { touche = performance.now(); });
figure.addEventListener("keydown", () => { touche = performance.now(); });
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(figure);
setInterval(() => {
  if (!joue || occupe || !visible || document.hidden || performance.now() - touche < 5000) return;
  ecoule += 250;
  if (ecoule >= ETAPES[index]?.duree) aller(suivante());
}, 250);

jouer(joue);
aller(0);
