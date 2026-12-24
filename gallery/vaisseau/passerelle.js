// La passerelle du Gwen Ha Star, au nez du vaisseau : une grande baie vitrée, la barre, la table des
// étoiles et le fauteuil du commandant. Pendant un voyage, celui qui tient la barre suit le courant : des
// anneaux de lumière à traverser (les règles sont dans regles.js).
import * as THREE from "three";
import { boisDe, suite, texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { ESCALES, escaleDe } from "./chroniques.js?v=e86b279a5d";
import { CLAIR, COQUE, CUIVRE, SOMBRE, cylindre, ecran, lampe, metal, neon, neonDe, neuve, pave, piece, plaque, poserMur, sol, tuyau, uni } from "./commun3d.js?v=3484eebc1c";
import { triskel } from "./dehors.js?v=0540b07cea";
import { BARRE, FAUTEUIL, HAUT, PASSERELLE, TABLE } from "./plan.js?v=f62675aade";
import { ANNEAUX, anneau } from "./regles.js?v=90d91c61fd";

const T = Math.PI * 2, SEUIL = 78;
/** L'axe du vaisseau vu de la barre, et ce que vaut un écart de 1 à l'écran. */
export const AXE = { x: PASSERELLE.x1 + 60, y: 208, z: BARRE.z, pas: 1150, large: 560 };
/** Ses yeux, quand il tient la barre. */
export const YEUX = { x: 1384, champ: 56 };
/** Où est une escale au-dessus de la table. */
const surTable = ([x, y], i) => [(x - 160) * .72, 20 + (i * 2 % 3) * 17, (y - 98) * .82];

export function construirePasserelle() {
  const p = neuve(), g = p.racine, { x0, x1, z0, z1 } = PASSERELLE, cyan = neonDe(p, "couloir", "#35d6ff"), or = neonDe(p, "couloir", "#ffd400", 1.4), bois = boisDe("#8a5a2c");
  g.add(sol(PASSERELLE, "#3f4c5c"));
  poserMur(p, { x0, x1, z0, z1: -160 }, "gauche", cyan);
  const nom = plaque("PASSERELLE", 190, 30, { lumineuse: true, encre: "#9fe8ff" }); nom.position.set(x0 + 9, 338, -315); nom.rotation.y = Math.PI / 2; g.add(nom); p.mobiles.push(nom);
  p.murs.push({ groupe: nom, x: x0, z: -315, nx: 1, nz: 0 });

  // Le bord, du côté de la caméra.
  g.add(pave(x0, x1 + 14, 0, 16, z1, z1 + 14, CLAIR, 3), pave(x0 + 6, x1 - 6, 16, 19, z1 + 4, z1 + 8, cyan, 0));
  // La baie vitrée : trois pans, du mur de gauche jusqu'au bord avant.
  const coins = [[x0, z0], [x1 - 200, z0], [x1, z0 + 220], [x1, z1]], verre = new THREE.MeshStandardMaterial({ color: "#7cc8ff", transparent: true, opacity: .09, roughness: .05, metalness: .3, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 1; i < coins.length; i += 1) {
    const [a, b] = [coins[i - 1], coins[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 300)), pan = new THREE.Group();
    pan.add(pave(-l / 2, l / 2, 0, SEUIL, -8, 8, COQUE, 2), pave(-l / 2, l / 2, SEUIL, SEUIL + 4, -4, 10, cyan, 0), pave(-l / 2, l / 2, HAUT - 14, HAUT, -10, 10, CLAIR, 2));
    for (let k = 0; k <= n; k += 1) { const x = -l / 2 + k * l / n; pan.add(pave(x - 5, x + 5, SEUIL, HAUT, -7, 7, CLAIR, 2)); }
    const v = new THREE.Mesh(new THREE.PlaneGeometry(l, HAUT - SEUIL), verre); v.position.y = (HAUT + SEUIL) / 2; pan.add(v);
    pan.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); pan.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(pan);
  }

  // Les pupitres, sous les vitres : des touches qui clignotent.
  const h = suite(515), touches = texture(toile(512, 96, (c) => {
    c.fillStyle = "#05090c"; c.fillRect(0, 0, 512, 96);
    for (let x = 10; x < 500; x += 19) for (let y = 12; y < 84; y += 19) { const k = h(); if (k < .3) continue; c.fillStyle = k > .92 ? "#ff5a4d" : k > .8 ? "#ffd400" : k > .55 ? "#7dffb0" : "#2a6f8f"; c.fillRect(x, y, 12, 11); }
  })), clavier = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: touches, emissiveIntensity: .9 });
  p.neons.push({ matiere: clavier, force: .9, reseau: "couloir" });
  for (const [x, z, l, tourne] of [[1215, z0 + 38, 430, 0], [x1 - 38, 40, 220, -Math.PI / 2], [x1 - 128, z0 + 134, 230, -.833]]) {
    const n = new THREE.Group(), haut = new THREE.Mesh(new THREE.PlaneGeometry(l - 22, 44), clavier);
    n.add(pave(-l / 2, l / 2, 0, 74, -26, 26, SOMBRE, 4), pave(-l / 2 + 8, l / 2 - 8, 14, 60, 24, 29, bois, 1), pave(-l / 2, l / 2, 74, 80, -28, 32, CLAIR, 2));
    haut.rotation.x = -Math.PI / 2; haut.position.set(0, 80.6, 2); n.add(haut); n.position.set(x, 0, z); n.rotation.y = tourne; g.add(n);
  }
  ecran(p, 104, 78, 1080, 134, z0 + 44);

  // La barre : une vraie barre de bateau, bois et cuivre, sur son pied.
  const pied = new THREE.Group(), roue = new THREE.Group(), axe = BARRE.x - 14;
  pied.add(cylindre(27, 20, 14, SOMBRE, BARRE.x, 0, BARRE.z), cylindre(12, 9, 92, bois, BARRE.x, 12, BARRE.z), piece(new THREE.SphereGeometry(13, 20, 14), CUIVRE, BARRE.x, 112, BARRE.z));
  const moyeu = piece(new THREE.CylinderGeometry(5, 5, 22, 16), CUIVRE, BARRE.x - 8, 112, BARRE.z); moyeu.rotation.z = Math.PI / 2; pied.add(moyeu);
  roue.add(piece(new THREE.TorusGeometry(29, 3.4, 12, 48), bois, 0, 0, 0), piece(new THREE.TorusGeometry(29, 1.2, 8, 48), CUIVRE, 0, 0, 3.2), piece(new THREE.SphereGeometry(7, 18, 12), CUIVRE, 0, 0, 0));
  for (let i = 0; i < 8; i += 1) { const a = i * T / 8, r = piece(new THREE.CylinderGeometry(1.7, 2.1, 42, 10), bois, Math.sin(a) * 21, Math.cos(a) * 21, 0), m = piece(new THREE.SphereGeometry(3, 12, 10), i ? bois : CUIVRE, Math.sin(a) * 43, Math.cos(a) * 43, 0); r.rotation.z = -a; roue.add(r, m); }
  const socle = new THREE.Group(); socle.position.set(axe - 8, 112, BARRE.z); socle.rotation.y = -Math.PI / 2; socle.add(roue);
  const barre = new THREE.Group(); barre.add(pied, socle); g.add(barre); p.mobiles.push(barre, roue);

  // La table des étoiles : la carte du ciel, en lumière.
  const table = new THREE.Group(), points = new Map(), carte = new THREE.Group();
  table.add(cylindre(60, 50, 10, SOMBRE, 0, 0, 0, 40), cylindre(24, 34, 58, COQUE, 0, 8, 0), cylindre(70, 70, 10, CLAIR, 0, 64, 0, 48), piece(new THREE.TorusGeometry(70, 3, 10, 60).rotateX(Math.PI / 2), cyan, 0, 72, 0, { ombre: false }));
  const plateau = new THREE.Mesh(new THREE.CircleGeometry(67, 48), new THREE.MeshBasicMaterial({ map: texture(toile(512, 512, (c) => { c.fillStyle = "#03141c"; c.fillRect(0, 0, 512, 512); c.strokeStyle = "rgba(53,214,255,.4)"; c.lineWidth = 2; for (const r of [70, 140, 210]) { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); } triskel(c, 256, 256, 190, "rgba(53,214,255,.35)", 12); })) }));
  plateau.rotation.x = -Math.PI / 2; plateau.position.y = 75; table.add(plateau);
  const fil = new THREE.LineBasicMaterial({ color: "#35d6ff", transparent: true, opacity: .4, depthWrite: false });
  ESCALES.forEach((e, i) => {
    const [x, y, z] = surTable(e.carte, i), n = new THREE.Group(), m = neon("#35d6ff", 1.8), b = piece(new THREE.SphereGeometry(4.2, 16, 12), m, 0, 0, 0, { ombre: false });
    const mot = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(toile(384, 64, (c) => { c.font = '700 38px "Courier New", monospace'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#d8f6ff"; c.shadowColor = "#000"; c.shadowBlur = 8; c.fillText(e.label, 192, 34, 370); })), transparent: true, depthWrite: false })); mot.scale.set(66, 11, 1); mot.position.y = 14;
    const zone = new THREE.Mesh(new THREE.SphereGeometry(12, 8, 6), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    n.add(b, mot, zone); n.position.set(x, y, z);
    carte.add(n, new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, -14, z), new THREE.Vector3(x, y, z)]), fil)); points.set(e.id, { groupe: n, boule: b, mat: m, mot });
  });
  const trace = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: "#ffd400", transparent: true, depthWrite: false })), nef = piece(new THREE.ConeGeometry(3.4, 12, 8), neon("#ffd400", 2.4), 0, 0, 0, { ombre: false });
  trace.frustumCulled = false; carte.add(trace, nef); carte.position.y = 92;
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(98, 64, 66, 48, 1, true), new THREE.MeshBasicMaterial({ color: "#35d6ff", transparent: true, opacity: .05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); cone.position.y = 110;
  table.add(carte, cone); table.position.set(TABLE.x, 0, TABLE.z); g.add(table);
  p.mobiles.push(table, carte, nef, ...[...points.values()].flatMap((q) => [q.groupe, q.boule]));

  // Le fauteuil du commandant, tourné vers l'avant.
  const f = new THREE.Group(), cuir = uni("#6e2430", { roughness: .55 });
  f.add(cylindre(32, 28, 8, SOMBRE, 0, 0, 0), cylindre(8, 8, 34, CLAIR, 0, 6, 0), pave(-30, 30, 40, 56, -32, 32, cuir, 7), pave(-38, -24, 50, 142, -30, 30, cuir, 8), pave(-36, -22, 142, 168, -18, 18, cuir, 7), pave(-22, 24, 72, 79, -39, -30, bois, 2), pave(-22, 24, 72, 79, 30, 39, bois, 2), pave(6, 12, 50, 74, -37, -32, CLAIR, 1), pave(6, 12, 50, 74, 32, 37, CLAIR, 1));
  const signe = plaque("★", 22, 22, { fond: "#6e2430", encre: "#ffd400", taille: .9 }); signe.position.set(-38.6, 112, 0); signe.rotation.y = -Math.PI / 2; f.add(signe);
  f.position.set(FAUTEUIL.x, 0, FAUTEUIL.z); g.add(f);

  // Les câbles qui vont de la barre au cœur du vaisseau.
  for (const [d, m] of [[-9, CUIVRE], [0, SOMBRE], [9, CUIVRE]]) g.add(tuyau([[BARRE.x + 18, 3, BARRE.z + d], [x1 - 74, 3, BARRE.z + d]], 2.4, m));
  g.add(pave(x0 + 40, x1 - 210, .4, 1.6, -4, 4, or, 0));
  lampe(p, "couloir", "#cfe8ff", 700, 1290, 345, -130, 760);

  // Le courant : des anneaux au-dehors, et le viseur qui dit où est le nez du vaisseau.
  const courant = new THREE.Group(), tore = new THREE.TorusGeometry(ANNEAUX.rayon * AXE.large, 9, 10, 56).rotateY(Math.PI / 2);
  const anneaux = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(tore, new THREE.MeshBasicMaterial({ color: "#35d6ff", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); courant.add(m); return m; });
  const viseur = new THREE.Mesh(new THREE.RingGeometry(13, 16, 40), new THREE.MeshBasicMaterial({ color: "#ffd400", transparent: true, opacity: .9, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); viseur.rotation.y = -Math.PI / 2; viseur.position.set(AXE.x, AXE.y, AXE.z); courant.add(viseur);
  courant.visible = false; g.add(courant); p.mobiles.push(courant, viseur, ...anneaux);

  p.cibles = { barre, table, points };
  const va = new THREE.Vector3(), vb = new THREE.Vector3(); let eclat = 0, reussi = true;
  /** Un anneau vient de passer : le viseur le dit. */
  p.signaler = (oui) => { eclat = 1; reussi = oui; };
  p.animer = (t, { dt = 0, escale = "large", route = null, vues = null, barre: b = null, lumiere = 1, calme = false }) => {
    const v = calme ? 0 : t; eclat = Math.max(0, eclat - dt * 2.2);
    carte.position.y = 92 + 1.5 * Math.sin(v * .9); carte.visible = lumiere > .15; cone.visible = carte.visible;
    for (const [id, q] of points) { const ici = !route && id === escale, la = route?.vers === id; q.mat.emissive.set(ici || la ? "#ffd400" : vues?.has(id) ? "#7dffb0" : "#35d6ff"); q.mat.emissiveIntensity = 1.6 * lumiere * (la ? 1.2 + .6 * Math.sin(v * 5) : 1); q.boule.scale.setScalar(ici || la ? 1.5 : 1); q.mot.material.opacity = lumiere; }
    const de = points.get(route?.de ?? escale).groupe.position, vers = points.get(route?.vers ?? escale).groupe.position; va.copy(de); vb.copy(vers);
    trace.visible = !!route; if (route) { const a = trace.geometry.attributes.position; a.setXYZ(0, va.x, va.y, va.z); a.setXYZ(1, vb.x, vb.y, vb.z); a.needsUpdate = true; }
    nef.position.lerpVectors(va, vb, route?.k ?? 0); if (!route) nef.position.y += 9 + 1.5 * Math.sin(v * 2);
    if (route) nef.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize()); else nef.rotation.set(Math.PI, v * .8, 0);
    roue.rotation.z = -(b?.angle ?? 0);
    courant.visible = !!b; if (!b) return;
    const premier = Math.floor(b.t / ANNEAUX.ecart);
    anneaux.forEach((m, k) => {
      const i = premier + k, [ax, ay] = anneau(i), d = ((i + 1) * ANNEAUX.ecart - b.t) / ANNEAUX.ecart;
      m.position.set(AXE.x + d * AXE.pas, AXE.y + (ay - b.y) * AXE.large, AXE.z + (ax - b.x) * AXE.large);
      m.material.color.set(k ? "#35d6ff" : "#b8ff5a"); m.material.opacity = Math.min(1, d * 5) * (k ? .75 - k * .1 : 1);
    });
    viseur.material.color.set(eclat > 0 ? (reussi ? "#7dffb0" : "#ff8a4d") : "#ffd400"); viseur.scale.setScalar(1 + eclat * (reussi ? .9 : .3));
  };
  return p;
}
