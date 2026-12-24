// La salle de Lemegéton en vraie 3D (gallery/espace/3d/) : WebGL en temps réel avec three.js
// (gallery/vendor/three/, MIT). Nouvelle page, à côté des pièces en pseudo-3D (v1, v2, studio,
// animations), qui restent telles quelles.
//
// Elle reprend la pièce telle qu'elle est enregistrée par la v2 (décor, objets, écran), en
// lecture seule : rien n'est écrit ici, et rien ne part sur un serveur.
//
// - glisser pour tourner autour, molette ou pincement pour s'approcher ;
// - clic sur le sol : Lemegéton y va, en contournant les meubles (espace/trajet.js) ;
// - flèches ou ZQSD, Maj, C, Espace, L, E, chiffres : comme dans la pièce v2 ;
// - la porte du fond mène au pont d'observation (pont.js).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ECRANS } from "../catalogues/ecrans.js?v=1415bc02b3";
import { FAMILLES } from "../catalogues/decors.js?v=8ebd8ed847";
import { EMOTES, LECTURE } from "../catalogues/emotes.js?v=09103b2be0";
import { pose as poseEmote } from "../espace/emotes.js?v=7f59ede212";
import { charger } from "../espace/etat.js?v=4bfb57976e";
import { decorDeGraine, nouvelleGraine } from "../espace/graine.js?v=8aacf2ff8c";
import { ANTENNES, ANTENNE_DEFAUT, HUMEURS } from "../catalogues/antennes.js?v=5e8015ea94";
import { AUTO, CLAVIER_DEFAUT, FONCTION, MODES } from "../catalogues/claviers.js?v=92b4b21427";
import { auto as clavierAuto, lueur as lueurClavier, toucheDe, touches as etatTouches } from "../espace/claviers.js?v=b171356f2c";
import { etatAntenne } from "./antenne.js?v=6f1f565ed3";
import { couleur } from "./clavier3d.js?v=3c0bd3b624";
import { TOUCHES, directionClavier } from "../espace/controles.js?v=30b4e13895";
import { LIVRE_18, etatLecture } from "../espace/livre-volume.js?v=a4f9f5fe4e";
import { elargir, longueur, trajet } from "../espace/trajet.js?v=6b85610f58";
import { chargerRobot } from "./robot3d.js?v=43e19b8593";
import { BOUTON } from "./pose.js?v=dd9e1ee4b6";
import { MODELES, chargerModele } from "./modeles3d.js?v=f8e3f13a1c";
import { BORNES, CORPS, LIEUX, MEUBLES, MEUBLES_PONT, PONT, R, SOCLE, TELESCOPE, VIDES } from "./plan.js?v=b493b8a484";
import { construireSalle } from "./salle.js?v=a91405e345";
import { construireCiel, construirePont } from "./pont.js?v=6a8d3638cb";
import { fixerDefs, matiereSvg, texture, toile } from "./textures.js?v=842f951d7b";

const ECHELLE = .75; // comme dans la pièce v2 : le robot à 75 %
const MARCHE = 150, COURSE = 270, DISCRET = 70;
const SAUT = 520, PESANTEUR = 1500;
const RAD = Math.PI / 180;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const vers = (a, b, k) => a + (b - a) * k;
const angle = (d) => ((d + 180) % 360 + 360) % 360 - 180;

const GESTES = EMOTES.map((e) => (e.id === "bouton" ? { ...e, ...BOUTON } : e));

function livre3d() {
  const g = new THREE.Group(), W = 70, H = 95;
  const couv = new THREE.MeshStandardMaterial({ color: LIVRE_18.tranche, roughness: .6 });
  const pages = LIVRE_18.pages.map((p) => matiereSvg("#f4efe1", p.svg, 140, 190, { echelle: 2.4, side: THREE.DoubleSide }));
  const moitie = (s) => {
    const m = new THREE.Group(), c = new THREE.Mesh(new THREE.BoxGeometry(W + 3, H + 6, 2), couv), bloc = new THREE.Mesh(new THREE.BoxGeometry(W, H, 4), new THREE.MeshStandardMaterial({ color: "#efe8d6" })), f = new THREE.Mesh(new THREE.PlaneGeometry(W, H), pages[s > 0 ? 1 : 0]);
    c.position.set(s * W / 2, 0, -1); bloc.position.set(s * W / 2, 0, 2); f.position.set(s * W / 2, 0, 4.2);
    c.castShadow = true;
    m.add(c, bloc, f); m.userData.page = f;
    return m;
  };
  const g0 = moitie(-1), d0 = moitie(1), volante = new THREE.Group(), v = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 8, 1), pages[2]);
  v.position.x = W / 2; volante.add(v); volante.position.z = 4.6;
  g.add(g0, d0, volante);
  g.visible = false;
  return {
    groupe: g,
    montrer(te, duree) {
      const e = etatLecture(te, duree), a = (1 - e.ouverture) * 86 + 12;
      g.visible = te > .3 && te < duree - .25;
      g0.rotation.y = a * RAD; d0.rotation.y = -a * RAD;
      const n = pages.length;
      g0.userData.page.material = pages[(e.double * 2) % n];
      d0.userData.page.material = pages[(e.double * 2 + (e.feuille === null ? 1 : 3)) % n];
      volante.visible = e.feuille !== null;
      if (volante.visible) { v.material = pages[(e.double * 2 + (e.feuille < .5 ? 1 : 2)) % n]; volante.rotation.y = -(a + e.feuille * (180 - 2 * a)) * RAD; v.scale.x = e.feuille < .5 ? 1 : 1; }
    },
  };
}

