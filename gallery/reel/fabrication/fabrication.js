// Page Fabrication du vrai robot : le montage étape par étape, les pièces rangées par procédé, l'essai des
// articulations. Formes et mouvements viennent de la CAO (montage.glb et donnees.js, générés par
// tools/lemegeton-3d/build-fabrication.mjs) ; textes dans etapes.js.
//
// Repère : x à droite de l'image (sa gauche), y en haut, z vers l'avant ; millimètres.
// Lien direct : #etape-12, #pieces, #essais, #bureau.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ETAPES, MODELES, PIECES } from "./donnees.js?v=357c63be3c";
import { NOMS, PROCEDES, TEXTES } from "./etapes.js?v=bdba7ca6ec";
import * as sons from "./sons.js?v=a822f64096";

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calme = matchMedia("(prefers-reduced-motion: reduce)");
const V = (a) => new THREE.Vector3(...a), RAD = Math.PI / 180, doux = (u) => u * u * (3 - 2 * u), borne = (v, a, b) => Math.max(a, Math.min(b, v));
const noms = Object.keys(PIECES);

// --- scène ---
const cadre = $("[data-fab-vue]"), rendu = new THREE.WebGLRenderer({ antialias: true });
rendu.setPixelRatio(Math.min(devicePixelRatio, 2)); cadre.append(rendu.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x141614);
const camera = new THREE.PerspectiveCamera(32, 1, 5, 12000), orbite = new OrbitControls(camera, rendu.domElement);
orbite.enableDamping = true; orbite.minDistance = 60; orbite.maxDistance = 5000;
rendu.domElement.style.touchAction = "pan-y";
scene.add(new THREE.HemisphereLight(0xffffff, 0x6a6d64, 2.6));
const soleil = new THREE.DirectionalLight(0xfff3e2, 2.4), contre = new THREE.DirectionalLight(0xbfe8ff, .9);
soleil.position.set(500, 900, 800); contre.position.set(-600, 300, -700); scene.add(soleil, contre);

// Ombres : seulement sur le bureau, où quelque chose les reçoit.
rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
Object.assign(soleil.shadow.camera, { left: -560, right: 560, top: 560, bottom: -560, near: 200, far: 2600 });
soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = 1.2;

let sale = true, vol = null; // vol : trajet de la caméra
orbite.addEventListener("change", () => { sale = true; }); orbite.addEventListener("start", () => { vol = null; });
function taille() {
  const { clientWidth: l, clientHeight: h } = cadre; if (!l || !h) return;
  rendu.setSize(l, h, false); camera.aspect = l / h; camera.updateProjectionMatrix(); sale = true;
}
new ResizeObserver(taille).observe(cadre);
/** Cadre une boîte vue depuis une direction. */
function viser(boite, dir, vite = false, serre = 1.02) {
  const c = boite.getCenter(new THREE.Vector3()), r = Math.max(45, boite.getSize(new THREE.Vector3()).length() / 2);
  const demi = Math.min(camera.fov * RAD / 2, Math.atan(Math.tan(camera.fov * RAD / 2) * camera.aspect));
  const p = c.clone().addScaledVector(dir.clone().normalize(), r / Math.sin(demi) * serre);
  if (vite || calme.matches) { camera.position.copy(p); orbite.target.copy(c); vol = null; } else vol = { t: 0, p0: camera.position.clone(), c0: orbite.target.clone(), p, c };
  sale = true;
}

