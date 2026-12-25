// Accueil : les modèles en vraie 3D dans la boucle (le personnage articulé et le vrai robot).
// Mêmes corps, même visage et mêmes butées que la salle (salle3d/). Chargé à la demande.
import * as THREE from "three";
import { chargerRobot } from "../salle3d/robot3d.js?v=3dae1f0875";
import { MODELES, chargerModele } from "../salle3d/modeles3d.js?v=27c7703088";
import { DUREE_ASSEMBLAGE, DUREE_ECLAT, animer, ecart, eclat, sortie } from "./mouvement.js?v=09e1b192e9";

const MARGE = .3;
const ECRAN = { id: "cyan", lueur: true };
const RAD = Math.PI / 180;
const PARTIE = [[/^antenne$/, "antenne"], [/^(tete|cou)$/, "tete"], [/^epaule_d$/, "bras-gauche"], [/^epaule_g$/, "bras-droit"], [/^cuisse_d$/, "jambe-gauche"], [/^cuisse_g$/, "jambe-droite"], [/^torse$/, "corps"]];

function partieDe(mesh) {
  // Le vrai robot a ses deux jambes dans la même pièce : elles arrivent ensemble.
  for (let n = mesh; n; n = n.parent) {
    if (/torse\.?(jambes|pieds)/.test(n.name)) return "jambe-gauche";
    const trouve = PARTIE.find(([motif]) => motif.test(n.name));
    if (trouve) return trouve[1];
  }
  return "corps";
}

/** Les pièces d'un corps, avec de quoi les écarter puis les remettre exactement en place. */
function pieces(corps) {
  const liste = [];
  corps.groupe.updateWorldMatrix(true, true);
  corps.groupe.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.geometry.computeBoundingBox();
    liste.push({ mesh, partie: partieDe(mesh), local: mesh.geometry.boundingBox.getCenter(new THREE.Vector3()), pos: mesh.position.clone(), tour: mesh.quaternion.clone(), taille: mesh.scale.clone() });
  });
  for (const p of liste) p.monde = p.mesh.localToWorld(p.local.clone());
  for (const p of liste) {
    const memes = liste.filter((q) => q.partie === p.partie), boite = new THREE.Box3().setFromPoints(memes.map((q) => q.monde));
    p.pivot = boite.getCenter(new THREE.Vector3());
  }
  return liste;
}
const M = new THREE.Matrix4(), T = new THREE.Matrix4(), P = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1);
/** Écarte une pièce de (x, y) face à la caméra, la tourne de r autour du pivot, la réduit de t. */
function ecarter(p, droite, pivot, x, y, r, t = 1, axe = Z) {
  M.makeTranslation(pivot.x + droite.x * x, pivot.y - y, pivot.z + droite.z * x)
    .multiply(T.makeRotationAxis(axe, -r * RAD)).multiply(T.makeScale(t, t, t)).multiply(T.makeTranslation(-pivot.x, -pivot.y, -pivot.z));
  // Du monde vers le repère du parent.
  const parent = p.mesh.parent.matrixWorld;
  P.copy(parent).invert().multiply(M).multiply(parent).multiply(T.compose(p.pos, p.tour, p.taille));
  P.decompose(p.mesh.position, p.mesh.quaternion, p.mesh.scale);
}
function remettre(p) { p.mesh.position.copy(p.pos); p.mesh.quaternion.copy(p.tour); p.mesh.scale.copy(p.taille); p.mesh.visible = p.vu ?? true; }

