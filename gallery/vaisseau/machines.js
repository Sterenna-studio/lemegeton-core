// La salle des machines : le noyau Nitro, ses dix bonbonnes (comme dans Nitro Clicker), et ce qui tombe
// en panne : la vanne, le disjoncteur et le conduit.
import * as THREE from "three";
import { CLAIR, CUIVRE, SOMBRE, cylindre, ecran, lampe, metal, neon, neonDe, neuve, pave, piece, poserMur, sol, tuyau, uni } from "./commun3d.js?v=3484eebc1c";
import { BONBONNES, CONDUIT, DISJONCTEUR, MACHINES, NOYAU, VANNE } from "./plan.js?v=f62675aade";
import { CHEMIN_HAUT } from "./regles.js?v=90d91c61fd";

const TEINTES = { veille: "#4d8dff", normal: "#35f0ff", pousse: "#ff5a3d" };
const verre = (c = "#bfefff", o = .16) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: .06, metalness: .1, depthWrite: false });

export function construireMachines() {
  const p = neuve(), g = p.racine, ambre = neonDe(p, "machines", "#ffb14a");
  g.add(sol(MACHINES, "#5b5650"));
  poserMur(p, MACHINES, "fond", ambre); poserMur(p, MACHINES, "gauche", ambre); const droite = poserMur(p, MACHINES, "droite", ambre);

  // --- le noyau ---
  const n = new THREE.Group(), teinte = new THREE.Color(TEINTES.normal);
  n.add(cylindre(94, 88, 20, SOMBRE, 0, 0, 0, 48), cylindre(80, 70, 18, CUIVRE, 0, 20, 0, 48), cylindre(70, 82, 22, CUIVRE, 0, 268, 0, 48), cylindre(40, 40, 110, SOMBRE, 0, 290, 0, 32));
  for (let i = 0; i < 6; i += 1) { const a = i * Math.PI / 3; n.add(cylindre(5, 5, 232, CLAIR, Math.cos(a) * 72, 37, Math.sin(a) * 72, 12)); }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(62, 62, 230, 48, 1, true), verre()); tube.position.y = 153; tube.renderOrder = 2;
  const feu = neon(TEINTES.normal, 3), coeur = new THREE.Group();
  for (let i = 0; i < 3; i += 1) { const m = piece(new THREE.IcosahedronGeometry([26, 17, 17][i], 1), feu, 0, [0, 62, -62][i], 0, { ombre: false }); coeur.add(m); }
  coeur.position.y = 153;
  const anneaux = [0, 1, 2].map((i) => { const a = piece(new THREE.TorusGeometry(46, 2.2, 8, 48), feu, 0, 95 + i * 58, 0, { ombre: false }); a.rotation.x = Math.PI / 2; return a; });
  n.add(tube, coeur, ...anneaux);
  n.position.set(NOYAU.x, 0, NOYAU.z); g.add(n); p.mobiles.push(coeur, ...coeur.children, ...anneaux);
  const lueur = new THREE.PointLight(TEINTES.normal, 420, 760, 1); lueur.position.set(NOYAU.x, 160, NOYAU.z + 100); g.add(lueur);
  p.noyau = n;

  // --- les dix bonbonnes ---
  const pleins = BONBONNES.map(({ x, z, r }) => {
    g.add(cylindre(r + 4, r + 4, 14, SOMBRE, x, 0, z), cylindre(r + 2, r - 6, 12, CUIVRE, x, 178, z));
    const v = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 164, 28, 1, true), verre("#d6ffe0", .2)); v.position.set(x, 96, z); v.renderOrder = 2; g.add(v);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r - 5, r - 5, 160, 24), neon("#69d400", 1.5)); g.add(m); p.mobiles.push(m); m.position.set(x, 96, z);
    return m;
  });
  g.add(tuyau([[BONBONNES[0].x, 200, -722], [BONBONNES[9].x, 200, -722]], 7, CUIVRE));
  for (const b of BONBONNES) g.add(tuyau([[b.x, 188, -720], [b.x, 200, -722]], 5, CUIVRE));
  g.add(tuyau([[NOYAU.x + 60, CHEMIN_HAUT + 24, NOYAU.z], [820, CHEMIN_HAUT + 24, NOYAU.z], [820, CHEMIN_HAUT + 24, -722], [820, 200, -722]], 8, CUIVRE));

  // --- la vanne, au mur de droite : un volant rouge sur son tuyau ---
  const v = new THREE.Group(), rouge = uni("#d8342c", { roughness: .4 }), volant = new THREE.Group();
  v.add(tuyau([[0, 10, 0], [0, 210, 0]], 10, CUIVRE), tuyau([[0, VANNE.y, 0], [-16, VANNE.y, 0]], 7, CLAIR));
  volant.add(piece(new THREE.TorusGeometry(27, 4, 12, 36), rouge));
  for (let i = 0; i < 3; i += 1) { const b = pave(-26, 26, -2.5, 2.5, -2.5, 2.5, rouge, 1); b.rotation.z = i * Math.PI / 3; volant.add(b); }
  volant.rotation.order = "YXZ"; volant.rotation.y = Math.PI / 2; volant.position.set(-20, VANNE.y, 0);
  const jet = new THREE.Group();
  for (let i = 0; i < 8; i += 1) jet.add(new THREE.Mesh(new THREE.SphereGeometry(8, 10, 8), new THREE.MeshBasicMaterial({ color: "#e8f6ff", transparent: true, opacity: 0, depthWrite: false })));
  jet.position.set(-8, 176, 0); v.add(volant, jet);
  v.position.set(VANNE.x - 6, 0, VANNE.z); g.add(v); p.mobiles.push(volant, jet, ...jet.children);

  // --- le disjoncteur, au mur de gauche ---
  const d = new THREE.Group(), levier = new THREE.Group(), temoin = neon("#69d400", 2);
  d.add(pave(0, 16, 74, 184, -34, 34, metal("#c9a227"), 4), pave(16, 19, 86, 172, -8, 8, SOMBRE, 1));
  levier.add(pave(0, 40, -4, 4, -5, 5, CLAIR, 2), piece(new THREE.SphereGeometry(8, 18, 12), uni("#e53935"), 42, 0, 0));
  levier.position.set(16, DISJONCTEUR.y, 0);
  const voyant = piece(new THREE.SphereGeometry(5, 14, 10), temoin, 17, 172, 22, { ombre: false });
  d.add(levier, voyant); d.position.set(DISJONCTEUR.x, 0, DISJONCTEUR.z); g.add(d); p.mobiles.push(levier, voyant);

  // --- le conduit, en haut du mur du fond : le drone y entre ---
  const c = new THREE.Group(), { l, h } = CONDUIT, noir = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: "#020304" })), dedans = new THREE.PointLight("#ffd27a", 0, 300, 1);
  noir.position.z = 8; dedans.position.z = 30;
  c.add(noir, dedans, pave(-l / 2 - 10, l / 2 + 10, h / 2, h / 2 + 10, 0, 18, CLAIR, 3), pave(-l / 2 - 10, l / 2 + 10, -h / 2 - 10, -h / 2, 0, 18, CLAIR, 3), pave(-l / 2 - 10, -l / 2, -h / 2, h / 2, 0, 18, CLAIR, 3), pave(l / 2, l / 2 + 10, -h / 2, h / 2, 0, 18, CLAIR, 3));
  const alerte = neon("#e53935", 0); c.add(pave(-l / 2, l / 2, h / 2 + 12, h / 2 + 17, 2, 10, alerte, 0));
  c.position.set(CONDUIT.x, CONDUIT.y, CONDUIT.z); g.add(c); p.mobiles.push(c);

  ecran(p, 130, 98, 700, 300, MACHINES.z0 + 12);
  lampe(p, "machines", "#ffe0b8", 560, 300, 350, -380); lampe(p, "machines", "#ffe0b8", 520, 690, 350, -400);
  p.cibles = { vanne: v, disjoncteur: d, conduit: c, programme: n };
  /** e : l'énergie du bord ; geste : { panne, k } pendant une réparation (k de 0 à 1). */
  p.animer = (t, { e, geste = null, calme = false }) => {
    const vite = { veille: .5, normal: 1.2, pousse: 3.2 }[e.regime], tremble = calme ? 0 : Math.max(0, (45 - e.stabilite) / 20);
    teinte.lerp(new THREE.Color(TEINTES[e.regime]), .05);
    feu.emissive.copy(teinte); lueur.color.copy(teinte);
    feu.emissiveIntensity = 2.6 + .5 * Math.sin(t * 2.2 * vite) + (calme ? 0 : tremble * Math.sin(t * 31));
    lueur.intensity = ({ veille: 260, normal: 420, pousse: 620 })[e.regime] * (.9 + .1 * Math.sin(t * 2.2 * vite));
    coeur.rotation.y = t * vite; coeur.children.forEach((m, i) => { m.rotation.x = t * vite * (i + 1) * .4; });
    coeur.position.x = Math.sin(t * 37) * tremble;
    anneaux.forEach((a, i) => { a.position.y = 95 + i * 58 + Math.sin(t * vite * 1.4 + i * 2) * 13; a.scale.setScalar(1 + .07 * Math.sin(t * vite * 2 + i)); });
    pleins.forEach((m, i) => { const k = Math.max(.001, Math.min(1, e.cellules - i)); m.visible = k > .01; m.scale.y = k; m.position.y = 16 + 80 * k; });
    const en = (id) => (e.panne === id ? 1 : 0), k = (id) => (geste?.panne === id ? geste.k : 0);
    if (geste?.panne === "vanne") volant.rotation.z = geste.angle ?? 0;
    jet.visible = !!en("vanne");
    if (jet.visible) jet.children.forEach((s, i) => { const q = (t * 1.3 + i / 8) % 1; s.position.set(-90 * q, 26 * q, Math.sin(i * 3) * 22 * q); s.scale.setScalar(.5 + 2 * q); s.material.opacity = .4 * (1 - q) * (1 - k("vanne")); });
    levier.rotation.z = en("disjoncteur") ? -.75 + 1.5 * Math.min(1, Math.max(0, (k("disjoncteur") - .45) / .3)) : .75;
    temoin.emissive.set(en("disjoncteur") ? "#e53935" : "#69d400"); temoin.emissiveIntensity = en("disjoncteur") ? 1.5 + Math.sin(t * 8) : 2;
    alerte.emissiveIntensity = en("conduit") * (1.6 + Math.sin(t * 8));
    const kc = k("conduit"); dedans.intensity = kc > .4 && kc < .75 ? (calme ? 200 : 160 + 240 * Math.abs(Math.sin(t * 29) * Math.sin(t * 13))) : 0;
  };
  return p;
}