// --- robot : des os, et une pièce = un groupe posé sur son os ---
const OS = { torse: [null, [0, 0, 0]], cou: ["torse", [0, 206, -5]], tete: ["cou", [0, 240, -5]] };
for (const [s, k] of [["l", 1], ["r", -1]]) Object.assign(OS, { [`epaule_${s}`]: ["torse", [k * 78.5, 170, -5]], [`bras_${s}`]: [`epaule_${s}`, [k * 102, 170, -5]], [`avant_${s}`]: [`bras_${s}`, [k * 96.26, 124.15, -5]] });
const os = {}, robot = new THREE.Group(); scene.add(robot);
for (const [n, [parent, p]] of Object.entries(OS)) { os[n] = new THREE.Group(); os[n].position.copy(V(p)); if (parent) { os[n].position.sub(V(OS[parent][1])); os[parent].add(os[n]); } else robot.add(os[n]); }
function osDe(n) {
  const c = n.match(/_([lr])(?:\[|$)/)?.[1];
  if (/^(head_|window|display|eyes|screen_clamp|clamp_screws|side_button|button_|rim|bezel|volume_pot|knob|antenna|nod_(frame|bearing|screws|horn))/.test(n)) return "tete";
  if (/^(neck|cup_screws|yaw_horn|nod_servo|nod_ear)/.test(n)) return "cou";
  if (/^(forearm|hand|cuff|elbow_horn|elbow_pivot)/.test(n)) return `avant_${c}`;
  if (/^(upper_arm|cover|spread_servo|elbow_servo)/.test(n)) return `bras_${c}`;
  if (/^(shoulder_horn|band|hub|spread_pivot|spread_horn)/.test(n)) return `epaule_${c}`;
  return "torse";
}
const P = {}; // nom → { g, base (sur l'os), centre, demi, mats }
const fantomes = new Map();
const fantome = (m) => { if (!fantomes.has(m)) { const f = m.clone(); f.transparent = true; f.opacity = .035; f.depthWrite = false; f.side = THREE.FrontSide; fantomes.set(m, f); } return fantomes.get(m); };
function voile(n, oui) { for (const { o, m } of P[n].mats) o.material = oui ? fantome(m) : m; P[n].g.renderOrder = oui ? 1 : 0; }
const boiteDe = (liste, dec = null) => { const b = new THREE.Box3(); for (const n of liste) { const c = P[n].centre.clone(); if (dec) c.add(dec(n)); b.expandByPoint(c.clone().sub(P[n].demi)).expandByPoint(c.add(P[n].demi)); } return b; };

// --- étapes : qui est attaché à qui, et ce qui bouge avec chaque pièce ajoutée ---
const plans = []; let duree = 0;
{
  const groupe = new Map(noms.map((n) => [n, [n]])); // composantes : chaque pièce connaît la liste de la sienne
  for (const e of ETAPES) {
    const mouvements = []; let t = .35;
    for (const m of e.mv ?? []) {
      if (!m.p) continue;
      const lots = [...new Set(m.p.map((n) => groupe.get(n)))];
      mouvements.push({ ...m, lots: lots.map((l) => [...l]), t0: t, d: .95 }); t += m.vis ? .8 : .95;
      let tout = groupe.get(m.sur); for (const l of lots) if (l !== tout) { tout = [...tout, ...l]; for (const n of tout) groupe.set(n, tout); }
    }
    const touchees = [...(e.mv ?? []).flatMap((m) => [...(m.p ?? []), m.sur]), ...(e.voir ?? []), ...(e.fils ?? []).flatMap((f) => [...f.de, ...f.a])];
    const visibles = new Set(touchees.flatMap((n) => groupe.get(n)));
    // Les cartes sont au dos du clavier : on les câble vu de l'arrière. Deux bras seuls sont rapprochés.
    const dos = !e.mv && !touchees.includes("display") && touchees.some((n) => /^(body_computer|servo_driver|buck_|fuse_board|pd_trigger|power_bank|usb_socket)/.test(n));
    const serre = [...visibles].every((n) => Math.abs(PIECES[n].c[0]) > 80) ? 62 : 0;
    plans.push({ mouvements, visibles, dos, serre, touchees: new Set(touchees), duree: Math.max(t + .4, e.fils ? 1.2 + .5 * e.fils.length : 1.2) });
  }
}

// --- état commun ---
let onglet = "montage", etape = 0, horloge = 0, joue = true, enchaine = false, faits = new Set(), attente = 0;
const fils = new THREE.Group(); scene.add(fils);
const COULEURS = { red: 0xe5483f, black: 0x3c3f42, blue: 0x3f8cff, green: 0x3fbf62, yellow: 0xf2cf3a, orange: 0xff8a00, white: 0xe9e9e4 };

function retirerFils() { for (const f of fils.children) { f.geometry.dispose(); f.material.dispose(); } fils.clear(); }
function tirerFils(e) {
  (e.fils ?? []).forEach((f, i) => f.c.forEach((c, k) => {
    const n = f.c.length, bout = (l) => P[l[Math.min(l.length - 1, Math.floor(k * l.length / n))]].centre.clone();
    const a = bout(f.de), b = bout(f.a), ecart = new THREE.Vector3((k - (n - 1) / 2) * 2.4, (k - (n - 1) / 2) * 1.2, 0);
    const sens = plans[etape].dos ? -1 : 1, haut = 14 + a.distanceTo(b) * .16; // le fil fait une boucle du côté dégagé
    const milieu = f.par ? f.par.map(V) : [.3, .7].map((u) => a.clone().lerp(b, u).add(new THREE.Vector3(0, 0, sens * haut)));
    const courbe = new THREE.CatmullRomCurve3([a, ...milieu, b].map((p) => p.add(ecart)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(courbe, 60, .75, 6), new THREE.MeshStandardMaterial({ color: COULEURS[c] ?? 0xcccccc, roughness: .5 }));
    m.userData = { t0: .3 + i * .5, total: m.geometry.index.count }; fils.add(m);
  }));
}

/** Pose toutes les pièces de l'étape à l'instant t : chacune est décalée par les mouvements qui l'emportent. */
function poserEtape(t) {
  const plan = plans[etape], dec = new Map(), vis = new Map(), arrivee = new Map();
  for (const m of plan.mouvements) {
    const u = borne((t - m.t0) / m.d, 0, 1), avance = 1 - doux(borne(u / (m.gl ? .7 : 1), 0, 1)), glisse = m.gl ? 1 - doux(borne((u - .7) / .3, 0, 1)) : 0;
    for (const lot of m.lots) {
      const v = V(m.de).multiplyScalar(m.course * avance); if (m.gl) v.addScaledVector(V(m.gl), glisse);
      for (const n of lot) { dec.set(n, (dec.get(n) ?? new THREE.Vector3()).add(v)); if (!arrivee.has(n)) arrivee.set(n, m); }
    }
    if (m.vis) for (const n of m.p) vis.set(n, (1 - u) * 9);
  }
  const bases = new Set((ETAPES[etape].mv ?? []).map((m) => m.sur));
  for (const n of noms) {
    const p = P[n], m = arrivee.get(n);
    p.g.visible = plan.visibles.has(n) && (!m || t >= m.t0 - .02 || m.lots.some((l) => l.includes(n) && l.some((q) => bases.has(q))));
    if (!p.g.visible) continue;
    p.g.position.copy(p.base); p.g.position.x -= Math.sign(p.centre.x) * plan.serre; if (dec.has(n)) p.g.position.add(dec.get(n));
    p.g.quaternion.identity(); if (vis.get(n)) p.g.quaternion.setFromAxisAngle(V(m.de), vis.get(n));
  }
  for (const f of fils.children) f.geometry.setDrawRange(0, Math.floor(f.userData.total * doux(borne((t - f.userData.t0) / .9, 0, 1)) / 36) * 36);
  sale = true;
}

function ouvrirEtape(i, { vite = false, anime = true } = {}) {
  etape = borne(i, 0, ETAPES.length - 1); const e = ETAPES[etape], plan = plans[etape], [titre, texte, garde] = TEXTES[etape];
  for (const n of noms) voile(n, Boolean(e.fils || e.voir) && !plan.touchees.has(n));
  retirerFils(); tirerFils(e); faits = new Set(); attente = 0;
  const rapproche = (n) => new THREE.Vector3(-Math.sign(P[n].centre.x) * plan.serre, 0, 0);
  const cadree = boiteDe(plan.mouvements.length ? plan.mouvements.flatMap((m) => m.lots.flat().length > 40 ? [...m.p, m.sur] : m.lots.flat()) : [...plan.touchees], rapproche);
  for (const m of e.mv ?? []) if (P[m.sur].demi.length() < 110 || !plan.mouvements.length) cadree.union(boiteDe([m.sur], rapproche));
  const dir = new THREE.Vector3(.42, .34, .84); let somme = new THREE.Vector3();
  for (const m of plan.mouvements) somme.add(V(m.de));
  if (somme.length() > .3) { somme.normalize(); if (somme.z < -.5) dir.z *= -1; dir.addScaledVector(somme, 1.1); if (somme.y < -.5) dir.y = -.55; }
  if (plan.dos) dir.z *= -1;
  viser(cadree.expandByScalar(plan.mouvements.length ? 22 : 8), dir, vite);
  horloge = anime && !calme.matches ? 0 : plan.duree; joue = horloge < plan.duree; poserEtape(horloge);
  $("[data-fab-num]").textContent = `Étape ${etape + 1} sur ${ETAPES.length}`;
  $("[data-fab-titre]").textContent = titre; $("[data-fab-texte]").textContent = texte;
  $("[data-fab-garde]").textContent = garde ?? ""; $("[data-fab-garde]").hidden = !garde;
  const compte = new Map(); for (const m of plan.mouvements) for (const n of m.p) compte.set(PIECES[n].m, (compte.get(PIECES[n].m) ?? 0) + 1);
  $("[data-fab-ajouts]").replaceChildren(...[...compte].map(([m, k]) => { const li = document.createElement("li"); li.textContent = `${NOMS[m]}${k > 1 ? ` × ${k}` : ""}`; return li; }));
  $("[data-fab-curseur]").value = etape + 1; $("[data-fab-curseur]").setAttribute("aria-valuetext", `Étape ${etape + 1} : ${titre}`);
  $("[data-fab-prec]").disabled = etape === 0; $("[data-fab-suiv]").disabled = etape === ETAPES.length - 1;
  for (const b of $$("[data-fab-liste] button")) b.toggleAttribute("aria-current", Number(b.dataset.i) === etape);
  const actif = $("[data-fab-liste] [aria-current]"), liste = $("[data-fab-liste]"); if (actif) liste.scrollTop = actif.offsetTop - liste.clientHeight / 2;
  history.replaceState(null, "", `#etape-${etape + 1}`);
}

// --- pièces rangées par procédé ---
const plateaux = new THREE.Group(); scene.add(plateaux); const range = {}, zones = {}; let rangement = null;
function preparerPlateaux() {
  const lots = Object.keys(PROCEDES).map((cle) => ({ cle, l: noms.filter((n) => MODELES[PIECES[n].m].fait === cle && PIECES[n].m !== "eyes").sort((a, b) => PIECES[b].t[2] - PIECES[a].t[2] || PIECES[a].m.localeCompare(PIECES[b].m)) }));
  let x = 0, z = 0, rang = 0;
  for (const { cle, l } of lots) {
    const large = Math.max(150, Math.sqrt(l.reduce((s, n) => s + (PIECES[n].t[0] + 14) * (PIECES[n].t[2] + 14), 0)) * 1.35), pos = []; let px = 0, pz = 0, h = 0, vraie = 0;
    for (const n of l) { const [a, , c] = PIECES[n].t; if (px && px + a > large) { px = 0; pz += h + 14; h = 0; } pos.push([n, px + a / 2, pz + c / 2]); px += a + 14; h = Math.max(h, c); vraie = Math.max(vraie, px - 14); }
    const prof = pz + h; if (x && x + vraie > 1500) { x = 0; z += rang + 130; rang = 0; }
    for (const [n, a, c] of pos) range[n] = new THREE.Vector3(x + a, PIECES[n].t[1] / 2 + 3, z + c);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(vraie + 50, 4, prof + 50), new THREE.MeshStandardMaterial({ color: 0x8b8f86, roughness: .9 }));
    plaque.position.set(x + vraie / 2, 0, z + prof / 2); plateaux.add(plaque);
    zones[cle] = { c: new THREE.Vector3(x + vraie / 2, 0, z + prof / 2 + prof / 2 + 25), l };
    x += vraie + 90; rang = Math.max(rang, prof);
  }
  const b = new THREE.Box3().setFromObject(plateaux), c = b.getCenter(new THREE.Vector3()).setY(0);
  for (const v of [...Object.values(range), ...Object.values(zones).map((q) => q.c), ...plateaux.children.map((q) => q.position)]) v.sub(c);
  for (const [cle, { c: p, l }] of Object.entries(zones)) {
    const s = document.createElement("button"); s.type = "button"; s.className = "fab__plaque"; s.textContent = PROCEDES[cle].court; s.addEventListener("click", () => voirPieces(l)); $("[data-fab-plaques]").append(s); zones[cle].s = s; zones[cle].c = p;
  }
}
function voirPieces(l) { const b = new THREE.Box3(); for (const n of l) b.expandByPoint(range[n].clone().sub(P[n].demi)).expandByPoint(range[n].clone().add(P[n].demi)); viser(b.expandByScalar(10), new THREE.Vector3(.25, .95, .9)); }
const toutVoir = (vite) => viser(new THREE.Box3().setFromObject(plateaux), new THREE.Vector3(.12, 1.05, .95), vite, camera.aspect > 1 ? .74 : .95);
function poserRangement(u) {
  noms.forEach((n, i) => {
    const p = P[n], v = doux(borne(u * 1.9 - .9 * i / noms.length, 0, 1)); p.g.visible = Boolean(range[n]) || v === 0; if (!range[n]) return;
    p.g.position.copy(p.base).lerp(range[n].clone().sub(V(OS[p.os][1])), v); p.g.position.y += Math.sin(v * Math.PI) * 160; p.g.quaternion.identity();
  });
  sale = true;
}

// --- le bureau : même décor que l'essai « Try gestures » de la CAO (tasse et livre aux mêmes places) ---
const bureau = new THREE.Group(); bureau.visible = false; scene.add(bureau);
function preparerBureau() {
  const mat = (color, roughness = .8) => new THREE.MeshStandardMaterial({ color, roughness });
  const pose = (geo, m, x, y, z, dans = bureau) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; dans.add(o); return o; };
  pose(new THREE.BoxGeometry(1100, 26, 620), mat(0xa97b4f, .7), 0, -13, 0);
  const tasse = new THREE.Group(), terre = mat(0xe9e3d3, .35); tasse.position.set(-235, 0, -40); tasse.rotation.y = 200 * RAD; bureau.add(tasse);
  pose(new THREE.LatheGeometry([[0, 0], [36, 0], [40, 5], [41, 92], [39.5, 94], [38, 92], [37, 8], [0, 6]].map((p) => new THREE.Vector2(...p)), 48), terre, 0, 0, 0, tasse);
  pose(new THREE.CylinderGeometry(37.4, 37.4, 1, 40), mat(0x3a2115, .25), 0, 76, 0, tasse);
  pose(new THREE.TorusGeometry(24, 5, 12, 28, Math.PI), terre, 39, 48, 0, tasse).rotation.z = -Math.PI / 2;
  const livre = new THREE.Group(), toile = mat(0x2f5d62); livre.position.set(260, 0, -70); livre.rotation.y = -14 * RAD; bureau.add(livre);
  for (const y of [1.5, 26.5]) pose(new THREE.BoxGeometry(150, 3, 215), toile, 0, y, 0, livre);
  pose(new THREE.BoxGeometry(3, 28, 215), toile, -75, 14, 0, livre); pose(new THREE.BoxGeometry(145, 22, 207), mat(0xf1ead8), -1, 14, 0, livre);
}

