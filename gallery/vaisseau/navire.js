// Le Gwen Ha Star (gallery/vaisseau/) : le vaisseau de Lemegéton, en vraie 3D. Une page à part ; la salle
// 3D (espace/3d/) reste telle quelle, et c'est elle, sa chambre, derrière la porte de gauche.
//
// Lemegéton est l'IA du bord : il passe d'un corps à l'autre par les câbles. Son écran s'éteint, une
// lumière file, un autre corps ouvre les yeux ; l'ancien dort là où il l'a laissé.
//
// - clic sur le sol : le corps éveillé y va ; clic sur un corps endormi : Lemegéton s'y envoie ;
// - 1 à 5 : les corps ; R : s'occuper de la panne ; flèches ou ZQSD, Maj pour aller plus vite ; I : le panneau ; V : dehors ;
// - les traces de l'équipage et les escales des Chronicles : chroniques.js, traces.js, dehors.js ;
// - plan.js : les mesures ; regles.js : l'énergie, les pannes, la mémoire ; une pièce = un fichier.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ANTENNES, HUMEURS } from "../catalogues/antennes.js?v=5e8015ea94";
import { ECRANS } from "../catalogues/ecrans.js?v=1415bc02b3";
import { EMOTES } from "../catalogues/emotes.js?v=09103b2be0";
import { PRISES } from "../catalogues/prises.js?v=95849f7a87";
import { NIVEAUX } from "../catalogues/missions.js?v=8eb3d4136c";
import { TOUCHES, directionClavier } from "../espace/controles.js?v=30b4e13895";
import { pose as poseEmote } from "../espace/emotes.js?v=7f59ede212";
import { elargir, trajet } from "../espace/trajet.js?v=6b85610f58";
import { PALIERS, depart as departAllure, suivreAllure } from "../salle3d/allure.js?v=0dff9ff5b0";
import { etatAntenne } from "../salle3d/antenne.js?v=6f1f565ed3";
import { fondre, mobilesDuCorps } from "../salle3d/fusion.js?v=0cdbc6fee4";
import { creerJeu } from "../salle3d/jeu.js?v=9eee8ee0ef";
import { mainsDuGeste } from "../salle3d/mains3d.js?v=3a9d2fea3c";
import { MODELES, chargerModele } from "../salle3d/modeles3d.js?v=27c7703088";
import { construireCiel } from "../salle3d/pont.js?v=48275b31be";
import { chargerRobot } from "../salle3d/robot3d.js?v=3dae1f0875";
import { fixerDefs, texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { construireBaie } from "./baie.js?v=f2e03e3a0b";
import { construireCoque } from "./coque.js?v=820ce00a8c";
import { ESCALES, TRACES, TRAVERSEE, escaleDe } from "./chroniques.js?v=9b2aafdcdb";
import { construireDehors } from "./dehors.js?v=2e5bbc7aae";
import { construireTraces } from "./traces.js?v=46795005d5";
import { construireCouloir } from "./couloir.js?v=b90916f099";
import { construireJardin } from "./jardin.js?v=89fc3295ad";
import { construireSoute } from "./soute.js?v=a5c195e17c";
import { creerVieBord } from "./vie.js?v=272c07b095";
import { construireTitan, endroit } from "./titan.js?v=e5319668c8";
import { AXE, YEUX, construirePasserelle } from "./passerelle.js?v=c9fc54a8a4";
import { construireDrone } from "./drone.js?v=a664e449b6";
import { construireMachines } from "./machines.js?v=f86be19892";
import { construireTableau } from "./tableau.js?v=cbc88ae04a";
import { BACS, BAIE, BARRE, BORNES, CAISSE, CASIERS, CONDUIT, COULOIR, ENCOMBRE, JARDIN, LANCER, LEVIER, LIEUX, MACHINES, MEUBLES, PASSERELLE, POSTES, QUAI, SOCLES, SOUTE, TABLE, VANNE, VIDES, pieceDe } from "./plan.js?v=1c5e42e11c";
import { ANNEAUX, BONBONNES_MAX, CAISSES, enAttente, barrer, barreNeuve, pilotePour, reseauDe, besoin, jardinierPour, pousser, soignerBac, SOINS, CORPS, PANNES, PHASES, REGIMES, RESEAUX, allure, cables, charger, corpsDe, corpsPour, demande, donne, ecrire, lire, passer, refus, reparer, surSocle } from "./regles.js?v=6cec3dbabc";

const ECHELLE = .75, RAD = Math.PI / 180;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const vers = (a, b, k) => a + (b - a) * k;
const angle = (d) => ((d + 180) % 360 + 360) % 360 - 180;
const dans = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const GESTES = ["salut", "danse", "coeur", "tada"].map((id) => EMOTES.find((e) => e.id === id));

export async function demarrer(figure, { svg, modele }) {
  const scene3 = figure.querySelector("[data-vue]"), dire = figure.querySelector("[data-texte]");
  const annoncer = (t) => { if (t && dire.textContent !== t) dire.textContent = t; };
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rendu = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const etatAllure = departAllure({ doigt: window.matchMedia("(pointer: coarse)").matches, ratio: window.devicePixelRatio || 1 }), lent = suivreAllure(etatAllure);
  const palier = () => PALIERS[etatAllure.palier];
  rendu.setPixelRatio(etatAllure.finesse * palier().pixels);
  Object.assign(rendu.shadowMap, { enabled: true, type: THREE.PCFSoftShadowMap, autoUpdate: false });
  rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.12;
  const toile3 = rendu.domElement;
  toile3.tabIndex = 0; toile3.className = "salle3d-toile";
  toile3.setAttribute("role", "application");
  toile3.setAttribute("aria-label", "Le Gwen Ha Star en 3D. Flèches ou ZQSD pour avancer, 1 à 5 pour changer de corps, R pour s’occuper d’une panne, B pour prendre la barre.");

  const source = await (await fetch(svg)).text();
  fixerDefs(source);

  // --- scène ---
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#04050b");
  const camera = new THREE.PerspectiveCamera(34, 1.2, 10, 24000);
  const orbite = new OrbitControls(camera, toile3);
  Object.assign(orbite, { enableDamping: true, dampingFactor: .08, minDistance: 300, maxDistance: 5200, maxPolarAngle: 1.35, minPolarAngle: .12, minAzimuthAngle: -1.25, maxAzimuthAngle: 1.25, enablePan: false });
  const DEPART = new THREE.Vector3(300, 720, 1010);
  const soleil = new THREE.Vector3(-.75, .55, .5), ciel = construireCiel(soleil);
  const ambiance = new THREE.HemisphereLight("#b9d2ff", "#2c2a33", .55), astre = new THREE.DirectionalLight("#cfe0ff", .8);
  astre.castShadow = true; astre.shadow.mapSize.setScalar(palier().carte);
  Object.assign(astre.shadow.camera, { left: -720, right: 720, top: 720, bottom: -720, near: 100, far: 2800 });
  astre.shadow.bias = -.0006; astre.shadow.normalBias = 1.6;
  scene.add(ciel.groupe, ambiance, astre, astre.target);
  {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(rendu);
    s.background = new THREE.Color("#1d242e");
    for (const [c, x, y, l, h] of [["#e6f2ff", 0, 9, 9, 9], ["#4fa8ff", -10, 2, 5, 9], ["#ffb870", 10, 1, 4, 6]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(l, .2, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) }));
      m.position.set(x, y, 0); if (x) m.rotation.z = Math.PI / 2; s.add(m);
    }
    scene.environment = pm.fromScene(s, .04).texture; scene.environmentIntensity = .4; pm.dispose();
  }
  const couloir = construireCouloir(), baie = construireBaie(), machines = construireMachines(), jardin = construireJardin(), passerelle = construirePasserelle(), soute = construireSoute(), coque = construireCoque();
  const pieces = [couloir, baie, machines, jardin, passerelle, soute, coque];
  const titan = construireTitan(); scene.add(titan.racine, titan.balle);
  for (const p of pieces) { fondre(p.racine, p.mobiles, p.neons.map((n) => n.matiere)); scene.add(p.racine); }
  const dehors3 = construireDehors(); scene.add(dehors3.toit, dehors3.monde);
  const feux = [["#cfe4ff", 2.6, -500, 900, 2600], ["#6fb4ff", 2.2, 2600, 500, -1800], ["#ff9a5a", .8, -2600, -700, 600]].map(([c, i, x, y, z]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); l.visible = false; scene.add(l); return l; });
  const astres = ciel.groupe.children.filter((n) => !n.isPoints && !n.isSprite); // ceux du large
  const portes = pieces.flatMap((p) => p.portes), lampes = pieces.flatMap((p) => p.lampes), neons = pieces.flatMap((p) => p.neons), murs = pieces.flatMap((p) => p.murs), ecrans = pieces.flatMap((p) => p.ecrans);

  // --- ce que le vaisseau a retenu ---
  const memo = lire(), energie = memo.energie, jeu = creerJeu();
  let actif = memo.actif, retenu = "";
  // Sa vie à bord (vie.js) : quand c'est lui qui décide (seul), rien ne compte pour l'amitié et la caméra garde l'angle du visiteur.
  const vie = creerVieBord({ libre: memo.vie ?? !reduit.matches });
  let seul = false; const noter = (nom) => (seul ? [] : jeu.evenement(nom));
  const joueur = () => { vie.visiteur(); if (seul) { seul = false; dire.setAttribute("aria-live", "polite"); } };
  const traces = construireTraces(memo.traces); scene.add(traces.racine);
  let route = null, dehors = false; // le voyage en cours, et d'où on regarde
  const force = Object.fromEntries(RESEAUX.map((r) => [r.id, energie.reseau[r.id] ? 1 : 0])); // allumage, en douceur

  // --- les corps ---
  /** Un second visage, avec sa propre image : chacun dort ou s'éveille à son tour. */
  const visageNeuf = (v) => {
    const n = Object.assign(Object.create(Object.getPrototypeOf(v)), { visages: v.visages, masques: v.masques, tampon: v.tampon, canvas: toile(v.canvas.width, v.canvas.height), cle: "" });
    n.texture = texture(n.canvas); n.texture.flipY = false;
    return n;
  };
  const C = new Map(); // les corps chargés
  function installer(id, robot, visage) {
    const m = memo.corps[id], groupe = new THREE.Group(), vitres = [], lumieres = [];
    robot.groupe.scale.setScalar(ECHELLE); groupe.add(robot.groupe); scene.add(groupe); groupe.visible = !dehors;
    robot.groupe.traverse((n) => { if (n.isLight) lumieres.push(n); if (n.isMesh && n.material.emissiveMap === visage.texture) vitres.push(n.material); });
    const c = { id, def: corpsDe(id), robot, visage, groupe, vitres, lumieres, eclat: id === actif ? 1 : 0, x: m.x, z: m.z, cap: m.cap, charge: m.charge, vitesse: 0, phase: 0, route: [], lieu: null, arrive: null, emote: null, te: 0, regard: [0, 0], monte: 0, recul: 0 };
    robot.lampe.color.set(ECRANS[0].lumiere.couleur);
    C.set(id, c); veilleuses();
    return c;
  }
  const veilleuses = () => { for (const c of C.values()) for (const l of c.lumieres) l.visible = c.id === actif; };
  const premier = await chargerRobot(modele, source); // LMG-A02 : son visage sert de modèle aux autres
  fondre(premier.groupe, mobilesDuCorps(premier));
  installer("a02", premier, premier.visage);
  { const v = visageNeuf(premier.visage); installer("d01", construireDrone(v), v); }
  const cles = { a01: "personnage", r01: "vrai" }, attendus = new Map();
  const attendre = (id) => {
    if (!attendus.has(id)) {
      const v = visageNeuf(premier.visage), m = MODELES.find((x) => x.cle === cles[id]);
      attendus.set(id, chargerModele(m, modele, { visage: v }, source).then((r) => { if (m.anime) fondre(r.groupe, mobilesDuCorps(r)); return installer(id, r, v); }).catch((e) => { console.error(e); attendus.delete(id); throw e; }));
    }
    return attendus.get(id);
  };
  if (cles[actif]) await attendre(actif).catch(() => { actif = "a02"; C.get("a02").eclat = 1; veilleuses(); });
  // Le visage du vaisseau, sur tous les écrans du bord ; quand il est ailleurs, ils disent où on en est.
  const visageBord = visageNeuf(premier.visage), etatBord = toile(512, 384), etatTexture = texture(etatBord);
  etatTexture.flipY = false;
  let eclatBord = actif === "navire" ? 1 : 0, ecritBord = "";

  const L = () => C.get(actif); // le corps éveillé, ou rien s'il est dans le vaisseau
  const focus = { x: 0, z: -230 }; // ce que regarde le vaisseau
  let soin = null; // au jardin : { quoi, bac, t, k }
  let port = null, pesanteur = true; // à la soute : { id, etape, t, base } de la caisse qu'il porte
  let barre = barreNeuve(), barreNavire = false, enPilote = false, cache = []; // la barre, pendant un voyage
  let envoi = null, travail = null, eclair = 0, humeur = null, humeurFin = 0, zoom = null, cote = null;
  const touches = new Set(), pointeur = { actif: 0, x: 0, y: 0 };

  // --- marcher ---
  const FIXES = [...VIDES, ...MEUBLES].map((r) => elargir(r, ENCOMBRE));
  const dormeurs = () => [...C.values()].filter((c) => c.id !== actif).map((c) => elargir([c.x - 28, c.x + 28, c.z - 28, c.z + 28], ENCOMBRE));
  const occupe = () => !!(envoi || travail || soin || (port && port.etape !== "porte"));
  const charge = () => { if (!port) return false; annoncer("Il a une caisse dans les bras : qu’il la range d’abord."); return true; };
  function aller(x, z, lieu = null) {
    const c = L();
    if (!c || occupe()) return false;
    if (pilote()) relacher(); c.emote = null; c.arrive = null; c.lieu = lieu;
    // Un corps endormi en travers du chemin ? Il passe à côté, ou l'enjambe s'il n'y a pas la place.
    const but = { x, z }, arrive = (r) => { const f = r.at(-1) ?? c; return Math.hypot(f.x - x, f.z - z) < 6; };
    let r = trajet(c, but, [...FIXES, ...dormeurs()], BORNES);
    if (!arrive(r)) { const s = trajet(c, but, FIXES, BORNES); if (arrive(s) || lieu) r = s; }
    c.route = r;
    if (!r.length && lieu) arriver(c);
    return r.length > 0;
  }
  function arriver(c) {
    c.arrive = c.lieu; c.lieu = null; c.te = 0;
    if (c.arrive?.texte) annoncer(c.arrive.texte);
    if (c.arrive?.trace) { decouvrir(c.arrive.trace); zoom = 760; cote = (c.arrive.trace.vue ?? 0) * RAD; } // de face : lui d'un côté, l'objet de l'autre
    if (c.arrive?.id === "barre") { sentir("excitement", 1.6); annoncer(route ? "Il tient la barre. Suivez les anneaux !" : `${c.arrive.texte} Choisissez une escale, sur la table des étoiles ou dans « Voyage ».`); tableau.maj(true); }
    if (c.arrive?.id === "table") zoom = 820;
    if (c.arrive?.prendre) { port = { id: c.arrive.prendre, etape: "prendre", t: 0 }; zoom = 900; tableau.maj(true); }
    if (c.arrive?.casier !== undefined && port) { port.etape = "poser"; port.t = 0; zoom = 760; cote = coteDe(c.arrive.casier) * .95; tableau.maj(true); }
    if (c.arrive?.id === "souvenir") { zoom = 600; cote = -.55 * coteDe(c.arrive.casier0); }
    if (c.arrive?.soin) { soin = { ...c.arrive.soin, t: 0, k: 0 }; tableau.maj(true); }
    if (c.arrive?.panne && energie.panne === c.arrive.panne) commencer();
  }
  const rentrer = () => { const c = L(); if (!c) return; const s = SOCLES[c.id]; annoncer(`${c.def.ref} retourne sur son socle.`); aller(s.x, s.z, { id: "socle", cap: s.cap, texte: `${c.def.ref} se recharge sur son socle.` }); };
  function jouer(e) { const c = L(); if (!c || occupe() || charge()) return; if (!c.robot.os.antenne && !c.robot.roule) return; c.route = []; c.lieu = c.arrive = null; c.emote = e; c.te = 0; annoncer(e.texte); }
  function sentir(v, s) { humeur = v; humeurFin = temps + s; }

  // --- s'envoyer dans un autre corps ---
  async function envoyer(id, puis = null) {
    if (occupe()) { annoncer("Une seconde : il finit ce qu’il fait."); return; }
    if (charge()) return;
    const non = refus(energie, actif, id);
    if (non) { annoncer(non); return; }
    if (id !== "navire" && !C.has(id)) {
      annoncer(`${corpsDe(id).ref} arrive…`);
      try { await attendre(id); } catch { annoncer(`${corpsDe(id).ref} n’a pas pu se charger.`); return; }
      if (occupe() || id === actif) return;
    }
    relacher();
    const de = L(), la = C.get(id), pts = cables(de ?? null, la ?? null).map((p) => new THREE.Vector3(...p));
    if (de) { de.route = []; de.lieu = de.arrive = null; de.emote = null; }
    let long = 0; const bornes3 = pts.map((p, i) => (long += i ? p.distanceTo(pts[i - 1]) : 0));
    envoi = { de: actif, vers: id, etape: "endort", t: 0, pts, bornes3, long, duree: reduit.matches ? .5 : borne(long / 1500, .9, 2.1), puis };
    touches.clear(); tableau.maj(true);
    annoncer(de ? `${de.def.ref} s’endort. Lemegéton file dans les câbles…` : "Lemegéton quitte le vaisseau…");
  }
  function voyager(dt) {
    if (!envoi) return;
    const v = envoi; v.t += dt;
    if (v.etape === "endort") {
      const k = borne(v.t / PHASES.endort, 0, 1), e = (1 - k) * (reduit.matches || k > .85 ? 1 : .75 + .25 * Math.sign(Math.sin(v.t * 40)));
      if (v.de === "navire") eclatBord = e; else C.get(v.de).eclat = e;
      if (k === 1) { v.etape = "voyage"; v.t = 0; if (v.de === "navire") eclatBord = 0; else C.get(v.de).eclat = 0; }
    } else if (v.etape === "voyage") {
      if (v.t >= v.duree) {
        actif = v.vers; veilleuses(); v.etape = "reveille"; v.t = 0; eclair = 1;
        zoom = actif === "navire" ? 2250 : 1130; if (actif === "navire") Object.assign(focus, { x: 0, z: -230 });
      }
    } else {
      const k = borne(v.t / PHASES.reveille, 0, 1);
      if (actif === "navire") eclatBord = k; else L().eclat = k;
      if (k === 1) {
        envoi = null;
        const d = corpsDe(actif);
        annoncer(actif === "navire" ? "Il est le vaisseau. Il voit tout d’en haut : cliquez sur une porte pour l’ouvrir, sur un corps pour le rejoindre." : `Lemegéton ouvre les yeux dans ${d.ref}. ${d.role}`);
        sentir("excitement", 1.6); retenir(); tableau.maj(true);
        if (v.puis) v.puis(); else if (L()?.robot.os.antenne) jouerMuet(GESTES[0]);
      }
    }
  }
  const jouerMuet = (e) => { const c = L(); c.emote = e; c.te = 0; };
  /** Où est la lumière dans les câbles, à la part k du trajet. */
  const surCable = (v, k, cible) => {
    const d = v.long * k * k * (3 - 2 * k); let i = 1;
    while (i < v.pts.length - 1 && v.bornes3[i] < d) i += 1;
    return cible.lerpVectors(v.pts[i - 1], v.pts[i], borne((d - v.bornes3[i - 1]) / Math.max(1, v.bornes3[i] - v.bornes3[i - 1]), 0, 1));
  };
  const lueur = new THREE.SpriteMaterial({ map: texture(toile(64, 64, (c) => { const d = c.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "#fff"); d.addColorStop(.25, "rgba(160,240,255,.85)"); d.addColorStop(1, "rgba(0,200,255,0)"); c.fillStyle = d; c.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const ame = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(lueur.clone()); s.material.opacity = 1 - i / 12; s.scale.setScalar(120 - i * 7); s.visible = false; scene.add(s); return s; });
  const eclat3 = new THREE.PointLight("#7fe9ff", 0, 620, 1); scene.add(eclat3);

  // --- les pannes ---
  function intervenir() {
    const p = energie.panne;
    if (!p) { annoncer("Tout va bien à bord."); return; }
    if (occupe()) { annoncer("Une seconde : il finit ce qu’il fait."); return; }
    if (charge()) return;
    const id = corpsPour(p, actif);
    if (id !== actif) { envoyer(id, intervenir); return; }
    if (id === "navire") { commencer(); return; }
    annoncer(`${corpsDe(id).ref} s’en occupe.`);
    aller(POSTES[p].x, POSTES[p].z, { id: "poste", panne: p, cap: POSTES[p].cap });
  }
  function commencer() { travail = { panne: energie.panne, t: 0, k: 0 }; const c = L(); if (c) { c.x = POSTES[travail.panne].x; c.z = POSTES[travail.panne].z; cote = POSTES[travail.panne].vue * RAD; } annoncer(PANNES[travail.panne].texte); }
  function travailler(dt) {
    if (!travail) return;
    const c = L();
    if (c && c.arrive && Math.abs(angle(c.arrive.cap - c.cap)) > 4) return; // il se tourne d'abord
    travail.t += dt; travail.k = borne(travail.t / PANNES[travail.panne].duree, 0, 1);
    if (travail.k < 1) return;
    const p = travail.panne; travail = null;
    if (reparer(energie, actif)) {
      annoncer(`${PANNES[p].fini} Merci !`); sentir("love", 2.4);
      for (const n of noter("reparer")) if (n.niveau) annoncer(`${PANNES[p].fini} Votre amitié grandit : ${n.niveau.nom.toLowerCase()} ! Son cadeau vous attend dans sa chambre.`);
    }
    if (c) { c.arrive = null; if (c.robot.os.antenne) jouerMuet(GESTES[3]); }
    retenir(); tableau.maj(true);
  }

  // --- les traces de l'équipage, et les escales ---
  function decouvrir(t) {
    annoncer(`${t.titre}. ${t.texte}`);
    if (memo.traces.has(t.id)) return;
    memo.traces.add(t.id); noter("trace"); sentir("surprise", 1.8); retenir(); tableau.maj(true);
  }
  function regarder(id) {
    const t = TRACES.find((x) => x.id === id);
    if (dehors) voirDehors(false);
    if (actif === "navire") { Object.assign(focus, { x: t.x, z: t.z }); zoom = 900; decouvrir(t); } else if (occupe()) annoncer("Une seconde : il finit ce qu’il fait."); else aller(t.x, t.z, { id: "trace", cap: t.cap, trace: t });
  }
  function partir(id) {
    if (route || id === memo.escale) { annoncer(route ? `En route vers ${nomDe(route.vers)}.` : `Nous y sommes déjà : ${nomDe(id)}.`); return; }
    barre = barreNeuve(); route = { de: memo.escale, vers: id, k: 0, moteurs: energie.reseau.propulsion, coupe: false }; energie.reseau.propulsion = true;
    dehors3.lieu(id); annoncer(`Moteurs allumés. En route vers ${nomDe(id)}.`); retenir(); tableau.maj(true);
  }
  // --- la barre ---
  const tient = () => !envoi && (actif === "navire" ? barreNavire : L()?.arrive?.id === "barre"), pilote = () => tient() && !!route && !dehors;
  function relacher() { barreNavire = false; const c = L(); if (c?.arrive?.id === "barre") c.arrive = null; }
  /** Un corps endormi entre la caméra et ce casier ? */
  const devantVue = (q, s) => { const dx = camera.position.x - s.x, dz = camera.position.z - s.z, k = borne(((q.x - s.x) * dx + (q.z - s.z) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(q.x - s.x - dx * k, q.z - s.z - dz * k) < 130; };
  const aLaBarre = () => [...C.values()].filter((q) => Math.hypot(q.x - BARRE.px, q.z - BARRE.z) < 90);
  /** Prendre la barre, ou la lâcher. */
  function tenirBarre() {
    if (tient()) { relacher(); annoncer("Il lâche la barre. Le vaisseau garde le cap tout seul."); tableau.maj(true); return; }
    if (dehors) voirDehors(false);
    if (occupe()) { annoncer("Une seconde : il finit ce qu’il fait."); return; }
    if (charge()) return;
    // Un corps capable dort déjà à la barre ? Autant s'y envoyer que se poser dessus.
    const id = actif === "navire" ? actif : aLaBarre().find((c) => c.id !== actif && pilotePour(c.id) === c.id)?.id ?? pilotePour(actif);
    if (id !== actif) { envoyer(id, tenirBarre); return; }
    if (id === "navire") { barreNavire = true; Object.assign(focus, { x: BARRE.px, z: BARRE.z }); zoom = 1130; annoncer(route ? "Il est le vaisseau : il tient sa propre barre. Suivez les anneaux !" : "Il est le vaisseau, et tient sa propre barre. Choisissez une escale."); tableau.maj(true); return; }
    annoncer("Il va prendre la barre."); aller(BARRE.px, BARRE.z, LIEUX.find((l) => l.id === "barre"));
  }
  function piloter(dt) {
    const oui = pilote();
    if (oui !== enPilote) { enPilote = oui; orbite.enabled = !oui; Object.assign(orbite, oui ? { minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity, maxPolarAngle: 1.7 } : dehors ? {} : { minAzimuthAngle: -1.25, maxAzimuthAngle: 1.25, maxPolarAngle: 1.35 }); if (oui) { zoom = cote = null; pointeur.actif = 0; } else if (!dehors) vueDepart(); tableau.maj(true); }
    if (!oui) return;
    const cx = (touches.has("right") ? 1 : 0) - (touches.has("left") ? 1 : 0), cy = (touches.has("up") ? 1 : 0) - (touches.has("down") ? 1 : 0);
    if (cx || cy) pointeur.actif = 0;
    const ordre = cx || cy ? [cx, cy] : pointeur.actif ? [(pointeur.x * 1.15 - barre.x) * 5, (pointeur.y * 1.15 - barre.y) * 5] : [0, 0], fait = barrer(barre, dt, ordre, borne(force.propulsion * 1.15, 0, 1));
    if (fait === null) return;
    passerelle.signaler(fait);
    if (fait) { memo.anneaux += 1; energie.cellules = Math.min(BONBONNES_MAX, energie.cellules + ANNEAUX.rend); }
    tableau.maj(true);
  }

  const nomDe = (id) => { const e = escaleDe(id); return id === "large" ? "le large" : e.long ?? e.label; };
  function naviguer(dt) {
    if (!route) return;
    route.k = Math.min(1, route.k + dt / TRAVERSEE * borne(force.propulsion * 1.15, 0, 1) * (pilote() ? 1 + ANNEAUX.elan * barre.elan : 1));
    if (!energie.reseau.propulsion && !route.coupe) { route.coupe = true; annoncer("Moteurs coupés en pleine route : le vaisseau dérive. Rallumez la propulsion pour repartir."); tableau.maj(true); } else if (energie.reseau.propulsion) route.coupe = false;
    if (route.k < 1) return;
    const { vers: id, moteurs } = route, neuve = !memo.escales.has(id); route = null; memo.escale = id; memo.escales.add(id);
    if (!moteurs) energie.reseau.propulsion = false;
    annoncer(`${nomDe(id)[0].toUpperCase()}${nomDe(id).slice(1)}. ${barre.vus ? `Anneaux : ${barre.passes} sur ${barre.vus}. ` : ""}${escaleDe(id).texte}${neuve ? " Une caisse attend à la soute." : ""}`);
    if (barre.passes) noter("barre");
    if (neuve) { noter("escale"); sentir("surprise", 2); }
    retenir(); tableau.maj(true);
  }
  /** Où est chaque escale : l'ancienne file derrière, la nouvelle arrive de devant. Dehors, elles sont plus hautes, pour qu'on les voie. */
  function placerCiel() {
    const k = route?.k ?? 0, part = borne(k / .3, 0, 1) ** 2, vient = 1 - (1 - borne((k - .66) / .34, 0, 1)) ** 3;
    for (const e of ESCALES) {
      const d = route ? (e.id === route.de ? -17000 * part : e.id === route.vers ? 17000 * (1 - vient) : null) : e.id === memo.escale ? 0 : null, visible = d !== null && Math.abs(d) < 15500;
      if (e.id === "large") { for (const a of astres) a.visible = visible; ciel.groupe.position.x = 0; for (const a of astres) { a.userData.x0 ??= a.position.x; if (a !== astres[1]) a.position.x = a.userData.x0 + (d ?? 0); } continue; }
      const l = visible ? dehors3.lieu(e.id) : null;
      if (l) { l.g.position.set((dehors ? 2000 : -1500) + d, dehors ? 800 : -1750, dehors ? -7000 : -5400); l.animer(reduit.matches ? 40 : temps + 40, reduit.matches); }
      for (const o of dehors3.monde.children) if (o === l?.g) o.visible = true;
    }
    const garde = ESCALES.map((e) => (route ? e.id === route.de || e.id === route.vers : e.id === memo.escale) && e.id !== "large" ? dehors3.lieu(e.id)?.g : null);
    for (const o of dehors3.monde.children) if (!garde.includes(o) || Math.abs(o.position.x) > 15500) o.visible = false;
    return route ? Math.min(part, 1 - borne((k - .7) / .3, 0, 1)) : 0;
  }
  const CENTRE = new THREE.Vector3(200, 160, -300); // le milieu du vaisseau
  function voirDehors(oui = !dehors) {
    if (oui === dehors) return;
    dehors = oui; zoom = cote = null;
    dehors3.toit.visible = oui; for (const l of feux) l.visible = oui; scene.environmentIntensity = oui ? 1.1 : .4; for (const p of [couloir, baie, machines, soute]) p.racine.visible = !oui; /* le jardin se voit à travers sa serre */ traces.racine.visible = !oui; for (const c of C.values()) c.groupe.visible = !oui || ["jardin", "passerelle"].includes(pieceDe(c.x, c.z));
    Object.assign(orbite, oui ? { minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity, minPolarAngle: .35, maxPolarAngle: 2.3, minDistance: 2600, maxDistance: 8000 } : { minAzimuthAngle: -1.25, maxAzimuthAngle: 1.25, minPolarAngle: .12, maxPolarAngle: 1.35, minDistance: 300, maxDistance: 5200 });
    if (oui) { orbite.target.copy(CENTRE); camera.position.set(-1500, 1000, 2700); zoom = camera.aspect < 1 ? 5700 : 4700; } else { const c = L(); orbite.target.set(c?.x ?? focus.x, 150, c ? c.z * .75 - 20 : focus.z); vueDepart(); if (!c) zoom = 2250; }
    annoncer(oui ? `Dehors : ${escaleDe(memo.escale).texte}` : "De retour à bord."); tableau.maj(true);
  }

  // --- le jardin ---
  /** Soigner le bac i selon ce qu'il demande, ou lancer la balle à Mini-Titan (quoi = « balle »). */
  function jardiner(quoi, i = 0) {
    if (dehors) voirDehors(false);
    if (occupe()) { annoncer("Une seconde : il finit ce qu’il fait."); return; }
    const b = BACS[i], fait = quoi === "balle" ? "balle" : besoin(memo.jardin.bacs[i]);
    if (!fait) { if (actif === "navire") { Object.assign(focus, { x: b.x, z: b.z }); zoom = 1100; annoncer(`${b.texte} Il a tout ce qu’il lui faut.`); } else aller(b.px, b.z, { id: "plante", cap: b.cap, texte: `${b.texte} Il a tout ce qu’il lui faut, il pousse.` }); return; }
    if (fait === "balle" && (!titan.libre || !energie.reseau.jardin)) { annoncer(titan.libre ? "Mini-Titan dort : le jardin est éteint." : "Mini-Titan court déjà après la balle."); return; }
    if (charge()) return;
    const id = jardinierPour(fait, actif);
    if (id !== actif) { envoyer(id, () => jardiner(quoi, i)); return; }
    annoncer(fait === "balle" ? "Mini-Titan a vu la balle…" : `${corpsDe(id).ref} s’occupe du jardin.`);
    if (fait === "balle") aller(LANCER.x, LANCER.z, { id: "soin", cap: 0, soin: { quoi: fait, vers: loinDe(LANCER) } }); else aller(b.px, b.z, { id: "soin", cap: b.cap, soin: { quoi: fait, bac: i } });
  }
  const loinDe = (p) => Array.from({ length: 8 }, () => endroit()).sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z))[Math.floor(Math.random() * 3)];
  function soigner(dt) {
    for (const i of pousser(memo.jardin, dt, energie.reseau.jardin)) { annoncer(`${BACS[i].nom} : c’est mûr, on peut récolter.`); tableau.maj(true); }
    if (!soin) return;
    const c = L(), but = soin.vers ? Math.atan2(soin.vers.x - c.x, soin.vers.z - c.z) / RAD : c.arrive?.cap ?? c.cap;
    if (soin.vers && c.arrive) c.arrive.cap = but;
    if (Math.abs(angle(but - c.cap)) > 4) return;
    soin.t += dt; soin.k = borne(soin.t / SOINS[soin.quoi].duree, 0, 1);
    if (soin.k < 1) return;
    const { quoi, bac, vers: la } = soin; soin = null; c.arrive = null;
    if (quoi === "balle") titan.lancer({ x: c.x + Math.sin(c.cap * RAD) * 50, y: 150, z: c.z + Math.cos(c.cap * RAD) * 50 }, la);
    else {
      soignerBac(memo.jardin, energie, bac); annoncer(`${BACS[bac].nom} : ${SOINS[quoi].fini.toLowerCase()}`); sentir("love", 1.8);
      if (quoi === "recolter") noter("recolte");
    }
    retenir(); tableau.maj(true);
  }
  const caresserTitan = () => { if (titan.caresser()) { annoncer("Mini-Titan annonce : « opération validée »."); noter("titan"); } else annoncer("Chut, Mini-Titan dort."); };

  // --- la soute ---
  /** La prochaine caisse : LMG-A02 la prend au monte-charge et la porte à son casier. */
  function ranger() {
    if (dehors) voirDehors(false);
    if (occupe()) { annoncer("Une seconde : il finit ce qu’il fait."); return; }
    if (port) { versCasier(); return; }
    const id = enAttente(memo.escales, memo.souvenirs)[0];
    if (!id) { annoncer(memo.souvenirs.size === CAISSES.length ? "Tous les casiers sont pleins. Il connaît chaque souvenir par cœur." : "Rien à ranger. Chaque nouvelle escale laisse une caisse au monte-charge."); return; }
    if (actif !== "a02") { envoyer("a02", ranger); return; }
    if (!pesanteur) peser(true);
    annoncer(`Une caisse de ${escaleDe(id).label} l’attend au monte-charge.`);
    aller(QUAI.x, QUAI.pz, { id: "caisse", cap: 0, prendre: id });
  }
  const versCasier = () => { const i = CAISSES.indexOf(port.id); aller(CASIERS[i].x, CASIERS[i].pz, { id: "caisse", cap: 180, casier: i }); };
  /** Devant un casier, il se met à côté, vers le milieu de la pièce : on voit ce qu'il regarde. */
  const coteDe = (i) => (CASIERS[i].x < 440 ? 1 : -1), devant = (i) => [CASIERS[i].x + 60 * coteDe(i), CASIERS[i].pz];
  const auCasier = (i, texte = null) => aller(...devant(i), { id: "souvenir", cap: 180 + 35 * coteDe(i), texte, casier0: i });
  /** Un casier : le souvenir qu'il garde, ou le nom de celui qu'il attend. */
  function revoir(i) {
    if (dehors) voirDehors(false);
    const e = escaleDe(CAISSES[i]), q = CASIERS[i];
    if (!memo.souvenirs.has(e.id)) { if (memo.escales.has(e.id)) ranger(); else annoncer(`Ce casier attend un souvenir de ${e.label}. Il faut y aller.`); return; }
    const texte = `${e.souvenir.nom}. ${e.souvenir.texte}`;
    if (actif === "navire") { Object.assign(focus, { x: q.x, z: q.z }); zoom = 760; annoncer(texte); } else if (occupe()) annoncer("Une seconde : il finit ce qu’il fait."); else auCasier(i, texte);
  }
  function peser(oui = !pesanteur) {
    pesanteur = oui; annoncer(oui ? "La pesanteur revient. Tout retombe à peu près à sa place." : "Plus de pesanteur dans la soute : les caisses s’envolent, et lui aussi."); tableau.maj(true);
  }
  function baisserLevier() {
    if (dehors) voirDehors(false);
    if (occupe()) { annoncer("Une seconde : il finit ce qu’il fait."); return; }
    if (charge()) return;
    if (actif === "navire") { Object.assign(focus, { x: 480, z: 400 }); zoom = 1300; peser(); return; }
    annoncer("Il va au levier."); aller(LEVIER.px, LEVIER.z, { id: "levier", cap: 90 });
  }
  const PRISE = PRISES.caisse, PAUME = 10.6;
  const mainsSur = (b, ouvre = 0) => [-1, 1].map((s) => new THREE.Vector3(s * (CAISSE.demi / ECHELLE + PAUME + ouvre), b.y + CAISSE.y / ECHELLE, b.z));
  const doux = (t, a, b) => { const k = borne((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  /** Ses bras autour de la caisse : elle monte, il la porte, elle descend sur le socle, elle s'ouvre. */
  function porter(c, p, dt) {
    const bob = c.robot.os.torse.position.y, tenue = new THREE.Vector3(0, 70 / ECHELLE + bob, (54 * ECHELLE + CAISSE.demi * .86 + 8) / ECHELLE);
    const q = port, sol3 = (x, y, z) => c.robot.groupe.worldToLocal(new THREE.Vector3(x, y, z));
    if (q.etape === "porte") { q.base = tenue; p.prises = mainsSur(tenue); p.mains = [PRISE.main, PRISE.main]; p.tangage = Math.max(p.tangage, 2); return; }
    if (c.arrive && Math.abs(angle(c.arrive.cap - c.cap)) > 4) { if (q.etape === "poser") { q.base = tenue; p.prises = mainsSur(tenue); p.mains = [PRISE.main, PRISE.main]; } return; }
    const t = q.t += dt;
    if (q.etape === "prendre") {
      q.sol ??= sol3(QUAI.x, QUAI.y, QUAI.z);
      const k = doux(t, 1, 1.9), b = q.sol.clone().lerp(tenue, k); b.y = q.sol.y + (tenue.y - q.sol.y) * doux(t, 1, 1.75);
      p.pli = 1 - doux(t, 1.05, 1.8); p.tangage = -10 * (1 - k); p.prises = mainsSur(b, 16 * (1 - doux(t, .65, .95))); p.mains = t < .6 ? ["ouverte", "ouverte"] : [PRISE.main, PRISE.main];
      if (t > 1) q.base = b;
      if (t >= 1.95) { q.etape = "porte"; q.sol = null; c.arrive = null; versCasier(); annoncer(`Il la porte à son casier : ${escaleDe(q.id).label}.`); }
      return;
    }
    const i = CAISSES.indexOf(q.id), { x, z, h } = CASIERS[i]; q.sol ??= sol3(x, h, z);
    if (q.etape === "poser") {
      const k = doux(t, .05, .95), b = tenue.clone().lerp(q.sol, k); b.y = tenue.y + (q.sol.y - tenue.y) * doux(t, .3, .95); // d'abord devant, puis en bas : elle ne racle pas le socle
      p.pli = .45 * k * (1 - doux(t, 1.25, 1.7)); p.tangage = -9 * k;
      if (t < 1.3) p.prises = mainsSur(b, 20 * doux(t, 1, 1.25)); p.mains = t < 1 ? [PRISE.main, PRISE.main] : ["ouverte", "ouverte"];
      if (t < 1) q.base = b; else { q.base = null; q.pose = [x, h, z]; }
      if (t >= 1.75) { q.etape = "ouvrir"; q.t = 0; q.ouvre = 0; sentir("surprise", 1.6); }
      return;
    }
    q.ouvre = borne(t / 2, 0, 1); p.tangage = -10;
    if (q.ouvre < 1) return;
    const e = escaleDe(q.id); port = null; c.arrive = null; memo.souvenirs.add(e.id); noter("souvenir"); sentir("love", 2.4);
    const reste = enAttente(memo.escales, memo.souvenirs).length;
    annoncer(`${e.souvenir.nom}. ${e.souvenir.texte}${reste ? ` Encore ${reste} caisse${reste > 1 ? "s" : ""} en bas.` : ""}`); retenir(); tableau.maj(true); auCasier(i);
  }
  /** Où est la caisse, pour soute.js : au monte-charge, dans ses bras, ou sur son casier. */
  function laCaisse() {
    const r = -scene.position.y;
    if (!port) { const id = enAttente(memo.escales, memo.souvenirs)[0]; return id ? [{ id, x: QUAI.x, y: QUAI.y, z: QUAI.z, r: 0, ouvre: 0 }, true] : [null, false]; }
    if (port.pose) { const [x, y, z] = port.pose; return [{ id: port.id, x, y, z, r: 0, ouvre: port.ouvre ?? 0 }, false]; }
    if (!port.base) return [{ id: port.id, x: QUAI.x, y: QUAI.y, z: QUAI.z, r: 0, ouvre: 0 }, false];
    const c = C.get("a02"); c.groupe.updateWorldMatrix(true, true); const v = c.robot.groupe.localToWorld(port.base.clone());
    return [{ id: port.id, x: v.x - scene.position.x, y: v.y + r, z: v.z, r: c.cap * RAD, ouvre: 0 }, false];
  }

  // --- sa vie, quand personne ne commande ---
  const CAP = { arroser: (e) => jardiner("bac", e.id), recolter: (e) => jardiner("bac", e.id), balle: () => jardiner("balle"), souvenir: (e) => revoir(CAISSES.indexOf(e.id)), trace: (e) => regarder(e.id), lieu: (e) => visiter(LIEUX.find((l) => l.id === e.id)), corps: (e) => envoyer(e.id), danse: () => jouer(GESTES[1]), tada: () => jouer(GESTES[3]), rentrer: () => rentrer(), panne: () => intervenir() };
  function vivre(dt) {
    const c = L(), occupe1 = occupe() || port || route || dehors || tient() || touches.size > 0 || !!(c && (c.route.length || c.lieu || c.emote || (c.arrive && !["socle"].includes(c.arrive.id) && c.te < 7)));
    const e = vie.vivre(dt, { pret: !occupe1, panne: energie.panne, actif, charge: c?.charge ?? 100, jardin: energie.reseau.jardin, baie: energie.reseau.baie, bacs: memo.jardin.bacs, titan: titan.libre, souvenirs: memo.souvenirs, traces: memo.traces });
    if (!e) return;
    seul = true; dire.setAttribute("aria-live", "off"); CAP[e.faire](e); annoncer(`« ${e.pensee} »`);
  }
  function laisserVivre(oui = !vie.libre) { vie.libre = memo.vie = oui; annoncer(oui ? "Il vit sa vie à bord. Au moindre geste, il vous écoute." : "Il attend vos demandes."); retenir(); tableau.maj(true); }

  // --- commandes ---
  function regler(quoi, id) {
    if (quoi === "regime") { energie.regime = id; annoncer(REGIMES.find((r) => r.id === id).texte); }
    else {
      const r = RESEAUX.find((x) => x.id === id); energie.reseau[id] = !energie.reseau[id];
      annoncer(energie.reseau[id] ? `${r.label} : énergie rétablie.` : r.sans);
      if (demande(energie) > donne(energie)) annoncer(`${r.label} allumé. Le bord dépense plus que le noyau ne donne : les bonbonnes se vident.`);
    }
    retenir(); tableau.maj(true);
  }
  const visiter = (l) => { if (dehors) voirDehors(false); if (actif === "navire") { Object.assign(focus, { x: l.x, z: l.z }); zoom = 1300; annoncer(l.texte); } else if (occupe()) annoncer("Une seconde : il finit ce qu’il fait."); else if (["barre", "pupitre"].includes(l.id) && charge()) return; else { annoncer(`En route : ${l.label.toLowerCase()}.`); aller(l.x, l.z, l); } };
  const versPiece = (id) => { const l = { baie: { x: -480, z: -360 }, machines: { x: 330, z: -300 }, jardin: { x: -520, z: 385 }, soute: { x: 440, z: 400 }, passerelle: { x: 1230, z: -40 }, couloir: { x: 0, z: 40 } }[id]; if (l) visiter({ ...l, id, cap: 0, label: { baie: "la baie des corps", machines: "la salle des machines", jardin: "le jardin", soute: "la soute", passerelle: "la passerelle", couloir: "le couloir" }[id], texte: { baie: "La baie des corps : chacun a son socle, où il dort et se recharge.", machines: "La salle des machines : le noyau Nitro et ses dix bonbonnes.", jardin: "Le jardin, sous sa serre : ce qui y pousse nourrit les bonbonnes.", soute: "La soute : une caisse par escale, et un souvenir dans chaque casier.", passerelle: "La passerelle : la barre, la table des étoiles, et tout le ciel devant.", couloir: "Le couloir relie toutes les pièces du bord." }[id] }); };
  const vueDepart = () => { zoom = null; camera.position.copy(orbite.target).add(DEPART); if (camera.aspect < 1) camera.position.sub(orbite.target).multiplyScalar(1.35).add(orbite.target); };
  const tableau = construireTableau(figure, {
    tenirBarre, jardiner, ranger, revoir, baisserLevier, regarder, partir, voirDehors, souvenirs: memo.souvenirs, traces: memo.traces, escales: memo.escales,
    etat: () => ({ tient: tient(), barre: route ? barre : null, anneaux: memo.anneaux, dehors, route, escale: memo.escale, actif, energie, envoi, travail: travail ?? soin ?? (occupe() ? port : null), port, pesanteur, panneEnCours: !!travail, jardin: memo.jardin, corps: Object.fromEntries(CORPS.map((c) => [c.id, C.get(c.id) ?? memo.corps[c.id] ?? null])), amitie: NIVEAUX[jeu.niveau()].nom, vie: vie.libre }), laisserVivre,
    envoyer, intervenir, regler, visiter, versPiece, rentrer, jouer, gestes: GESTES, vueDepart, cadrer: () => cadrer(),
  });
  figure.addEventListener("pointerdown", joueur, true); figure.addEventListener("keydown", joueur, true); figure.addEventListener("click", joueur, true);
  const retenir = () => {
    if (!memo.ecriture) return;
    // Un voyage ne se retient pas : au retour, les moteurs sont comme avant le départ.
    const e = { vie: memo.vie, actif, energie: route ? { ...energie, reseau: { ...energie.reseau, propulsion: route.moteurs } } : energie, jardin: memo.jardin, anneaux: memo.anneaux, escale: memo.escale, traces: memo.traces, escales: memo.escales, souvenirs: memo.souvenirs, corps: Object.fromEntries(Object.keys(SOCLES).map((id) => [id, C.get(id) ?? memo.corps[id]])) }, t = JSON.stringify([memo.vie, actif, energie, memo.anneaux, memo.jardin.recoltes, memo.jardin.bacs.map((b) => [Math.round(b.pousse * 30), Math.round(b.eau * 12)]), memo.escale, memo.traces.size, memo.escales.size, memo.souvenirs.size, Object.values(e.corps).map((c) => [Math.round(c.x), Math.round(c.z), Math.round(c.charge)])]);
    if (t === retenu) return;
    retenu = t; ecrire(e);
  };

  // --- souris, doigt, clavier ---
  const rayon = new THREE.Raycaster(), souris = new THREE.Vector2(), planSol = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), touche = new THREE.Vector3();
  const viser = (e) => { const b = toile3.getBoundingClientRect(); souris.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); rayon.setFromCamera(souris, camera); };
  const loin = (o) => rayon.intersectObject(o, true)[0]?.distance ?? Infinity;
  let appui = null;
  toile3.addEventListener("pointerdown", (e) => { appui = { x: e.clientX, y: e.clientY }; zoom = cote = null; });
  toile3.addEventListener("wheel", () => { zoom = null; }, { passive: true });
  toile3.addEventListener("pointermove", (e) => { viser(e); Object.assign(pointeur, { actif: 4, x: souris.x, y: souris.y }); });
  toile3.addEventListener("pointerup", (e) => {
    if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 6 || e.button) { appui = null; return; }
    appui = null; viser(e);
    if (pilote()) return; // le doigt tient la barre
    if (dehors) { if (loin(dehors3.toit) < Infinity || loin(coque.racine) < Infinity) voirDehors(false); return; }
    const touche1 = [...C.values()].map((c) => [loin(c.groupe), c]).sort((a, b) => a[0] - b[0])[0];
    if (energie.panne && machines.cibles[energie.panne] && loin(machines.cibles[energie.panne]) < touche1[0]) { intervenir(); return; }
    const vue1 = [...traces.parId].map(([id, o]) => [loin(o.groupe), id]).sort((a, b) => a[0] - b[0])[0];
    if (vue1[0] < touche1[0] && !envoi) { regarder(vue1[1]); return; }
    const cap = [...passerelle.cibles.points].map(([id, q]) => [loin(q.groupe.children[2]), id]).sort((a, b) => a[0] - b[0])[0];
    if (cap[0] < touche1[0] && !envoi) { partir(cap[1]); return; }
    const vert = [[loin(passerelle.cibles.barre), () => { if (!tient()) tenirBarre(); }], [loin(passerelle.cibles.table), () => visiter(LIEUX.find((l) => l.id === "table"))], [loin(titan.racine), caresserTitan], ...jardin.bacs.map((b, i) => [loin(b.groupe), () => jardiner("bac", i)]), [loin(soute.cibles.quai), ranger], [soute.cibles.caisse.visible ? loin(soute.cibles.caisse) : Infinity, ranger], [loin(soute.cibles.levier), baisserLevier], ...soute.casiers.map((q, i) => [loin(q.groupe), () => revoir(i)])].sort((a, b) => a[0] - b[0])[0];
    if (vert[0] < touche1[0] && !envoi) { vert[1](); return; }
    if (touche1[0] < Infinity) {
      if (touche1[1].id !== actif) { envoyer(touche1[1].id); return; }
      sentir("love", 2); annoncer("Il aime bien."); noter("caresse"); return;
    }
    if (actif === "navire" && !envoi) {
      const p = portes.filter((q) => !q.scellee).map((q) => [loin(q.groupe), q]).sort((a, b) => a[0] - b[0])[0];
      if (p[0] < Infinity) { p[1].tenue = !p[1].tenue; annoncer(p[1].tenue ? "Porte ouverte, à distance." : "Porte refermée."); return; }
    }
    if (rayon.ray.intersectPlane(planSol, touche)) {
      const { x, z } = touche;
      if (![COULOIR, BAIE, MACHINES, JARDIN, PASSERELLE, SOUTE].some((r) => dans(r, x, z))) return;
      if (actif === "navire") { Object.assign(focus, { x, z }); return; }
      if (occupe()) annoncer("Une seconde : il finit ce qu’il fait."); else { aller(x, z); annoncer("Il arrive !"); }
    }
  });
  toile3.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.shiftKey) touches.add("run"); else touches.delete("run");
    const c = e.key.length === 1 ? e.key.toLowerCase() : e.key, n = /^Digit([1-5])$/.exec(e.code)?.[1];
    if (n) { if (!e.repeat) envoyer(CORPS[n - 1].id); }
    else if (c === "r") { if (!e.repeat) intervenir(); }
    else if (c === "v") { if (!e.repeat) voirDehors(); }
    else if (c === "i") { if (!e.repeat) tableau.ouvrir(); }
    else if (c === "b") { if (!e.repeat) tenirBarre(); }
    else if (c === "Escape" && tient()) tenirBarre();
    else if (pilote() && TOUCHES[c]) touches.add(TOUCHES[c]);
    else if (c === "Escape") { const l = L(); if (l && !occupe()) { l.route = []; l.lieu = null; } }
    else if (TOUCHES[c]) { touches.add(TOUCHES[c]); const l = L(); if (l && !occupe()) { l.route = []; l.lieu = l.arrive = null; l.emote = null; } }
    else return;
    e.preventDefault();
  });
  toile3.addEventListener("keyup", (e) => { if (!e.shiftKey) touches.delete("run"); touches.delete(TOUCHES[e.key.length === 1 ? e.key.toLowerCase() : e.key]); });
  toile3.addEventListener("blur", () => touches.clear());

  // --- une image ---
  let temps = 0, tic = 0, cligne = 2, ecritA = 0, scan = 0;
  const cible = new THREE.Vector3(), ecart = new THREE.Vector3(), tete = new THREE.Vector3(), pt = new THREE.Vector3();

  function deplacer(c, dt) {
    const camCap = Math.atan2(camera.position.x - orbite.target.x, camera.position.z - orbite.target.z) / RAD;
    let max = c.def.vitesse * allure(c.charge) * (touches.has("run") ? 1.6 : 1), d = occupe() || pilote() ? null : directionClavier(touches, camCap);
    if (!d && c.route.length && !occupe()) {
      const p = c.route[0], ex = p.x - c.x, ez = p.z - c.z, e = Math.hypot(ex, ez);
      if (e < 6) { c.route.shift(); if (!c.route.length) arriver(c); } else {
        d = { dx: ex / e, dz: ez / e };
        const reste = c.route.reduce((l, q, i) => l + Math.hypot(q.x - (i ? c.route[i - 1].x : c.x), q.z - (i ? c.route[i - 1].z : c.z)), 0);
        if (reste > 420) max *= 1.5;
        if (c.route.length === 1) max = Math.min(max, 40 + e * 3);
      }
    }
    const v0 = c.vitesse;
    if (d) {
      const a = angle(Math.atan2(d.dx, d.dz) / RAD - c.cap);
      c.cap += borne(a, -430 * dt, 430 * dt);
      c.vitesse = vers(c.vitesse, max * borne(1.3 - Math.abs(a) / 80, 0, 1), 1 - Math.exp(-dt * (c.robot.roule ? 5 : 9)));
      const n = { x: c.x + d.dx * c.vitesse * dt, z: c.z + d.dz * c.vitesse * dt }, ici = (r, x, z) => x > r[0] + .5 && x < r[1] - .5 && z > r[2] + .5 && z < r[3] - .5;
      // Le chemin calculé évite déjà tout ; au clavier, il glisse le long des murs.
      const rects = c.route.length ? [] : [...FIXES, ...dormeurs()].filter((r) => !ici(r, c.x, c.z)), libre = (x, z) => x >= BORNES[0] && x <= BORNES[1] && !rects.some((r) => ici(r, x, z));
      if (libre(n.x, n.z)) { c.x = n.x; c.z = n.z; } else if (libre(n.x, c.z)) c.x = n.x; else if (libre(c.x, n.z)) c.z = n.z; else c.vitesse = 0;
    } else {
      c.vitesse = vers(c.vitesse, 0, 1 - Math.exp(-dt * 11)); if (c.vitesse < 1) c.vitesse = 0;
      if (c.arrive) c.cap += borne(angle(c.arrive.cap - c.cap), -300 * dt, 300 * dt);
    }
    return (c.vitesse - v0) / Math.max(dt, .001) / 1000;
  }

  /** La pose d'un corps : endormi, il baisse la tête ; éveillé, il marche, travaille ou regarde. */
  function animerCorps(c, dt) {
    const eveille = c.id === actif, accel = eveille ? deplacer(c, dt) : (c.vitesse = 0);
    const p = { lacet: 0, tangage: 0, bras: [{}, {}], ampleur: 0, phase: 0, accel, t: temps, calme: reduit.matches, eveil: eveille && c.eclat > .3 ? 1 : 0, allant: c.vitesse / 240 };
    let visage = energie.panne && energie.stabilite < 40 ? "confusion" : "joy", vif = 0;
    c.monte = 0; c.recul = 0;
    if (!eveille || envoi) { p.tangage = -16 * (1 - c.eclat); visage = c.eclat > .75 ? "surprise" : "sleepy"; } else {
      if (c.vitesse > 2) {
        const v = c.vitesse / 150; p.ampleur = borne(10 + 17 * v, 0, 30);
        c.phase += Math.min(c.vitesse / (304 * Math.sin(p.ampleur * RAD) * ECHELLE), 2.9) * 2 * Math.PI * dt;
      }
      p.phase = c.phase;
      if (c.emote) {
        c.te += dt; const e = c.emote, q = poseEmote(e, c.te);
        Object.assign(p, { bras: q.armPoses, lacet: q.headYaw, tangage: q.headPitch, pli: q.crouch, contact: e.contact === true, mains: mainsDuGeste(e, c.te) }); vif = 1;
        if (!c.robot.roule) c.monte = q.jump * ECHELLE;
        if (e.visage) visage = e.visage;
        if (c.te >= e.duree) c.emote = null;
      } else if (travail) { visage = "confusion"; if (gestePanne(c, p)) vif = 1; } else if (soin) {
        visage = "love"; p.tangage = -5; const lance = soin.quoi === "balle", k = soin.k;
        p.bras = lance ? [{ pitch: k < .55 ? 170 * k / .55 : 170 - 110 * (k - .55) / .45, roll: 6, coude: k < .55 ? 40 : 0 }, {}] : [{ pitch: 66 + 6 * Math.sin(temps * 3), roll: 4, coude: 12 }, { pitch: 66 + 6 * Math.sin(temps * 3 + 1), roll: 4, coude: 12 }]; p.mains = lance ? ["poing", null] : ["poing", "poing"]; vif = lance ? 1 : 0;
      } else if (c.arrive) {
        c.te += dt; const id = c.arrive.id;
        if (id === "socle") { visage = "sleepy"; p.tangage = -7; } else if (id === "pupitre") { p.bras = [{ pitch: 66 + 5 * Math.sin(temps * 3), roll: 6, coude: 30 }, { pitch: 66 + 5 * Math.cos(temps * 2.6), roll: 6, coude: 30 }]; p.tangage = 6; } else if (id === "noyau") { visage = "love"; p.tangage = 14; p.lacet = 12 * Math.sin(temps * .6); } else if (id === "colonne") { visage = "surprise"; p.tangage = 18; } else if (id === "bassin" || id === "plante") { visage = "love"; p.tangage = -9; } else if (id === "menhir") { visage = "surprise"; p.tangage = 5; } else if (id === "table") { visage = "surprise"; p.tangage = -8; } else if (id === "fauteuil" || id === "souvenir") visage = "love"; else if (id === "levier") { const k = borne(c.te / .45, 0, 1); p.bras = [{ pitch: 78 * k, roll: 5, stretch: .15 * k }, {}]; p.mains = ["poing", null]; if (c.te > .6) { c.arrive = null; peser(); } } else if (id === "barre") {
          const a = barre.angle; visage = route ? (barre.elan > .6 ? "excitement" : "joy") : "joy"; p.tangage = 2; p.lacet = route ? 10 * a : 0;
          if (c.id === "a02") { p.prises = [1, -1].map((s) => c.robot.groupe.worldToLocal(pt.set(BARRE.x - 26, 112 - Math.sin(a) * 27 * s, BARRE.z + Math.cos(a) * 27 * s).clone())); p.mains = ["poing", "poing"]; } else p.bras = [{ pitch: 62 + 18 * a, roll: 4 }, { pitch: 62 - 18 * a, roll: 4 }];
        }
      } else if (c.vitesse < 5) {
        // Il regarde le pointeur, sinon vous.
        c.robot.os.tete.getWorldPosition(tete); tete.y += 50;
        if (pointeur.actif) { rayon.setFromCamera(souris.set(pointeur.x, pointeur.y), camera); rayon.ray.at(Math.max(120, camera.position.distanceTo(tete) - 260), cible); } else cible.copy(camera.position);
        ecart.copy(cible).sub(tete);
        const l = angle(Math.atan2(ecart.x, ecart.z) / RAD - c.cap), h = Math.atan2(ecart.y, Math.hypot(ecart.x, ecart.z)) / RAD, k = Math.abs(l) < 125 ? 1 : 0;
        p.lacet = l * .8 * k; p.tangage = h * .7 * k;
        c.regard = [vers(c.regard[0], borne(l / 40, -1, 1) * k, .15), vers(c.regard[1], borne(-h / 40, -1, 1) * k, .15)];
      }
      if (humeur && temps < humeurFin) visage = humeur;
    }
    // Sans pesanteur, il quitte le sol de la soute.
    c.leger = vers(c.leger ?? 0, !pesanteur && !c.def.vole && pieceDe(c.x, c.z) === "soute" ? 1 : 0, 1 - Math.exp(-dt * (pesanteur ? 6 : 1.6)));
    if (c.leger > .01) { c.monte += c.leger * (48 + (reduit.matches ? 0 : 9 * Math.sin(temps * 1.1 + c.x))); p.ampleur *= 1 - .7 * c.leger; if (!c.emote && !(c.arrive?.id === "levier")) p.bras = [{ roll: 9 + 40 * c.leger, coude: 16 * c.leger }, { roll: 9 + 40 * c.leger, coude: 16 * c.leger }]; if (eveille && c.eclat > .8) visage = "excitement"; }
    if (port && c.id === "a02") porter(c, p, dt);
    c.robot.poser(dt, { ...p, vif, monte: c.def.vole ? c.monte / ECHELLE : 0 });
    const socle = surSocle(c.id, c);
    c.charge = charger(c.charge, dt, { eveille, allant: c.vitesse / c.def.vitesse, socle: socle && energie.reseau.baie });
    c.groupe.position.set(c.x, (c.def.vole ? 0 : c.monte) + (socle ? 9 : 0), c.z - c.recul); c.groupe.rotation.y = c.cap * RAD;
    for (const m of c.vitres) m.emissiveIntensity = 1.25 * c.eclat;
    if (c.eclat > .01) c.visage.peindre(visage, ECRANS[0], { cligne: eveille && cligne < 0, regard: c.regard });
    const nuit = 1 - force[reseauDe(pieceDe(c.x, c.z))];
    if (eveille) c.robot.lampe.intensity = c.eclat * (c.def.vole ? 900 : 700) * (1 + 3.5 * nuit);
    if (c.robot.antenne) c.robot.antenne.peindre(eveille ? etatAntenne(ANTENNES.find((a) => a.type === "humeur") ?? ANTENNES[0], temps, { couleur: "#ffffff", force: 80 * c.eclat, humeur: visage, humeurs: HUMEURS }) : { c: "#ffffff", k: 0 }, nuit);
  }
  /** Son geste devant la panne ; vrai si la pose suit sans retard. */
  function gestePanne(c, p) {
    const { panne, k } = travail, t = travail.t;
    if (panne === "vanne") {
      const a = .8 * Math.sin(t * 2.4) * (1 - k * .3); travail.angle = -a - k * 3;
      p.prises = [1, -1].map((s) => c.robot.groupe.worldToLocal(pt.set(VANNE.x - 38, VANNE.y - Math.sin(a) * 25 * s, VANNE.z + Math.cos(a) * 25 * s).clone()));
      p.mains = ["poing", "poing"]; p.tangage = -2; return false;
    }
    if (panne === "disjoncteur") { const m = borne(k / .4, 0, 1), h = borne((k - .45) / .3, 0, 1); p.bras = [{ pitch: 64 * m + 38 * h, roll: 6, stretch: .25 * m }, {}]; p.mains = ["poing", null]; p.tangage = 6; return true; }
    if (panne === "fuite") { p.lacet = 34 * Math.sin(t * 2.2) * (1 - k); p.tangage = -7; p.bras = [{ pitch: 40 * k }, { pitch: 40 * k }]; return false; }
    // Le drone monte devant le conduit, y disparaît, travaille dans les étincelles et ressort.
    const haut = borne(k / .22, 0, 1), dedans = borne((k - .22) / .18, 0, 1) - borne((k - .75) / .15, 0, 1), bas = borne((k - .9) / .1, 0, 1);
    c.monte = (CONDUIT.y - (60 + 175) * ECHELLE) * haut * (1 - bas); c.recul = 255 * dedans;
    return false;
  }

  function ecrireBord() {
    const pc = Math.round(energie.stabilite), l = travail?.panne === "programme"
      ? ["RELANCE DU BORD", "", "> NOYAU      OK", `> MEMOIRE    ${travail.k > .4 ? "OK" : "..."}`, `> NAVIGATION ${travail.k > .8 ? "OK" : "..."}`, "", `${Math.round(travail.k * 100)} %`]
      : energie.panne === "programme" && Math.floor(temps * 1.5) % 2 ? ["ERREUR 3615", "", "PROGRAMME ARRETE", "", "OU EST LEME ?"]
        : ["GWEN HA STAR", "", `NOYAU    ${energie.regime.toUpperCase()}`, `DONNE ${donne(energie)}  PREND ${demande(energie)}`, `STABLE   ${pc} %`, `RESERVE  ${energie.cellules.toFixed(1)}/10`, "", energie.panne ? "! PANNE A BORD" : "TOUT VA BIEN"];
    const cle = l.join("|"); if (cle === ecritBord) return;
    ecritBord = cle;
    const c = etatBord.getContext("2d"); c.fillStyle = "#04100f"; c.fillRect(0, 0, 512, 384);
    c.font = '700 40px "Courier New", monospace'; c.textBaseline = "top";
    l.forEach((t, i) => { c.fillStyle = t.startsWith("!") || t.startsWith("ERREUR") ? "#ff5a4d" : i ? "#7dffb0" : "#ffd400"; c.fillText(t, 34, 26 + i * 43); });
    c.fillStyle = "rgba(0,0,0,.25)"; for (let y = 0; y < 384; y += 5) c.fillRect(0, y, 512, 2);
    etatTexture.needsUpdate = true;
  }

  const DIRE = { panne: (f) => PANNES[f.panne].texte, coupure: (f) => `Plus de réserve : le bord coupe un réseau. ${RESEAUX.find((r) => r.id === f.reseau).sans}`, "retour-normal": () => "Le noyau tremblait trop : Lemegéton l’a ramené en régime normal." };
  function image(dt) {
    temps += dt; pointeur.actif = Math.max(0, pointeur.actif - dt);
    cligne -= dt; if (cligne < -.13) cligne = 2 + (temps * 7.3 % 3.5);
    if (!envoi && !travail) for (const f of passer(energie, dt)) { annoncer(DIRE[f.id](f)); if (f.id === "panne") sentir("surprise", 2); retenir(); tableau.maj(true); }
    voyager(dt); travailler(dt); piloter(dt); naviguer(dt); soigner(dt); vivre(dt);
    if (seul) zoom = cote = null; // il se promène, le visiteur garde son point de vue
    for (const c of C.values()) animerCorps(c, dt);

    // L'énergie du bord : chaque réseau s'allume ou s'éteint pour de bon.
    for (const r of RESEAUX) force[r.id] = vers(force[r.id], energie.reseau[r.id] ? 1 : 0, 1 - Math.exp(-dt * 4));
    const hoquet = energie.panne === "disjoncteur" && !reduit.matches ? .75 + .25 * Math.sign(Math.sin(temps * 9) + Math.sin(temps * 5.3) + .8) : 1;
    for (const l of lampes) l.lumiere.intensity = l.force * force[l.reseau] * (l.reseau === "machines" ? hoquet : 1);
    for (const n of neons) n.matiere.emissiveIntensity = n.force * (.04 + .96 * force[n.reseau]);
    for (const [id, a] of Object.entries(baie.anneaux)) { const la = C.get(id), s = la && surSocle(id, la); a.matiere.emissive.set(!s ? "#ffb14a" : id === actif ? "#ffffff" : la.charge < 99 ? "#69d400" : "#35d6ff"); }
    eclair = Math.max(0, eclair - dt * 1.6);

    // La lumière qui file : c'est lui.
    const file = envoi?.etape === "voyage";
    ame.forEach((s, i) => { const k = file ? envoi.t / envoi.duree - i * .013 : -1; s.visible = file && k >= 0 && !(reduit.matches && i); if (s.visible) surCable(envoi, borne(k, 0, 1), s.position); });
    if (file) { eclat3.position.copy(ame[0].position); eclat3.intensity = 700; } else if (eclair > 0 && L()) { eclat3.position.set(L().x, 200, L().z + 60); eclat3.intensity = 900 * eclair; } else eclat3.intensity = 0;

    // Portes : elles s'ouvrent quand un corps éveillé approche.
    const c = L();
    for (const p of portes) {
      p.ouverture = vers(p.ouverture, !p.scellee && (p.tenue || (c && Math.hypot(c.x - p.x, c.z - p.z) < 235)) ? 1 : 0, 1 - Math.exp(-dt * (energie.reseau.couloir ? 6 : 2.4)));
      for (const b of p.battants) b.position.x = vers(b.userData.ferme, b.userData.ouvert, p.ouverture);
    }
    scan = vers(scan, travail?.panne === "fuite" ? borne(travail.k * 4, 0, 1) * (travail.k > .8 ? (1 - travail.k) * 5 : 1) : 0, 1 - Math.exp(-dt * 6));
    ciel.animer(reduit.matches ? 40 : temps + 40);
    const elan = placerCiel();
    couloir.animer(temps, { vue: scan });
    baie.animer(temps, { charges: Object.fromEntries([...C.values()].map((x) => [x.id, x.charge])), voyage: !!envoi });
    machines.animer(temps, { e: energie, geste: travail, calme: reduit.matches });
    { const m = c && pieceDe(c.x, c.z) === "jardin" ? c : null; jardin.animer(temps, { dt, bacs: memo.jardin.bacs, lumiere: force.jardin, dedans: dehors || !!m || (!c && focus.z > 160), soin, calme: reduit.matches });
      if (titan.animer(temps, dt, { maitre: m, lumiere: force.jardin, calme: reduit.matches }) === "rapportee") { annoncer("Mini-Titan rapporte la balle et annonce : « opération validée »."); noter("titan"); } }
    { const [caisse, auQuai] = laCaisse(); soute.animer(temps, { dt, caisse, auQuai, souvenirs: memo.souvenirs, pesanteur, lumiere: force.couloir, calme: reduit.matches }); }
    passerelle.animer(temps, { dt, escale: memo.escale, route, vues: memo.escales, barre: enPilote ? barre : null, lumiere: force.couloir, calme: reduit.matches });
    { const k = 1 - Math.exp(-dt * 3), r = ciel.groupe.rotation; r.y = dehors3.monde.rotation.y = vers(r.y, enPilote && !reduit.matches ? .11 * barre.x : 0, k); r.z = dehors3.monde.rotation.z = vers(r.z, enPilote && !reduit.matches ? -.08 * barre.y : 0, k); } // le nez tourne, le ciel glisse
    traces.animer(temps, reduit.matches);
    coque.animer(temps, { poussee: force.propulsion, elan, dt, calme: reduit.matches });

    // Écrans du bord : son visage s'il est le vaisseau, sinon l'état.
    if (temps - ecritA > .35) { ecritA = temps; ecrireBord(); }
    const la = eclatBord > .02, image3 = la && travail?.panne !== "programme" ? visageBord.texture : etatTexture;
    if (la) visageBord.peindre(humeur && temps < humeurFin ? humeur : envoi ? "sleepy" : energie.panne ? "confusion" : "joy", ECRANS[0], { cligne: cligne < 0, regard: [borne(focus.x / 700, -1, 1), 0] });
    for (const v of ecrans) { if (v.material.emissiveMap !== image3) { v.material.emissiveMap = image3; v.material.needsUpdate = true; } v.material.emissiveIntensity = image3 === visageBord.texture ? 1.3 * eclatBord : .9; }

    // Caméra : elle suit le corps éveillé, la lumière pendant le voyage, ou ce que regarde le vaisseau.
    if (enPilote) cible.set(YEUX.x + 420, AXE.y - 62, AXE.z); else if (dehors) cible.copy(CENTRE); else if (file) cible.set(ame[0].position.x, 170, ame[0].position.z * .7);  else if (seul && c) cible.set(c.x, 150 + (c.monte ?? 0) * .5, c.z * .75 - 20); else if (c?.arrive?.id === "table") cible.set(TABLE.x - 20, 110, TABLE.z); else if (c?.arrive?.id === "souvenir") { const q = CASIERS[c.arrive.casier0]; cible.set((c.x + 2 * q.x) / 3, 84, (c.z + 2 * q.z) / 3); } else if (c?.arrive?.trace) { const [x, y, z] = c.arrive.trace.o; cible.set((c.x + x) / 2, 105 + y * .15, (c.z + z) / 2); } else if (c) cible.set(c.x, 150 + (c.monte ?? 0) * .5, c.z * .75 - 20); else cible.set(focus.x, 120, focus.z);
    ecart.copy(cible).sub(orbite.target).multiplyScalar(1 - Math.exp(-dt * (file ? 5 : 2.8)));
    orbite.target.add(ecart); camera.position.add(ecart);
    if (enPilote) camera.position.lerp(pt.set(YEUX.x, AXE.y, AXE.z), 1 - Math.exp(-dt * 3.2)); // par ses yeux
    { const champ = vers(camera.fov, enPilote ? YEUX.champ : 34, 1 - Math.exp(-dt * 3.2)); if (Math.abs(champ - camera.fov) > .01) { camera.fov = champ; camera.updateProjectionMatrix(); } }
    // Dans sa tête, on ne la voit pas : les corps à la barre, éveillés ou non, passent sur un calque que la caméra ignore (sa lampe reste).
    const tete1 = enPilote && camera.position.distanceTo(pt.set(YEUX.x, AXE.y, AXE.z)) < 190 ? aLaBarre() : c?.arrive?.id === "souvenir" && !seul ? [...C.values()].filter((q) => q !== c && devantVue(q, CASIERS[c.arrive.casier0])) : [];
    if (tete1.length !== cache.length || tete1.some((q, i) => q !== cache[i])) { for (const [l, k] of [[cache, 0], [tete1, 1]]) for (const q of l) q.groupe.traverse((m) => { if (!m.isLight) m.layers.set(k); }); cache = tete1; }
    if (zoom) {
      ecart.copy(camera.position).sub(orbite.target); const d = ecart.length(), n = vers(d, zoom * (camera.aspect < 1 ? 1.35 : 1), 1 - Math.exp(-dt * 2.4));
      camera.position.copy(orbite.target).addScaledVector(ecart, n / d);
      if (Math.abs(n - d) < .4) zoom = null;
    }
    if (cote !== null) {
      ecart.copy(camera.position).sub(orbite.target); const a = Math.atan2(ecart.x, ecart.z), d = (cote - a) * (1 - Math.exp(-dt * 2.2));
      camera.position.copy(orbite.target).add(ecart.applyAxisAngle(camera.up, d));
      if (Math.abs(cote - a) < .01) cote = null;
    }
    orbite.update();
    for (const m of murs) m.groupe.visible = (camera.position.x - m.x) * m.nx + (camera.position.z - m.z) * m.nz > 0;
    astre.target.position.set(orbite.target.x, 0, orbite.target.z); astre.position.set(orbite.target.x - 380, 1250, orbite.target.z + 560);
    const tremble = energie.stabilite < 32 && energie.regime === "pousse" && !reduit.matches ? 1.6 : 0;
    scene.position.set(Math.sin(temps * 61) * tremble, Math.sin(temps * 53) * tremble, 0);
    tic = (tic + 1) % palier().ombres; rendu.shadowMap.needsUpdate = tic === 0;
    rendu.render(scene, camera);
    tableau.maj();
  }

  // --- taille, visibilité, boucle ---
  function cadrer() {
    const { clientWidth: l, clientHeight: h } = scene3; if (!l || !h) return;
    rendu.setSize(l, h, false); camera.aspect = l / h;
    const p = figure.querySelector("[data-panneau]"), feuille = p.clientWidth > l * .8;
    if (!p.hidden) camera.setViewOffset(l, h, feuille ? 0 : p.clientWidth / 2, feuille ? p.clientHeight / 2 : 0, l, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  scene3.prepend(toile3); scene3.querySelector("[data-attente]")?.remove();
  figure.querySelector("[data-panneau-i]").hidden = false;
  new ResizeObserver(cadrer).observe(scene3); cadrer();
  { const c = L(); orbite.target.set(c?.x ?? 0, 150, (c?.z ?? -230) * .75); vueDepart(); if (!c) { camera.position.sub(orbite.target).setLength(2250).add(orbite.target); } }
  let vue = true, avant = 0, garde = 0;
  window.addEventListener("pagehide", retenir);
  document.addEventListener("visibilitychange", () => { if (document.hidden) retenir(); });
  new IntersectionObserver(([e]) => { vue = e.isIntersecting; }).observe(scene3);
  rendu.setAnimationLoop((t) => {
    if (!vue || document.hidden) { avant = 0; return; }
    const dt = avant ? Math.min(.05, (t - avant) / 1000) : .016;
    if (avant && lent(t - avant)) {
      const m = palier().carte; rendu.setPixelRatio(etatAllure.finesse * palier().pixels); cadrer();
      if (astre.shadow.mapSize.x !== m) { astre.shadow.mapSize.setScalar(m); astre.shadow.map?.dispose(); astre.shadow.map = null; tic = -1; }
    }
    avant = t; image(dt);
    if (t - garde > 2000) { garde = t; retenir(); }
  });
  tableau.maj(true);
  annoncer(energie.panne ? PANNES[energie.panne].texte : "Bienvenue à bord. Cliquez sur un corps endormi : Lemegéton s’y envoie. Le « i » ouvre le tableau de bord.");
  // Les autres corps arrivent ensuite, l'un après l'autre.
  (async () => { for (const id of Object.keys(cles)) await attendre(id).catch(() => {}); tableau.maj(true); })();
  return { vie, laisserVivre, get seul() { return seul; }, soute, ranger, revoir, baisserLevier, peser, get port() { return port; }, passerelle, tenirBarre, get barre() { return barre; }, get pilote() { return enPilote; }, titan, jardin, jardiner, get soin() { return soin; }, traces, dehors3, regarder, partir, voirDehors, get route() { return route; }, C, energie, memo, envoyer, intervenir, aller, regler, visiter, rentrer, jouer, tableau, scene, camera, orbite, rendu, image, retenir, portes, get actif() { return actif; }, get envoi() { return envoi; }, get travail() { return travail; } };
}

// Lancement sur la page : la figure porte les adresses de ses ressources.
if (typeof document !== "undefined") {
  const figure = document.querySelector("[data-vaisseau]");
  if (figure) {
    demarrer(figure, { svg: figure.dataset.svg, modele: figure.dataset.modele })
      .then((n) => { figure.vaisseau = n; })
      .catch((e) => {
        console.error(e);
        const t = figure.querySelector("[data-attente]");
        if (t) t.innerHTML = 'La 3D n’a pas pu démarrer sur cet appareil. <a href="../espace/v2/">La pièce v2</a>, elle, marche partout.';
      });
  }
}