export async function demarrer(figure, { svg, modele }) {
  const scene3 = figure.querySelector("[data-salle-vue]"), dire = figure.querySelector("[data-salle-texte]");
  const annoncer = (t) => { if (dire) dire.textContent = t; };
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rendu = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  // Finesse de l'image : baissée toute seule si l'appareil ne suit pas.
  let finesse = Math.min(window.devicePixelRatio || 1, 1.75);
  rendu.setPixelRatio(finesse);
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  rendu.shadowMap.autoUpdate = false; // les ombres se refont une image sur deux
  rendu.toneMapping = THREE.ACESFilmicToneMapping;
  rendu.toneMappingExposure = 1.12;
  const toile3 = rendu.domElement;
  toile3.tabIndex = 0;
  toile3.setAttribute("role", "application");
  toile3.setAttribute("aria-label", "La salle de Lemegéton en 3D. Flèches ou ZQSD pour marcher, chiffres pour les gestes.");
  toile3.className = "salle3d-toile";

  const source = await (await fetch(svg)).text();
  fixerDefs(source);
  // robot : le personnage, dont le visage et les têtes servent toujours ; actif : le corps qu'on voit.
  const robot = await chargerRobot(modele, source);
  const corpsPrets = new Map([["personnage", Promise.resolve(robot)]]);
  let actif = robot, choisi = "personnage", demande = "personnage";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#05060d");
  const camera = new THREE.PerspectiveCamera(34, 1.2, 10, 24000);
  camera.position.set(760, 690, 1060);
  const orbite = new OrbitControls(camera, toile3);
  Object.assign(orbite, { enableDamping: true, dampingFactor: .08, minDistance: 260, maxDistance: 2300, maxPolarAngle: 1.5, minPolarAngle: .15, enablePan: false });
  orbite.target.set(0, 170, 0);

  // --- lumières : un soleil par la verrière, un plafonnier, l'ambiance, et les lampes des salles ---
  const soleil = new THREE.Vector3(-.75, .55, .5);
  const ciel = construireCiel(soleil);
  const ambiance = new THREE.HemisphereLight("#cfe0ff", "#6b4a2c", 1);
  const plafonnier = new THREE.DirectionalLight("#fff0d8", 2.2);
  plafonnier.castShadow = true;
  plafonnier.shadow.mapSize.set(2048, 2048);
  Object.assign(plafonnier.shadow.camera, { left: -640, right: 640, top: 640, bottom: -640, near: 100, far: 2600 });
  plafonnier.shadow.bias = -.0006; plafonnier.shadow.normalBias = 1.6;
  scene.add(ciel.groupe, ambiance, plafonnier, plafonnier.target);
  // Reflets du métal et des vitres : une petite pièce imaginaire, rendue une fois.
  {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(rendu);
    s.background = new THREE.Color("#2a2f36");
    for (const [c, x, y, z, l, h] of [["#fff4dc", 0, 9, 0, 9, 9], ["#6fa8ff", -10, 2, 0, 5, 9], ["#ffb870", 10, 1, 3, 4, 6]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(l, .2, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) }));
      m.position.set(x, y, z); if (x) m.rotation.z = Math.PI / 2;
      s.add(m);
    }
    scene.environment = pm.fromScene(s, .04).texture;
    scene.environmentIntensity = .42;
    pm.dispose();
  }

  // --- état : celui de la pièce v2, lu sans rien y écrire ---
  const { etat } = charger();
  let decor = { sol: etat.decor.sol, murs: etat.decor.murs, tapis: etat.decor.tapis };
  let ecran = ECRANS.find((e) => e.id === etat.robot.ecran) ?? ECRANS[0];
  let allume = etat.lumiere !== false;
  const teteDe = (e) => {
    const t = robot.os.tete.clone(true);
    t.position.set(0, 0, 0); t.quaternion.identity();
    // Les têtes de la garde-robe gardent une antenne éteinte.
    t.getObjectByName("antenne_lueur")?.removeFromParent();
    t.traverse((n) => { if (n.isMesh && /^antenne_/.test(n.material.name)) { n.material = n.material.clone(); n.material.emissiveIntensity = 0; } });
    const c = robot.visage, garde = c.canvas, v = Object.assign(Object.create(Object.getPrototypeOf(c)), { visages: c.visages, masques: c.masques, tampon: c.tampon, canvas: toile(garde.width, garde.height), cle: "" });
    v.texture = texture(v.canvas);
    v.texture.flipY = false;
    v.peindre("sleepy", e);
    t.traverse((n) => { if (n.isMesh && n.material.name === "verre") { n.material = n.material.clone(); n.material.emissiveMap = v.texture; n.material.emissiveIntensity = .7; } });
    return t;
  };
  let salle = construireSalle({ decor, places: etat.objets, ecrans: ECRANS, tete: teteDe });
  const pont = construirePont();
  scene.add(salle.racine, pont.racine);
  const obstacles = () => [...VIDES, ...MEUBLES, ...MEUBLES_PONT, ...salle.solides].map((r) => elargir(r, CORPS));
  let rects = obstacles();

  // --- robot ---
  const corps = new THREE.Group();
  robot.groupe.scale.setScalar(ECHELLE);
  corps.add(robot.groupe);
  scene.add(corps);
  const livre = livre3d();
  livre.groupe.position.set(0, 168, 118); livre.groupe.rotation.set(-.9, Math.PI, 0, "YXZ");
  robot.groupe.add(livre.groupe);
  const L = { x: borne(etat.robot.x ?? 0, -R + CORPS, R - CORPS), z: borne(etat.robot.z ?? 40, -R + CORPS, R - CORPS), y: 0, vy: 0, cap: etat.robot.cap ?? 40, vitesse: 0, phase: 0, route: [], lieu: null, arrive: null, emote: null, te: 0, humeur: "joy", visage: null, visageFin: 0, accroupi: false, immobile: 0, cligne: 2, pesanteur: 1, flotte: 0, regard: [0, 0], change: null };
  const touches = new Set();
  const pointeur = { actif: 0, x: 0, y: 0 };

  /** Sort de l'encombrement d'un meuble (objet posé depuis, place enregistrée ailleurs). */
  function degager() {
    for (let i = 0; i < 6; i += 1) {
      const r = rects.find((q) => L.x > q[0] && L.x < q[1] && L.z > q[2] && L.z < q[3]);
      if (!r) return;
      const [d, x, z] = [[L.x - r[0], r[0] - 1, L.z], [r[1] - L.x, r[1] + 1, L.z], [L.z - r[2], L.x, r[2] - 1], [r[3] - L.z, L.x, r[3] + 1]].filter(([, a, b]) => a >= BORNES[0] && a <= BORNES[1] && (a > R || Math.abs(b) <= R - CORPS)).sort((a, b) => a[0] - b[0])[0] ?? [0, 0, 40];
      if (d >= 0) { L.x = x; L.z = z; }
    }
  }

  function aller(x, z, lieu = null) {
    degager();
    L.route = trajet({ x: L.x, z: L.z }, { x, z }, rects, BORNES);
    L.lieu = lieu; L.arrive = null; L.emote = null; L.immobile = 0;
    if (lieu) annoncer(`En route : ${lieu.label.toLowerCase()}.`);
    return longueur(L, L.route);
  }
  function jouer(emote) {
    if (!emote || L.flotte) return;
    L.route = []; L.lieu = null; L.arrive = null;
    L.emote = emote; L.te = 0;
    annoncer(emote.texte);
  }
  /** Change le corps ; sa place, son humeur et son écran restent. */
  async function changerModele(m) {
    demande = m.cle; boutons();
    if (!corpsPrets.has(m.cle)) { annoncer(`${m.label} arrive…`); corpsPrets.set(m.cle, chargerModele(m, modele, robot)); }
    let neuf;
    try { neuf = await corpsPrets.get(m.cle); } catch (e) {
      console.error(e); corpsPrets.delete(m.cle);
      if (demande === m.cle) { demande = choisi; boutons(); annoncer(`${m.label} n’a pas pu se charger.`); }
      return;
    }
    if (demande !== m.cle) return; // un autre a été choisi pendant le chargement
    corps.remove(actif.groupe);
    actif = neuf; choisi = m.cle;
    actif.groupe.scale.setScalar(ECHELLE); actif.lampe.color.set(ecran.lumiere.couleur);
    actif.groupe.add(livre.groupe); corps.add(actif.groupe);
    L.emote = null; L.accroupi = false; L.sautEmote = 0;
    const lien = new URL(location.href);
    if (m.cle === "personnage") lien.searchParams.delete("robot"); else lien.searchParams.set("robot", m.cle);
    history.replaceState(null, "", lien);
    boutons(); annoncer(m.texte);
  }
  function humeur(id) { L.humeur = id; annoncer(`Humeur : ${robot.visages[id].label.toLowerCase()}.`); }
  function sauter() { if (actif.roule) { annoncer("Ce modèle ne saute pas : ses pieds restent au sol."); return; } if (L.y <= .1 && !L.flotte) { L.vy = SAUT; L.immobile = 0; } }
  function choisirEcran(e, bavard = true) {
    ecran = e;
    robot.lampe.color.set(e.lumiere.couleur); actif.lampe.color.set(e.lumiere.couleur);
    for (const c of salle.cases) c.tete.visible = c.id !== e.id;
    boutons();
    if (bavard) annoncer(e.texte);
  }
  // --- clavier du torse : les modes de la pièce v2, sur les vraies touches des deux corps ---
  const modeDe = (id) => MODES.find((m) => m.id === id) ?? MODES.find((m) => m.id === CLAVIER_DEFAUT);
  const clavier = { mode: modeDe(etat.robot.clavier?.mode).id, auto: etat.robot.clavier?.auto === true, prochain: 0, respecte: 0 };
  const frappes = { lettres: new Map(), fonction: new Map() };
  function choisirClavier(m) {
    clavier.mode = m.id;
    if (clavier.auto) clavier.respecte = temps + AUTO.respect;
    frappes.lettres.clear(); frappes.fonction.clear();
    annoncer(`${m.texte}${clavier.auto ? ` Il garde votre choix ${AUTO.respect} s, puis reprend la main.` : ""}`);
  }
  function basculerAuto() {
    clavier.auto = !clavier.auto; clavier.prochain = temps + 2; clavier.respecte = 0;
    annoncer(clavier.auto ? "Clavier en mode auto : Lemegéton choisit lui-même." : "Mode auto coupé : le clavier garde son mode.");
  }
  // « Votre clavier » : seuls le rang de la touche et l'instant sont gardés, le temps de l'animation.
  document.addEventListener("keydown", (e) => {
    if (modeDe(clavier.mode).type !== "simulation" || e.key === " " || /^(Shift|Control|Alt|Meta|AltGraph|CapsLock|Tab)$/.test(e.key) || e.target.closest?.("input, select, textarea")) return;
    const f = FONCTION[e.key];
    if (f) frappes.fonction.set(f.touche, temps); else frappes.lettres.set(toucheDe(e.key, modeDe("lettres").texte_touches), temps);
  });
  function animerClavier(dt) {
    if (clavier.auto && !reduit.matches) {
      const avant = clavier.mode;
      Object.assign(clavier, clavierAuto(AUTO, clavier, temps, Math.random()));
      if (clavier.mode !== avant) boutons();
    }
    const m = modeDe(clavier.mode), t = reduit.matches && m.type !== "simulation" ? 0 : temps, l = lueurClavier(m, t);
    actif.clavier.peindre(dt, etatTouches(m, t, frappes));
    if (l) couleur(actif.lueur.color, l);
    actif.lueur.intensity = l ? 60 + 900 * (1 - energie) : 0;
  }

  // --- antenne : sa boule de verre, en mode, couleur et force ---
  const antenne = { ...ANTENNE_DEFAUT }, modeAntenne = () => ANTENNES.find((m) => m.id === antenne.mode);
  function animerAntenne(humeur) {
    const m = modeAntenne();
    actif.antenne.peindre(etatAntenne(m, reduit.matches ? 0 : temps, { ...antenne, humeur, humeurs: HUMEURS }), 1 - energie);
  }

  function lumiere(on) {
    allume = on; boutons();
    annoncer(on ? "Lumière allumée." : "Lumière éteinte : l’écran, le socle et la table éclairent.");
  }
  function accroupir() { if (actif.roule) annoncer("Ce modèle ne plie pas les jambes."); else L.accroupi = !L.accroupi; }
  function gravite() {
    if (L.flotte) return;
    L.flotte = .001; L.route = []; L.lieu = null; L.arrive = null; L.emote = null;
    annoncer("Le vaisseau tremble… et la gravité s’en va !");
  }
  function changerDecor(d) {
    decor = d;
    scene.remove(salle.racine);
    salle.racine.traverse((n) => { if (n.isMesh) { n.geometry.dispose(); n.material.map?.dispose?.(); } });
    salle = construireSalle({ decor, places: etat.objets, ecrans: ECRANS, tete: teteDe });
    scene.add(salle.racine);
    rects = obstacles();
    degager();
    choisirEcran(ecran, false);
  }

  // --- boutons de la page ---
  const zone = (nom) => figure.querySelector(`[data-salle="${nom}"]`);
  const bouton = (dans, texte, action, etatDe) => {
    if (!dans) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "robot-chip"; b.textContent = texte;
    b.addEventListener("click", () => { action(); boutons(); });
    if (etatDe) suivis.push([b, etatDe]);
    dans.append(b);
  };
  const suivis = [];
  function boutons() { for (const [b, f] of suivis) b.setAttribute("aria-pressed", String(!!f())); }
  for (const m of MODELES) bouton(zone("modeles"), m.label, () => changerModele(m), () => demande === m.cle);
  for (const l of LIEUX) bouton(zone("lieux"), l.label, () => aller(l.x, l.z, l));
  for (const e of GESTES) bouton(zone("gestes"), e.label, () => jouer(e));
  bouton(zone("gestes"), "Lire son livre", () => jouer(LECTURE));
  for (const id of robot.emotions) bouton(zone("humeurs"), robot.visages[id].label, () => humeur(id), () => L.humeur === id);
  for (const e of ECRANS) bouton(zone("ecrans"), e.label, () => choisirEcran(e), () => ecran.id === e.id);
  for (const m of MODES) bouton(zone("claviers"), m.label, () => choisirClavier(m), () => clavier.mode === m.id);
  bouton(zone("claviers"), "Auto", basculerAuto, () => clavier.auto);
  for (const m of ANTENNES) bouton(zone("antenne"), m.label, () => { antenne.mode = m.id; annoncer(m.texte); }, () => antenne.mode === m.id);
  const reglage = (texte, type, cle, plus = {}) => {
    const z = zone("antenne");
    if (!z) return;
    const i = Object.assign(document.createElement("input"), { type, ...plus, value: antenne[cle] }), l = document.createElement("label");
    i.className = `salle3d-${type}`; l.className = "salle3d-label"; l.append(texte, i); z.append(l);
    i.addEventListener("input", () => {
      antenne[cle] = type === "range" ? +i.value : i.value;
      // Choisir une couleur alors que le mode n'en tient pas compte : on passe en « Fixe ».
      if (cle === "couleur" && !["fixe", "souffle"].includes(antenne.mode)) antenne.mode = "fixe";
      if (cle === "force" && antenne.mode === "eteinte") antenne.mode = "fixe";
      boutons();
    });
  };
  reglage("Couleur", "color", "couleur");
  reglage("Luminosité", "range", "force", { min: 0, max: 100, step: 1 });
  for (const f of FAMILLES) {
    const z = zone("decor");
    if (!z) break;
    const s = document.createElement("select"), l = document.createElement("label");
    s.className = "salle3d-choix";
    s.append(...f.choix.map((c) => new Option(c.label, c.id, false, decor[f.cle] === c.id)));
    s.addEventListener("change", () => { changerDecor({ ...decor, [f.cle]: s.value }); annoncer("Le décor change, ici seulement : la pièce v2 n’est pas touchée."); });
    l.className = "salle3d-label"; l.append(f.label, s); z.append(l);
    s.dataset.cle = f.cle;
  }
  bouton(zone("decor"), "Au hasard", () => {
    changerDecor(decorDeGraine(FAMILLES, nouvelleGraine()));
    for (const s of zone("decor").querySelectorAll("select")) s.value = decor[s.dataset.cle];
    annoncer("Un décor tiré au hasard, ici seulement.");
  });
  bouton(zone("ambiance"), "Lumière", () => lumiere(!allume), () => allume);
  bouton(zone("ambiance"), "Couper la gravité", gravite, () => L.flotte > 0);
  bouton(zone("ambiance"), "S’accroupir", accroupir, () => L.accroupi);
  bouton(zone("ambiance"), "Sauter", sauter);
  let suivi = true;
  bouton(zone("ambiance"), "Caméra qui le suit", () => { suivi = !suivi; }, () => suivi);
  bouton(zone("ambiance"), "Vue de départ", () => { orbite.minDistance = 260; camera.position.set(orbite.target.x + 760, 690, orbite.target.z + 1060); });
  choisirEcran(ecran, false);
  degager();

  // --- souris, doigt, clavier ---
  const rayon = new THREE.Raycaster(), souris = new THREE.Vector2(), planSol = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), touche = new THREE.Vector3();
  const viser = (e) => {
    const b = toile3.getBoundingClientRect();
    souris.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    rayon.setFromCamera(souris, camera);
  };
  let appui = null;
  toile3.addEventListener("pointerdown", (e) => { appui = { x: e.clientX, y: e.clientY }; });
  toile3.addEventListener("pointermove", (e) => { viser(e); pointeur.actif = 4; pointeur.x = souris.x; pointeur.y = souris.y; });
  toile3.addEventListener("pointerup", (e) => {
    if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 6 || e.button) { appui = null; return; }
    appui = null;
    viser(e);
    const vise = rayon.intersectObject(actif.groupe, true);
    if (vise.length) {
      if (actif.clavier.appuyer(vise[0].object)) { annoncer("Clic ! Une touche de son clavier."); return; }
      if (L.emote === LECTURE) { L.emote = null; jouer(GESTES.find((x) => x.id === "haussement")); annoncer("Pris sur le fait ! Ce n’était qu’un vieux catalogue d’ordinateurs."); return; }
      const i = robot.emotions.indexOf(L.humeur);
      humeur(robot.emotions[(i + 1) % robot.emotions.length]); boutons();
      return;
    }
    if (rayon.ray.intersectPlane(planSol, touche)) {
      const { x, z } = touche;
      const dedans = (Math.abs(x) < R && Math.abs(z) < R) || (x >= R && x < PONT.x1 && z > PONT.z0 && z < PONT.z1);
      if (dedans) { aller(x, z); annoncer("Il arrive !"); }
    }
  });
  toile3.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.shiftKey) touches.add("run"); else touches.delete("run");
    const c = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.key === " ") sauter();
    else if (c === "c") { if (!e.repeat) accroupir(); }
    else if (c === "l") { if (!e.repeat) lumiere(!allume); }
    else if (c === "e") { if (!e.repeat) choisirEcran(ECRANS[(ECRANS.indexOf(ecran) + 1) % ECRANS.length]); }
    else if (/^[1-9]$/.test(c)) jouer(GESTES.find((x) => x.touche === c));
    else if (TOUCHES[c]) { touches.add(TOUCHES[c]); L.route = []; L.lieu = L.arrive = null; L.emote = null; }
    else return;
    e.preventDefault(); boutons();
  });
  toile3.addEventListener("keyup", (e) => { if (!e.shiftKey) touches.delete("run"); touches.delete(TOUCHES[e.key.length === 1 ? e.key.toLowerCase() : e.key]); });
  toile3.addEventListener("blur", () => touches.clear());

  // --- une image ---
  const tete = new THREE.Vector3(), cible = new THREE.Vector3(), ecart = new THREE.Vector3(), mainV = new THREE.Vector3();
  let impair = false, temps = 0, porte = 0, energie = 1, longueVue = 0;
  const depart = new THREE.Vector3(), departCible = new THREE.Vector3();

  function deplacer(dt) {
    const camCap = Math.atan2(camera.position.x - orbite.target.x, camera.position.z - orbite.target.z) / RAD;
    const court = touches.has("run") && !L.accroupi;
    let d = directionClavier(touches, camCap), max = L.accroupi ? DISCRET : court ? COURSE : MARCHE;
    if (L.flotte) d = null;
    else if (!d && L.route.length) {
      const p = L.route[0], ex = p.x - L.x, ez = p.z - L.z, e = Math.hypot(ex, ez);
      if (e < 5) {
        L.route.shift();
        if (!L.route.length) { L.arrive = L.lieu; L.te = 0; if (L.lieu) annoncer(L.lieu.texte); L.lieu = null; }
      } else { d = { dx: ex / e, dz: ez / e }; if (longueur(L, L.route) > 520) max = COURSE; if (L.route.length === 1) max = Math.min(max, 40 + e * 3); }
    }
    const avant = L.vitesse;
    if (d) {
      const but = Math.atan2(d.dx, d.dz) / RAD, a = angle(but - L.cap);
      L.cap += borne(a, -460 * dt, 460 * dt);
      const allant = borne(1.3 - Math.abs(a) / 80, 0, 1);
      L.vitesse = vers(L.vitesse, max * allant, 1 - Math.exp(-dt * 9));
      const pas = L.vitesse * dt, n = { x: L.x + d.dx * pas, z: L.z + d.dz * pas };
      const libre = (x, z) => x >= BORNES[0] && x <= BORNES[1] && !rects.some((r) => x > r[0] + .5 && x < r[1] - .5 && z > r[2] + .5 && z < r[3] - .5);
      // Contre un meuble, il glisse le long de son bord.
      if (libre(n.x, n.z)) { L.x = n.x; L.z = n.z; } else if (libre(n.x, L.z)) L.x = n.x; else if (libre(L.x, n.z)) L.z = n.z; else L.vitesse = 0;
      L.immobile = 0;
    } else {
      L.vitesse = vers(L.vitesse, 0, 1 - Math.exp(-dt * 12));
      if (L.vitesse < 1) L.vitesse = 0;
      if (L.arrive) L.cap += borne(angle(L.arrive.cap - L.cap), -300 * dt, 300 * dt);
      if (!L.emote && !L.arrive) L.immobile += dt;
    }
    return (L.vitesse - avant) / Math.max(dt, .001) / 1000;
  }

  function image(dt) {
    temps += dt;
    const accel = deplacer(dt);
    const p = { lacet: 0, tangage: 0, bras: [{}, {}], pli: L.accroupi ? 1 : 0, ampleur: 0, phase: 0, accel };
    if (L.vitesse > 2) {
      const v = L.vitesse / MARCHE;
      p.ampleur = borne(10 + 17 * v, 0, 30) * (L.accroupi ? .7 : 1);
      // La foulée suit le sol : longueur d'un cycle d'après l'amplitude, cadence plafonnée.
      const cycle = 4 * (35 + 21 + 20) * Math.sin(p.ampleur * RAD) * ECHELLE;
      L.phase += Math.min(L.vitesse / cycle, 2.9) * 2 * Math.PI * dt;
    }
    p.phase = L.phase;
    let visage = L.humeur, vif = 0, parole = 0;

    if (L.emote) {
      L.te += dt;
      const e = L.emote, q = poseEmote(e, L.te);
      p.bras = q.armPoses; p.lacet = q.headYaw; p.tangage = q.headPitch; p.pli = Math.max(p.pli, q.crouch); vif = 1;
      if (e.visage) visage = e.visage;
      if (q.jump > 0 && L.y === 0) L.sautEmote = q.jump; else if (!q.jump) L.sautEmote = 0;
      if (e.appui && L.te > e.appui[0] && L.te < e.appui[1]) p.appui = 1;
      p.doigts = e.doigts ? e.doigts : e.id === "attraper" || e === LECTURE ? 48 : e.id === "salut" ? 4 : 12;
      if (L.te >= e.duree) { L.emote = null; L.sautEmote = 0; annoncer(`Lemegéton est là. ${allume ? "" : "Il fait sombre, mais son écran brille."}`.trim()); }
    } else L.sautEmote = 0;
    livre.montrer(L.emote === LECTURE ? L.te : 0, LECTURE.duree);

    if (L.arrive) {
      L.te += dt;
      const t = L.te, id = L.arrive.id;
      if (id === "minitel") {
        // Ses épaules sont plus larges que le clavier : il pivote un peu et tape une main après l'autre.
        const f = Math.sin(t * 13) * 3, cote = borne(Math.sin(t * 1.3) * 3, -1, 1) * Math.min(1, t * 2);
        const main = (tape) => ({ pitch: tape > 0 ? 79 + f * tape : 79 - 5 * tape, roll: -5, stretch: .18, coude: 26 });
        L.cap = L.arrive.cap + 15 * cote; p.lacet = -12 * cote;
        p.bras = [main(cote), main(-cote)]; p.tangage = 6; p.doigts = 34;
      } else if (id === "garde-robe") {
        const k = Math.sin(Math.min(1, t / 2.4) * Math.PI);
        p.bras = [{ pitch: 120 * k, roll: 9 + 30 * k, stretch: .35 * k }, { pitch: 120 * k, roll: 9 + 30 * k, stretch: .35 * k }];
        if (t > 1.2 && !L.change) { L.change = true; choisirEcran(ECRANS[(ECRANS.indexOf(ecran) + 1) % ECRANS.length]); }
        if (t > 1 && t < 1.35) visage = "blink";
        if (t > 2.6) { L.arrive = null; L.change = null; aller(-150, 130); }
      } else if (id === "telescope") {
        p.bras = [{ pitch: 96, roll: 12, coude: 30 }, { pitch: 20 }]; p.tangage = 10; visage = "surprise";
      } else if (id === "holo") {
        const b = 74 + Math.sin(t * 1.7) * 14; p.bras = [{ pitch: b, roll: 10 + Math.sin(t) * 12, stretch: .2 }, { pitch: 58 }]; p.tangage = 8; visage = "confusion";
      } else if (id === "socle") { visage = "sleepy"; p.tangage = -7; } else if (id === "hublot") { p.tangage = 17; visage = "love"; } else if (id === "pont") { p.tangage = 13; p.lacet = Math.sin(t * .4) * 16; visage = "love"; }
    } else L.change = null;

    // Pesanteur, saut, et la gravité qui s'en va.
    if (L.flotte) {
      L.flotte += dt;
      const f = L.flotte, monte = borne((f - 1.6) / 2.4, 0, 1), fin = borne((f - 12) / .55, 0, 1), k = monte * monte * (3 - 2 * monte) * (1 - fin * fin);
      L.y = k * (95 + Math.sin(f * 1.1) * 12);
      p.vol = k; visage = f < 2 ? "surprise" : "excitement";
      p.bras = [{ roll: 9 + 74 * k + Math.sin(f * 1.6) * 9 * k, coude: 18 * k }, { roll: 9 + 74 * k + Math.cos(f * 1.4) * 9 * k, coude: 18 * k }]; p.lacet = Math.sin(f * .8) * 22 * k;
      corps.rotation.set(Math.sin(f * .7) * .16 * k, corps.rotation.y, Math.sin(f * .53) * .2 * k, "YXZ");
      salle.flottants.forEach((o, i) => {
        o.userData.y0 ??= o.position.y; o.userData.r0 ??= o.rotation.y;
        o.position.y = o.userData.y0 + k * (34 + 16 * Math.sin(f * .9 + i * 1.7) + (i % 3) * 14);
        o.rotation.set(Math.sin(f * .6 + i) * .13 * k, o.userData.r0 + Math.sin(f * .3 + i * 2) * .3 * k, Math.cos(f * .5 + i) * .13 * k);
      });
      if (f > 12.7) { L.flotte = 0; L.y = 0; corps.rotation.x = corps.rotation.z = 0; annoncer("La gravité revient. Rien de cassé."); boutons(); }
    } else {
      L.vy -= PESANTEUR * dt; L.y += L.vy * dt;
      if (L.y <= 0) { if (L.vy < -300) p.accel = 2; L.y = 0; L.vy = 0; }
      if (L.y > 4) { p.vol = .6; if (!L.emote) p.bras = [{ roll: 58 }, { roll: 58 }]; }
    }

    // Regard : le pointeur, sinon vous de temps en temps ; il s'ennuie au bout de 30 s.
    pointeur.actif = Math.max(0, pointeur.actif - dt);
    const calme = !L.emote && !L.arrive && !L.flotte && L.vitesse < 5;
    corps.updateMatrixWorld();
    actif.os.tete.getWorldPosition(tete); tete.y += 65;
    let rx = 0, ry = 0;
    if (calme) {
      if (pointeur.actif) { rayon.setFromCamera(souris.set(pointeur.x, pointeur.y), camera); rayon.ray.at(Math.max(120, camera.position.distanceTo(tete) - 260), cible); } else cible.copy(camera.position);
      ecart.copy(cible).sub(tete);
      const l = angle(Math.atan2(ecart.x, ecart.z) / RAD - L.cap), t = Math.atan2(ecart.y, Math.hypot(ecart.x, ecart.z)) / RAD;
      const pres = Math.abs(l) < 125 ? 1 : 0;
      p.lacet = l * .8 * pres; p.tangage = t * .7 * pres;
      rx = borne(l / 40, -1, 1) * pres; ry = borne(-t / 40, -1, 1) * pres;
      if (L.immobile > 6) p.bras = [{ pitch: 3 * Math.sin(temps * 1.2) }, { pitch: 3 * Math.sin(temps * 1.2 + 1) }];
      if (L.immobile > 32 && !document.hidden) { L.immobile = -40; jouer(LECTURE); }
    }
    L.regard = [vers(L.regard[0], rx, .15), vers(L.regard[1], ry, .15)];
    L.cligne -= dt;
    if (L.cligne < -.13) L.cligne = 2 + (temps * 7.3 % 3.5);

    if (actif.roule) L.sautEmote = 0;
    actif.poser(dt, { ...p, vif });
    const sautE = L.sautEmote ? L.sautEmote * ECHELLE : 0;
    corps.position.set(L.x, L.y + sautE + (Math.hypot(L.x - SOCLE.x, L.z - SOCLE.z) < 62 ? 9 : 0) + (L.x > -230 && L.x < 150 && L.z > -150 && L.z < 210 && decor.tapis !== "aucun" ? 3 : 0), L.z);
    corps.rotation.y = L.cap * RAD;
    animerClavier(dt); animerAntenne(visage === "blink" ? L.humeur : visage);
    robot.visage.peindre(visage, ecran, { cligne: L.cligne < 0, regard: L.regard, parole });

    // Porte : elle coulisse quand il approche.
    const pres = Math.hypot(L.x - R - 40, L.z + 20) < 230 ? 1 : 0;
    porte = vers(porte, pres, 1 - Math.exp(-dt * 6));
    for (const b of salle.battants) b.position.x = vers(b.userData.ferme, b.userData.ouvert, porte);

    // Lumières : la nuit garde les écrans, le socle, la table et les étoiles.
    energie = vers(energie, allume ? 1 : 0, 1 - Math.exp(-dt * 5));
    const surPont = borne((L.x - R) / 120, 0, 1);
    ambiance.intensity = .1 + 1.7 * energie; plafonnier.intensity = .12 + 2.4 * energie;
    plafonnier.color.set("#fff0d8").lerp(new THREE.Color("#7f9cff"), 1 - energie);
    scene.environmentIntensity = .14 + .5 * energie;
    for (const { lumiere: l, force, matiere, veille } of [...salle.lampes, ...pont.lampes]) {
      l.intensity = force * (veille ? .55 + .7 * (1 - energie) : 14 * (.35 + 1.1 * (1 - energie)));
      if (matiere) matiere.emissiveIntensity = 1 + (1 - energie);
    }
    actif.lampe.intensity = ecran.lumiere.force * (700 + 3300 * (1 - energie)) * (ecran.id === "lampe" ? 3.4 : 1);
    salle.anneau.material.emissiveIntensity = 1.7 + .6 * Math.sin(temps * 2.4);
    const cx = vers(0, 820, surPont), cz = -10;
    plafonnier.target.position.set(cx, 0, cz); plafonnier.position.set(cx - 420, 1150, cz + 620);

    const ecrit = "3615 LEMEGETON|".length, n = Math.floor(temps * 7) % 130;
    const texte = L.arrive?.id === "minitel" ? ["3615 LEMEGETON", "", "> BONJOUR", "> QUI EST LA ?", "MOI, LEME.", "> _".slice(0, 1 + n % 3)] : ["3615 LEMEGETON", "", "VAISSEAU : ???", "CAP : INCONNU", "MESSAGES : 3", ">"];
    salle.ecrire(texte.map((l, i) => (i ? l : l.slice(0, Math.min(ecrit, n + 1)))), Math.floor(temps * 2) % 2 === 0);

    ciel.animer(reduit.matches ? 40 : temps + 40); pont.animer(temps);

    // Caméra : elle suit Lemegéton d'une salle à l'autre ; au télescope, elle va voir la planète.
    const auTelescope = L.arrive?.id === "telescope" && L.te > 1.4 && L.te < 9.5;
    if (auTelescope && !longueVue) { depart.copy(camera.position); departCible.copy(orbite.target); orbite.enabled = false; }
    longueVue = borne(longueVue + (auTelescope ? dt : -dt) / 2.2, 0, 1);
    if (longueVue > 0) {
      const k = longueVue ** 2 * (3 - 2 * longueVue);
      camera.position.lerpVectors(depart, mainV.set(TELESCOPE.x + 60, 260, TELESCOPE.z - 60), k);
      orbite.target.lerpVectors(departCible, ciel.planete.position, k * k);
      camera.fov = 34 - 12 * k;
      camera.lookAt(orbite.target);
      if (!auTelescope && longueVue < .02) { longueVue = 0; camera.fov = 34; camera.position.copy(depart); orbite.target.copy(departCible); orbite.enabled = true; }
      camera.updateProjectionMatrix();
    } else {
      if (suivi) {
        cible.set(vers(L.x * .45, vers(L.x, 830, .5), surPont), 165, vers(L.z * .4, vers(L.z, -20, .5), surPont));
        ecart.copy(cible).sub(orbite.target).multiplyScalar(1 - Math.exp(-dt * 2.6));
        orbite.target.add(ecart); camera.position.add(ecart);
      }
      orbite.update();
    }
    for (const m of salle.murs) m.groupe.visible = (camera.position.x - m.x) * m.nx + (camera.position.z - m.z) * m.nz > 0;
    // Le tremblement qui précède l'apesanteur (pas avec le mouvement réduit).
    const secoue = L.flotte && L.flotte < 1.8 && !reduit.matches ? 5 * (1 - L.flotte / 1.8) : 0;
    scene.position.set(Math.sin(temps * 61) * secoue, Math.sin(temps * 53) * secoue * .6, 0);
    impair = !impair;
    rendu.shadowMap.needsUpdate = impair;
    rendu.render(scene, camera);
  }

  // --- taille, visibilité, boucle ---
  const cadrer = () => {
    const { clientWidth: l, clientHeight: h } = scene3;
    if (!l || !h) return;
    rendu.setSize(l, h, false);
    camera.aspect = l / h;
    camera.updateProjectionMatrix();
  };
  scene3.append(toile3);
  scene3.querySelector("[data-salle-attente]")?.remove();
  new ResizeObserver(cadrer).observe(scene3);
  cadrer();
  // Sur un écran étroit, on part de plus loin pour voir toute la pièce.
  if (camera.aspect < 1) camera.position.multiplyScalar(1.35);
  let vue = true, avant = 0, images = 0, duree = 0;
  new IntersectionObserver(([e]) => { vue = e.isIntersecting; }).observe(scene3);
  rendu.setAnimationLoop((t) => {
    if (!vue || document.hidden) { avant = 0; return; }
    const dt = avant ? Math.min(.05, (t - avant) / 1000) : .016;
    if (avant) { images += 1; duree += t - avant; }
    if (images === 90) {
      if (duree / images > 24 && finesse > .7) { finesse = Math.max(.7, finesse * .8); rendu.setPixelRatio(finesse); cadrer(); }
      images = duree = 0;
    }
    avant = t;
    image(dt);
  });
  boutons();
  annoncer("Cliquez sur le sol : Lemegéton y va. Glissez pour tourner autour de lui.");
  const voulu = MODELES.find((m) => m.cle === new URLSearchParams(location.search).get("robot"));
  if (voulu && voulu.cle !== choisi) changerModele(voulu);
  return { L, robot, scene, camera, orbite, image, aller, jouer, lumiere, gravite, choisirEcran, humeur, changerModele, modeles: MODELES, corps: () => actif, rendu, lieux: LIEUX, gestes: GESTES };
}

// Lancement sur la page : la figure porte les adresses de ses ressources.
if (typeof document !== "undefined") {
  const figure = document.querySelector("[data-salle3d]");
  if (figure) {
    demarrer(figure, { svg: figure.dataset.svg, modele: figure.dataset.modele })
      .then((salle) => { figure.salle3d = salle; })
      .catch((e) => {
        console.error(e);
        const t = figure.querySelector("[data-salle-attente]");
        if (t) t.innerHTML = 'La 3D n’a pas pu démarrer sur cet appareil. <a href="../v2/">La pièce v2</a>, elle, marche partout.';
      });
  }
}