// --- essai des articulations : limites et vitesses du programme (robot-reel/) ---
const AXES = { tete: ["cou", [0, 1, 0], 1, 0, 40, -45, 45, "Tourner la tête"], hoche: ["tete", [1, 0, 0], -1, 0, 25, -9, 14, "Hocher la tête"] };
for (const [s, k, cote] of [["l", 1, "gauche"], ["r", -1, "droit"]]) Object.assign(AXES, {
  [`epaule_${s}`]: [`epaule_${s}`, [1, 0, 0], -1, 0, 40, -45, 80, `Lever le bras ${cote}`], [`ecart_${s}`]: [`bras_${s}`, [0, 0, 1], k, 6, 90, 0, 110, `Écarter le bras ${cote}`],
  [`coude_${s}`]: [`avant_${s}`, [Math.cos(Math.PI / 30), k * Math.sin(Math.PI / 30), 0], -1, 0, 90, 0, 100, `Plier le coude ${cote}`],
});
const angle = {}, but = {}; for (const [a, d] of Object.entries(AXES)) angle[a] = but[a] = d[3];
let suite = [], repos = 0, roule = 0, route = 0, lueur = 0, verte = null; // verte : la touche qui s'allume quand il a avancé
const GESTES = {
  salut: [{ ecart_l: 100 }, { coude_l: 75 }, { coude_l: 30 }, { coude_l: 75 }, { coude_l: 30 }, { coude_l: 75 }, { coude_l: 0, ecart_l: 6 }],
  regarde: [{ tete: 35, pause: .6 }, { hoche: 8, pause: .5 }, { tete: -35, pause: .6 }, { hoche: 0 }, { tete: 0 }],
  danse: [{ ecart_l: 60, ecart_r: 60 }, { coude_l: 80, coude_r: 10 }, { coude_l: 10, coude_r: 80 }, { coude_l: 80, coude_r: 10 }, { hoche: 10 }, { hoche: 0 }, { coude_l: 0, coude_r: 0 }, { ecart_l: 6, ecart_r: 6 }],
  roule: [{ route: 60 }, { route: 0 }],
  // Sur le bureau : un gros servo à la fois, comme dans la simulation.
  bureau_salut: [{ ecart_l: 100 }, { epaule_l: 50 }, { coude_l: 60 }, { coude_l: 20 }, { coude_l: 60 }, { coude_l: 20 }, { coude_l: 60 }, { coude_l: 0 }, { epaule_l: 0 }, { ecart_l: 6 }],
  bureau_hoche: [{ hoche: -8 }, { hoche: 8 }, { hoche: -8 }, { hoche: 0 }],
  bureau_avance: [{ route: 60 }], bureau_recule: [{ route: 0 }],
};
function allumer(v) { lueur = v; if (verte) verte.emissiveIntensity = v * 1.4; }
/** Avancer et Reculer : un seul des deux sert à la fois. */
function boutonsRoute() {
  const [a, r] = ["avance", "recule"].map((g) => $(`[data-fab-geste="bureau_${g}"]`)), loin = route > 0, tenu = [a, r].includes(document.activeElement);
  a.disabled = loin; r.disabled = !loin; if (tenu) (loin ? r : a).focus();
}
/** Épaule et coude ensemble restent sous 110° : au-delà, la main touche la tête. Celui qu'on règle l'emporte. */
function demander(a, v) {
  but[a] = borne(v, AXES[a][5], AXES[a][6]); const m = a.match(/^(epaule|coude)_([lr])$/);
  if (m) { const autre = `${m[1] === "epaule" ? "coude" : "epaule"}_${m[2]}`; if (but[a] + but[autre] > 110) but[autre] = 110 - but[a]; }
}
function pasEssai(dt) {
  if (!suite.length && repos <= 0 && route === roule && lueur === Number(onglet === "bureau" && route > 0) && Object.keys(AXES).every((a) => angle[a] === but[a])) { sons.taire(); return; }
  let fini = true;
  for (const [a, d] of Object.entries(AXES)) {
    const reste = but[a] - angle[a], type = d[4] < 50 ? "gros" : "petit"; if (!reste) { sons.tourner(a, type, 0); continue; }
    const pas = Math.min(Math.abs(reste), d[4] * dt * borne(Math.abs(reste) / 8 + .25, .25, 1)); angle[a] += Math.sign(reste) * pas; if (Math.abs(but[a] - angle[a]) < .02) angle[a] = but[a]; else fini = false;
    sons.tourner(a, type, pas / dt / d[4], /^epaule/.test(a) ? (reste > 0 ? 1.25 : .85) : 1); // lever le bras force plus que le baisser
    os[d[0]].quaternion.setFromAxisAngle(V(d[1]), d[2] * (angle[a] - d[3]) * RAD);
  }
  const eclat = Number(onglet === "bureau" && route > 0); if (lueur !== eclat) allumer(eclat > lueur ? Math.min(1, lueur + dt / .3) : Math.max(0, lueur - dt / .3));
  if (route !== roule) { const r = route - roule, pas = Math.min(Math.abs(r), (r > 0 ? 80 : 50) * dt); roule += Math.sign(r) * pas; fini = false; for (const c of ["wheel_l", "wheel_r"]) sons.tourner(c, "roue", pas / dt / 80); robot.position.z = roule; for (const n of ["wheel_l", "wheel_r"]) P[n].g.rotation.x = roule / 16; }
  else for (const c of ["wheel_l", "wheel_r"]) sons.tourner(c, "roue", 0);
  if (fini) { if (repos > 0) repos -= dt; else if (suite.length) { const { pause = 0, ...pas } = suite.shift(); for (const [a, v] of Object.entries(pas)) a === "route" ? route = v : demander(a, v); boutonsRoute(); repos = .2 + pause; } }
  for (const i of $$("[data-fab-axe]")) { const a = i.dataset.fabAxe; if (document.activeElement !== i || suite.length) i.value = but[a]; i.nextElementSibling.textContent = `${Math.round(angle[a])}°`; }
  sale = true;
}
function calmerEssai() { suite = []; repos = 0; route = roule = 0; robot.position.z = 0; allumer(0); boutonsRoute(); for (const [a, d] of Object.entries(AXES)) { angle[a] = but[a] = d[3]; os[d[0]].quaternion.identity(); } sons.taire(); }

