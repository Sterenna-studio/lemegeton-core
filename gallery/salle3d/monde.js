// La salle de Lemegéton en vraie 3D (gallery/espace/3d/) : WebGL en temps réel avec three.js
// (gallery/vendor/three/, MIT). Nouvelle page, à côté des pièces en pseudo-3D (v1, v2, studio,
// animations), qui restent telles quelles.
//
// Elle part de la pièce telle qu'elle est enregistrée par la v2 (décor, objets, écran), sans jamais
// l'écrire, et se souvient à part de ce qu'on y change (memoire.js). Rien ne part sur un serveur.
//
// - glisser pour tourner autour, molette ou pincement pour s'approcher ;
// - clic sur le sol : Lemegéton y va, en contournant les meubles (espace/trajet.js) ;
// - flèches ou ZQSD, Maj, C, Espace, L, E, chiffres : comme dans la pièce v2 ;
// - la porte du fond mène au pont d'observation (pont.js) ;
// - LMG-A02 a de vraies mains : il porte les objets, lance un ballon, change de tête (manip.js),
//   et sort roulettes, patins ou réacteurs (pieds3d.js, P pour le suivant) ;
// - il vit sa vie quand on le laisse faire (vie.js), et tout se règle dans le panneau « i » (panneau.js).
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
import { PIEDS, piedsDe } from "../catalogues/pieds.js?v=70b074007e";
import { GESTES_MAINS } from "../catalogues/mains.js?v=c81c65a0ac";
import { BALLON, PRISES } from "../catalogues/prises.js?v=95849f7a87";
import { ENERGIE, jauge, niveauApres, vitesse as vitesseEnergie } from "../espace/energie.js?v=536a6c861c";
import { mainsDuGeste } from "./mains3d.js?v=3a9d2fea3c";
import { RAYON } from "./pieds3d.js?v=fcf436f736";
import { manipulations } from "./manip.js?v=36680cb244";
import { departSalle, ecrireSalle, lireSalle, oublierSalle, texteSalle } from "./memoire.js?v=27765f9fc0";
import { ENVIES, creerVie } from "./vie.js?v=0e6f252db3";
import { construirePanneau } from "./panneau.js?v=a671e2b834";
import { creerJeu, placesCadeaux } from "./jeu.js?v=9eee8ee0ef";
import { PANIER, ecartDe, jauge as jaugeTir, vert } from "./panier.js?v=7289b5994f";
import { construirePanier } from "./panier3d.js?v=1081aae912";
import { ANTENNE_CADEAU, GESTE_CADEAU, MISSIONS, NIVEAUX } from "../catalogues/missions.js?v=8eb3d4136c";
import { OBJETS } from "../catalogues/objets.js?v=b9e9aab0da";
import { gagner, gagnes } from "../espace/inventaire.js?v=5dffa25880";
import { fondre, mobilesDuCorps } from "./fusion.js?v=0cdbc6fee4";
import { PALIERS, depart as departAllure, suivreAllure } from "./allure.js?v=0dff9ff5b0";
import { chargerRobot } from "./robot3d.js?v=3dae1f0875";
import { BOUTON, BOUTON_A02 } from "./pose.js?v=197c4521b0";
import { MODELES, chargerModele } from "./modeles3d.js?v=27c7703088";
import { BORNES, CENTRE, CORPS, LIEUX, MEUBLES, MEUBLES_PONT, MINITEL, PLATEAU, PONT, R, SOCLE, TELESCOPE, VIDES } from "./plan.js?v=d78dce2e09";
import { construireSalle } from "./salle.js?v=b2b06c0682";
import { construireHolo } from "./holo.js?v=6be18a210e";
import { PROGRAMMES, SUR, programmeDe, surDe } from "../catalogues/programmes.js?v=1eb2b20667";
import { champFichier, creerLecteur, direFichier, partageEcran } from "./ecran.js?v=011cfaef30";
import { creerApproche, faceDe, placeVitre, placeVue } from "./regard3d.js?v=84554e8164";
import { HOLOGRAMMES } from "../catalogues/hologrammes.js?v=d407578a81";
import { construireCiel, construirePont } from "./pont.js?v=9721fb2c01";
import { fixerDefs, matiereSvg, texture, toile } from "./textures.js?v=842f951d7b";

