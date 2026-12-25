// Dehors : la coque refermée du Gwen Ha Star, et les escales des Chronicles autour de lui. Tout est
// dessiné par le code. Une escale = une fonction qui remplit un groupe et rend sa façon de bouger.
import * as THREE from "three";
import { suite, texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { CLAIR, SOMBRE, metal, neon, pave, piece, plaque } from "./commun3d.js?v=8d1b6c17fe";
import { COULOIR, HAUT, JARDIN, PASSERELLE, SOUTE } from "./plan.js?v=1c5e42e11c";

const T = Math.PI * 2;
/** Un triskel : trois spirales qui partent du centre. */
export function triskel(c, x, y, r, couleur, trait) {
  c.save(); c.strokeStyle = couleur; c.lineWidth = trait; c.lineCap = "round"; c.lineJoin = "round";
  for (let k = 0; k < 3; k += 1) {
    const a = k * T / 3 - Math.PI / 2, cx = x + Math.cos(a) * r * .5, cy = y + Math.sin(a) * r * .5;
    c.beginPath(); c.moveTo(x, y);
    for (let i = 0; i <= 60; i += 1) { const u = i / 60, b = a + Math.PI + u * T * 1.45, q = r * .5 * (1 - u * .86); c.lineTo(cx + Math.cos(b) * q, cy + Math.sin(b) * q); }
    c.stroke();
  }
  c.restore();
}
const tache = (rgb, o = 1) => texture(toile(128, 128, (c) => { const d = c.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, `rgba(${rgb},${o})`); d.addColorStop(.45, `rgba(${rgb},${o * .35})`); d.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = d; c.fillRect(0, 0, 128, 128); }));
const lueur = (rgb, o, x, y, z, l, h = l) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tache(rgb, o), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, y, z); s.scale.set(l, h, 1); return s; };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, envMapIntensity: .5, ...o });
const maille = (geo, m, x = 0, y = 0, z = 0) => { const n = new THREE.Mesh(geo, m); n.position.set(x, y, z); return n; };
/** n copies d'une forme ; placer(i, o) règle position, rotation et taille. */
function semer(geo, m, n, placer) { const im = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D(); for (let i = 0; i < n; i += 1) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); placer(i, o); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.frustumCulled = false; return im; }
/** Un rocher cabossé. */
function rocher(r, detail, graine, creux = .16) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + creux * (Math.sin(v.x * 5 + graine) * Math.cos(v.y * 4 - graine) + .5 * Math.sin(v.z * 11 + graine * 2) * Math.cos(v.x * 9)); p.setXYZ(i, v.x * r * k, v.y * r * k, v.z * r * k); }
  g.computeVertexNormals(); return g;
}
/** Une planète : sa carte peinte, et un halo derrière. */
function planete(g, r, peindre, halo, plus = {}) {
  const m = maille(new THREE.SphereGeometry(r, 64, 44), mat("#ffffff", { map: texture(toile(1024, 512, peindre)), roughness: 1, envMapIntensity: .15, ...plus }));
  g.add(lueur(halo, .55, 0, 0, -r * .6, r * 3.3), m); return m;
}
const nuages = (h, teintes, n) => (c, w, k) => { c.fillStyle = teintes[0]; c.fillRect(0, 0, w, k); for (let i = 0; i < n; i += 1) { c.globalAlpha = .1 + h() * .3; c.fillStyle = teintes[1 + i % (teintes.length - 1)]; const x = h() * w, y = h() * k, a = 20 + h() * 130, b = 6 + h() * 34; for (const d of [-w, 0, w]) { c.beginPath(); c.ellipse(x + d, y, a, b, (h() - .5) * .5, 0, 7); c.fill(); } } c.globalAlpha = 1; };
/** Une carcasse de cargo, à semer. */
function carcasse() { const s = new THREE.Shape([[-100, -30], [60, -34], [120, -8], [70, 26], [-60, 34], [-120, 10]].map(([a, b]) => new THREE.Vector2(a, b))); const g = new THREE.ExtrudeGeometry(s, { depth: 46, bevelEnabled: true, bevelSize: 6, bevelThickness: 6, bevelSegments: 1 }); g.translate(0, 0, -23); return g; }