// --- onglets ---
function montrer(nom, { vite = false } = {}) {
  onglet = nom; calmerEssai(); retirerFils(); rangement = null; if (nom !== "montage") lecture(false);
  for (const b of $$("[data-fab-onglet]")) { const oui = b.dataset.fabOnglet === nom; b.setAttribute("aria-selected", oui); b.tabIndex = oui ? 0 : -1; $(`#fab-${b.dataset.fabOnglet}`).hidden = !oui; }
  bureau.visible = soleil.castShadow = nom === "bureau"; plateaux.visible = nom === "pieces"; $("[data-fab-plaques]").hidden = nom !== "pieces";
  for (const n of noms) { voile(n, false); Object.assign(P[n].g, { visible: true }); P[n].g.position.copy(P[n].base); P[n].g.quaternion.identity(); }
  if (nom === "montage") ouvrirEtape(etape, { vite });
  if (nom === "pieces") { rangement = calme.matches ? 1 : 0; poserRangement(rangement); toutVoir(vite); history.replaceState(null, "", "#pieces"); }
  if (nom === "essais") { viser(boiteDe(noms).expandByScalar(25), new THREE.Vector3(.4, .16, .9), vite); history.replaceState(null, "", "#essais"); }
  if (nom === "bureau") { viser(new THREE.Box3(V([-250, 0, -60]), V([250, 400, 90])), new THREE.Vector3(.4, .24, .9), vite, .92); history.replaceState(null, "", "#bureau"); }
  sale = true;
}
function lecture(oui) { enchaine = oui; const b = $("[data-fab-lecture]"); b.setAttribute("aria-pressed", oui); b.textContent = oui ? "Pause" : "Tout enchaîner"; }

