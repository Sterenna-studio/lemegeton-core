// Le jardin du Gwen Ha Star, sous sa serre : quatre bacs qu'on arrose et qu'on récolte, un pommier, un
// menhir, un bassin et la niche de Mini-Titan. Ce qui pousse nourrit les bonbonnes du bord (regles.js).
import * as THREE from "three";
import { boisDe, suite, texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { CLAIR, COQUE, CUIVRE, SOMBRE, cylindre, lampe, metal, neon, neonDe, neuve, pave, piece, plaque, uni } from "./commun3d.js?v=1349466fda";
import { triskel } from "./dehors.js?v=6c5aacbccc";
import { ARBRE, BACS, BASSIN, JARDIN, MENHIR, NICHE } from "./plan.js?v=e05762d971";

const T = Math.PI * 2, boule = (r, m, x, y, z) => piece(new THREE.SphereGeometry(r, 18, 14), m, x, y, z);
/** Chaque plante : ce qui grandit (tiges), et ce qui n'est là que mûr (fruits). */
const PLANTES = {
  champignons(g, fruits, h) {
    const pied = uni("#d8d2c0"), chapeau = neon("#35d6ff", .55);
    for (let i = 0; i < 11; i += 1) {
      const x = (h() - .5) * 38, z = (h() - .5) * 108, t = 12 + h() * 24, r = 5 + h() * 8, c = piece(new THREE.SphereGeometry(r, 18, 10, 0, T, 0, Math.PI / 2), chapeau, x, t, z);
      g.add(piece(new THREE.CylinderGeometry(1.8, 2.8, t, 10), pied, x, t / 2, z), c);
      if (i % 2) fruits.add(boule(2.4, neon("#d8fbff", 2.2), x, t + r + 5, z));
    }
  },
  lianes(g, fruits, h) {
    const vert = uni("#3f8f4c"), clair = uni("#7ccf5a");
    for (const z of [-46, 0, 46]) g.add(pave(-2, 2, 0, 92, z - 2, z + 2, boisDe("#7b4d25"), 1));
    g.add(pave(-2, 2, 88, 92, -50, 50, boisDe("#7b4d25"), 1));
    for (let i = 0; i < 34; i += 1) { const y = 8 + h() * 86, f = piece(new THREE.SphereGeometry(7, 10, 8), i % 2 ? vert : clair, (h() - .5) * 14, y, (h() - .5) * 104); f.scale.set(.35, .8, 1.2); f.rotation.x = h() * 3; g.add(f); if (i % 5 === 0) fruits.add(boule(4.4, neon("#ff3dff", 1.7), 9, y - 6, f.position.z)); }
  },
  rose(g, fruits, h) {
    const tige = metal("#4d6b58"), petale = metal("#b8434f", { roughness: .28 });
    for (const [x, z, t] of [[-8, -40, 44], [9, -12, 60], [-6, 17, 50], [8, 43, 38]]) {
      g.add(piece(new THREE.CylinderGeometry(1.5, 2, t, 8), tige, x, t / 2, z));
      for (let i = 0; i < 9; i += 1) { const a = i * 2.4, r = 2 + i * .75, p = piece(new THREE.SphereGeometry(5.4, 10, 8), petale, x + Math.cos(a) * r, t + 5 - i * .55, z + Math.sin(a) * r); p.scale.set(.9, .85, .3); p.rotation.set(-.4, Math.PI / 2 - a, 0); g.add(p); }
      for (const s of [-1, 1]) { const f = piece(new THREE.SphereGeometry(6, 8, 6), tige, x + s * 6, t * (.4 + h() * .2), z); f.scale.set(1.1, .2, .5); f.rotation.z = s * .5; g.add(f); }
      fruits.add(boule(3, neon("#ffd27a", 2.2), x, t + 11, z));
    }
  },
  germe(g, fruits) { // une graine technologique, qui bat
    const cuivre = CUIVRE, coeur = neon("#b6ff6a", 1);
    for (const z of [-34, 34]) {
      for (let i = 0; i < 7; i += 1) { const n = new THREE.Group(), f = piece(new THREE.TorusGeometry(19, 1.6, 8, 22, Math.PI), cuivre, 0, 0, 0); f.rotation.z = -Math.PI / 2; f.scale.x = 1.35; n.add(f); n.position.set(0, 24, z); n.rotation.y = i * T / 7; g.add(n); }
      const c = boule(9, coeur, 0, 30, z); c.scale.y = 1.35; g.add(c);
      for (const [x, y] of [[-14, 46], [14, 46], [0, 58]]) fruits.add(boule(3.2, neon("#eaffb8", 2.2), x, y, z));
    }
  },
};

export function construireJardin() {
  const p = neuve(), g = p.racine, h = suite(311), { x0, x1, z0, z1 } = JARDIN, vert = neonDe(p, "jardin", "#8dff7a", 1.5), cx = (x0 + x1) / 2;
  // L'herbe, et le chemin de dalles qui fait le tour du bassin.
  const herbe = texture(toile(1024, 560, (c, w, k) => {
    const X = (x) => (x - x0) / (x1 - x0) * w, Z = (z) => (z - z0) / (z1 - z0) * k;
    c.fillStyle = "#3d5a2c"; c.fillRect(0, 0, w, k);
    for (let i = 0; i < 9000; i += 1) { c.fillStyle = ["#486b32", "#35502a", "#557d3a", "#2f4a26"][i % 4]; c.globalAlpha = .5; c.fillRect(h() * w, h() * k, 2, 3 + h() * 5); }
    c.globalAlpha = 1;
    const dalle = (x, z, r) => { c.save(); c.translate(X(x), Z(z)); c.rotate(h() * 3); c.fillStyle = ["#8b8f8c", "#7b807e", "#999c96"][Math.floor(h() * 3)]; c.strokeStyle = "#2b3a22"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 7; i += 1) c.lineTo(Math.cos(i * T / 7) * r * (.85 + h() * .3), Math.sin(i * T / 7) * r * (.7 + h() * .25)); c.closePath(); c.fill(); c.stroke(); c.restore(); };
    for (let z = 185; z < 400; z += 34) dalle(cx + (h() - .5) * 16, z, 27);
    for (let i = 0; i < 9; i += 1) { dalle(cx - 45 - i * 27, 372 + Math.sin(i * .5) * 18, 24); dalle(cx + 45 + i * 27, 372 + Math.sin(i * .5) * 18, 24); }
  }));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), uni("#ffffff", { map: herbe, roughness: .95 })); s.rotation.x = -Math.PI / 2; s.position.set(cx, .3, (z0 + z1) / 2); s.receiveShadow = true; s.name = "sol"; g.add(s);
  const libre = (x, z) => Math.abs(x - cx) > 48 && Math.abs(z - 380) > 42 && Math.hypot(x - BASSIN.x, z - BASSIN.z) > BASSIN.r + 14 && x > x0 + 100 && x < x1 - 100 && z < z1 - 12;
  const semis = (geo, m, n, taille) => { const im = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D(); for (let i = 0; i < n; i += 1) { let x, z; do { x = x0 + h() * (x1 - x0); z = z0 + 16 + h() * (z1 - z0 - 30); } while (!libre(x, z)); o.position.set(x, 0, z); o.rotation.set((h() - .5) * .5, h() * 6, (h() - .5) * .5); o.scale.setScalar(taille * (.6 + h() * .8)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.receiveShadow = true; g.add(im); };
  semis(new THREE.ConeGeometry(1.3, 13, 4).translate(0, 6, 0), uni("#5f9142"), 620, 1);
  for (const c of ["#f7f2df", "#ffd84a", "#c98bff"]) semis(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 11, 0), uni(c, { emissive: c, emissiveIntensity: .15 }), 26, 1);

  // Le bord : une lisse basse, éclairée.
  for (const a of [[x0 - 12, x0, z0, z1], [x1, x1 + 12, z0, z1], [x0 - 12, x1 + 12, z1, z1 + 12]]) g.add(pave(a[0], a[1], -4, 34, a[2], a[3], COQUE, 3));
  g.add(pave(x0 + 6, x1 - 6, 34, 37, z1 + 4, z1 + 8, vert, 0));

  // Les bacs, leur jauge d'eau et leur plante.
  const terre = uni("#2b1c10", { roughness: 1 }), bois = boisDe("#8a5a2c");
  p.bacs = BACS.map((b, i) => {
    const n = new THREE.Group(), tiges = new THREE.Group(), fruits = new THREE.Group(), sens = Math.sign(b.px - b.x);
    n.add(pave(-34, 34, 0, 40, -72, 72, bois, 4), pave(-29, 29, 38, 42, -67, 67, terre, 1), pave(-36, 36, 34, 41, -75, -69, CUIVRE, 1), pave(-36, 36, 34, 41, 69, 75, CUIVRE, 1));
    PLANTES[b.id](tiges, fruits, suite(40 + i)); tiges.position.y = fruits.position.y = 42; n.add(tiges, fruits);
    const nom = plaque(b.nom.toUpperCase(), 92, 13, { fond: "#1a120a", encre: "#ffe3b0", taille: .7 }); nom.position.set(sens * 34.6, 25, 0); nom.rotation.y = sens * Math.PI / 2; n.add(nom);
    n.add(pave(sens > 0 ? 34 : -37, sens > 0 ? 37 : -34, 8, 14, -50, 50, SOMBRE, 0));
    const eau = piece(new THREE.BoxGeometry(2, 5, 98), neon("#35b6ff", 1.6), sens * 37.5, 11, 0, { ombre: false }); n.add(eau);
    n.position.set(b.x, 0, b.z); g.add(n); p.mobiles.push(n, tiges, fruits, eau);
    return { groupe: n, tiges, fruits, eau };
  });

  // Le pommier ; son feuillage s'efface quand il cacherait le couloir.
  const ecorce = uni("#5b4028", { roughness: 1 }), feuillage = [uni("#4c8a3a", { transparent: true }), uni("#5fa345", { transparent: true })], houppe = new THREE.Group();
  const tronc = cylindre(17, 10, 130, ecorce, ARBRE.x, 0, ARBRE.z, 12); tronc.rotation.z = .05; g.add(tronc);
  for (const [a, l] of [[.6, 60], [-.7, 56], [2.4, 48]]) { const b = piece(new THREE.CylinderGeometry(3.5, 6, l, 8), ecorce, ARBRE.x + Math.sin(a) * l * .3, 138, ARBRE.z + Math.cos(a) * 12); b.rotation.z = -Math.sin(a) * .8; g.add(b); }
  [[0, 205, 0, 60], [-46, 180, 10, 44], [48, 184, 4, 46], [8, 176, 40, 42], [-10, 236, -8, 40]].forEach(([x, y, z, r], i) => { const m = piece(new THREE.IcosahedronGeometry(r, 2), feuillage[i % 2], x, y, z); houppe.add(m); });
  for (let i = 0; i < 12; i += 1) { const a = i * 2.4; houppe.add(boule(5.5, uni("#d23b2e", { roughness: .4 }), Math.cos(a) * 62, 165 + (i * 37) % 70, 14 + Math.abs(Math.sin(a)) * 44)); }
  houppe.position.set(ARBRE.x, 0, ARBRE.z); g.add(houppe); p.mobiles.push(houppe);

  // Le menhir, et son triskel.
  const roc = new THREE.IcosahedronGeometry(40, 3), pr = roc.attributes.position;
  for (let i = 0; i < pr.count; i += 1) { const x = pr.getX(i), y = pr.getY(i), z = pr.getZ(i), k = 1 + .06 * Math.sin(x * .2 + y * .13) + .05 * Math.cos(z * .21 + y * .1); pr.setXYZ(i, x * k * (.66 - y * .003) + y * .08, (y > 0 ? Math.pow(y / 40, .6) * 40 : y) * 2.1, z * k * .42); }
  roc.computeVertexNormals();
  const pierre = piece(roc, uni("#8a8d88", { roughness: 1 }), MENHIR.x, 70, MENHIR.z); g.add(pierre);
  const signe = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), new THREE.MeshBasicMaterial({ map: texture(toile(256, 256, (c) => { triskel(c, 128, 128, 108, "rgba(141,255,122,.4)", 24); triskel(c, 128, 128, 108, "#e2ffd8", 9); })), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); signe.position.set(MENHIR.x + 2, 92, MENHIR.z + 19); g.add(signe); p.mobiles.push(signe);

  // Le bassin : des pierres, une eau qui bouge, deux poissons de lumière.
  for (let i = 0; i < 20; i += 1) { const a = i * T / 20, r = piece(new THREE.IcosahedronGeometry(12 + h() * 4, 1), uni(i % 2 ? "#7f8480" : "#969a94", { roughness: 1 }), BASSIN.x + Math.cos(a) * BASSIN.r, 4, BASSIN.z + Math.sin(a) * BASSIN.r * .86); r.scale.y = .7; g.add(r); }
  const eau = new THREE.Mesh(new THREE.CircleGeometry(BASSIN.r, 48), new THREE.MeshStandardMaterial({ color: "#1d6f8f", roughness: .06, metalness: .5, emissive: "#0d5a78", emissiveIntensity: .5 })); eau.rotation.x = -Math.PI / 2; eau.scale.y = .86; eau.position.set(BASSIN.x, 5, BASSIN.z); g.add(eau);
  const poissons = ["#ffb14a", "#fff1d0"].map((c) => { const q = boule(4.5, neon(c, 1.3), 0, 6.5, 0); q.scale.set(.6, .3, 1.8); g.add(q); p.mobiles.push(q); return q; });
  const ronds = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 40), new THREE.MeshBasicMaterial({ color: "#c9f2ff", transparent: true, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.set(BASSIN.x, 6, BASSIN.z); g.add(r); return r; });

  // La niche de Mini-Titan.
  const n = new THREE.Group(), toit = metal("#a8322a");
  n.add(pave(-38, 38, 0, 44, 22, 28, bois, 1), pave(-38, -32, 0, 44, -28, 28, bois, 1), pave(32, 38, 0, 44, -28, 28, bois, 1), pave(-38, -18, 0, 44, -28, -22, bois, 1), pave(18, 38, 0, 44, -28, -22, bois, 1), pave(-38, 38, 0, 3, -28, 28, bois, 1));
  for (const c of [-1, 1]) { const t = pave(-28, 28, -2, 2, -34, 34, toit, 1); t.position.set(c * 20, 56, 0); t.rotation.z = -c * .55; n.add(t); }
  n.position.set(NICHE.x, 0, NICHE.z); n.rotation.y = .35; g.add(n);

  // L'arrosoir, qui n'apparaît que lorsqu'il sert, et ses gouttes.
  const arrosoir = new THREE.Group(), tole = metal("#3f8f8a"), bec = piece(new THREE.CylinderGeometry(2, 3, 30, 10), tole, 0, 5, 20), anse = piece(new THREE.TorusGeometry(10, 1.6, 8, 20, Math.PI), tole, 0, 10, 0);
  bec.rotation.x = .95; anse.rotation.y = Math.PI / 2; arrosoir.add(cylindre(11, 9, 20, tole, 0, -9, 0, 20), bec, anse); arrosoir.visible = false;
  const gouttes = Array.from({ length: 12 }, () => { const q = new THREE.Mesh(new THREE.SphereGeometry(1.7, 6, 5), new THREE.MeshBasicMaterial({ color: "#9fe3ff" })); q.visible = false; g.add(q); p.mobiles.push(q); return q; });
  g.add(arrosoir); p.mobiles.push(arrosoir);

  // Des lucioles, quand la lumière baisse.
  const N = 60, pos = new Float32Array(N * 3), graines = Array.from({ length: N }, () => [x0 + 60 + h() * (x1 - x0 - 120), 25 + h() * 130, z0 + 30 + h() * (z1 - z0 - 60), h() * 6]), geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const lucioles = new THREE.Points(geo, new THREE.PointsMaterial({ color: "#d8ff7a", size: 9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: texture(toile(32, 32, (c) => { const d = c.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, "#fff"); d.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = d; c.fillRect(0, 0, 32, 32); })) })); lucioles.frustumCulled = false; g.add(lucioles);
  lampe(p, "jardin", "#fff0cf", 1150, cx, 330, 400, 820);

  let voile = 1;
  p.animer = (t, { dt = 0, bacs, lumiere = 1, dedans = true, soin = null, calme = false }) => {
    const v = calme ? 0 : t;
    p.bacs.forEach((b, i) => {
      const e = bacs[i], k = .16 + .84 * e.pousse, mur = e.pousse >= 1, cueille = soin?.quoi === "recolter" && soin.bac === i ? soin.k : 0;
      b.tiges.scale.set(.45 + .55 * k, k, .8 + .2 * k); b.tiges.rotation.z = .02 * Math.sin(v * 1.1 + i) + (e.eau <= 0 && !mur ? .1 : 0);
      b.fruits.visible = mur; b.fruits.position.y = 42 + cueille * 70; b.fruits.scale.setScalar(Math.max(.01, 1 + .06 * Math.sin(v * 2.2) - cueille * .9));
      b.eau.scale.z = Math.max(.02, e.eau); b.eau.position.z = -49 * (1 - Math.max(.02, e.eau));
    });
    voile += ((dedans ? 1 : .16) - voile) * (1 - Math.exp(-dt * 4)); for (const m of feuillage) { m.opacity = voile; m.depthWrite = voile > .9; }
    houppe.rotation.z = .012 * Math.sin(v * .7);
    signe.material.opacity = (.35 + .3 * Math.sin(v * .9)) + .3 * (1 - lumiere);
    poissons.forEach((q, i) => { const a = v * (.5 + i * .13) + i * 3, r = 30 + 14 * Math.sin(v * .3 + i); q.position.set(BASSIN.x + Math.cos(a) * r, 6.5, BASSIN.z + Math.sin(a) * r * .8); q.rotation.y = -a; });
    ronds.forEach((r, i) => { const k = (v * .22 + i / 3) % 1; r.scale.setScalar(5 + k * 50); r.material.opacity = .35 * (1 - k); });
    graines.forEach(([x, y, z, a], i) => pos.set([x + 26 * Math.sin(v * .4 + a), y + 12 * Math.sin(v * .7 + a * 2), z + 22 * Math.cos(v * .33 + a)], i * 3)); geo.attributes.position.needsUpdate = true;
    lucioles.material.opacity = .25 + .65 * (1 - lumiere);
    const verse = soin?.quoi === "arroser"; arrosoir.visible = verse;
    if (verse) {
      const b = BACS[soin.bac], s = Math.sign(b.px - b.x), z = b.z + 44 * Math.sin(soin.k * T * .75), penche = Math.min(1, soin.k * 6, (1 - soin.k) * 6);
      arrosoir.position.set(b.x + s * 40, 112, z); arrosoir.rotation.set(0, -s * Math.PI / 2, 0); arrosoir.rotateX(.55 * penche);
      gouttes.forEach((q, i) => { const k = (t * 1.7 + i / 12) % 1; q.visible = penche > .8; q.position.set(b.x + s * (14 - 14 * k) + (i % 3 - 1) * 5, 100 - 56 * k * k, z + (i % 4 - 1.5) * 5); });
    } else for (const q of gouttes) q.visible = false;
  };
  return p;
}