const MINITEL_COULEUR = { id: "minitel", lignes: .25 }, PUPITRE_LISSE = { id: "oled", lignes: 0 }; // le pupitre est une dalle plate : pas d'effet de tube
const FACE = new THREE.Vector3(0, 0, 1);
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
  // Finesse du rendu : baissée toute seule si l'appareil ne suit pas (allure.js).
  const etatAllure = departAllure({ doigt: window.matchMedia("(pointer: coarse)").matches, ratio: window.devicePixelRatio || 1 }), lent = suivreAllure(etatAllure);
  const palier = () => PALIERS[etatAllure.palier];
  rendu.setPixelRatio(etatAllure.finesse * palier().pixels);
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  rendu.shadowMap.autoUpdate = false; // elles se refont une image sur deux, ou moins souvent (allure.js)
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
  fondre(robot.groupe, mobilesDuCorps(robot));
  const corpsPrets = new Map([["a02", Promise.resolve(robot)]]);
  let actif = robot, choisi = "a02", demande = "a02";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#05060d");
  const camera = new THREE.PerspectiveCamera(34, 1.2, 10, 24000);
  camera.position.set(760, 690, 1060);
  const orbite = new OrbitControls(camera, toile3);
  Object.assign(orbite, { enableDamping: true, dampingFactor: .08, minDistance: 260, maxDistance: 2900, maxPolarAngle: 1.5, minPolarAngle: .15, enablePan: false });
  orbite.target.set(0, 170, 0);

  // --- lumières : un soleil par la verrière, un plafonnier, l'ambiance, et les lampes des salles ---
  const soleil = new THREE.Vector3(-.75, .55, .5);
  const ciel = construireCiel(soleil);
  const ambiance = new THREE.HemisphereLight("#cfe0ff", "#6b4a2c", 1);
  const plafonnier = new THREE.DirectionalLight("#fff0d8", 2.2);
  plafonnier.castShadow = true;
  plafonnier.shadow.mapSize.setScalar(palier().carte);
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

  // --- état : la pièce v2, lue sans rien y écrire, puis ce que la salle a retenu ---
  const { etat } = charger();
  const { memo, ecriture } = lireSalle(), memoire = departSalle(etat, memo);
  let decor = memoire.decor;
  let ecran = ECRANS.find((e) => e.id === memoire.ecran) ?? ECRANS[0];
  let allume = memoire.lumiere;
  // L'amitié et les missions (jeu.js) ; les objets gagnés vont aussi dans l'inventaire de la pièce v2.
  const jeu = creerJeu();
  for (const id of jeu.cadeaux("objet")) gagner(id, OBJETS);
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
  const batir = () => {
    const s = construireSalle({ decor, places: [...etat.objets, ...placesCadeaux(gagnes(), etat.objets, OBJETS, R)], ecrans: ECRANS, tete: teteDe });
    fondre(s.racine, [...s.murs.map((m) => m.groupe), ...s.battants, ...s.flottants, ...s.cases.map((c) => c.tete), s.anneau], s.lampes.map((l) => l.matiere).filter(Boolean));
    return s;
  };
  let salle = batir();
  const pont = construirePont();
  fondre(pont.racine, pont.mobiles);
  const panier = construirePanier();
  fondre(panier.groupe);
  scene.add(salle.racine, pont.racine, panier.groupe);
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
  const L = { x: borne(etat.robot.x ?? 0, -R + CORPS, R - CORPS), z: borne(etat.robot.z ?? 40, -R + CORPS, R - CORPS), y: 0, vy: 0, cap: etat.robot.cap ?? 40, vitesse: 0, phase: 0, route: [], lieu: null, arrive: null, emote: null, te: 0, humeur: "joy", visage: null, visageFin: 0, accroupi: false, immobile: 0, cligne: 2, pesanteur: 1, flotte: 0, regard: [0, 0], change: null,
    // LMG-A02 : pieds choisis, sorties (0 à 1), direction de la glisse, foulée du patineur, vol.
    pieds: piedsDe(memoire.pieds).id, roues: 0, patins: 0, jets: 0, dir: null, roule: 0, foulee: 0, penche: 0, poussee: 0, gaz: 0, repos: 0, vole: false, batterie: 100, panne: false };
  if (robot.emotions.includes(memoire.humeur)) L.humeur = memoire.humeur;
  if (memoire.robot) Object.assign(L, { x: borne(memoire.robot.x, BORNES[0], BORNES[1]), z: memoire.robot.x > R ? borne(memoire.robot.z, PONT.z0 + CORPS, PONT.z1 - CORPS) : borne(memoire.robot.z, -R + CORPS, R - CORPS), cap: memoire.robot.r });
  const touches = new Set();
  // Ce que montre un écran de la salle (ecran.js) : le sien, le petit Minitel, ou le pupitre du pont.
  const lecteur = creerLecteur({ racine: new URL("../", import.meta.url).href }), visageOuProgramme = partageEcran(), vitreLui = { canvas: robot.visage.canvas, vu: "" };
  let surEcran = "lui";
  const passerSur = (id) => { surEcran = surDe(id).id; lecteur.format(...(surDe(id).format ?? [])); };
  passerSur(memoire.programme?.sur);
  if (programmeDe(memoire.programme?.id)) lecteur.choisir(memoire.programme.id);
  // Sa vie : vie.js décide, agir() exécute. soi : c'est lui qui agit, pas le visiteur.
  const vie = creerVie({ libre: memoire.vie?.libre ?? !reduit.matches, besoins: memoire.vie?.besoins });
  let parJoueur = false; // ce qui se passe a été demandé par le visiteur : cela compte pour les missions
  let soi = false, piedsChoisis = L.pieds, vuA = performance.now();
  /** Le visiteur commande : Lemegéton lui laisse la main un moment. */
  const joueur = () => { vuA = performance.now(); parJoueur = true; dire?.setAttribute("aria-live", "polite"); arreterTir(); vie.commande(); };
  const pointeur = { actif: 0, x: 0, y: 0 };

  /** Sort de l'encombrement d'un meuble (objet posé depuis, place enregistrée ailleurs). */
  function degager() {
    for (let i = 0; i < 6; i += 1) {
      const r = rects.find((q) => L.x > q[0] && L.x < q[1] && L.z > q[2] && L.z < q[3]);
      if (!r) return;
      const [d, x, z] = [[L.x - r[0], r[0] - 1, L.z], [r[1] - L.x, r[1] + 1, L.z], [L.z - r[2], L.x, r[2] - 1], [r[3] - L.z, L.x, r[3] + 1]].filter(([, a, b]) => a >= CORPS - R && a <= BORNES[1] && (a > R || Math.abs(b) <= R - CORPS)).sort((a, b) => a[0] - b[0])[0] ?? [0, 0, 40];
      if (d >= 0) { L.x = x; L.z = z; }
    }
  }

  /** Rien d'autre pendant qu'il a une tête dans les mains. */
  const pris = () => { if (!manip.occupe()) return false; annoncer("Une seconde : il finit ce qu’il fait."); return true; };
  const AVEC_MAINS = ["minitel", "garde-robe", "holo", "pupitre", "telescope"];
  function aller(x, z, lieu = null) {
    if (pris()) return 0;
    if (manip.tenu() && lieu && AVEC_MAINS.includes(lieu.id)) { annoncer("Il a les mains prises : qu’il pose d’abord ce qu’il porte."); return 0; }
    if (lieu?.id === "garde-robe" && actif.complet) { manip.changerTete(ECRANS[(ECRANS.indexOf(ecran) + 1) % ECRANS.length]); return 0; }
    manip.relacher();
    degager();
    L.route = trajet({ x: L.x, z: L.z }, { x, z }, rects, BORNES);
    L.lieu = lieu; L.arrive = null; L.emote = null; L.immobile = 0;
    if (lieu) annoncer(`En route : ${lieu.label.toLowerCase()}.`);
    return longueur(L, L.route);
  }
  function jouer(emote) {
    if (!emote || L.flotte || pris()) return;
    if (manip.tenu() || (manip.balle.tenue && emote === LECTURE)) { annoncer("Il a les mains prises : qu’il pose d’abord ce qu’il porte."); return; }
    if (emote.mains && !actif.complet) { annoncer("Il faut les mains de LMG-A02 pour ce geste."); return; }
    if (actif.complet && emote.id === "bouton") emote = { ...emote, ...BOUTON_A02 };
    manip.relacher(); L.route = []; L.lieu = null; L.arrive = null;
    L.emote = emote; L.te = 0;
    annoncer(emote.texte); noter(`geste:${emote.id}`);
  }
  /** Change le corps ; sa place, son humeur et son écran restent. */
  async function changerModele(m) {
    if (pris()) return;
    demande = m.cle; boutons();
    if (!corpsPrets.has(m.cle)) { annoncer(`${m.label} arrive…`); corpsPrets.set(m.cle, chargerModele(m, modele, robot, source).then((c) => { if (m.anime) fondre(c.groupe, mobilesDuCorps(c)); return c; })); }
    let neuf;
    try { neuf = await corpsPrets.get(m.cle); } catch (e) {
      console.error(e); corpsPrets.delete(m.cle);
      if (demande === m.cle) { demande = choisi; boutons(); annoncer(`${m.label} n’a pas pu se charger.`); }
      return;
    }
    if (demande !== m.cle) return; // un autre a été choisi pendant le chargement
    if (manip.occupe()) { demande = choisi; boutons(); return; }
    if (manip.tenu()) refaireSalle(); // ce qu'il portait retourne à sa place
    manip.oublier();
    piedsChoisis = PIEDS[0].id;
    Object.assign(L, { pieds: PIEDS[0].id, roues: 0, patins: 0, jets: 0, dir: null, foulee: 0, penche: 0, poussee: 0, gaz: 0, vole: false, y: 0, vy: 0 });
    corps.rotation.x = 0;
    corps.remove(actif.groupe);
    actif = neuf; choisi = m.cle;
    actif.groupe.scale.setScalar(ECHELLE); actif.lampe.color.set(ecran.lumiere.couleur);
    actif.groupe.add(livre.groupe); corps.add(actif.groupe);
    L.emote = null; L.accroupi = false; L.sautEmote = 0;
    const lien = new URL(location.href);
    if (m.cle === "a02") lien.searchParams.delete("robot"); else lien.searchParams.set("robot", m.cle);
    history.replaceState(null, "", lien);
    ombresFines(); boutons(); majObjets(); annoncer(m.texte);
  }
  function humeur(id) { L.humeur = id; vie.imposerHumeur(id); annoncer(`Humeur : ${robot.visages[id].label.toLowerCase()}.`); }
  /** Roulettes, patins, réacteurs ; un second choix du même rend ses jambes. */
  function chausser(id) {
    if (!actif.complet) { annoncer("Seul LMG-A02 a de quoi rouler et voler."); return; }
    const p = piedsDe(id === L.pieds ? PIEDS[0].id : id);
    L.pieds = p.id; if (!soi) piedsChoisis = p.id; L.repos = 0; L.panne = false; annoncer(p.texte);
  }
  function sauter() {
    if (pris()) return;
    if (L.vole) { if (L.gaz < .3 && L.batterie > 0) { L.gaz = 1; L.repos = 0; L.batterie = Math.max(0, L.batterie - ENERGIE.saut); } return; }
    if (actif.complet && L.batterie <= 0) { annoncer("Plus assez d’énergie pour sauter… direction le socle."); return; }
    if (actif.roule) { annoncer("Ce modèle ne saute pas : ses pieds restent au sol."); return; } if (L.y <= .1 && !L.flotte) { L.vy = SAUT; L.immobile = 0; if (actif.complet) L.batterie = Math.max(0, L.batterie - ENERGIE.saut); }
  }
  function choisirEcran(e, bavard = true) {
    ecran = e;
    robot.lampe.color.set(e.lumiere.couleur); actif.lampe.color.set(e.lumiere.couleur);
    for (const c of salle.cases) c.tete.visible = c.id !== e.id;
    boutons();
    if (bavard) annoncer(e.texte);
  }
  // --- clavier du torse : les modes de la pièce v2, sur les vraies touches des deux corps ---
  const modeDe = (id) => MODES.find((m) => m.id === id) ?? MODES.find((m) => m.id === CLAVIER_DEFAUT);
  const clavier = { mode: modeDe(memoire.clavier.mode).id, auto: memoire.clavier.auto, prochain: 0, respecte: 0 };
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
  function antennes() { return jeu.a(ANTENNE_CADEAU.id) ? [...ANTENNES, ANTENNE_CADEAU] : ANTENNES; }
  const antenne = { ...(antennes().some((m) => m.id === memoire.antenne?.mode) ? memoire.antenne : ANTENNE_DEFAUT) }, modeAntenne = () => antennes().find((m) => m.id === antenne.mode);
  function animerAntenne(humeur) {
    const m = modeAntenne();
    actif.antenne.peindre(etatAntenne(m, reduit.matches ? 0 : temps, { ...antenne, humeur, humeurs: HUMEURS }), 1 - energie);
  }

  function lumiere(on) {
    allume = on; boutons();
    annoncer(on ? "Lumière allumée." : "Lumière éteinte : l’écran, le socle et la table éclairent.");
    vie.evenement(on ? "jour" : "nuit");
  }
  function accroupir() { if (actif.roule) annoncer("Ce modèle ne plie pas les jambes."); else L.accroupi = !L.accroupi; }
  function gravite() {
    if (L.flotte || pris()) return;
    if (manip.tenu()) { annoncer("Qu’il pose d’abord ce qu’il porte."); return; }
    L.flotte = .001; L.route = []; L.lieu = null; L.arrive = null; L.emote = null;
    annoncer("Le vaisseau tremble… et la gravité s’en va !");
  }
  function changerDecor(d) {
    if (pris()) return;
    manip.oublier();
    decor = d;
    refaireSalle();
    vie.evenement("decor"); noter("decor", 1, true);
  }
  /** Les objets, là où ils ont été posés (celui qu'il porte : sa dernière place). */
  const placesObjets = () => salle.objets.map((o) => ({ origine: o.origine, place: o.place ?? null, coupes: o.lampes.map((l) => l.coupe === true) }));
  function refaireSalle() {
    // Les objets déplacés à la main gardent leur nouvelle place.
    const places = placesObjets();
    scene.remove(salle.racine);
    salle.racine.traverse((n) => { if (n.isMesh) { n.geometry.dispose(); n.material.map?.dispose?.(); } });
    salle = batir();
    manip.replacer(places);
    scene.add(salle.racine);
    rects = obstacles();
    degager(); majObjets(); ombresFines();
    choisirEcran(ecran, false);
  }

  // --- ses mains : objets, ballon, têtes (LMG-A02) ---
  const manip = manipulations({
    L, scene, corps, echelle: ECHELLE, actif: () => actif, salle: () => salle, rects: () => rects, refaire: () => { rects = obstacles(); },
    annoncer, aller, ecrans: ECRANS, ecran: () => ecran, fait: (nom) => noter(nom), panier: (vise) => finTir(true, vise),
    mettreEcran: (e) => choisirEcran(e, false), change: () => { majObjets(); boutons(); },
  });
  manip.replacer(memoire.objets);
  if (memoire.ballon) { manip.balle.p.x = memoire.ballon.x; manip.balle.p.z = memoire.ballon.z; }
  rects = obstacles();
  // La mémoire : écrite quand quelque chose a changé, au plus une fois par seconde, et en quittant la page.
  const texteActuel = () => texteSalle(etat, {
    decor, ecran: ecran.id, lumiere: allume, clavier: { mode: clavier.mode, auto: clavier.auto }, objets: placesObjets(),
    ballon: { x: Math.round(manip.balle.p.x), z: Math.round(manip.balle.p.z), r: 0 }, robot: { x: Math.round(L.x), z: Math.round(L.z), r: Math.round(angle(L.cap)) },
    pieds: piedsChoisis, humeur: L.humeur, antenne: { ...antenne },
    vie: { libre: vie.libre, besoins: Object.fromEntries(Object.entries(vie.besoins).map(([k, v]) => [k, Math.round(v / 10) * 10])) },
    panneau: { ouvert: panneau.etat.ouvert, vue: panneau.etat.vue },
    programme: programmeDe(lecteur.id) ? { id: lecteur.id, sur: surEcran } : null,
    holo: { id: holo.etat.id, grand: holo.etat.grand, projette: holo.etat.projette },
  });
  let retenu = "", oublie = !ecriture;
  function retenir() {
    if (oublie) return;
    const t = texteActuel();
    if (t !== retenu) { retenu = t; ecrireSalle(t); }
  }
  /** Touches du clavier et têtes rangées : leur ombre se voit à peine, on s'en passe hors du premier palier. */
  function ombresFines() {
    const oui = palier().details, regler = (o) => o.traverse((n) => { if (n.isMesh && (n.userData.ombre ??= n.castShadow)) n.castShadow = oui; });
    for (const c of salle.cases) regler(c.tete);
    for (const c of new Set([robot, actif])) for (const t of [...c.clavier.touches.lettres, ...c.clavier.touches.fonction]) if (t) regler(t.n);
  }
  /** Un autre écran : LMG-A02 va changer de tête, les autres corps en changent d'un coup. */
  const demanderEcran = (e) => (actif.complet ? manip.changerTete(e) : choisirEcran(e));
  function majObjets() {
    const z = zone("objets");
    if (!z) return;
    z.replaceChildren();
    if (!actif.complet) { z.append(Object.assign(document.createElement("p"), { className: "salle3d-aide", textContent: "Choisissez LMG-A02 : ses mains savent prendre, poser et lancer." })); return; }
    const o = manip.tenu();
    if (o) { bouton(z, `Poser devant lui : ${o.label.toLowerCase()}`, manip.poserIci); return; }
    if (manip.balle.tenue) { bouton(z, "Lancer le ballon", () => { const a = L.cap * RAD; manip.lancer(borne(L.x + 260 * Math.sin(a), -R + 40, PONT.x1 - 40), L.z + 260 * Math.cos(a)); }); return; }
    bouton(z, "Prendre le ballon", manip.ramasser);
    for (const x of salle.objets) {
      if (PRISES[x.id]) bouton(z, `Porter : ${x.label.toLowerCase()}`, () => manip.prendre(x));
      if (x.lampes.length) bouton(z, "Allumer ou éteindre le lampadaire", () => manip.lampe(x));
    }
  }

  // --- sa vie : ce qu'il peut faire de lui-même ---
  const surLePont = () => L.x > R;
  function flaner() {
    for (let i = 0; i < 30; i += 1) {
      const [x, z] = surLePont() ? [PONT.x0 + 60 + Math.random() * (PONT.x1 - PONT.x0 - 120), PONT.z0 + 60 + Math.random() * (PONT.z1 - PONT.z0 - 120)] : [(Math.random() - .5) * 2 * (R - 70), (Math.random() - .5) * 2 * (R - 70)];
      if (Math.hypot(x - L.x, z - L.z) < 130 || rects.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3])) continue;
      aller(x, z); return;
    }
  }
  /** Il s'approche de vous : du côté de la caméra, tourné vers elle. */
  function venir() {
    const a = Math.atan2(camera.position.x - orbite.target.x, camera.position.z - orbite.target.z), [cx, cz, r] = surLePont() ? [CENTRE.x, CENTRE.z, 240] : [0, 0, 240];
    const x = cx + r * Math.sin(a), z = cz + r * Math.cos(a);
    aller(x, z, { id: "visiteur", label: "Vous voir", x, z, cap: a / RAD, texte: "Il est venu vous voir." });
    if (!L.route.length) { L.arrive = L.lieu; L.lieu = null; L.te = 0; }
  }
  const lampadaires = () => salle.objets.filter((o) => o.lampes.length);
  function agir({ faire, id }, deLui = true) {
    soi = deLui; parJoueur = !deLui || vie.soufflee; L.accroupi = false;
    if (deLui) dire?.setAttribute("aria-live", "off"); // un lecteur d'écran n'annonce que ce que vous demandez
    const lieu = faire === "lieu" && LIEUX.find((l) => l.id === id);
    if (lieu) aller(lieu.x, lieu.z, lieu);
    else if (faire === "geste") jouer(mesGestes().find((g) => g.id === id));
    else if (faire === "livre") jouer(LECTURE);
    else if (faire === "venir") venir();
    else if (faire === "flaner") flaner();
    else if (faire === "arret") { L.route = []; L.lieu = L.arrive = null; }
    else if (actif.complet) {
      if (faire === "ballon") manip.ramasser();
      else if (faire === "lancer" && !surLePont() && Math.hypot(L.x - PANIER.x, L.z - PANIER.z) > 190 && Math.random() < .55) manip.tirer((Math.random() - .5) * 70);
      else if (faire === "lancer") manip.lancer((Math.random() - .5) * 560 + (surLePont() ? CENTRE.x : 0), (Math.random() - .5) * 460);
      else if (faire === "poser") { if (!manip.poserIci()) flaner(); }
      else if (faire === "lampe") { const o = lampadaires()[0]; if (o) manip.lampe(o); }
      else if (faire === "pieds" && (id ?? piedsChoisis) !== L.pieds) chausser(id ?? piedsChoisis);
    }
    soi = false; boutons();
  }
  const mesGestes = () => [...GESTES, ...(actif.complet ? GESTES_MAINS : []), ...(jeu.a(GESTE_CADEAU.id) ? [GESTE_CADEAU] : [])];
  const alentour = () => ({
    demande: envieDeDire(),
    pret: !L.route.length && !L.emote && !manip.tache() && !L.flotte && (L.vole || L.y < .5) && L.vitesse < 5 && !touches.size && !longueVue,
    batterie: L.batterie, lumiere: allume, lampe: lampadaires().some((o) => o.lampes.some((l) => l.coupe)), present: performance.now() - vuA < 45000,
    complet: Boolean(actif.complet), tenu: Boolean(manip.tenu()), balle: manip.balle.tenue,
  });
  /** Une envie soufflée depuis le panneau ; s'il ne vit pas sa vie, seulement sa première étape. */
  const souffler = (id) => { const m = alentour(); if (vie.libre) vie.souffler(id, m); else agir(ENVIES.find((e) => e.id === id).plan(m)[0], false); };
  // Ce qu'il pense, dans une bulle au-dessus de sa tête, quelques secondes.
  const bulle = Object.assign(document.createElement("div"), { className: "salle3d-bulle", hidden: true }), placeBulle = new THREE.Vector3();
  bulle.setAttribute("aria-hidden", "true");
  let penseeVue = "", bulleFin = 0;
  function vivre(dt) {
    const m = alentour();
    if (tir.partie) { vie.patienter(dt); animerTir(dt, m.pret); } else vie.vivre(dt, m, agir);
    if (parJoueur) { if (L.patins > .5 && L.vitesse > 40) noter("patine", dt); if (L.vole) noter("vole", dt); }
    if (aPoser && m.pret && !m.tenu && !m.balle && !tir.partie) { aPoser = false; refaireSalle(); }
    montrerFete();
    const h = vie.humeur({ batterie: L.batterie });
    if (h && h !== L.humeur && robot.emotions.includes(h)) { L.humeur = h; boutons(); }
    if (vie.pensee !== penseeVue) { penseeVue = vie.pensee; if (penseeVue) { bulle.textContent = penseeVue; bulleFin = temps + 4.5; } }
    panneau.vivre({ besoins: { energie: L.batterie, ...vie.besoins }, pensee: vie.pensee || (vie.libre ? "…" : "Il attend vos ordres."), etat: vie.libre ? "Il fait ce qu’il veut, et réagit à ce que vous faites." : "Il ne bouge que si vous le demandez." });
  }
  function montrerBulle() {
    placeBulle.copy(tete); placeBulle.y += 45; placeBulle.project(camera);
    const oui = temps < bulleFin && placeBulle.z < 1 && Math.abs(placeBulle.x) < 1 && !longueVue;
    if (bulle.hidden === oui) bulle.hidden = !oui;
    if (!oui) return;
    const l = scene3.clientWidth, cote = figure.querySelector("[data-panneau]").clientWidth, place = panneau.etat.ouvert && cote < l * .8 ? l - cote : l, marge = Math.min(place / 2, bulle.offsetWidth / 2 + 8); // à côté du panneau
    bulle.style.transform = `translate(${borne((placeBulle.x + 1) / 2 * l, marge, place - marge)}px, ${Math.max(bulle.offsetHeight + 8, (1 - placeBulle.y) / 2 * scene3.clientHeight)}px) translate(-50%, -100%)`;
  }
  const panneau = construirePanneau(figure, memoire.panneau, () => cadrer());

  // --- l'amitié et les missions ---
  let aPoser = false, feteFin = 0;
  const fetes = [], fete = Object.assign(document.createElement("div"), { className: "salle3d-fete", hidden: true });
  fete.setAttribute("role", "status");
  const contexte = () => ({ portable: salle.objets.some((o) => PRISES[o.id]), libre: vie.libre });
  /** Ce dont il parle de lui-même : ses missions, à tour de rôle. */
  function envieDeDire() { const a = jeu.actives(contexte()).filter((m) => actif.complet || !m.mains); return a[Math.floor(temps / 90) % (a.length || 1)]?.demande ?? null; }
  /** Quelque chose s'est passé dans la salle ; ne compte que si le visiteur l'a voulu. */
  function noter(nom, valeur = 1, voulu = parJoueur) { if (voulu) feter(jeu.evenement(nom, valeur)); }
  function feter(nouvelles) {
    majMissions();
    if (!nouvelles.length) return;
    for (const n of nouvelles) {
      if (n.mission) fetes.push([`Mission réussie : ${n.mission.titre}`, `+${n.mission.amitie} points d’amitié`]);
      else fetes.push([`Amitié : ${n.niveau.nom}`, n.cadeau ? `Lemegéton vous offre ${n.cadeau.label}.` : ""]);
      if (n.cadeau?.type === "objet") { gagner(n.cadeau.id, OBJETS); aPoser = true; }
    }
    panneau.duNeuf(); majCadeaux();
    if (!tir.partie) vie.evenement("fete");
  }
  function montrerFete() {
    if (temps < feteFin) return;
    const f = fetes.shift();
    if (!f) { if (!fete.hidden) fete.hidden = true; return; }
    fete.replaceChildren(Object.assign(document.createElement("strong"), { textContent: f[0] }), Object.assign(document.createElement("span"), { textContent: f[1] }));
    fete.hidden = false; feteFin = temps + 4.2;
  }
  function majMissions() {
    const n = jeu.niveau(), s = NIVEAUX[n + 1];
    panneau.missions({
      niveau: NIVEAUX[n].nom, points: jeu.points, depart: NIVEAUX[n].points, suivant: s ? { nom: s.nom, points: s.points } : null, faites: jeu.faites, total: MISSIONS.length,
      missions: jeu.actives(contexte()).map((m) => ({ titre: m.titre, demande: m.demande, aide: `${m.aide}${m.mains && !actif.complet ? " Il faut LMG-A02." : ""}`, n: jeu.progres(m), combien: m.combien, unite: m.unite })),
      scores: `${jeu.faites} missions réussies sur ${MISSIONS.length}. Paniers : ${jeu.paniers}. Meilleure série : ${jeu.record}.`,
    });
  }

  // --- le panier : il ramasse le ballon, prend du recul, et c'est vous qui choisissez l'instant ---
  const tir = { partie: false, etape: "", t: 0, d: 300 };
  const hudTir = Object.assign(document.createElement("div"), { className: "salle3d-tir", hidden: true, innerHTML: '<p data-mot></p><div class="salle3d-jauge-tir" aria-hidden="true"><i data-vert></i><b data-repere></b></div><div class="salle3d-tir__bas"><button type="button" data-tirer>Tirer</button><span data-score></span><button type="button" data-finir>Arrêter</button></div>' });
  const dansTir = (n) => hudTir.querySelector(`[data-${n}]`), motTir = (t) => { dansTir("mot").textContent = t; };
  const etapeTir = (e, mot) => { tir.etape = e; tir.t = 0; if (mot) motTir(mot); dansTir("tirer").disabled = e !== "vise"; };
  const scoreTir = () => { dansTir("score").textContent = `Série ${jeu.serie} · Record ${jeu.record}`; };
  function jouerPanier() {
    if (!actif.complet) { annoncer("Il faut les mains de LMG-A02 pour jouer au panier."); return; }
    if (pris()) return;
    if (scene3.clientWidth < 700 && panneau.etat.ouvert) panneau.ouvrir(false, false);
    tir.partie = true; hudTir.hidden = false; scoreTir(); etapeTir("ballon", "Il va chercher le ballon…");
    toile3.focus({ preventScroll: true });
  }
  function arreterTir() { if (!tir.partie) return; tir.partie = false; hudTir.hidden = true; jeu.finPartie(); }
  function placeTir() {
    for (let i = 0; i < 60; i += 1) {
      const x = -130 + Math.random() * 390, z = -110 + Math.random() * 440, d = Math.hypot(x - PANIER.x, z - PANIER.z);
      if (d > 200 && d < 560 && !rects.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3])) return { x, z };
    }
    return { x: 0, z: 40 };
  }
  function tirer() {
    if (tir.etape !== "vise") return;
    vuA = performance.now(); parJoueur = true;
    if (manip.tirer(ecartDe(jaugeTir(tir.t, jeu.serie), tir.d))) etapeTir("vol", "…");
  }
  /** Le ballon est passé dans le cercle, ou retombé à côté. vise : c'était bien un tir. */
  function finTir(reussi, vise = true) {
    if (reussi) panier.marquer();
    if (!tir.partie || tir.etape !== "vol" || !vise) return;
    const nouvelles = jeu.tir(reussi);
    etapeTir("suite", reussi ? (jeu.serie > 1 ? `Panier ! ${jeu.serie} d’affilée.` : "Panier !") : "Raté… on réessaie ?");
    scoreTir(); feter(nouvelles); majMissions();
  }
  function animerTir(dt, pret) {
    tir.t += dt;
    const b = manip.balle;
    if (L.batterie <= 3) { arreterTir(); annoncer("Plus de batterie : la partie s’arrête, direction le socle."); return; }
    if (tir.etape === "ballon" && pret) {
      if (manip.tenu()) { if (!manip.poserIci()) flaner(); } else if (b.tenue) { const p = placeTir(); aller(p.x, p.z); etapeTir("place", "Il prend du recul…"); }
      else if (b.p.y < BALLON.rayon + 2 || tir.t > 6) {
        manip.ramasser();
        if (!manip.tache()) { b.p.set(BALLON.x, BALLON.rayon, BALLON.z); b.v.set(0, 0, 0); } // coincé : on le lui rend
      }
    } else if (tir.etape === "place" && pret) {
      if (!b.tenue) { etapeTir("ballon"); return; }
      const a = angle(Math.atan2(PANIER.x - L.x, PANIER.z - L.z) / RAD - L.cap); L.cap += borne(a, -320 * dt, 320 * dt);
      if (Math.abs(a) < 2) { tir.d = Math.hypot(L.x - PANIER.x, L.z - PANIER.z); dansTir("vert").style.width = `${100 * vert(tir.d)}%`; etapeTir("vise", "Dans le vert, tirez !"); }
    } else if (tir.etape === "vise") dansTir("repere").style.left = `${50 + 50 * jaugeTir(tir.t, jeu.serie)}%`;
    else if (tir.etape === "vol" && ((tir.t > 1 && !b.tenue && !b.tir) || tir.t > 8)) finTir(false);
    else if (tir.etape === "suite" && tir.t > 1.5) etapeTir("ballon", "Il va chercher le ballon…");
  }
  dansTir("tirer").addEventListener("click", tirer);
  dansTir("finir").addEventListener("click", () => { arreterTir(); annoncer(`Fin de la partie. Meilleure série : ${jeu.record}.`); });

  // --- la table holographique : ses commandes, à l'écran dès qu'il est sur le pont ---
  const holo = construireHolo({ corps: () => actif, image: robot.visage.texture, L, solides: () => salle.solides }, memoire.holo, () => majHolo());
  scene.add(holo.groupe);
  const barreHolo = Object.assign(document.createElement("div"), { className: "salle3d-holo", hidden: true });
  barreHolo.setAttribute("role", "group"); barreHolo.setAttribute("aria-label", "Table holographique");
  const cleHolo = (texte, dit, action) => { const b = Object.assign(document.createElement("button"), { type: "button", textContent: texte }); if (dit) b.setAttribute("aria-label", dit); b.addEventListener("click", () => { joueur(); action(); boutons(); }); barreHolo.append(b); return b; };
  const changerHolo = (d) => { holo.suivant(d); annoncer(holo.info().texte); noter("hologramme"); };
  cleHolo("‹", "Hologramme précédent", () => changerHolo(-1));
  const nomHolo = Object.assign(document.createElement("strong"), {}); barreHolo.append(nomHolo);
  cleHolo("›", "Hologramme suivant", () => changerHolo(1));
  const grandir = () => { holo.etat.grand = !holo.etat.grand; holo.etat.projette = true; majHolo(); annoncer(holo.etat.grand ? "Grand format : l’hologramme remplit la verrière." : "L’hologramme revient au-dessus de la table."); };
  const eteindre = () => { holo.etat.projette = !holo.etat.projette; majHolo(); annoncer(holo.etat.projette ? holo.info().texte : "Table éteinte."); };
  const cleGrand = cleHolo("Agrandir", "", grandir), cleMarche = cleHolo("Éteindre", "", eteindre);
  function majHolo() {
    const { grand, projette } = holo.etat, h = holo.info();
    nomHolo.textContent = projette ? h.label : "Table éteinte"; cleGrand.textContent = grand ? "Réduire" : "Agrandir"; cleMarche.textContent = projette ? "Éteindre" : "Allumer";
    pont.ecrire(projette ? h.label : "En veille", [projette ? `PROGRAMME ${HOLOGRAMMES.indexOf(h) + 1} SUR ${HOLOGRAMMES.length}` : "PROJECTEUR COUPE", grand ? "GRAND FORMAT" : "FORMAT TABLE"]);
  }
  majHolo();
  /** Un clic dans l'image : un nom à lire, un endroit où aller, ou une réaction. */
  function toucherHolo(v) {
    noter("hologramme-point");
    if (v.sol) {
      const { x, z } = v.sol, dedans = (Math.abs(x) < R && Math.abs(z) < R) || (x >= R && x < PONT.x1 && z > PONT.z0 && z < PONT.z1);
      if (dedans && !pris()) { aller(x, z); annoncer("Sur le plan, et pour de vrai : il y va."); }
    } else if (v.action === "salut") jouer(GESTES.find((g) => g.id === "salut"));
    else if (v.action === "humeur") { humeur(robot.emotions[(robot.emotions.indexOf(L.humeur) + 1) % robot.emotions.length]); boutons(); }
    else if (v.point) annoncer(v.point.texte);
  }

  // --- boutons de la page ---
  // Ces groupes-là lui donnent un ordre ; les autres règlent la salle sans l'interrompre.
  const ORDRES = ["simple", "modeles", "lieux", "pieds", "objets", "gestes", "ecrans", "mouvements", "jeux"].map((n) => figure.querySelector(`[data-salle="${n}"]`));
  const zone = (nom) => figure.querySelector(`[data-salle="${nom}"]`);
  const bouton = (dans, texte, action, etatDe) => {
    if (!dans) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "robot-chip"; b.textContent = texte;
    b.addEventListener("click", () => { if (ORDRES.includes(dans)) joueur(); action(); boutons(); });
    if (etatDe) suivis.push([b, etatDe]);
    dans.append(b);
  };
  const suivis = [];
  function boutons() { for (const [b, f] of suivis) b.setAttribute("aria-pressed", String(!!f())); }
  bouton(zone("vie"), "Il vit sa vie", () => { vie.libre = !vie.libre; annoncer(vie.libre ? "Lemegéton vit sa vie. Vous pouvez toujours lui demander quelque chose." : "Lemegéton attend vos ordres."); }, () => vie.libre);
  bouton(zone("simple"), "Viens me voir", () => { venir(); });
  bouton(zone("simple"), "Salue-moi", () => jouer(GESTES.find((g) => g.id === "salut")));
  bouton(zone("simple"), "Joue un peu", () => souffler(actif.complet ? "ballon" : "danse"));
  bouton(zone("simple"), "Regarde les étoiles", () => souffler("hublot"));
  bouton(zone("simple"), "Repose-toi", () => souffler("sieste"));
  bouton(zone("simple"), "Surprends-moi", () => { const g = mesGestes(); jouer(g[Math.floor(Math.random() * g.length)]); });
  bouton(zone("simple"), "Lumière", () => lumiere(!allume), () => allume);
  for (const m of MODELES) bouton(zone("modeles"), m.label, () => changerModele(m), () => demande === m.cle);
  for (const l of LIEUX) bouton(zone("lieux"), l.label, () => aller(l.x, l.z, l));
  for (const e of GESTES) bouton(zone("gestes"), e.label, () => jouer(e));
  for (const e of GESTES_MAINS) bouton(zone("gestes"), e.label, () => jouer(e));
  bouton(zone("gestes"), "Lire son livre", () => jouer(LECTURE));
  for (const f of PIEDS) bouton(zone("pieds"), f.label, () => chausser(f.id), () => L.pieds === f.id);
  for (const id of robot.emotions) bouton(zone("humeurs"), robot.visages[id].label, () => humeur(id), () => L.humeur === id);
  for (const e of ECRANS) bouton(zone("ecrans"), e.label, () => demanderEcran(e), () => ecran.id === e.id);
  for (const m of MODES) bouton(zone("claviers"), m.label, () => choisirClavier(m), () => clavier.mode === m.id);
  bouton(zone("claviers"), "Auto", basculerAuto, () => clavier.auto);
  const boutonAntenne = (m) => bouton(zone("antenne"), m.label, () => { antenne.mode = m.id; annoncer(m.texte); }, () => antenne.mode === m.id);
  for (const m of ANTENNES) boutonAntenne(m);
  /** Les cadeaux qui sont des réglages ou des gestes : leur bouton arrive avec eux. */
  const recus = new Set();
  function majCadeaux() {
    if (jeu.a(ANTENNE_CADEAU.id) && !recus.has("antenne")) { recus.add("antenne"); boutonAntenne(ANTENNE_CADEAU); }
    if (jeu.a(GESTE_CADEAU.id) && !recus.has("geste")) { recus.add("geste"); bouton(zone("gestes"), GESTE_CADEAU.label, () => jouer(GESTE_CADEAU)); }
  }
  bouton(zone("jeux"), "Jouer au panier", jouerPanier);
  const reglage = (texte, type, cle, plus = {}) => {
    const z = zone("antenne");
    if (!z) return;
    const i = Object.assign(document.createElement("input"), { type, ...plus, value: antenne[cle] }), l = document.createElement("label");
    i.className = `salle3d-${type}`; l.className = "salle3d-label"; l.append(texte, i); z.append(l);
    i.addEventListener("input", () => {
      antenne[cle] = type === "range" ? +i.value : i.value;
      // Choisir une couleur alors que le mode n'en tient pas compte : on passe en « Fixe ».
      if (cle === "couleur" && !["fixe", "souffle", ANTENNE_CADEAU.id].includes(antenne.mode)) antenne.mode = "fixe";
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
    s.addEventListener("change", () => { changerDecor({ ...decor, [f.cle]: s.value }); annoncer("Le décor change, et la salle s’en souviendra. La pièce v2 n’est pas touchée."); });
    l.className = "salle3d-label"; l.append(f.label, s); z.append(l);
    s.dataset.cle = f.cle;
  }
  bouton(zone("decor"), "Au hasard", () => {
    changerDecor(decorDeGraine(FAMILLES, nouvelleGraine()));
    for (const s of zone("decor").querySelectorAll("select")) s.value = decor[s.dataset.cle];
    annoncer("Un décor tiré au hasard ; la salle s’en souviendra.");
  });
  // Deux clics : le premier prévient.
  let sur = -Infinity; // l'heure de la page : celle de la salle s'arrête hors de l'écran
  bouton(zone("memoire"), "Tout remettre comme au départ", () => {
    if (performance.now() - sur > 6000) { sur = performance.now(); annoncer("Cliquez encore pour oublier vos changements et repartir de la pièce v2."); return; }
    oublie = true; oublierSalle(); location.reload();
  });
  for (const h of HOLOGRAMMES) bouton(zone("holo"), h.label, () => { holo.choisir(h.id); annoncer(surLePont() ? h.texte : `${h.label} : la table du pont l’affiche.`); noter("hologramme", 1, true); }, () => holo.etat.projette && holo.etat.id === h.id);
  bouton(zone("holo"), "Grand format", grandir, () => holo.etat.grand);
  bouton(zone("holo"), "Allumée", eteindre, () => holo.etat.projette);
  bouton(zone("ambiance"), "Lumière", () => lumiere(!allume), () => allume);
  bouton(zone("ambiance"), "Couper la gravité", gravite, () => L.flotte > 0);
  bouton(zone("mouvements"), "S’accroupir", accroupir, () => L.accroupi);
  bouton(zone("mouvements"), "Sauter", sauter);
  let suivi = true, biais = 0;
  const vise = new THREE.Vector3(), faceLui = new THREE.Vector3();
  // Les programmes : sur l'écran choisi (SUR), et de près pour mieux voir.
  const montrer = (id) => {
    if (lecteur.id === id) { lecteur.arreter(); annoncer("Son visage revient."); return; }
    lecteur.choisir(id); annoncer(`${programmeDe(id).texte} ${surEcran === "lui" ? "Son visage revient dès qu’il réagit." : `C’est ${surDe(surEcran).ou}${surEcran === "pupitre" && !surLePont() ? " ; « Voir de près » vous y emmène" : ""}.`}`);
  };
  bouton(zone("programmes"), "Son visage", () => { lecteur.arreter(); annoncer("Son visage, le 3615 sur le Minitel, et le menu sur le pupitre."); }, () => !lecteur.id);
  for (const p of PROGRAMMES) bouton(zone("programmes"), p.label, () => montrer(p.id), () => lecteur.id === p.id);
  for (const s of SUR) bouton(zone("sur"), s.label, () => { passerSur(s.id); annoncer(lecteur.id ? `Le programme passe ${s.ou}.` : `Le prochain programme passera ${s.ou}.`); }, () => surEcran === s.id);
  const approche = creerApproche(camera, orbite);
  const approcher = () => {
    if (longueVue > 0) { annoncer("Il regarde au télescope. Attendez qu’il ait fini."); return; }
    approche.basculer(); annoncer(approche.pres ? "De près. Glissez, ou appuyez sur Échap, pour reculer." : "On recule.");
  };
  bouton(zone("sur"), "Voir de près", approcher, () => approche.pres);
  // Un fichier du visiteur : il reste dans son navigateur.
  const choixFichier = champFichier(async (f) => { annoncer("J’ouvre le fichier…"); annoncer(direFichier(await lecteur.fichier(f), lecteur, surDe(surEcran).ou)); boutons(); });
  zone("fichier")?.append(choixFichier);
  bouton(zone("fichier"), "Choisir une image ou une vidéo", () => choixFichier.click(), () => lecteur.id === "fichier");
  bouton(zone("fichier"), "Son de la vidéo", () => { if (!lecteur.video) { annoncer("Il n’y a pas de vidéo à l’écran."); return; } lecteur.son(lecteur.muet); annoncer(lecteur.muet ? "La vidéo est muette." : "La vidéo a le son."); }, () => lecteur.video && !lecteur.muet);
  bouton(zone("simple"), "Montre quelque chose", () => { if (lecteur.id) { lecteur.arreter(); annoncer("Son visage revient."); return; } passerSur("lui"); montrer(PROGRAMMES[Math.floor(Math.random() * PROGRAMMES.length)].id); }, () => Boolean(lecteur.id));
  bouton(zone("vue"), "Caméra qui le suit", () => { suivi = !suivi; }, () => suivi);
  bouton(zone("vue"), "Vue de départ", () => { approche.annuler(); orbite.minDistance = 260; camera.position.set(orbite.target.x + 760, 690, orbite.target.z + 1060); });
  majCadeaux(); majMissions();
  choisirEcran(ecran, false);
  degager(); majObjets(); ombresFines();
  retenu = texteActuel(); // rien n'est écrit tant que rien n'a changé

  // --- souris, doigt, clavier ---
  const rayon = new THREE.Raycaster(), souris = new THREE.Vector2(), planSol = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), touche = new THREE.Vector3();
  const viser = (e) => {
    const b = toile3.getBoundingClientRect();
    souris.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    rayon.setFromCamera(souris, camera);
  };
  let appui = null;
  toile3.addEventListener("pointerdown", (e) => { appui = { x: e.clientX, y: e.clientY }; });
  toile3.addEventListener("wheel", () => { if (approche.pres) { approcher(); boutons(); } }, { passive: true });
  toile3.addEventListener("pointermove", (e) => { if (approche.pres && e.buttons && appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 16) { approcher(); boutons(); } viser(e); pointeur.actif = 4; vuA = performance.now(); pointeur.x = souris.x; pointeur.y = souris.y; });
  toile3.addEventListener("pointerup", (e) => {
    if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 6 || e.button) { appui = null; return; }
    appui = null;
    viser(e);
    if (tir.etape === "vise" && tir.partie) { tirer(); return; }
    const vise = rayon.intersectObject(actif.groupe, true);
    if ((rayon.intersectObject(panier.groupe, true)[0]?.distance ?? Infinity) < (vise[0]?.distance ?? Infinity)) { if (!tir.partie) { joueur(); jouerPanier(); } return; }
    // La table holographique : un point de l'image, ou la table elle-même (il va la consulter).
    const dist = vise[0]?.distance ?? Infinity, image3 = holo.viser(rayon);
    if (image3 && image3.distance < dist && !(image3.sol && manip.tenu())) { joueur(); toucherHolo(image3); return; }
    if (!vise.length) joueur();
    if (!manip.tenu() && !manip.balle.tenue) for (const [o, id] of [[pont.table, "holo"], [pont.pupitre, "pupitre"]]) if ((rayon.intersectObject(o, true).find((i) => !i.object.material.transparent)?.distance ?? Infinity) < dist) { const l = LIEUX.find((q) => q.id === id); aller(l.x, l.z, l); return; }
    // Un objet, le ballon : LMG-A02 va le chercher (sauf s'il a déjà les mains prises).
    if (actif.complet && !manip.tenu() && !manip.balle.tenue) {
      const touches3 = [manip.balle.g, ...salle.objets.map((o) => o.groupe)].map((g, i) => [rayon.intersectObject(g, true)[0]?.distance ?? Infinity, i]).sort((a, b) => a[0] - b[0])[0];
      if (touches3[0] < (vise[0]?.distance ?? Infinity)) { if (touches3[1]) manip.prendre(salle.objets[touches3[1] - 1]); else manip.ramasser(); return; }
    }
    if (vise.length) {
      if (manip.occupe()) return;
      if (actif.clavier.appuyer(vise[0].object)) { annoncer("Clic ! Une touche de son clavier."); return; }
      if (L.emote === LECTURE) { L.emote = null; jouer(GESTES.find((x) => x.id === "haussement")); annoncer("Pris sur le fait ! Ce n’était qu’un vieux catalogue d’ordinateurs."); return; }
      vuA = performance.now(); dire?.setAttribute("aria-live", "polite");
      const dit = vie.evenement("caresse"); // il vit sa vie : une caresse ; sinon, l'humeur suivante
      noter("caresse", 1, true);
      if (L.flotte) noter("caresse-vol", 1, true);
      if (dit?.includes("chatouille")) noter("rire", 1, true);
      if (dit) { annoncer(dit); return; }
      const i = robot.emotions.indexOf(L.humeur);
      humeur(robot.emotions[(i + 1) % robot.emotions.length]); boutons();
      return;
    }
    if (rayon.ray.intersectPlane(planSol, touche)) {
      const { x, z } = touche;
      const dedans = (Math.abs(x) < R && Math.abs(z) < R) || (x >= R && x < PONT.x1 && z > PONT.z0 && z < PONT.z1);
      if (dedans && manip.tenu()) manip.poserEn(x, z);
      else if (dedans && manip.balle.tenue) manip.lancer(x, z);
      else if (dedans && !pris()) { aller(x, z); annoncer("Il arrive !"); }
    }
  });
  toile3.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.shiftKey) touches.add("run"); else touches.delete("run");
    const c = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (c === "i") { if (!e.repeat) panneau.ouvrir(true); e.preventDefault(); return; }
    if (!e.repeat && ((c === " " && !tir.partie) || /^[cep1-9]$/.test(c) || TOUCHES[c])) joueur();
    if (e.key === " ") { if (tir.partie) tirer(); else sauter(); }
    else if (c === "Escape") { if (approche.pres) approcher(); else arreterTir(); }
    else if (c === "c") { if (!e.repeat) accroupir(); }
    else if (c === "l") { if (!e.repeat) lumiere(!allume); }
    else if (c === "e") { if (!e.repeat) demanderEcran(ECRANS[(ECRANS.indexOf(ecran) + 1) % ECRANS.length]); }
    else if (c === "p") { if (!e.repeat) chausser(PIEDS[(PIEDS.indexOf(piedsDe(L.pieds)) + 1) % PIEDS.length].id); }
    else if (/^[1-9]$/.test(c)) jouer(GESTES.find((x) => x.touche === c));
    else if (TOUCHES[c]) { touches.add(TOUCHES[c]); L.route = []; L.lieu = L.arrive = null; L.emote = null; }
    else return;
    e.preventDefault(); boutons();
  });
  toile3.addEventListener("keyup", (e) => { if (!e.shiftKey) touches.delete("run"); touches.delete(TOUCHES[e.key.length === 1 ? e.key.toLowerCase() : e.key]); });
  toile3.addEventListener("blur", () => touches.clear());

  // --- une image ---
  const tete = new THREE.Vector3(), cible = new THREE.Vector3(), ecart = new THREE.Vector3(), mainV = new THREE.Vector3();
  let tic = 0, temps = 0, porte = 0, energie = 1, longueVue = 0, recul = 1;
  const depart = new THREE.Vector3(), departCible = new THREE.Vector3();

  function deplacer(dt) {
    const camCap = Math.atan2(camera.position.x - orbite.target.x, camera.position.z - orbite.target.z) / RAD;
    const court = touches.has("run") && !L.accroupi;
    let d = directionClavier(touches, camCap), max = L.accroupi ? DISCRET : court ? COURSE : MARCHE;
    // Équipé (LMG-A02) : plus vite, avec de l'élan et du freinage ; batterie basse, il ralentit.
    const glisse = L.roues > .5 || L.patins > .5 || L.jets > .5 ? piedsDe(L.pieds).glisse : null;
    if (glisse) max *= glisse.vitesse;
    if (actif.complet) max *= vitesseEnergie(L.batterie);
    if (L.flotte || manip.occupe()) d = null;
    else if (!d && L.route.length) {
      const p = L.route[0], ex = p.x - L.x, ez = p.z - L.z, e = Math.hypot(ex, ez);
      if (e < 5) {
        L.route.shift();
        if (!L.route.length) { L.arrive = L.lieu; L.te = 0; if (L.lieu) { annoncer(L.lieu.texte); noter(`lieu:${L.lieu.id}`); if (L.lieu.id === "hublot" && !allume) noter("etoiles-nuit"); } L.lieu = null; }
      } else { d = { dx: ex / e, dz: ez / e }; if (longueur(L, L.route) > 520 && !glisse) max = COURSE; if (L.route.length === 1) max = Math.min(max, glisse ? 30 + Math.sqrt(1.2 * glisse.frein * e) : 40 + e * 3); }
    }
    const avant = L.vitesse;
    if (d) {
      const but = Math.atan2(d.dx, d.dz) / RAD, a = angle(but - L.cap);
      const virage = glisse ? glisse.virage * 1.3 : 460;
      L.cap += borne(a, -virage * dt, virage * dt);
      const allant = borne(1.3 - Math.abs(a) / 80, 0, 1);
      if (glisse) L.vitesse += borne(max * allant - L.vitesse, -glisse.frein * 1.6 * dt, glisse.accel * dt); else L.vitesse = vers(L.vitesse, max * allant, 1 - Math.exp(-dt * 9));
      L.dir = d;
      const pas = L.vitesse * dt, n = { x: L.x + d.dx * pas, z: L.z + d.dz * pas };
      const libre = (x, z) => x >= BORNES[0] && x <= BORNES[1] && !rects.some((r) => x > r[0] + .5 && x < r[1] - .5 && z > r[2] + .5 && z < r[3] - .5);
      // Contre un meuble, il glisse le long de son bord.
      if (libre(n.x, n.z)) { L.x = n.x; L.z = n.z; } else if (libre(n.x, L.z)) L.x = n.x; else if (libre(L.x, n.z)) L.z = n.z; else L.vitesse = 0;
      L.immobile = 0;
    } else if (glisse && L.vitesse > 3 && L.dir && !L.arrive) {
      // Il se laisse glisser avant de s'arrêter.
      L.vitesse = Math.max(0, L.vitesse - glisse.frein * dt);
      const n = { x: L.x + L.dir.dx * L.vitesse * dt, z: L.z + L.dir.dz * L.vitesse * dt };
      if (n.x >= BORNES[0] && n.x <= BORNES[1] && !rects.some((r) => n.x > r[0] + .5 && n.x < r[1] - .5 && n.z > r[2] + .5 && n.z < r[3] - .5)) { L.x = n.x; L.z = n.z; } else L.vitesse = 0;
    } else {
      L.vitesse = vers(L.vitesse, 0, 1 - Math.exp(-dt * 12));
      if (L.vitesse < 1) L.vitesse = 0;
      if (L.arrive) L.cap += borne(angle(L.arrive.cap - L.cap), -300 * dt, 300 * dt);
      if (!L.emote && !L.arrive) L.immobile += dt;
    }
    return (L.vitesse - avant) / Math.max(dt, .001) / 1000;
  }

  /** Roulettes, patins et réacteurs : ils sortent, rentrent s'il lui faut ses pieds, et la batterie baisse. */
  function equiper(dt, accel, p) {
    if (!actif.complet) return;
    const f = piedsDe(L.pieds), debout = L.arrive && (AVEC_MAINS.includes(L.arrive.id) || L.arrive.id === "manip") || manip.occupe() || L.flotte > 0;
    const pas = dt / (reduit.matches ? .01 : .6), va = (cle, but) => { L[cle] += borne(but - L[cle], -pas, pas); };
    if (f.vol && !L.panne && L.batterie <= ENERGIE.vide) { L.panne = true; annoncer("Panne sèche ! Il se pose, et marche jusqu’au socle."); }
    if (L.panne && L.batterie >= 12) L.panne = false;
    va("roues", f.roues && !debout && !L.patins && !L.jets ? 1 : 0); va("patins", f.patins && !debout && !L.roues && !L.jets ? 1 : 0);
    const vole = Boolean(f.vol) && !debout && !L.panne;
    if (vole || L.y <= .1) va("jets", vole && !L.roues && !L.patins ? 1 : 0);
    L.repos = L.vitesse > 5 || L.gaz > 0 || L.route.length ? 0 : L.repos + dt;
    const surSocle = Math.hypot(L.x - SOCLE.x, L.z - SOCLE.z) < 62 && L.vitesse < 5;
    L.vole = vole && L.jets >= 1 && !surSocle && L.repos < PIEDS.find((x) => x.vol).vol.pose;
    L.gaz = Math.max(0, L.gaz - dt / .6);
    const allant = L.vitesse / MARCHE;
    L.poussee = vers(L.poussee, L.vole ? borne(.5 + .22 * Math.min(1, allant / 2) + .35 * L.gaz, 0, 1) : L.jets >= 1 && L.y > 1 ? .4 : 0, 1 - Math.exp(-dt * 10));
    L.roule += L.vitesse * dt / ECHELLE;
    L.foulee = vers(L.foulee, L.patins > .5 && L.y < 1 && L.vitesse > 20 && accel > -.05 && L.dir && (touches.size || L.route.length) && !reduit.matches ? 1 : 0, 1 - Math.exp(-dt * 5));
    if (L.patins > .5) L.phase += dt * 5.2 * L.foulee * (touches.has("run") ? 1.35 : 1);
    const elan = L.jets > .5 ? (L.vole ? borne(8 * allant / 1.9 + accel * 9, -9, 16) : 0) : L.roues > .5 || L.patins > .5 ? borne(3.5 * allant / 1.7 + accel * 9, -7, 10) : 0;
    L.penche = vers(L.penche, elan, 1 - Math.exp(-dt * 7));
    // La batterie, comme dans la pièce v2, mais pour cette visite seulement.
    const avant = L.batterie, sorti = L.roues > .5 || L.patins > .5 || L.jets > .5;
    L.batterie = niveauApres(L.batterie, dt, { marche: Math.min(1, allant) * (sorti ? f.glisse?.energie ?? 1 : 1), course: allant > 1.5 && !sorti ? 1 : 0, emote: L.emote ? 1 : 0, vol: L.vole ? 1 : 0, socle: surSocle });
    if (avant > ENERGIE.bas && L.batterie <= ENERGIE.bas) annoncer("Batterie faible : il ralentit. Le socle l’attend.");
    if (avant < 100 && L.batterie >= 100) annoncer("Batterie pleine !");
    Object.assign(p, { roues: L.roues, patins: L.patins, jets: L.jets, poussee: L.poussee, roule: L.roule, foulee: L.foulee, penche: L.jets > .5 ? 0 : L.penche, sol: L.y / ECHELLE, t: temps, calme: reduit.matches });
    if (L.roues > .3 || L.jets > .3 || L.patins > .3) { p.ampleur = 0; if (L.patins <= .3) p.bras = [{ pitch: -6 * Math.min(1, allant), roll: 12 }, { pitch: -6 * Math.min(1, allant), roll: 12 }]; }
    if (L.foulee > .05) { const s = Math.sin(L.phase) * L.foulee; p.bras = [{ pitch: 28 * s, roll: 16, coude: 24 }, { pitch: -28 * s, roll: 16, coude: 24 }]; }
    if (L.jets > .5 && L.y > 3) { p.vol = .45; p.bras = [{ pitch: -14, roll: 26 }, { pitch: -14, roll: 26 }]; }
  }
  const cadran = Object.assign(document.createElement("div"), { className: "salle3d-jauge" });
  let cadranVu = "";
  function montrerJauge() {
    const charge = Math.hypot(L.x - SOCLE.x, L.z - SOCLE.z) < 62 && L.vitesse < 5 && L.batterie < 100, cle = actif.complet ? `${Math.round(L.batterie)}|${charge}` : "";
    if (cle === cadranVu) return;
    cadranVu = cle;
    cadran.innerHTML = cle && `<svg viewBox="0 0 196 44" role="img" aria-label="Batterie : ${Math.round(L.batterie)} %">${jauge(L.batterie, 0, 0, charge)}</svg>`;
  }

  function image(dt) {
    temps += dt;
    vivre(dt);
    const accel = deplacer(dt);
    const p = { lacet: 0, tangage: 0, bras: [{}, {}], pli: L.accroupi ? 1 : 0, ampleur: 0, phase: 0, accel };
    if (L.vitesse > 2) {
      const v = L.vitesse / MARCHE;
      p.ampleur = borne(10 + 17 * v, 0, 30) * (L.accroupi ? .7 : 1);
      // La foulée suit le sol : longueur d'un cycle d'après l'amplitude, cadence plafonnée.
      const cycle = 4 * (35 + 21 + 20) * Math.sin(p.ampleur * RAD) * ECHELLE;
      L.phase += Math.min(L.vitesse / cycle, 2.9) * 2 * Math.PI * dt;
    }
    equiper(dt, accel, p);
    p.phase = L.phase;
    let visage = L.humeur, vif = 0, parole = 0;

    if (L.emote) {
      L.te += dt;
      const e = L.emote, q = poseEmote(e, L.te);
      p.bras = q.armPoses; p.contact = L.emote.contact === true; p.lacet = q.headYaw; p.tangage = q.headPitch; p.pli = Math.max(p.pli, q.crouch); vif = 1;
      if (e.visage) visage = e.visage;
      if (q.jump > 0 && L.y === 0) L.sautEmote = q.jump; else if (!q.jump) L.sautEmote = 0;
      if (e.appui && L.te > e.appui[0] && L.te < e.appui[1]) p.appui = 1;
      p.doigts = e.doigts ? e.doigts : e.id === "attraper" || e === LECTURE ? 48 : e.id === "salut" ? 4 : 12;
      p.mains = mainsDuGeste(e, L.te); if (actif.complet) manip.geste(e, L.te, p);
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
        if (actif.complet) {
          // LMG-A02 : les paumes au-dessus des touches, et les doigts qui tapent un à un.
          L.cap = L.arrive.cap; p.lacet = 5 * Math.sin(t * .9); p.tangage = 0;
          p.prises = [1, -1].map((s) => actif.groupe.worldToLocal(new THREE.Vector3(MINITEL.x + s * 27 + 7 * Math.sin(t * 1.1 + s), PLATEAU + 34, MINITEL.z + 66)));
          p.mains = [0, 1].map((m) => ({ a: [0, 1, 2].map((d) => 30 + 26 * Math.max(0, Math.sin(t * 9 + d * 2.1 + m * 1.4)) ** 3), b: [34, 36, 34], pouce: 20, pouceb: 20, tourne: 82, plie: 12 }));
        }
      } else if (id === "manip") {
        L.te = 0;
      } else if (id === "garde-robe") {
        const k = Math.sin(Math.min(1, t / 2.4) * Math.PI);
        p.bras = [{ pitch: 120 * k, roll: 9 + 30 * k, stretch: .35 * k }, { pitch: 120 * k, roll: 9 + 30 * k, stretch: .35 * k }];
        if (t > 1.2 && !L.change) { L.change = true; choisirEcran(ECRANS[(ECRANS.indexOf(ecran) + 1) % ECRANS.length]); }
        if (t > 1 && t < 1.35) visage = "blink";
        if (t > 2.6) { L.arrive = null; L.change = null; aller(-150, 130); }
      } else if (id === "telescope") {
        p.bras = [{ pitch: 96, roll: 12, coude: 30 }, { pitch: 20 }]; p.mains = ["pince", null]; p.tangage = 10; visage = "surprise";
      } else if (id === "holo") {
        const b = 74 + Math.sin(t * 1.7) * 14; p.bras = [{ pitch: b, roll: 10 + Math.sin(t) * 12, stretch: .2 }, { pitch: 58 }]; p.mains = ["un", "ouverte"]; p.tangage = 8; visage = "confusion";
      } else if (id === "pupitre") {
        p.bras = [{ pitch: 62 + 8 * Math.max(0, Math.sin(t * 5)), roll: 6 }, { pitch: 62 + 8 * Math.max(0, Math.sin(t * 5 + 2)), roll: 6 }]; p.mains = ["un", "ouverte"]; p.tangage = 12; visage = t < 1.8 ? "confusion" : "joy";
        if (t > 1.8 && !L.change) { L.change = true; holo.suivant(1); annoncer(holo.info().texte); noter("hologramme"); boutons(); }
      } else if (id === "socle") { visage = "sleepy"; p.tangage = -7; } else if (id === "hublot") { p.tangage = 17; visage = "love"; } else if (id === "pont") { p.tangage = 13; p.lacet = Math.sin(t * .4) * 16; visage = "love"; }
    } else L.change = null;

    // LMG-A02 : la tâche en cours, ou ce qu'il tient.
    if (actif.complet && !L.flotte) {
      const debout = !L.roues && !L.patins && !L.jets && L.y < .1 && L.vitesse < 2, tourne = !L.arrive || Math.abs(angle(L.arrive.cap - L.cap)) < 3;
      if (!L.emote) manip.image(dt, p, debout && tourne);
      if (p.visage) visage = p.visage;
      if (p.vif) vif = 1;
    }

    // Pesanteur, saut, et la gravité qui s'en va.
    if (L.flotte) {
      L.flotte += dt;
      const f = L.flotte, monte = borne((f - 1.6) / 2.4, 0, 1), fin = borne((f - 12) / .55, 0, 1), k = monte * monte * (3 - 2 * monte) * (1 - fin * fin);
      L.y = k * (95 + Math.sin(f * 1.1) * 12);
      p.vol = k; visage = f < 2 ? "surprise" : "excitement";
      p.mains = ["ouverte", "ouverte"];
      p.bras = [{ roll: 9 + 74 * k + Math.sin(f * 1.6) * 9 * k, coude: 18 * k }, { roll: 9 + 74 * k + Math.cos(f * 1.4) * 9 * k, coude: 18 * k }]; p.lacet = Math.sin(f * .8) * 22 * k;
      corps.rotation.set(Math.sin(f * .7) * .16 * k, corps.rotation.y, Math.sin(f * .53) * .2 * k, "YXZ");
      salle.flottants.forEach((o, i) => {
        o.userData.y0 ??= o.position.y; o.userData.r0 ??= o.rotation.y;
        o.position.y = o.userData.y0 + k * (34 + 16 * Math.sin(f * .9 + i * 1.7) + (i % 3) * 14);
        o.rotation.set(Math.sin(f * .6 + i) * .13 * k, o.userData.r0 + Math.sin(f * .3 + i * 2) * .3 * k, Math.cos(f * .5 + i) * .13 * k);
      });
      if (f > 12.7) { L.flotte = 0; L.y = 0; corps.rotation.x = corps.rotation.z = 0; annoncer("La gravité revient. Rien de cassé."); vie.evenement("pesanteur"); boutons(); }
    } else if (L.vole || (L.jets >= 1 && L.y > .1)) {
      // En vol : il tient son altitude ; quand il se pose, il descend doucement.
      const { hauteur, coup } = PIEDS.find((x) => x.vol).vol, but = L.vole ? ECHELLE * (hauteur * (L.accroupi ? .4 : 1) + coup * Math.sin(Math.PI / 2 * L.gaz)) + (reduit.matches ? 0 : Math.sin(temps * 2.3) * 3) : 0;
      const v0 = L.vy; L.vy = L.vole ? v0 + ((but - L.y) * 26 - v0 * 8) * dt : -90;
      L.y = Math.max(0, L.y + L.vy * dt); if (!L.y) L.vy = 0;
    } else {
      L.vy -= PESANTEUR * dt; L.y += L.vy * dt;
      if (L.y <= 0) { if (L.vy < -300) p.accel = 2; L.y = 0; L.vy = 0; }
      if (L.y > 4) { p.vol = .6; if (!L.emote && !p.prises) p.bras = [{ roll: 58 }, { roll: 58 }]; }
    }

    // Regard : le pointeur, sinon vous de temps en temps ; il s'ennuie au bout de 30 s.
    pointeur.actif = Math.max(0, pointeur.actif - dt);
    const calme = !L.emote && !L.arrive && !L.flotte && L.vitesse < 5 && !manip.occupe();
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
      if (L.immobile > 6 && !manip.balle.tenue) p.bras = [{ pitch: 3 * Math.sin(temps * 1.2) }, { pitch: 3 * Math.sin(temps * 1.2 + 1) }];
      if (L.immobile > 32 && !vie.libre && !document.hidden && !manip.tenu() && !manip.balle.tenue) { L.immobile = -40; jouer(LECTURE); }
    }
    L.regard = [vers(L.regard[0], rx, .15), vers(L.regard[1], ry, .15)];
    L.cligne -= dt;
    if (L.cligne < -.13) L.cligne = 2 + (temps * 7.3 % 3.5);

    if (actif.roule) L.sautEmote = 0;
    actif.poser(dt, { ...p, vif });
    const sautE = L.sautEmote ? L.sautEmote * ECHELLE : 0;
    corps.position.set(L.x, L.y + sautE + (Math.hypot(L.x - SOCLE.x, L.z - SOCLE.z) < 62 ? 9 : 0) + (L.x > -230 && L.x < 150 && L.z > -150 && L.z < 210 && decor.tapis !== "aucun" ? 3 : 0), L.z);
    corps.rotation.y = L.cap * RAD;
    if (!L.flotte && actif.complet) { corps.rotation.order = "YXZ"; corps.rotation.x = L.jets > .5 && L.y > 1 ? L.penche * RAD : 0; }
    corps.updateMatrixWorld(); manip.apres(dt); panier.animer(dt, temps); montrerJauge();
    animerClavier(dt); animerAntenne(visage === "blink" ? L.humeur : visage);
    // Son écran : le programme choisi, ou son visage dès qu'il réagit, parle ou dort.
    const libreLui = visageOuProgramme(dt, parole > 0 || Boolean(L.emote) || visage !== L.humeur || manip.sansTete() > 0);
    const montre = (id) => lecteur.pret && surEcran === id && (id === "lui" ? libreLui : L.arrive?.id !== id), montreLui = montre("lui"), montreMini = montre("minitel"), montrePupitre = montre("pupitre");
    // Un écran hors du cadre, ou de dos, n'avance pas : la vidéo attend qu'on la regarde.
    const capEcran = (L.cap + p.lacet) * RAD, place = montreLui ? placeVue(camera, tete, faceLui.set(Math.sin(capEcran), .1, Math.cos(capEcran)), 130) : montreMini ? placeVue(camera, salle.ecranMinitel, FACE, salle.ecranMinitel.h) : montrePupitre ? placeVitre(camera, pont.ecran.vitre) : 0;
    lecteur.avancer(dt, { vu: place > .004, calme: reduit.matches, cadence: etatAllure.palier > 1 ? 12 : 24 });
    if (montreLui) { if (lecteur.peindre(vitreLui, ecran)) { robot.visage.cle = ""; robot.visage.texture.needsUpdate = true; } }
    else { vitreLui.vu = ""; robot.visage.peindre(visage, ecran, { cligne: L.cligne < 0, regard: L.regard, parole }); }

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
    for (const { lumiere: l, force, matiere, veille, coupe } of [...salle.lampes, ...pont.lampes]) {
      l.intensity = force * (veille ? .55 + .7 * (1 - energie) : 14 * (.35 + 1.1 * (1 - energie))) * (coupe ? 0 : 1);
      if (matiere) matiere.emissiveIntensity = coupe ? .06 : 1 + (1 - energie);
    }
    actif.lampe.intensity = (1 - manip.sansTete()) * ecran.lumiere.force * (700 + 3300 * (1 - energie)) * (ecran.id === "lampe" ? 3.4 : 1);
    salle.anneau.material.emissiveIntensity = 1.7 + .6 * Math.sin(temps * 2.4);
    const cx = vers(0, CENTRE.x, surPont), cz = -10;
    plafonnier.target.position.set(cx, 0, cz); plafonnier.position.set(cx - 420, 1150, cz + 620);

    const ecrit = "3615 LEMEGETON|".length, n = Math.floor(temps * 7) % 130;
    const texte = L.arrive?.id === "minitel" ? ["3615 LEMEGETON", "", "> BONJOUR", "> QUI EST LA ?", "MOI, LEME.", "> _".slice(0, 1 + n % 3)] : ["3615 LEMEGETON", "", "VAISSEAU : ???", "CAP : INCONNU", "MESSAGES : 3", ">"];
    if (montreMini) { if (lecteur.peindre(salle.ecranMinitel, MINITEL_COULEUR)) { salle.ecranMinitel.texture.needsUpdate = true; } }
    else { if (salle.ecranMinitel.vu) salle.ecranMinitel.oublier(); salle.ecrire(texte.map((l, i) => (i ? l : l.slice(0, Math.min(ecrit, n + 1)))), Math.floor(temps * 2) % 2 === 0); }

    if (montrePupitre) { if (lecteur.peindre(pont.ecran, PUPITRE_LISSE)) pont.ecran.texture.needsUpdate = true; } else if (pont.ecran.vu) pont.ecran.oublier();

    ciel.animer(reduit.matches ? 40 : temps + 40);
    holo.animer(temps, dt, { calme: reduit.matches, camera });
    pont.animer(temps, { projette: holo.etat.projette, grand: holo.grandeur(), calme: reduit.matches });
    pont.lampeTable.coupe = !holo.etat.projette; barreHolo.hidden = !surLePont() || tir.partie || longueVue > 0;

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
    } else if (!approche.active) {
      if (suivi) {
        const aLaTable = L.arrive?.id === "holo" && !holo.etat.grand; // il consulte la table : on s'approche
        cible.set(aLaTable ? CENTRE.x - (camera.aspect < 1 ? 30 : 60) : vers(L.x * .45, vers(L.x, CENTRE.x, .6), surPont), vers(165, 205, surPont), vers(L.z * .4, vers(L.z, CENTRE.z, .6), surPont));
        ecart.copy(cible).sub(orbite.target).multiplyScalar(1 - Math.exp(-dt * 2.6));
        orbite.target.add(ecart); camera.position.add(ecart);
        // Le pont est plus vaste que la chambre : la caméra recule en y entrant, revient en sortant.
        const r = vers(recul, aLaTable ? (camera.aspect < 1 ? .92 : .66) : 1 + .22 * surPont, 1 - Math.exp(-dt * 2.6)); camera.position.sub(orbite.target).multiplyScalar(r / recul).add(orbite.target); recul = r;
      }
      orbite.update();
    }
    // De près : face à l'écran choisi, où qu'il soit ; en sortant, la caméra retrouve sa place.
    if (approche.active) {
      let cap = 0, loin = 250;
      if (surEcran === "lui") { vise.set(corps.position.x, corps.position.y + 198, corps.position.z); cap = L.cap * RAD; loin = 330; } else if (surEcran === "minitel") vise.copy(salle.ecranMinitel); else {
        faceDe(pont.ecran.vitre, vise, faceLui); loin = 150;
        // Il est au pupitre, juste devant l'écran : on regarde par-dessus son épaule.
        biais = vers(biais, Math.hypot(L.x - vise.x - faceLui.x * loin, L.z - vise.z - faceLui.z * loin) < 110 ? 1 : 0, 1 - Math.exp(-dt * 4)); cap = Math.atan2(faceLui.x, faceLui.z) + .85 * biais;
      }
      approche.animer(dt, { vise, cap, loin, calme: reduit.matches });
    }
    for (const m of salle.murs) m.groupe.visible = (camera.position.x - m.x) * m.nx + (camera.position.z - m.z) * m.nz > 0;
    // Le tremblement qui précède l'apesanteur (pas avec le mouvement réduit).
    const secoue = L.flotte && L.flotte < 1.8 && !reduit.matches ? 5 * (1 - L.flotte / 1.8) : 0;
    scene.position.set(Math.sin(temps * 61) * secoue, Math.sin(temps * 53) * secoue * .6, 0);
    // Les petites lampes d'ambiance s'éteignent au dernier palier : chacune se calcule en chaque point.
    for (const { lumiere: l, veille } of [...salle.lampes, ...pont.lampes]) if (veille) l.visible = palier().lampes;
    tic = (tic + 1) % palier().ombres;
    rendu.shadowMap.needsUpdate = tic === 0;
    rendu.render(scene, camera);
    montrerBulle();
  }

  // --- taille, visibilité, boucle ---
  const cadrer = () => {
    const { clientWidth: l, clientHeight: h } = scene3;
    if (!l || !h) return;
    rendu.setSize(l, h, false);
    camera.aspect = l / h;
    // Panneau ouvert : la vue se recentre dans la place qui reste, à gauche ou au-dessus.
    const p = figure.querySelector("[data-panneau]"), feuille = p.clientWidth > l * .8;
    if (panneau.etat.ouvert) camera.setViewOffset(l, h, feuille ? 0 : p.clientWidth / 2, feuille ? p.clientHeight / 2 : 0, l, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  scene3.prepend(toile3, cadran, bulle, fete, hudTir, barreHolo);
  scene3.querySelector("[data-salle-attente]")?.remove();
  new ResizeObserver(cadrer).observe(scene3);
  cadrer();
  // Sur un écran étroit, on part de plus loin pour voir toute la pièce.
  if (camera.aspect < 1) camera.position.multiplyScalar(1.35);
  let vue = true, avant = 0, garde = 0;
  window.addEventListener("pagehide", retenir);
  let partiA = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { lecteur.pause(); retenir(); partiA = performance.now(); } else if (performance.now() - partiA > 20000) { vuA = performance.now(); vie.evenement("retour"); }
  });
  if (memo) vie.evenement("retour");
  // ?mesure dans l'adresse : le temps par image, pour essayer sur un vrai téléphone.
  const releve = new URLSearchParams(location.search).has("mesure") && Object.assign(document.createElement("output"), { className: "salle3d-mesure", textContent: "mesure…" });
  if (releve) scene3.append(releve);
  function adapter() {
    const c = palier().carte, o = plafonnier.shadow;
    rendu.setPixelRatio(etatAllure.finesse * palier().pixels); cadrer(); ombresFines();
    if (o.mapSize.x !== c) { o.mapSize.setScalar(c); o.map?.dispose(); o.map = null; tic = -1; }
  }
  new IntersectionObserver(([e]) => { vue = e.isIntersecting; if (!vue) lecteur.pause(); }).observe(scene3);
  rendu.setAnimationLoop((t) => {
    if (!vue || document.hidden) { avant = 0; return; }
    const dt = avant ? Math.min(.05, (t - avant) / 1000) : .016;
    if (avant && lent(t - avant)) adapter();
    if (releve && etatAllure.ms) releve.textContent = `${Math.round(1000 / etatAllure.ms)} images/s · palier ${etatAllure.palier} · ${rendu.domElement.width}×${rendu.domElement.height} · ${rendu.info.render.calls} dessins`;
    avant = t;
    image(dt);
    if (t - garde > 1000) { garde = t; retenir(); }
  });
  boutons(); majObjets();
  annoncer("Lemegéton vit sa vie. Cliquez sur le sol pour l’appeler, sur lui pour le caresser ; le « i » ouvre ses réglages.");
  if (!vie.libre) annoncer("Cliquez sur le sol : Lemegéton y va. Le « i » ouvre ses réglages.");
  const voulu = MODELES.find((m) => m.cle === new URLSearchParams(location.search).get("robot"));
  if (voulu && voulu.cle !== choisi) changerModele(voulu);
  return { lecteur, passerSur, approche, approcher, holo, pont, jeu, tir, tirer, jouerPanier, noter, L, vie, panneau, agir, alentour, manip, chausser, demanderEcran, robot, scene, camera, orbite, image, aller, jouer, lumiere, gravite, choisirEcran, humeur, changerModele, modeles: MODELES, corps: () => actif, rendu, allure: etatAllure, adapter, lieux: LIEUX, gestes: GESTES, gestesMains: GESTES_MAINS };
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
