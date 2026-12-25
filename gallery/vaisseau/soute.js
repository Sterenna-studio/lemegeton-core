// La soute du Gwen Ha Star : chaque nouvelle escale laisse une caisse au monte-charge. LMG-A02 la porte
// jusqu'à son casier, elle s'ouvre, et le souvenir du lieu y reste. Un levier coupe la pesanteur de la
// pièce. Les souvenirs (textes) sont dans chroniques.js, les règles dans regles.js.
import * as THREE from "three";
import { boisDe, suite, texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { ESCALES } from "./chroniques.js?v=9b2aafdcdb";
import { CLAIR, COQUE, CUIVRE, SOMBRE, cylindre, lampe, metal, neon, neonDe, neuve, pave, piece, plaque, poserMur, sol, uni } from "./commun3d.js?v=8d1b6c17fe";
import { triskel } from "./dehors.js?v=2e5bbc7aae";
import { CAISSE, CASIERS, LEVIER, QUAI, SOUTE } from "./plan.js?v=1c5e42e11c";

const T = Math.PI * 2, LIEUX = ESCALES.filter((e) => e.souvenir);
const boule = (r, m, x = 0, y = 0, z = 0) => piece(new THREE.SphereGeometry(r, 22, 16), m, x, y, z);
const verre = (c, o = .25) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: .05, metalness: .2, depthWrite: false });