// --- boucle ---
let avant = 0, dansVue = true; new IntersectionObserver(([e]) => { dansVue = e.isIntersecting; }).observe(cadre);
function image(ms) {
  requestAnimationFrame(image); const dt = Math.min(.05, (ms - avant) / 1000); avant = ms; if (!dansVue) sons.taire(); if (!dansVue || !dt) return;
  if (vol) { vol.t = Math.min(1, vol.t + dt / .9); const u = doux(vol.t); camera.position.lerpVectors(vol.p0, vol.p, u); orbite.target.lerpVectors(vol.c0, vol.c, u); if (vol.t === 1) vol = null; sale = true; }
  if (onglet === "montage") {
    const plan = plans[etape];
    if (joue) {
      horloge += dt; poserEtape(horloge); if (horloge >= plan.duree) joue = false;
      plan.mouvements.forEach((m, i) => { if (m.vis && !faits.has(`v${i}`) && horloge > m.t0 + .4) { faits.add(`v${i}`); sons.visser(); } if (!m.vis && !faits.has(i) && horloge > m.t0 + m.d * .93) { faits.add(i); sons.poser(m.taille, /^(scie|vis)$/.test(MODELES[PIECES[m.p[0]].m].fait)); } });
      for (const f of fils.children) if (!faits.has(f.userData.t0) && horloge > f.userData.t0 + .85) { faits.add(f.userData.t0); sons.brancher(); }
    } else if (enchaine) { attente += dt; if (attente > (calme.matches ? 3.5 : 1.6)) { if (etape < ETAPES.length - 1) ouvrirEtape(etape + 1); else lecture(false); } }
  } else if (onglet === "pieces" && rangement !== null && rangement < 1) { rangement = Math.min(1, rangement + dt / 2.2); poserRangement(rangement); } else if (onglet === "essais" || onglet === "bureau") pasEssai(dt);
  orbite.update(); if (!sale) return; sale = false; rendu.render(scene, camera);
  if (onglet === "pieces") for (const { c, s } of Object.values(zones)) { const v = c.clone().project(camera); s.style.transform = `translate(-50%, 0) translate(${((v.x + 1) / 2 * cadre.clientWidth).toFixed(1)}px, ${((1 - v.y) / 2 * cadre.clientHeight).toFixed(1)}px)`; s.style.visibility = v.z < 1 ? "" : "hidden"; }
}