export async function creerVolume({ svgV3, calme }) {
  const base = new URL("../modeles/lemegeton-a02.glb", import.meta.url).href;
  const canvas = document.createElement("canvas");
  canvas.className = "hero-toile";
  const rendu = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.15;
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 100, 6000), cible = new THREE.Vector3(0, 208, 0);
  const cle = new THREE.DirectionalLight("#fff0d8", 2.6), contre = new THREE.DirectionalLight("#f568d8", 1.1);
  cle.position.set(-260, 1150, 560); contre.position.set(500, 420, -700);
  cle.castShadow = true; cle.shadow.mapSize.set(1024, 1024); cle.shadow.bias = -.0006; cle.shadow.normalBias = 1.6; cle.shadow.radius = 9;
  Object.assign(cle.shadow.camera, { left: -420, right: 420, top: 520, bottom: -300, near: 200, far: 2400 });
  const sol = new THREE.Mesh(new THREE.CircleGeometry(420, 48), new THREE.ShadowMaterial({ opacity: .32 }));
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true;
  scene.add(new THREE.HemisphereLight("#cfe0ff", "#6b4a2c", 1.1), cle, contre, sol);
  {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(rendu);
    s.background = new THREE.Color("#2a2f36");
    for (const [c, x, y, z] of [["#fff4dc", 0, 9, 0], ["#6fa8ff", -10, 2, 0], ["#ffb870", 10, 1, 3]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(8, .2, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) }));
      m.position.set(x, y, z); if (x) m.rotation.z = Math.PI / 2;
      s.add(m);
    }
    scene.environment = pm.fromScene(s, .04).texture; scene.environmentIntensity = .5; pm.dispose();
  }
  const perso = await chargerRobot(base, svgV3), corps = { a02: Promise.resolve(perso) };
  const humeurs = perso.emotions;

  let actif = null, raf = 0, avant = 0, tour = -28, vitesse = 0, repos = 0, ne = 0, salut = false, humeur = "joy", finHumeur = 0, cligne = 0, regard = [0, 0], monte = false;
  function cadrer() {
    const b = canvas.parentNode.getBoundingClientRect(), l = b.width * (1 + 2 * MARGE), h = b.height * (1 + 2 * MARGE);
    rendu.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rendu.setSize(l, h, false);
    camera.aspect = l / h;
    // Le robot (environ 440 mm) tient dans le cadre, pas dans la marge.
    const d = 500 * (1 + 2 * MARGE) / 2 / Math.tan(camera.fov * RAD / 2) * Math.max(1, b.height / b.width);
    camera.position.set(0, cible.y + d * .16, d); camera.lookAt(cible); camera.updateProjectionMatrix();
  }
  function poser(dt, now) {
    const t = (now - ne) / 1000, leve = salut && t > .1 && t < 3.6 ? 1 : 0, onde = 24 * Math.sin(t * 8);
    const geste = actif === perso ? { pitch: 158 * leve, roll: 34 * leve, coude: leve * (34 + onde) } : { pitch: 72 * leve, roll: 30 * leve, coude: leve * (24 + onde * .5) };
    actif.poser(dt, { lacet: regard[0] * 20 * (Math.cos(tour * RAD) > .2 ? 1 : 0), tangage: regard[1] * 7, bras: [{}, geste], mains: ["repos", leve ? "ouverte" : "repos"] });
    perso.visage.peindre(humeur, ECRAN, { cligne: now > cligne && now < cligne + 140, regard });
    if (now > cligne + 140) cligne = now + 2200 + Math.random() * 3200;
    if (finHumeur && now > finHumeur) { humeur = "joy"; finHumeur = 0; }
    actif.lampe.intensity = 900;
  }
  function image(now) {
    raf = requestAnimationFrame(image);
    if (!canvas.isConnected || !monte) { avant = now; return; }
    const dt = Math.min(.05, (now - (avant || now)) / 1000); avant = now;
    if (!calme() && now > repos && now - ne > 3400) vitesse += (38 - vitesse) * Math.min(1, dt * 2); else vitesse *= Math.exp(-dt * 5);
    tour += vitesse * dt; actif.groupe.rotation.y = tour * RAD;
    poser(dt, now); rendu.render(scene, camera);
  }
  const auRepos = () => { for (let i = 0; i < 30; i += 1) actif.poser(.05, {}); };

  return {
    canvas,
    async charger(cleModele) {
      const m = MODELES.find((x) => x.cle === cleModele);
      return corps[cleModele] ??= chargerModele(m, base, perso);
    },
    /** Pose le modèle ; anime : l'assembler d'abord. */
    async entrer(cleModele, anime) {
      const c = await this.charger(cleModele);
      if (actif) scene.remove(actif.groupe);
      actif = c; scene.add(c.groupe); cadrer();
      tour = -28; vitesse = 0; repos = 0; humeur = "joy"; regard = [0, 0]; salut = false; monte = false;
      c.groupe.rotation.y = tour * RAD; auRepos(); perso.visage.peindre(humeur, ECRAN); c.lampe.intensity = 900;
      c.pieces ??= pieces(c).map((p) => ({ ...p, vu: p.mesh.visible }));
      c.pieces.forEach(remettre); c.groupe.updateWorldMatrix(true, true);
      if (anime) {
        const droite = new THREE.Vector3(1, 0, 0);
        await animer(DUREE_ASSEMBLAGE, (ms) => {
          for (const p of c.pieces) {
            const e = ecart(p.partie, ms);
            p.mesh.visible = p.vu && e.alpha > 0;
            ecarter(p, droite, p.pivot, e.x, e.y, e.r, .4 + .6 * e.alpha);
          }
          rendu.render(scene, camera);
        });
        c.pieces.forEach(remettre);
      }
      ne = performance.now(); salut = Boolean(anime); monte = true; avant = 0;
      if (!raf) raf = requestAnimationFrame(image);
    },
    async partir() {
      monte = false; cancelAnimationFrame(raf); raf = 0;
      const c = actif, droite = new THREE.Vector3(1, 0, 0);
      c.groupe.updateWorldMatrix(true, true);
      const liste = c.pieces.filter((p) => p.vu).map((p) => {
        const m = p.mesh.localToWorld(p.local.clone());
        return { p, m, b: eclat(m.x, -m.y, 0, -200), axe: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), retard: Math.random() * 220 };
      });
      await animer(DUREE_ECLAT + 220, (ms) => {
        for (const { p, m, b, axe, retard } of liste) { const k = sortie(ms - retard); ecarter(p, droite, m, b.x * k, b.y * k, b.r * k, Math.max(.001, 1 - k * k), axe); }
        rendu.render(scene, camera);
      });
      c.pieces.forEach(remettre); rendu.clear();
    },
    arreter() { monte = false; cancelAnimationFrame(raf); raf = 0; },
    tourner(d) { tour += d; vitesse = 0; repos = performance.now() + 5000; },
    regarder(x, y) { regard = [x, y]; },
    humeurSuivante() {
      humeur = humeurs[(humeurs.indexOf(humeur) + 1) % humeurs.length]; finHumeur = performance.now() + 6000;
      return perso.visages[humeur].label;
    },
    cadrer() { if (actif && canvas.isConnected) cadrer(); },
  };
}