/** Un souvenir par escale : g, un groupe posé sur le casier (60 de haut au plus) ; bouge : ce qui s'anime. Rend son animation. */
const SOUVENIRS = {
  station(g, bouge) { // un pavé, et son triskel
    const n = new THREE.Group(), s = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), new THREE.MeshBasicMaterial({ map: texture(toile(256, 256, (c) => { triskel(c, 128, 128, 108, "rgba(53,214,255,.4)", 24); triskel(c, 128, 128, 108, "#d8fbff", 10); })), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    n.add(pave(-23, 23, 0, 46, -7, 7, uni("#7f8580", { roughness: 1 }), 3)); s.position.set(0, 23, 8); n.add(s); n.rotation.x = -.16; n.position.set(0, 1, 2); g.add(n, pave(-14, 14, 0, 6, -14, -6, SOMBRE, 1)); bouge.push(s);
    return (t) => { s.material.opacity = .55 + .35 * Math.sin(t * 1.2); };
  },
  relais(g, bouge) { // un vieux poste de radio
    const a = piece(new THREE.CylinderGeometry(.7, .7, 34, 8), CLAIR, 17, 48, -4), voyant = neon("#7dffb0", 1), aiguille = pave(-.6, .6, -6, 6, -.5, .5, neon("#ff5a4d", 2), 0);
    a.rotation.z = -.35; aiguille.position.set(9, 25, 10.6);
    g.add(pave(-25, 25, 0, 36, -9, 9, boisDe("#7b4a22"), 3), pave(-21, -1, 6, 30, 9, 10, uni("#c9b083"), 1), pave(2, 21, 17, 32, 9, 10, voyant, 1), cylindre(3.4, 3.4, 3, CUIVRE, 6, 7, 10), cylindre(3.4, 3.4, 3, CUIVRE, 17, 7, 10), a, aiguille); bouge.push(aiguille);
    return (t) => { aiguille.position.x = 11.5 + 7 * Math.sin(t * .7); voyant.emissiveIntensity = .35 + .25 * Math.abs(Math.sin(t * 9) * Math.sin(t * 2.3)); };
  },
  letharia(g, bouge) { // une lanterne qui chuchote
    const feu = neon("#9d7bff", 2.4), f = boule(5, feu, 0, 21, 0), souffle = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 32), new THREE.MeshBasicMaterial({ color: "#c9b8ff", transparent: true, depthWrite: false })); r.position.set(0, 21, 14); g.add(r); return r; });
    for (let i = 0; i < 6; i += 1) { const x = Math.cos(i * T / 6) * 12, z = Math.sin(i * T / 6) * 12; g.add(cylindre(.9, .9, 30, SOMBRE, x, 5, z, 8)); }
    const anse = piece(new THREE.TorusGeometry(8, 1.1, 8, 20, Math.PI), SOMBRE, 0, 44, 0);
    g.add(cylindre(15, 15, 5, SOMBRE, 0, 0, 0), cylindre(14, 4, 10, SOMBRE, 0, 35, 0), anse, cylindre(11, 11, 29, verre("#cbb8ff", .18), 0, 5, 0), f); f.scale.y = 1.6; bouge.push(f, ...souffle);
    return (t) => { feu.emissiveIntensity = 1.9 + .7 * Math.sin(t * 5.1) * Math.sin(t * 1.7); f.scale.y = 1.6 + .2 * Math.sin(t * 6); souffle.forEach((r, i) => { const k = (t * .35 + i / 3) % 1; r.scale.setScalar(8 + 20 * k); r.material.opacity = .4 * (1 - k); }); };
  },
  cryo(g, bouge) { // un glaçon qui ne fond pas ; dedans, quelque chose dort
    const glace = piece(new THREE.IcosahedronGeometry(24, 1), new THREE.MeshStandardMaterial({ color: "#a9e4ff", transparent: true, opacity: .42, roughness: .08, metalness: .15, flatShading: true, depthWrite: false }), 0, 23, 0), dort = new THREE.Group(), peau = neon("#ffb35c", .8);
    glace.scale.set(.95, .95, .8); const corps = boule(8, peau); corps.scale.set(1.3, .8, .9); const queue = piece(new THREE.TorusGeometry(8, 2, 8, 20, 4), peau, 0, -1, 2); queue.rotation.x = Math.PI / 2; dort.add(corps, queue, boule(5, peau, 9, 1, 3)); dort.position.set(0, 21, 0); g.add(dort, glace); bouge.push(dort);
    return (t) => { dort.scale.setScalar(1 + .05 * Math.sin(t * 1.1)); peau.emissiveIntensity = .55 + .3 * Math.sin(t * 1.1); };
  },
  derive(g, bouge) { // une boussole dont l'aiguille tourne en spirale
    const cadran = new THREE.Mesh(new THREE.CircleGeometry(19, 40), uni("#ffffff", { map: texture(toile(256, 256, (c) => { c.fillStyle = "#efe2c0"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#8a4b2a"; c.lineWidth = 5; c.beginPath(); for (let a = 0; a < 26; a += .1) c.lineTo(128 + Math.cos(a) * a * 4.4, 128 + Math.sin(a) * a * 4.4); c.stroke(); })) })), n = new THREE.Group(), aiguille = new THREE.Group();
    cadran.position.z = 3.2; aiguille.add(pave(-1.6, 1.6, 0, 16, 0, 1.4, neon("#ff5a4d", 1.2), 0), pave(-1.6, 1.6, -16, 0, 0, 1.4, SOMBRE, 0)); aiguille.position.z = 5;
    const boite = piece(new THREE.CylinderGeometry(23, 23, 6, 40), CUIVRE); boite.rotation.x = Math.PI / 2; n.add(boite, cadran, aiguille, piece(new THREE.TorusGeometry(21, 2.4, 10, 40), CUIVRE, 0, 0, 3)); n.position.set(0, 27, 0); n.rotation.x = -.3; g.add(n, pave(-16, 16, 0, 5, -12, 10, boisDe("#5c3a1c"), 1)); bouge.push(aiguille);
    return (t) => { aiguille.rotation.z = -(t * 1.6 + 1.4 * Math.sin(t * .8)); };
  },
  nebula(g, bouge) { // une boule à rêves : dedans, un robot et son jardin
    const h = suite(77), lucioles = Array.from({ length: 9 }, (_, i) => { const q = boule(.9, neon(["#ff9df0", "#9df0ff", "#fff3a0"][i % 3], 2.4)); g.add(q); bouge.push(q); return [q, h() * T, 7 + h() * 12, 14 + h() * 24]; }), bois = uni("#a8672e"), vert = uni("#55a043");
    g.add(cylindre(20, 17, 8, boisDe("#5c3a1c"), 0, 0, 0), cylindre(16, 16, 2, vert, 0, 8, 0), pave(-5, 3, 12, 19, -3, 3, bois, 1), pave(-6, 4, 19, 28, -4, 4, bois, 1), pave(-4.6, 2.6, 21, 26, 4, 4.5, neon("#7dffe0", 1.6), 0), cylindre(1.2, 1, 12, bois, 10, 10, -3, 8), boule(6, vert, 10, 25, -3), boule(22, verre("#e6c9ff", .2), 0, 28, 0));
    for (let i = 0; i < 7; i += 1) g.add(boule(1.3, neon(["#ff7ac8", "#ffd84a"][i % 2], .9), Math.cos(i * .9) * 12, 11.4, Math.sin(i * .9) * 12));
    return (t) => { for (const [q, a, r, y] of lucioles) q.position.set(Math.cos(a + t * .4) * r, y + 3 * Math.sin(t + a * 3), Math.sin(a + t * .4) * r); };
  },
  echo(g, bouge) { // un sablier : quand il a fini, il recommence
    const n = new THREE.Group(), sable = neon("#ff5a4d", .9), cone = (y, s) => { const c = piece(new THREE.CylinderGeometry(s > 0 ? 13 : 2, s > 0 ? 2 : 13, 20, 24, 1, true), verre("#ffd9d0", .24), 0, y, 0); n.add(c); }, haut = piece(new THREE.ConeGeometry(11, 17, 24), sable, 0, 0, 0), bas = piece(new THREE.ConeGeometry(11, 17, 24), sable, 0, 0, 0), fil = cylindre(.6, .6, 18, sable, 0, -18, 0, 6);
    cone(10, 1); cone(-10, -1); haut.rotation.x = Math.PI; n.add(haut, bas, fil, cylindre(16, 16, 3, SOMBRE, 0, 20, 0), cylindre(16, 16, 3, SOMBRE, 0, -23, 0));
    for (let i = 0; i < 3; i += 1) n.add(cylindre(1.2, 1.2, 41, CUIVRE, Math.cos(i * T / 3) * 14, -20.5, Math.sin(i * T / 3) * 14, 8));
    n.position.y = 26; g.add(n); bouge.push(n, haut, bas, fil);
    return (t) => { const u = (t % 9) / 9, k = Math.min(1, u / .88), r = Math.max(0, (u - .88) / .12); n.rotation.z = Math.PI * r * r * (3 - 2 * r); const a = Math.max(.02, 1 - k), b = Math.max(.02, k); haut.scale.setScalar(a ** (1 / 3)); haut.position.y = 8.5 * a ** (1 / 3) + 1; bas.scale.set(1, b, 1); bas.position.y = -20 + 8.5 * b; fil.visible = r === 0 && k < .99; };
  },
  ouroboros(g, bouge) { // une boîte ; dedans, la même boîte
    const boites = Array.from({ length: 5 }, (_, i) => { const n = new THREE.Group(), m = i % 2 ? neon("#ff3dff", 1.5) : CUIVRE; for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) n.add(pave(-20, 20, a * 20 - 1.3, a * 20 + 1.3, b * 20 - 1.3, b * 20 + 1.3, m, 0), pave(a * 20 - 1.3, a * 20 + 1.3, -20, 20, b * 20 - 1.3, b * 20 + 1.3, m, 0), pave(a * 20 - 1.3, a * 20 + 1.3, b * 20 - 1.3, b * 20 + 1.3, -20, 20, m, 0)); g.add(n); bouge.push(n); return n; });
    g.add(cylindre(9, 6, 4, SOMBRE, 0, 0, 0));
    // Chacune grandit vers la place de la suivante : le mouvement n'a ni début ni fin.
    return (t) => { const u = t * .12 % 2; boites.forEach((n, i) => { const k = (i + u) % 5; n.position.y = 32; n.scale.setScalar(1.05 * .6 ** (4 - k) * (k > 4 ? Math.max(.01, 5 - k) : 1)); n.rotation.set(k * .35, k * .5 + t * .1, 0); }); };
  },
};

/** La caisse d'une escale : quatre côtés qui s'ouvrent, un couvercle, un nom. */
function caisse(p) {
  const g = new THREE.Group(), { demi: d, h } = CAISSE, bois = boisDe("#a9713a"), fer = metal("#4d555c"), cotes = [], noms = new Map();
  g.add(pave(-d, d, 0, 3, -d, d, bois, 1));
  for (let i = 0; i < 4; i += 1) {
    const axe = new THREE.Group(), charniere = new THREE.Group();
    charniere.add(pave(-d, d, 0, h - 3, -3, 0, bois, 1), pave(-d, d, 3, 8, 0, .8, fer, 0), pave(-d, d, h - 11, h - 6, 0, .8, fer, 0));
    charniere.position.set(0, 3, d); axe.rotation.y = i * T / 4; axe.add(charniere); g.add(axe); cotes.push(charniere); p.mobiles.push(charniere);
  }
  for (const e of LIEUX) {
    const n = new THREE.Group();
    for (const i of [0, 2]) { const q = plaque(e.label.toUpperCase(), 40, 11, { fond: "#e9dcc0", encre: "#4a2410", taille: .62 }); q.position.set(0, 20, 1); const a = new THREE.Group(); a.add(q); n.add(a); a.userData.cote = i; }
    noms.set(e.id, n);
    for (const a of [...n.children]) { cotes[a.userData.cote].add(a); a.visible = false; p.mobiles.push(a); a.userData.id = e.id; }
  }
  const couvercle = pave(-d - 1.5, d + 1.5, 0, 4, -d - 1.5, d + 1.5, bois, 1), toit = new THREE.Group(); toit.add(couvercle, pave(-d - 2, d + 2, 4, 5.4, -4, 4, fer, 0)); g.add(toit); p.mobiles.push(toit, g);
  const etiquettes = cotes.flatMap((c) => c.children.filter((n) => n.userData.id));
  return { groupe: g, montrer(id, ouvre) {
    for (const n of etiquettes) n.visible = n.userData.id === id;
    const o = Math.min(1, ouvre / .45), fin = Math.max(0, (ouvre - .55) / .45), e = o * o * (3 - 2 * o);
    for (const c of cotes) { c.rotation.x = e * 1.5; c.scale.y = Math.max(.01, 1 - fin); }
    toit.position.y = h + 34 * e; toit.rotation.y = e * .8; toit.scale.setScalar(Math.max(.01, 1 - Math.max(0, (ouvre - .3) / .4))); g.scale.setScalar(1); g.visible = ouvre < .995;
  } };
}

export function construireSoute() {
  const p = neuve(), g = p.racine, h = suite(808), { x0, x1, z0, z1 } = SOUTE, ambre = neonDe(p, "couloir", "#ffb14a", 1.6), cx = (x0 + x1) / 2;
  g.add(sol(SOUTE, "#4a4640"));
  poserMur(p, SOUTE, "droite", ambre);
  for (const a of [[x0 - 12, x0, z0, z1], [x0 - 12, x1 + 12, z1, z1 + 12]]) g.add(pave(a[0], a[1], -4, 34, a[2], a[3], COQUE, 3));
  g.add(pave(x0 + 6, x1 - 6, 34, 37, z1 + 4, z1 + 8, ambre, 0));

  // Le monte-charge : un plateau, et des bandes jaunes et noires autour.
  const bandes = new THREE.Mesh(new THREE.RingGeometry(58, 74, 4, 1, Math.PI / 4), uni("#ffffff", { map: texture(toile(256, 256, (c) => { c.fillStyle = "#e0b01c"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#17181a"; for (let i = -8; i < 9; i += 1) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 16, 0); c.lineTo(i * 32 + 272, 256); c.lineTo(i * 32 + 256, 256); c.fill(); } })) }));
  bandes.rotation.x = -Math.PI / 2; bandes.position.set(QUAI.x, .8, QUAI.z); bandes.receiveShadow = true; g.add(bandes);
  const quai = new THREE.Group(), appel = neon("#ffb14a", 1.6); quai.add(pave(-38, 38, 0, 6, -38, 38, metal("#6b7075"), 2), pave(-30, 30, 6, 6.6, -34, -32, appel, 0), pave(-30, 30, 6, 6.6, 32, 34, appel, 0));
  quai.position.set(QUAI.x, 0, QUAI.z); g.add(quai); p.mobiles.push(quai);

  // Les casiers : un socle, un nom, un liseré qui s'allume quand le souvenir est là.
  p.casiers = LIEUX.map((e, i) => {
    const n = new THREE.Group(), s = new THREE.Group(), bouge = [], m = neonDe(p, "couloir", "#35d6ff", 1.7), reseau = p.neons.at(-1), nom = plaque(e.label.toUpperCase(), 62, 11, { fond: "#0d1418", encre: "#cfe9f2", taille: .6 });
    n.add(pave(-33, 33, 0, CASIERS[i].h - 2, -33, 33, SOMBRE, 3), pave(-31, 31, CASIERS[i].h - 2, CASIERS[i].h, -31, 31, CLAIR, 1), pave(-31, 31, 21.5, 23.5, 33, 34.5, m, 0)); nom.position.set(0, 13, 33.6); n.add(nom);
    const animer = SOUVENIRS[e.id](s, bouge); s.position.y = CASIERS[i].h; s.visible = false; n.add(s); n.position.set(CASIERS[i].x, 0, CASIERS[i].z); g.add(n); p.mobiles.push(n, s, ...bouge);
    return { groupe: n, souvenir: s, animer, reseau };
  });

  // Ce qui se range tout seul : un conteneur de thé, des barils, et des caisses en vrac qui flottent sans la pesanteur.
  const rouge = metal("#8d3b2f"), the = plaque("THÉ · RÉSERVE DU COMMANDANT", 88, 16, { fond: "#8d3b2f", encre: "#ffe3b0", taille: .5 }); the.position.set(285, 34, 607.5);
  g.add(pave(235, 335, 4, 58, 545, 606, rouge, 3), the); for (let i = 0; i < 9; i += 1) g.add(pave(240 + i * 11, 244 + i * 11, 8, 54, 543.5, 545, metal("#6f2c22"), 0));
  const face = the.clone(); face.position.set(285, 60, 575); face.rotation.x = -Math.PI / 2; g.add(face);
  for (const [x, z, c] of [[815, 560, "#2f6f8f"], [838, 596, "#2f6f8f"], [800, 600, "#c98a1c"]]) g.add(cylindre(15, 15, 44, metal(c), x, 0, z), cylindre(15.8, 15.8, 2.5, SOMBRE, x, 13, z), cylindre(15.8, 15.8, 2.5, SOMBRE, x, 29, z));
  const bois = ["#9a6a38", "#b07c46", "#7f5730"].map((c) => boisDe(c)), fer = metal("#4d555c"), biscuit = plaque("BISCUITS · BLIP", 34, 9, { fond: "#e9dcc0", encre: "#4a2410", taille: .6 }), vrac = [];
  [[70, 0, 575, 42], [122, 0, 580, 38], [162, 0, 572, 30], [66, 0, 522, 36], [112, 0, 526, 40], [92, 42, 572, 34], [90, 40, 528, 28], [150, 0, 520, 24], [136, 38, 578, 22]].forEach(([x, y, z, l], i) => {
    const n = new THREE.Group(), d = l / 2; n.add(pave(-d, d, -d, d, -d, d, bois[i % 3], 1), pave(-d - .6, d + .6, -d - .6, d + .6, -d * .5, -d * .5 + 3, fer, 0), pave(-d - .6, d + .6, -d - .6, d + .6, d * .5 - 3, d * .5, fer, 0));
    if (i === 1) { biscuit.position.set(0, 3, d + .4); n.add(biscuit); }
    const a = h() * .3 - .15; n.position.set(x, y + d, z); n.rotation.y = a; g.add(n); p.mobiles.push(n);
    vrac.push({ n, x, y: y + d, z, a, loin: [80 + i * 78 + h() * 50, 70 + h() * 170, 330 + h() * 230], tour: [h() * 2 - 1, h() * 2 - 1, h() * 2 - 1], phase: h() * T });
  });

  // Le levier de la pesanteur, au mur de droite.
  const boite = new THREE.Group(), levier = new THREE.Group(), temoin = neon("#8dff7a", 1.6), mot = plaque("PESANTEUR", 66, 13, { fond: "#e0b01c", encre: "#17181a", taille: .68 });
  boite.add(pave(-34, 34, 74, 150, 0, 14, SOMBRE, 3), pave(-4, 4, 84, 126, 14, 16, uni("#0a0c0e"), 0), pave(-28, -20, 112, 120, 14, 17, temoin, 0)); mot.position.set(0, 139, 14.6); boite.add(mot);
  levier.add(pave(-3, 3, -3, 3, 0, 26, CLAIR, 1), boule(7, uni("#c93a2c", { roughness: .35 }), 0, 0, 30)); levier.position.set(0, 105, 12); boite.add(levier);
  boite.position.set(x1 - 7, 0, LEVIER.z); boite.rotation.y = -Math.PI / 2; g.add(boite); p.mobiles.push(boite, levier); p.murs.push({ groupe: boite, x: x1, z: LEVIER.z, nx: -1, nz: 0 });
  const enseigne = plaque("SOUTE", 220, 52, { lumineuse: true, encre: "#ffcf8a" }); enseigne.position.set(x1 - 7.5, 316, 390); enseigne.rotation.y = -Math.PI / 2; g.add(enseigne); p.mobiles.push(enseigne); p.murs.push({ groupe: enseigne, x: x1, z: 390, nx: -1, nz: 0 });

  const boiteA = caisse(p); g.add(boiteA.groupe);
  lampe(p, "couloir", "#ffdcae", 1000, cx, 330, 400, 800);
  p.cibles = { quai, levier: boite, caisse: boiteA.groupe };

  let sans = 0, arrive = 1, la = null;
  /** caisse : { id, x, y, z, r, ouvre } ou null ; souvenirs : Set des escales rangées ; pesanteur : vrai ou faux. */
  p.animer = (t, { dt = 0, caisse: c = null, auQuai = false, souvenirs, pesanteur = true, lumiere = 1, calme = false }) => {
    const v = calme ? 0 : t;
    // Le plateau descend chercher la caisse suivante, puis remonte avec elle.
    if (la !== (c?.id ?? null)) { if (c && auQuai) arrive = 0; la = c?.id ?? null; }
    arrive = calme ? 1 : Math.min(1, arrive + dt / 1.6);
    const bas = auQuai ? -54 * (1 - arrive) ** 2 : 0;
    quai.position.y = bas; appel.emissiveIntensity = (auQuai ? 1.1 + .9 * Math.sin(v * 3.2) : .25) * (.15 + .85 * lumiere);
    boiteA.groupe.visible = !!c;
    if (c) { boiteA.groupe.position.set(c.x, c.y + bas, c.z); boiteA.groupe.rotation.y = c.r; boiteA.montrer(c.id, c.ouvre); }
    p.casiers.forEach((q, i) => {
      const id = LIEUX[i].id, ouvre = c?.id === id ? Math.max(0, (c.ouvre - .35) / .65) : 0, oui = souvenirs.has(id) || ouvre > 0;
      q.souvenir.visible = oui; q.reseau.force = oui ? 1.7 : .22;
      if (oui) { q.animer(v + 3); q.souvenir.scale.setScalar(souvenirs.has(id) ? 1 : Math.max(.01, ouvre * (1 + .25 * Math.sin(ouvre * Math.PI)))); }
    });
    sans += ((pesanteur ? 0 : 1) - sans) * (1 - Math.exp(-dt * (pesanteur ? 5 : 1.1)));
    for (const o of vrac) {
      const k = sans, f = k * k * (3 - 2 * k), b = calme ? 0 : 1;
      o.n.position.set(o.x + (o.loin[0] - o.x) * f + 12 * f * b * Math.sin(t * .31 + o.phase), o.y + (o.loin[1] - o.y) * f + 10 * f * b * Math.sin(t * .5 + o.phase * 2), o.z + (o.loin[2] - o.z) * f + 12 * f * b * Math.cos(t * .27 + o.phase));
      o.n.rotation.set(o.tour[0] * f * (1 + .8 * Math.sin(v * .12 + o.phase)), o.a + o.tour[1] * f * 2, o.tour[2] * f * (1 + .8 * Math.cos(v * .1 + o.phase)));
    }
    levier.rotation.x += ((pesanteur ? .6 : -.6) - levier.rotation.x) * (1 - Math.exp(-dt * 9)); temoin.emissive.set(pesanteur ? "#8dff7a" : "#ff5a4d");
  };
  return p;
}
