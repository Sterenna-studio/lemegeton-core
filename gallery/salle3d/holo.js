// La table holographique du pont d'observation : ce qu'elle projette. Les textes et les points à
// cliquer sont dans catalogues/hologrammes.js ; ici, une fonction par hologramme (FAIRE), construite
// la première fois qu'on l'allume. Toutes dessinent dans un rayon de 100 autour de l'origine ;
// « grand format » agrandit le tout jusqu'à remplir la verrière.
import * as THREE from "three";
import { HOLOGRAMMES } from "../catalogues/hologrammes.js?v=d407578a81";
import { CENTRE, MEUBLES, PONT, POSES_PONT, PORTE, R, TABLE } from "./plan.js?v=d78dce2e09";
import { suite, texture, toile } from "./textures.js?v=842f951d7b";

const T = Math.PI * 2, CYAN = "#35e8ff", OR = "#ffd400", ROSE = "#ff7bff", VERT = "#7dffb0";
const commun = { temps: { value: 0 }, opacite: { value: 1 }, pas: { value: 1 } }; // partagé par toutes les matières

/** La matière des hologrammes : claire sur les bords, transparente de face, avec un léger balayage. */
export function lumiereHolo(couleur, { fond = .07, bord = .9, cotes = THREE.FrontSide } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...commun, teinte: { value: new THREE.Color(couleur) }, fond: { value: fond }, bord: { value: bord } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vH;
      void main() {
        vec4 p = vec4(position, 1.); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 m = modelMatrix * p; vH = m.y; vec4 v = viewMatrix * m;
        vN = normalMatrix * n; vV = -v.xyz; gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `uniform float temps, opacite, pas, fond, bord; uniform vec3 teinte; varying vec3 vN; varying vec3 vV; varying float vH;
      void main() {
        float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.7);
        float raie = .78 + .22 * sin(vH * 1.5 / pas - temps * 5.);
        gl_FragColor = vec4(teinte, (fond + bord * f) * raie * opacite);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: cotes,
  });
}
const maille = (geo, m, x = 0, y = 0, z = 0) => { const n = new THREE.Mesh(geo, m); n.position.set(x, y, z); return n; };
const simples = []; // matières simples : leur opacité suit celle de la table
const simple = (Classe, o) => { const m = new Classe({ transparent: true, depthWrite: false, toneMapped: false, ...o }); m.userData.opacite = o.opacity ?? 1; simples.push(m); return m; };
const fil = (points, couleur, opacity = .6, boucle = false) => new (boucle ? THREE.LineLoop : THREE.Line)(new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p))), simple(THREE.LineBasicMaterial, { color: couleur, opacity, blending: THREE.AdditiveBlending }));
const cercle = (r, couleur, opacity) => fil(Array.from({ length: 72 }, (_, i) => [Math.cos(i * T / 72) * r, 0, Math.sin(i * T / 72) * r]), couleur, opacity, true);
const zoneInvisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

/** Un point à cliquer : une bille (facultative), son nom, et une zone plus large pour le doigt. */
function point(o, { x = 0, y = 0, z = 0, r = 3, zone = 13, couleur = CYAN, haut = 11 } = {}) {
  const g = new THREE.Group(), mot = new THREE.Sprite(simple(THREE.SpriteMaterial, { map: texture(toile(512, 80, (c) => { c.font = '700 46px "Courier New", monospace'; c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = "#000"; c.shadowBlur = 10; c.fillStyle = "#e4faff"; c.fillText(o.label, 256, 42, 500); })) }));
  mot.scale.set(64, 10, 1); mot.position.y = haut; mot.renderOrder = 4;
  const z3 = maille(new THREE.SphereGeometry(zone, 10, 8), zoneInvisible); z3.userData.point = o;
  g.add(mot, z3); g.position.set(x, y, z); g.userData.mot = mot;
  if (r) { const b = maille(new THREE.SphereGeometry(r, 16, 12), simple(THREE.MeshBasicMaterial, { color: couleur })); g.add(b); g.userData.bille = b; }
  return g;
}

const FAIRE = {
  /** Les astres du ciel de la salle, chacun sur son orbite. */
  systeme({ info }) {
    const g = new THREE.Group(), h = suite(5), p = (id) => info.points.find((q) => q.id === id), corps = [];
    g.add(maille(new THREE.SphereGeometry(13, 32, 22), lumiereHolo("#ffd27a", { fond: .55, bord: .7 })), point(p("etoile"), { r: 0, zone: 16, haut: 23 }));
    const orbiter = (id, rayon, taille, teinte, vitesse, phase, plus) => {
      const n = new THREE.Group(), s = new THREE.Group(); s.add(maille(new THREE.SphereGeometry(taille, 28, 20), lumiereHolo(teinte, { fond: .2 })), maille(new THREE.SphereGeometry(taille * 1.002, 14, 10), simple(THREE.MeshBasicMaterial, { color: teinte, wireframe: true, opacity: .16 })));
      plus?.(s, n); n.add(s, point(p(id), { r: 0, zone: taille + 8, haut: taille + 9 })); g.add(cercle(rayon, teinte, .4), n); corps.push({ n, s, rayon, vitesse, phase }); return n;
    };
    orbiter("bleue", 46, 8, "#6fc3ff", .22, 2.4);
    const geante = orbiter("geante", 88, 14, "#ffcf96", .1, .2, (s) => { const a = maille(new THREE.RingGeometry(18, 29, 64), lumiereHolo("#ffcf96", { fond: .32, bord: 0, cotes: THREE.DoubleSide })); a.rotation.x = Math.PI / 2; s.add(a); s.rotation.set(.42, 0, -.3); });
    const lune = new THREE.Group(); lune.add(maille(new THREE.SphereGeometry(3.4, 18, 12), lumiereHolo("#d5dde6", { fond: .4 })), point(p("lune"), { r: 0, zone: 8, haut: 8 })); geante.add(lune);
    const n = 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) { const a = h() * T, r = 60 + h() * 9; pos.set([Math.cos(a) * r, (h() - .5) * 4, Math.sin(a) * r], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const ceinture = new THREE.Points(geo, simple(THREE.PointsMaterial, { color: CYAN, size: 1.3, opacity: .6 })); g.add(ceinture);
    return { groupe: g, animer(t) {
      for (const c of corps) { const a = c.phase + t * c.vitesse; c.n.position.set(Math.cos(a) * c.rayon, 0, Math.sin(a) * c.rayon); c.s.children[1].rotation.y = t * .4; }
      lune.position.set(Math.cos(t * .5) * 34, 9 * Math.sin(t * .5 + 1), Math.sin(t * .5) * 34); ceinture.rotation.y = t * .06;
    } };
  },

  /** Le vaisseau : la vraie coque de la page vaisseau/, en lumière. Chargée le jour où on la demande. */
  async nef({ info }) {
    const [{ construireCoque }, { construireDehors }, { mergeGeometries }] = await Promise.all([import("../vaisseau/coque.js?v=820ce00a8c"), import("../vaisseau/dehors.js?v=2e5bbc7aae"), import("../vendor/three/utils/BufferGeometryUtils.js?v=fda7e946b8")]);
    const s = new THREE.Group(), geos = [], { toit } = construireDehors(); toit.visible = true; s.add(construireCoque().racine, toit); s.updateMatrixWorld(true);
    s.traverse((n) => {
      if (!n.isMesh || n.isInstancedMesh || n.material.transparent) return;
      const q = (n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone()).applyMatrix4(n.matrixWorld); q.morphAttributes = {};
      for (const a of Object.keys(q.attributes)) if (a !== "position" && a !== "normal") q.deleteAttribute(a);
      geos.push(q);
    });
    s.traverse((n) => { n.geometry?.dispose(); }); // seule la forme réunie reste
    const g = new THREE.Group(), n = maille(mergeGeometries(geos), lumiereHolo(CYAN, { fond: .03, bord: .36 })), k = .05; geos.forEach((q) => q.dispose());
    n.scale.setScalar(k); n.position.set(0, -8, 300 * k); g.add(n);
    const lieux = { chambre: [-1250, 300, -110], baie: [-480, 470, -460], machines: [480, 470, -460], jardin: [-440, 260, 560], passerelle: [1300, 420, -150] };
    for (const p of info.points) { const [x, y, z] = lieux[p.id]; g.add(point(p, { x: x * k, y: y * k - 8 + 12, z: (z + 300) * k, r: 2.2, couleur: OR, zone: 14 })); g.add(fil([[x * k, y * k + 4, (z + 300) * k], [x * k, y * k - 12, (z + 300) * k]], OR, .7)); }
    return { groupe: g, animer(t) { g.rotation.y = t * .16; } };
  },

  /** Lui-même : une copie de lumière de son corps, qui reprend sa pose à chaque image. */
  leme({ corps, info }) {
    const g = new THREE.Group(), m = lumiereHolo(CYAN, { fond: .06, bord: .75 }), pied = cercle(46, CYAN, .7), zone = maille(new THREE.BoxGeometry(80, 120, 80), zoneInvisible, 0, 0, 0);
    zone.userData.action = "salut"; zone.userData.point = { label: info.label }; pied.position.y = -58; g.add(pied, zone);
    let copie = null, de = null, paires = [];
    const refaire = (c) => {
      copie?.removeFromParent(); de = c; paires = []; copie = new THREE.Group();
      const suivre = (a, dans) => {
        if (/^touche/.test(a.name) || a.isLight || a.isSprite) return;
        const b = a.isMesh && !a.isSkinnedMesh ? new THREE.Mesh(a.geometry, m) : new THREE.Group();
        paires.push([a, b]); dans.add(b); for (const e of a.children) suivre(e, b);
      };
      suivre(c.groupe, copie); copie.scale.setScalar(.36); copie.position.y = -58; g.add(copie);
    };
    return { groupe: g, animer(t) {
      const c = corps(); if (c !== de) refaire(c);
      for (const [a, b] of paires) { b.visible = a.visible && !(a.isMesh && a.material.transparent && a.material.opacity < .02); b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); }
      copie.rotation.y = t * .25;
    } };
  },

  /** La salle et le pont, à l'échelle ; les meubles se mettent à jour, et lui aussi. */
  plan({ L, solides }) {
    const g = new THREE.Group(), k = 200 / (R + PONT.x1), ox = (PONT.x1 - R) / 2, oz = CENTRE.z, X = (x) => (x - ox) * k, Z = (z) => (z - oz) * k;
    const murs = (pts, h, c) => { const bas = pts.map(([x, z]) => [X(x), 0, Z(z)]), haut = bas.map(([x, , z]) => [x, h, z]); g.add(fil(bas, c, .9, true), fil(haut, c, .45, true)); for (let i = 0; i < pts.length; i += 1) g.add(fil([bas[i], haut[i]], c, .45)); };
    murs([[-R, -R], [R, -R], [R, R], [-R, R]], 22, CYAN);
    const rayon = (PONT.x1 - PONT.x0) / 2 / Math.cos(Math.PI / 8);
    murs(Array.from({ length: 8 }, (_, i) => [CENTRE.x + Math.cos((i + .5) * Math.PI / 4) * rayon, CENTRE.z + Math.sin((i + .5) * Math.PI / 4) * rayon]), 5, CYAN);
    for (const z of [PORTE.z0, PORTE.z1]) g.add(fil([[X(R), 0, Z(z)], [X(PONT.x0), 0, Z(z)]], CYAN, .9));
    const n = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lumiereHolo(CYAN, { fond: .28, bord: .5 }), 60), o = new THREE.Object3D(); n.frustumCulled = false; g.add(n);
    const meubler = () => {
      const poser = (r, h, i) => { o.position.set(X((r[0] + r[1]) / 2), h / 2, Z((r[2] + r[3]) / 2)); o.scale.set((r[1] - r[0]) * k, h, (r[3] - r[2]) * k); o.updateMatrix(); n.setMatrixAt(i, o.matrix); };
      const l = [...MEUBLES.map((r) => [r, 11]), ...POSES_PONT.map((r) => [r, 6]), ...solides().map((r) => [r, 9])].slice(0, 60); l.forEach(([r, h], i) => poser(r, h, i)); n.count = l.length; n.instanceMatrix.needsUpdate = true;
    };
    const lui = new THREE.Group(), fleche = maille(new THREE.ConeGeometry(3.4, 10, 4), simple(THREE.MeshBasicMaterial, { color: OR }), 0, 12, 0), rond = cercle(6, OR, 1), nez = fil([[0, .5, 0], [0, .5, 11]], OR, 1); fleche.rotation.x = Math.PI; lui.add(fleche, rond, nez); g.add(lui);
    const dalle = maille(new THREE.PlaneGeometry(200, (PONT.z1 - PONT.z0) * k), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); dalle.rotation.x = -Math.PI / 2;
    dalle.userData.sol = (p) => ({ x: p.x / k + ox, z: p.z / k + oz }); g.add(dalle);
    const but = cercle(5, ROSE, 1); g.add(but);
    let prochain = 0; g.rotation.x = .12;
    return { groupe: g, animer(t, { tics }) {
      if (tics >= prochain || tics < prochain - 2) { meubler(); prochain = tics + 1; }
      lui.position.set(X(L.x), 0, Z(L.z)); lui.rotation.y = L.cap * Math.PI / 180; fleche.position.y = 13 + 1.5 * Math.sin(t * 4); rond.scale.setScalar(1 + .18 * Math.sin(t * 4));
      const fin = L.route.at(-1); but.visible = Boolean(fin); if (fin) but.position.set(X(fin.x), .5, Z(fin.z));
    } };
  },

  /** La carte des escales, et le vaisseau là où la page vaisseau/ l'a laissé (lu, jamais écrit). */
  async escales() {
    const [{ ESCALES }, { lire }] = await Promise.all([import("../vaisseau/chroniques.js?v=405646fb30"), import("../vaisseau/regles.js?v=9b38b44834")]);
    const g = new THREE.Group(), ici = lire().escale, ou = new Map();
    for (const r of [30, 60, 90]) { const c = cercle(r, CYAN, .28); c.position.y = -30; g.add(c); }
    ESCALES.forEach((e, i) => {
      const x = (e.carte[0] - 160) * .85, y = -4 + (i * 2 % 3) * 21, z = (e.carte[1] - 98) * 1.1, la = e.id === ici;
      ou.set(e.id, [x, y, z]); g.add(point({ ...e, texte: `${e.long ?? e.label}. ${la ? "Le vaisseau est ici. " : ""}${e.texte}` }, { x, y, z, r: la ? 4.6 : 3.2, couleur: la ? OR : CYAN }), fil([[x, -30, z], [x, y, z]], la ? OR : CYAN, .5));
    });
    const nef = maille(new THREE.ConeGeometry(3, 11, 4), simple(THREE.MeshBasicMaterial, { color: OR })); nef.rotation.x = Math.PI; g.add(nef);
    return { groupe: g, animer(t) { const [x, y, z] = ou.get(ici) ?? [0, 0, 0]; nef.position.set(x, y + 24 + 2 * Math.sin(t * 2), z); nef.rotation.y = t; } };
  },

  /** Son visage : la même image que sur sa vitre, donc la même humeur. */
  visage({ image, info }) {
    const g = new THREE.Group(), { width: l, height: h } = image.image, L2 = 170, H = L2 * h / l, geo = new THREE.PlaneGeometry(L2, H), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - uv.getY(i)); // l'image suit la convention du GLB : v descend
    const n = maille(geo, simple(THREE.MeshBasicMaterial, { map: image, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); n.userData.action = "humeur"; n.userData.point = { label: info.label };
    const x = L2 / 2 + 5, y = H / 2 + 5; g.add(n, fil([[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]], CYAN, .8, true));
    return { groupe: g, face: true, animer() {} };
  },
};
/** Où l'image se tient : hauteur au-dessus du sol et taille, à la table puis en grand format. */
const PLACES = { systeme: [200, 1.35, 270, 4.3], nef: [190, 1.4, 330, 3.9], leme: [186, 1.5, 300, 3.6], plan: [140, 1.75, 250, 4.2], escales: [185, 1.35, 270, 4.3], visage: [205, 1.2, 360, 3] };

/**
 * scene : ce que les hologrammes suivent. { corps() , image (texture du visage), L, solides() }
 * memo : { id, grand, projette } ; change(h) : un autre hologramme est affiché.
 */
export function construireHolo(scene, memo, change = () => {}) {
  const groupe = new THREE.Group(), prets = new Map(), rayonne = new THREE.Vector3(), etat = { id: HOLOGRAMMES.some((h) => h.id === memo?.id) ? memo.id : HOLOGRAMMES[0].id, grand: memo?.grand === true, projette: memo?.projette !== false };
  groupe.position.set(TABLE.x, 0, TABLE.z);
  const info = () => HOLOGRAMMES.find((h) => h.id === etat.id);
  let vu = null, visible = 0, taille = etat.grand ? 1 : 0, choisi = null, tics = 0;
  const preparer = (id) => {
    if (!prets.has(id)) prets.set(id, Promise.resolve(FAIRE[id]({ ...scene, info: HOLOGRAMMES.find((h) => h.id === id) })).then((r) => { r.id = id; r.groupe.visible = false; r.groupe.traverse((n) => { n.castShadow = n.receiveShadow = false; }); const c = new THREE.Group(); c.add(r.groupe); r.cadre = c; groupe.add(c); return r; }));
    return prets.get(id);
  };
  const charger = async () => {
    const id = etat.id;
    try { const r = await preparer(id); if (etat.id === id) choisi = r; } catch (e) { console.error(e); prets.delete(id); if (etat.id === id) { choisi = null; etat.rate = true; } }
  };
  charger();
  return {
    groupe, etat, info,
    choisir(id) { if (!HOLOGRAMMES.some((h) => h.id === id)) return; const autre = etat.id !== id; etat.id = id; etat.projette = true; etat.rate = false; if (autre || !choisi) charger(); change(info()); },
    suivant(d = 1) { const i = HOLOGRAMMES.findIndex((h) => h.id === etat.id); this.choisir(HOLOGRAMMES[(i + d + HOLOGRAMMES.length) % HOLOGRAMMES.length].id); },
    /** Ce que le rayon touche : { distance, point, action, sol } ou null. */
    viser(rayon) {
      if (!vu || visible < .5) return null;
      const t = rayon.intersectObject(vu.cadre, true).filter((i) => i.object.userData.point || i.object.userData.sol)[0];
      if (!t) return null;
      const u = t.object.userData;
      return { distance: t.distance, point: u.point, action: u.action, sol: u.sol && u.sol(vu.groupe.worldToLocal(rayonne.copy(t.point))) };
    },
    grandeur: () => taille,
    animer(t, dt, { calme = false, camera }) {
      tics += dt;
      // L'ancien s'éteint, puis le nouveau s'allume.
      const but = etat.projette && vu && vu === choisi ? 1 : 0; visible = calme ? but : visible + Math.max(-dt * 4, Math.min(dt * 2.2, but - visible));
      if (vu !== choisi && visible <= .001) { if (vu) vu.groupe.visible = false; vu = choisi; }
      taille += ((etat.grand ? 1 : 0) - taille) * (calme ? 1 : 1 - Math.exp(-dt * 3.4));
      groupe.visible = Boolean(vu) && visible > .001; if (!groupe.visible) return;
      const [y0, k0, y1, k1] = PLACES[vu.id], v = calme ? 0 : t, k = (k0 + (k1 - k0) * taille);
      commun.temps.value = v; commun.pas.value = k; commun.opacite.value = visible * (1 - .35 * taille); for (const m of simples) m.opacity = m.userData.opacite * visible;
      vu.groupe.visible = true; vu.cadre.position.y = y0 + (y1 - y0) * taille + (calme ? 0 : 1.6 * Math.sin(t * 1.3)); vu.cadre.scale.set(k, k * (.15 + .85 * visible), k);
      if (vu.face) vu.cadre.rotation.y = Math.atan2(camera.position.x - TABLE.x, camera.position.z - TABLE.z);
      vu.animer(v, { tics });
      const mot = 1 - .25 * taille; vu.groupe.traverse((n) => { const m = n.userData.mot; if (m) m.scale.set(64 * mot, 10 * mot, 1); });
    },
  };
}