// --- commandes ---
function preparerPage() {
  $("[data-fab-liste]").replaceChildren(...TEXTES.map(([titre], i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.dataset.i = i; b.textContent = titre; b.addEventListener("click", () => { lecture(false); ouvrirEtape(i); }); li.append(b); return li; }));
  $("[data-fab-prec]").addEventListener("click", () => { lecture(false); ouvrirEtape(etape - 1); });
  $("[data-fab-suiv]").addEventListener("click", () => { lecture(false); ouvrirEtape(etape + 1); });
  $("[data-fab-revoir]").addEventListener("click", () => ouvrirEtape(etape));
  $("[data-fab-lecture]").addEventListener("click", () => { const oui = !enchaine; if (oui && etape === ETAPES.length - 1) ouvrirEtape(0); lecture(oui); });
  $("[data-fab-curseur]").max = ETAPES.length; $("[data-fab-curseur]").addEventListener("input", (ev) => { lecture(false); ouvrirEtape(ev.target.value - 1); });
  $("[data-fab-son]").addEventListener("click", (ev) => { const oui = ev.currentTarget.getAttribute("aria-pressed") !== "true"; ev.currentTarget.setAttribute("aria-pressed", oui); ev.currentTarget.textContent = oui ? "Son activé" : "Son coupé"; sons.basculer(oui); });
  const onglets = $$("[data-fab-onglet]"); onglets.forEach((b, i) => { b.addEventListener("click", () => montrer(b.dataset.fabOnglet)); b.addEventListener("keydown", (ev) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { const c = onglets[(i + d + onglets.length) % onglets.length]; c.focus(); montrer(c.dataset.fabOnglet); } }); });
  $("[data-fab-tout]").addEventListener("click", () => toutVoir());
  $("[data-fab-pieces]").replaceChildren(...Object.entries(PROCEDES).map(([cle, { titre, texte }]) => {
    const s = document.createElement("section"), h = document.createElement("h3"), p = document.createElement("p"), ul = document.createElement("ul"); h.textContent = titre; p.textContent = texte;
    for (const m of Object.keys(MODELES).filter((q) => MODELES[q].fait === cle && q !== "eyes")) {
      const l = noms.filter((n) => PIECES[n].m === m), b = document.createElement("button"), li = document.createElement("li"), t = document.createElement("small"); b.type = "button"; b.textContent = `${NOMS[m]}${l.length > 1 ? ` × ${l.length}` : ""}`;
      t.textContent = [...PIECES[l[0]].t].map((v) => String(Math.round(v * 10) / 10).replace(".", ",")).join(" × ") + " mm"; b.append(t); b.addEventListener("click", () => { rangement = 1; poserRangement(1); voirPieces(l); }); li.append(b); ul.append(li);
    }
    s.append(h, p, ul); return s;
  }));
  $("[data-fab-axes]").replaceChildren(...Object.entries(AXES).map(([a, d]) => { const l = document.createElement("label"), s = document.createElement("span"), i = document.createElement("input"), o = document.createElement("output"); s.textContent = d[7]; Object.assign(i, { type: "range", min: d[5], max: d[6], value: d[3] }); i.dataset.fabAxe = a; o.textContent = `${d[3]}°`; i.addEventListener("input", () => { suite = []; repos = 0; demander(a, Number(i.value)); }); l.append(s, i, o); return l; }));
  for (const b of $$("[data-fab-geste]")) b.addEventListener("click", () => { suite = b.dataset.fabGeste === "repos" ? [{ ...Object.fromEntries(Object.entries(AXES).map(([a, d]) => [a, d[3]])), route: 0 }] : [...GESTES[b.dataset.fabGeste]]; repos = 0; });
  document.addEventListener("visibilitychange", () => { if (document.hidden) sons.taire(); });
  addEventListener("hashchange", () => suivreLien());
}
function suivreLien(vite) {
  const h = location.hash.slice(1), n = Number(h.match(/^etape-(\d+)$/)?.[1]);
  if (n) { etape = borne(n, 1, ETAPES.length) - 1; montrer("montage", { vite }); } else montrer(["pieces", "essais", "bureau"].includes(h) ? h : "montage", { vite });
}