const FAIRE = {
  station(g) { // la base de BZH : un triskel allumé sous la surface
    const h = suite(31), p = planete(g, 1500, nuages(h, ["#16314a", "#1f4d56", "#2a6a55", "#122238", "#4c8f8a"], 170), "60,190,255", { emissive: "#ffffff", emissiveIntensity: 1.5, emissiveMap: texture(toile(2048, 1024, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 2048, 1024); triskel(c, 512, 500, 235, "rgba(20,120,200,.6)", 34); triskel(c, 512, 500, 235, "#7fe9ff", 9); for (let i = 0; i < 260; i += 1) { c.fillStyle = "#ffd89a"; c.globalAlpha = .4 + h() * .6; const a = h() * T, r = 60 + h() * 260; c.fillRect(512 + Math.cos(a) * r, 500 + Math.sin(a) * r, 3, 3); } })) });
    const s = new THREE.Group(); s.add(maille(new THREE.CylinderGeometry(26, 26, 130, 12), CLAIR), maille(new THREE.BoxGeometry(420, 6, 90), metal("#24508a")), maille(new THREE.SphereGeometry(20, 16, 12), neon("#ffb14a", 2), 0, 78, 0)); g.add(s);
    return (t) => { p.rotation.y = .1 * Math.sin(t * .06); s.position.set(Math.cos(t * .05) * 2050, 420, Math.sin(t * .05) * 2050); s.rotation.y = t * .1; };
  },
  letharia(g) { // une roue immense, presque éteinte
    const s = new THREE.Group(), fer = metal("#39424c"), feux = [], h = suite(77); g.add(lueur("70,110,130", .5, 0, 0, -900, 5600, 3600), s);
    s.add(maille(new THREE.TorusGeometry(1250, 120, 18, 90), fer), maille(new THREE.TorusGeometry(760, 46, 14, 70), SOMBRE));
    const axe = maille(new THREE.CylinderGeometry(210, 260, 900, 28), fer); axe.rotation.x = Math.PI / 2; s.add(axe);
    for (let i = 0; i < 6; i += 1) { if (i === 4) continue; const b = maille(new THREE.BoxGeometry(1100, 60, 80), SOMBRE); b.position.set(Math.cos(i * T / 6) * 700, Math.sin(i * T / 6) * 700, 0); b.rotation.z = i * T / 6; s.add(b); } // un bras manque
    for (let j = 0; j < 5; j += 1) { const m = neon(j ? "#bfe9d8" : "#ff5a4d", 1.6); feux.push(m); s.add(semer(new THREE.BoxGeometry(26, 14, 26), m, 16, (i, o) => { const a = h() * T; o.position.set(Math.cos(a) * 1250, Math.sin(a) * 1250, 118); })); }
    s.rotation.set(-.5, .55, 0);
    return (t) => { s.rotation.z = t * .02; feux.forEach((m, i) => { m.emissiveIntensity = .35 + 1.2 * Math.max(0, Math.sin(t * (.23 + i * .07) + i * 2)); }); };
  },
  ouroboros(g) { // des anneaux faits d'anneaux, autour d'un passage
    const s = new THREE.Group(), etages = [], or = metal("#b87333", { roughness: .3, metalness: .8, emissive: "#ff3dff", emissiveIntensity: .12 });
    for (const [n, R, r, e, sens] of [[14, 1500, 300, 26, 1], [22, 1030, 130, 13, -1], [30, 730, 62, 7, 1]]) {
      const im = semer(new THREE.TorusGeometry(r, e, 10, 40), or, n, (i, o) => { const a = i * T / n; o.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); o.rotation.set(0, i % 2 ? .7 : -.7, a); });
      const petits = semer(new THREE.TorusGeometry(r * .32, e * .5, 8, 24), neon(sens > 0 ? "#35d6ff" : "#ff3dff", 1.1), n, (i, o) => { const a = i * T / n; o.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); o.rotation.z = a; });
      const q = new THREE.Group(); q.add(im, petits); s.add(q); etages.push([q, sens / (R / 700)]);
    }
    const passage = maille(new THREE.CircleGeometry(690, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, map: texture(toile(512, 512, (c) => {
      for (let i = 0; i < 1400; i += 1) { const u = i / 1400, a = u * 34, r = 6 + u * 246; for (let k = 0; k < 3; k += 1) { c.fillStyle = `hsla(${190 + u * 130},95%,${74 - u * 30}%,${.5 * (1 - u)})`; c.beginPath(); c.arc(256 + Math.cos(a + k * T / 3) * r, 256 + Math.sin(a + k * T / 3) * r, 2 + u * 9, 0, 7); c.fill(); } }
    })) }), 0, 0, -30);
    s.add(passage); s.rotation.set(-.12, .3, 0); g.add(lueur("160,60,255", .6, 0, 0, -700, 5600), s);
    return (t) => { for (const [q, v] of etages) q.rotation.z = t * .05 * v; passage.rotation.z = -t * .22; };
  },
  derive(g) { // un astre creusé, et les vaisseaux sans maître qui tournent autour
    const h = suite(5), s = new THREE.Group(), bras = new THREE.Group();
    g.add(lueur("255,140,60", .35, 0, 0, -900, 5200, 3000), s);
    const a = maille(rocher(760, 5, 3), mat("#5a4a40", { flatShading: true })); s.add(a);
    const fond = maille(new THREE.SphereGeometry(330, 32, 20), neon("#ff7a2a", 1.1), 0, 560, 0); fond.scale.y = .35; s.add(fond, maille(new THREE.TorusGeometry(350, 90, 12, 40).rotateX(Math.PI / 2), mat("#43352d", { flatShading: true }), 0, 590, 0));
    const placer = (n, taille) => (i, o) => { const u = (i + .5) / n, k = i % 3, b = k * T / 3 + u * 4.4 + (h() - .5) * .35, r = 1050 + u * 1500; o.position.set(Math.cos(b) * r, (h() - .5) * 170, Math.sin(b) * r); o.rotation.set(h() * T, h() * T, h() * T); o.scale.setScalar(taille * (.5 + h())); };
    bras.add(semer(carcasse(), metal("#6d7680"), 66, placer(66, 1.1)), semer(new THREE.IcosahedronGeometry(30, 0), mat("#6a5a4e", { flatShading: true }), 320, placer(320, .9)), semer(new THREE.BoxGeometry(24, 10, 10), neon("#ffb14a", 1.7), 36, placer(36, 1)));
    s.add(bras); s.rotation.set(.62, 0, .16);
    return (t) => { bras.rotation.y = -t * .035; a.rotation.y = t * .02; };
  },
  nebula(g) { // une planète sous son dôme, et des particules de rêve
    const h = suite(9), p = planete(g, 1050, nuages(h, ["#4b2a68", "#8a4fa8", "#e07ab8", "#3a2f7a", "#ffb48a"], 150), "255,110,220");
    const d = maille(new THREE.SphereGeometry(1330, 48, 24, 0, T, 0, Math.PI * .5), new THREE.MeshStandardMaterial({ color: "#d8c2ff", transparent: true, opacity: .17, roughness: .05, metalness: .4, side: THREE.DoubleSide, depthWrite: false })), c = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1336, 3)), new THREE.LineBasicMaterial({ color: "#e6c8ff", transparent: true, opacity: .16, depthWrite: false }));
    const bord = maille(new THREE.TorusGeometry(1335, 26, 10, 90).rotateX(Math.PI / 2), neon("#ff8ae0", 1.2)), s = new THREE.Group(); s.add(d, c, bord); s.rotation.set(.35, 0, -.22); g.add(s);
    const n = 700, pos = new Float32Array(n * 3), cou = new Float32Array(n * 3), t0 = new THREE.Color();
    for (let i = 0; i < n; i += 1) { const a = h() * T, r = 900 + h() * 1900; pos.set([Math.cos(a) * r, (h() - .4) * 2000, Math.sin(a) * r * .8], i * 3); t0.setHSL(.72 + h() * .35, .9, .72); cou.set(t0.toArray(), i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(cou, 3));
    const reves = new THREE.Points(geo, new THREE.PointsMaterial({ size: 46, map: tache("255,255,255"), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(reves);
    return (t) => { p.rotation.y = t * .02; reves.rotation.y = t * .025; reves.position.y = 60 * Math.sin(t * .3); };
  },
  cryo(g) {
    const h = suite(14), s = new THREE.Group(), glace = mat("#bfeaff", { transparent: true, opacity: .8, roughness: .12, metalness: .1, flatShading: true, emissive: "#1f6f9a", emissiveIntensity: .35, envMapIntensity: 1.4 });
    const placer = (k, etale) => (i, o) => { o.position.set((h() - .5) * 6400 * etale, (h() - .5) * 2300 * etale, (h() - .5) * 3000); o.rotation.set(h() * T, h() * T, h() * T); o.scale.setScalar(k * (.35 + h() ** 3 * 2.4)); };
    s.add(semer(new THREE.IcosahedronGeometry(120, 0), glace, 150, placer(1, 1)), semer(carcasse(), metal("#8fa5b5", { roughness: .7 }), 34, placer(1.7, .8)), semer(new THREE.OctahedronGeometry(16, 0), glace, 420, placer(1, 1.1)));
    const gros = maille(rocher(560, 2, 8, .1), glace, -250, 60, 0), prise = maille(carcasse(), metal("#5d6d7a"), -250, 90, 0); prise.scale.setScalar(3.4); prise.rotation.set(.4, .5, .3); s.add(gros, prise);
    // Ce qui vit là : de petites lueurs, par bandes.
    const betes = [0, 1, 2].map((k) => { const b = semer(new THREE.SphereGeometry(9, 8, 6), neon("#9dffd8", 1.9), 9, (i, o) => o.position.set(i * 46, Math.sin(i * .8) * 40, Math.cos(i * 1.7) * 50)); s.add(b); return b; });
    g.add(lueur("120,210,255", .4, 0, 0, -1500, 7000, 4200), s);
    return (t) => { s.rotation.y = .12 * Math.sin(t * .03); gros.rotation.y = prise.rotation.y = t * .03; betes.forEach((b, k) => { const a = t * .12 + k * 2.1; b.position.set(Math.cos(a) * 1500 - 250, 420 * Math.sin(a * 1.7 + k), 760 + 300 * Math.sin(a)); b.rotation.y = -a - 1.57; }); };
  },
  relais(g) { // une tempête, et au milieu une balise
    const h = suite(23), brume = [], s = new THREE.Group();
    for (let i = 0; i < 34; i += 1) { const a = h() * T, r = 500 + h() * 2300, n = lueur(["110,80,255", "60,120,255", "190,90,255"][i % 3], .26, Math.cos(a) * r, Math.sin(a) * r * .5, (h() - .6) * 1500, 1500 + h() * 1500, 800 + h() * 800); n.material.rotation = h() * T; brume.push(n); g.add(n); }
    s.add(maille(new THREE.SphereGeometry(230, 28, 18), metal("#2f3b52")), maille(new THREE.TorusGeometry(420, 34, 10, 48).rotateX(Math.PI / 2), CLAIR), maille(new THREE.TorusGeometry(420, 12, 8, 48).rotateX(Math.PI / 2), neon("#35f0ff", 1.8), 0, 36, 0), maille(new THREE.CylinderGeometry(14, 30, 150, 12), CLAIR, 0, 280, 0));
    for (let i = 0; i < 6; i += 1) { const b = maille(new THREE.BoxGeometry(210, 26, 40), SOMBRE, Math.cos(i * T / 6) * 310, 0, Math.sin(i * T / 6) * 310); b.rotation.y = -i * T / 6; s.add(b); }
    const e = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.MeshBasicMaterial({ map: texture(toile(256, 256, (c) => { triskel(c, 128, 128, 108, "rgba(53,240,255,.35)", 26); triskel(c, 128, 128, 108, "#d8fbff", 9); })), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); e.position.y = 640; s.add(e);
    const phare = lueur("140,245,255", 1, 0, 60, 240, 420); s.add(phare); g.add(s);
    const eclairs = Array.from({ length: 4 }, (_, k) => { const p = [new THREE.Vector3((k - 1.5) * 1150, 1050, -500)]; while (p.length < 13) { const q = p.at(-1).clone(); q.x += (h() - .5) * 330; q.y -= 165; p.push(q); } const l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, "catmullrom", 0), 48, 7, 5), new THREE.MeshBasicMaterial({ color: "#d9d4ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(l); return l; });
    return (t, calme) => { brume.forEach((n, i) => { n.material.rotation += (calme ? 0 : .0006) * (i % 2 ? 1 : -1); }); e.rotation.y = t * .3; phare.material.opacity = .55 + .4 * Math.sin(t * 1.6); eclairs.forEach((l, i) => { const u = (t * .2 + i * .27) % 1; l.material.opacity = calme ? .25 : u < .1 ? .75 * Math.sin(u / .1 * Math.PI) : 0; }); };
  },
  echo(g) { // le même anneau, encore et encore
    const s = new THREE.Group(), coureurs = []; g.add(lueur("255,50,60", .5, 0, 0, -900, 5600), s);
    s.add(maille(rocher(330, 4, 6, .07), mat("#6b2a2a", { flatShading: true })));
    for (let i = 0; i < 6; i += 1) { const r = 1650 - i * 175, m = neon("#ff3d4a", 1.5 - i * .2), a = maille(new THREE.TorusGeometry(r, 30 - i * 4, 10, 120), m); a.rotation.set(Math.PI / 2 + i * .12, i * .1, 0); s.add(a); const c = lueur("255,210,190", 1, 0, 0, 0, 330 - i * 36); a.add(c); coureurs.push([c, r, m, 1.5 - i * .2]); }
    s.rotation.set(.42, 0, .2);
    return (t) => coureurs.forEach(([c, r, m, f], i) => { const a = ((t - i * .55) % 9) / 9 * T; c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); m.emissiveIntensity = f * (.75 + .25 * Math.sin((t - i * .55) * .7)); });
  },
};

export function construireDehors() {
  // La coque refermée, posée sur les pièces quand on regarde de dehors.
  const toit = new THREE.Group(), nuit = metal("#18233a", { roughness: .32 }), bleu = neon("#1fb6ff", 1.7), chaud = neon("#ffd9a0", 1.6);
  const { x0, x1 } = COULOIR, contour = (d, z0, z1) => new THREE.Shape([[x0 + d, z0 + d], [x1 - d * 2.2, z0 + d], [x1 - d, z0 + d * 2], [x1 - d, z1 - d * 2], [x1 - d * 2.2, z1 - d], [x0 + d, z1 - d]].map(([x, z]) => new THREE.Vector2(x, -z)));
  const bloc = (s, y0, y1, m, b = 16) => { const n = piece(new THREE.ExtrudeGeometry(s, { depth: y1 - y0 - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 }), m); n.rotation.x = -Math.PI / 2; n.position.y = y0 + b; return n; };
  toit.add(bloc(contour(0, -800, 200), -4, 250, nuit), bloc(contour(70, -800, 200), 246, 400, metal("#22324d", { roughness: .3 })), bloc(contour(190, -800, 200), 396, 452, nuit, 10));
  for (const z of [218, -818]) { for (let i = 0; i < 13; i += 1) { const f = piece(new THREE.CircleGeometry(26, 26), chaud, x0 + 130 + i * 138, 140, z, { ombre: false }), c = piece(new THREE.TorusGeometry(30, 5, 8, 28), CLAIR, x0 + 130 + i * 138, 140, z); if (z < 0) f.rotation.y = Math.PI; toit.add(f, c); } toit.add(pave(x0 + 20, x1 - 60, 228, 234, z - 2, z + 2, bleu, 0)); }
  const nom = plaque("GWEN HA STAR", 620, 84, { fond: "#0a1220", encre: "#bfe9ff", taille: .74, lumineuse: true }); nom.position.set(0, 322, 148); nom.rotation.x = 0; toit.add(nom);
  const emb = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: texture(toile(512, 512, (c) => { triskel(c, 256, 256, 215, "rgba(31,182,255,.35)", 46); triskel(c, 256, 256, 215, "#c9f2ff", 17); })), transparent: true, depthWrite: false, toneMapped: false })); emb.rotation.x = -Math.PI / 2; emb.position.set(-60, 456, -300); toit.add(emb);
  for (const [x, z] of [[-620, -470], [-620, -130], [430, -470]]) toit.add(pave(x - 110, x + 110, 448, 482, z - 60, z + 60, SOMBRE, 6), pave(x - 90, x + 90, 482, 486, z - 4, z + 4, bleu, 0));
  // La serre du jardin, en saillie sur le flanc : on voit le jardin à travers.
  const verre = new THREE.MeshStandardMaterial({ color: "#bfeed0", transparent: true, opacity: .13, roughness: .04, metalness: .3, side: THREE.DoubleSide, depthWrite: false }), jx = (JARDIN.x0 + JARDIN.x1) / 2, lx = JARDIN.x1 - JARDIN.x0 + 30, pz = JARDIN.z1 - 200 + 16;
  const vitre = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, lx, 40, 1, true, 0, Math.PI / 2), verre); vitre.rotation.z = Math.PI / 2; vitre.scale.set(330, 1, pz); vitre.position.set(jx, 34, 200); toit.add(vitre);
  for (let i = 0; i < 6; i += 1) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 364, 200), new THREE.Vector3(0, 364, 200 + pz), new THREE.Vector3(0, 34, 200 + pz)), a = new THREE.Mesh(new THREE.TubeGeometry(c, 24, i % 5 ? 4 : 8, 8), CLAIR); a.position.x = jx - lx / 2 + i * lx / 5; toit.add(a); }
  // La passerelle : son toit et sa vitre de ce côté ; le reste est déjà en verre.
  { const { x0: a, x1: b, z0: c, z1: d } = PASSERELLE, s = new THREE.Shape([[a - 10, c - 14], [b - 196, c - 14], [b + 16, c + 216], [b + 16, d + 16], [a - 10, d + 16]].map(([x, z]) => new THREE.Vector2(x, -z)));
    const v = new THREE.Mesh(new THREE.PlaneGeometry(b - a, HAUT - 18), new THREE.MeshStandardMaterial({ color: "#7cc8ff", transparent: true, opacity: .13, roughness: .05, metalness: .4, side: THREE.DoubleSide, depthWrite: false })); v.position.set((a + b) / 2, HAUT / 2 + 9, d + 8);
    toit.add(bloc(s, HAUT - 2, HAUT + 40, metal("#22324d", { roughness: .3 }), 8), v); for (let i = 0; i < 5; i += 1) { const x = a + 6 + i * (b - a - 6) / 4; toit.add(pave(x - 5, x + 5, 16, HAUT, d + 2, d + 14, CLAIR, 2)); } toit.add(pave(a + 30, b - 30, HAUT + 16, HAUT + 22, d + 13, d + 17, bleu, 0)); }
  // La soute, fermée : une grande porte de cargo, ses bandes et deux feux.
  { const { x0: a, x1: b, z1: d } = SOUTE, m = (a + b) / 2, s = new THREE.Shape([[a - 10, 190], [b + 14, 190], [b + 14, d - 30], [b - 30, d + 14], [a + 34, d + 14], [a - 10, d - 30]].map(([x, z]) => new THREE.Vector2(x, -z))), feu = neon("#ffb14a", 1.8);
    toit.add(bloc(s, -4, 238, metal("#22324d", { roughness: .3 }), 12), pave(m - 190, m + 190, 20, 190, d + 10, d + 20, SOMBRE, 3), pave(m - 200, m + 200, 190, 202, d + 8, d + 24, CLAIR, 2), pave(m - 2, m + 2, 20, 190, d + 20, d + 22, CLAIR, 0), pave(a + 40, b - 40, 212, 217, d + 13, d + 16, bleu, 0));
    for (const k of [-1, 1]) toit.add(pave(m + k * 214 - 8, m + k * 214 + 8, 90, 122, d + 12, d + 20, feu, 1)); for (let i = 0; i < 9; i += 1) toit.add(pave(m - 180 + i * 41, m - 160 + i * 41, 26, 36, d + 20, d + 21.5, metal("#e0b01c"), 0));
    const mot = plaque("SOUTE", 150, 34, { fond: "#0a1220", encre: "#ffcf8a", taille: .74, lumineuse: true }); mot.position.set(m, 112, d + 22.6); toit.add(mot); }
  toit.visible = false;

  // Les escales ne sont construites que le jour où l'on y va.
  const lieux = new Map(), monde = new THREE.Group();
  const lieu = (id) => {
    if (!FAIRE[id]) return null;
    if (!lieux.has(id)) { const g = new THREE.Group(), animer = FAIRE[id](g); g.traverse((n) => { n.castShadow = n.receiveShadow = false; }); g.visible = false; monde.add(g); lieux.set(id, { g, animer }); }
    return lieux.get(id);
  };
  return { toit, monde, lieu, escales: Object.keys(FAIRE) };
}