try {
  const { scene: monde } = await new GLTFLoader().loadAsync("./montage.glb");
  const enfants = [...monde.children]; if (enfants.length !== noms.length) throw new Error("montage.glb et donnees.js ne vont pas ensemble");
  enfants.forEach((g, i) => { // même ordre que PIECES ; three.js retire les crochets des noms
    const n = noms[i], o = osDe(n), mats = []; g.traverse((q) => { if (q.isMesh) mats.push({ o: q, m: q.material }); });
    P[n] = { g, os: o, centre: V(PIECES[n].c), base: V(PIECES[n].c).sub(V(OS[o][1])), demi: V(PIECES[n].t).multiplyScalar(.5), mats }; os[o].add(g);
    g.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; });
  });
  for (const t of P.green_key.mats) { verte = t.m = t.o.material = t.m.clone(); verte.emissive = new THREE.Color(0x69d400); verte.emissiveIntensity = 0; }
  for (const plan of plans) for (const m of plan.mouvements) { const b = boiteDe(m.lots.flat().length > 60 ? m.p : m.lots.flat()).getSize(new THREE.Vector3()), le = Math.abs(b.x * m.de[0]) + Math.abs(b.y * m.de[1]) + Math.abs(b.z * m.de[2]); m.course = borne(26 + le * .9, 40, 190); m.taille = Math.max(b.x, b.y, b.z); }
  preparerPlateaux(); preparerBureau(); preparerPage(); taille(); suivreLien(true); $("[data-fab-attente]").remove(); requestAnimationFrame(image);
  window.fabrication = { dessiner: (t) => { poserEtape(t); orbite.update(); rendu.render(scene, camera); return rendu.domElement; }, ouvrirEtape, montrer, plans, P, demander, angle, camera, voir: () => ({ onglet, etape, horloge, joue, roule, lueur, visibles: noms.filter((n) => P[n].g.visible).length }) };
} catch (e) { console.error(e); $("[data-fab-attente]").textContent = "Le modèle 3D n’a pas pu se charger."; }
