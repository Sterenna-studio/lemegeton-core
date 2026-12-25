// L'extérieur du Gwen Ha Star : un cargo sombre aux arêtes de lumière, d'après l'image du vaisseau bleu de
// BZH Power (bzh-universe). Ouvert au-dessus des pièces, comme une maison de poupée. Pas d'armes : c'est
// un cargo d'exploration.
import * as THREE from "three";
import { boisDe, texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { CLAIR, SOMBRE, lampe, metal, neon, neonDe, neuve, pave, piece } from "./commun3d.js?v=8d1b6c17fe";


const NUIT = metal("#141d2c", { roughness: .3 }), BLEU = metal("#22324d", { roughness: .28 });
const forme = (pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
/** Un volume couché : contour au sol [x, z], de y0 à y1. */
function volume(pts, y0, y1, m, biseau = 14) {
  const n = piece(new THREE.ExtrudeGeometry(forme(pts), { depth: y1 - y0 - biseau * 2, bevelEnabled: true, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 1 }), m);
  n.rotation.x = -Math.PI / 2; n.position.y = y0 + biseau;
  return n;
}
/** Un trait de lumière le long d'un contour. */
function arete(pts, y, m, ferme = true) {
  const g = new THREE.Group(), l = ferme ? [...pts, pts[0]] : pts;
  for (let i = 1; i < l.length; i += 1) {
    const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = piece(new THREE.BoxGeometry(d, 5, 5), m, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, { ombre: false });
    n.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(n);
  }
  return g;
}

export function construireCoque() {
  const p = neuve(), g = p.racine, bleu = neon("#1fb6ff", 1.7);
  const pont = [[2050, -300], [1180, 300], [-1420, 300], [-1580, 130], [-1580, -730], [-1420, -900], [1180, -900]];
  g.add(volume(pont, -130, -6, NUIT), volume(pont.map(([x, z]) => [x * .8, -300 + (z + 300) * .72]), -250, -120, BLEU), arete(pont, -62, bleu));

  // Le ventre du jardin, qui dépasse sur le flanc.
  g.add(volume([[-872, 250], [-8, 250], [-8, 632], [-872, 632]], -90, -5, NUIT, 10), volume([[-800, 250], [-80, 250], [-150, 560], [-730, 560]], -170, -86, BLEU, 10));

  // Et celui de la soute, à côté.
  g.add(volume([[8, 250], [872, 250], [872, 632], [8, 632]], -90, -5, NUIT, 10), volume([[80, 250], [800, 250], [740, 570], [140, 570]], -170, -86, BLEU, 10));

  // Sa chambre, fermée : du bois et une fenêtre allumée. La passerelle est au nez (passerelle.js).
  const ch = [[-1510, -380], [-990, -380], [-990, 160], [-1510, 160]];
  g.add(volume(ch, -6, 230, boisDe("#6d4520"), 10), volume(ch.map(([x, z]) => [-1250 + (x + 1250) * .86, -110 + (z + 110) * .86]), 226, 262, SOMBRE, 8));
  const chaud = neon("#ffc26b", 1.5);
  for (const x of [-1400, -1250, -1100]) { const f = piece(new THREE.CircleGeometry(38, 32), chaud, x, 120, 171.5, { ombre: false }), c = piece(new THREE.TorusGeometry(41, 6, 10, 36), CLAIR, x, 120, 172); g.add(f, c); }
  const nez = [[2010, -200], [1675, 120], [1675, -240], [1480, -470], [1700, -500]], ventre = [[930, 184], [1650, 184], [1840, 0], [1840, -420], [1600, -520], [930, -520]];
  g.add(volume(ventre, -92, -5, NUIT, 10), volume(ventre.map(([x, z]) => [1330 + (x - 1330) * .8, -170 + (z + 170) * .76]), -180, -88, BLEU, 10), volume(nez, -6, 58, BLEU, 12), arete(nez, 60, bleu));

  // Deux dérives, comme sur l'image, et deux moteurs.
  const flammes = [], degrade = texture(toile(4, 128, (c) => { const d = c.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, "#000"); d.addColorStop(.6, "#16586a"); d.addColorStop(1, "#c8fbff"); c.fillStyle = d; c.fillRect(0, 0, 4, 128); }));
  for (const [x, z, incline] of [[-900, -872, -.22], [560, -872, -.22]]) {
    const s = new THREE.Shape([[-150, 0], [130, 0], [-120, 520], [-190, 560]].map(([a, b]) => new THREE.Vector2(a, b)));
    const d = piece(new THREE.ExtrudeGeometry(s, { depth: 20, bevelEnabled: true, bevelSize: 6, bevelThickness: 6, bevelSegments: 1 }), BLEU, x, -10, z);
    d.rotation.x = incline; g.add(d);
    const fil = piece(new THREE.BoxGeometry(6, 570, 6), bleu, x + 5, 250, z + 32, { ombre: false }); fil.rotation.set(incline, 0, .4488); g.add(fil);
  }
  for (const [x, y, z, r] of [[-1250, -90, -1010, 105], [-1250, -190, 330, 105]]) {
    const m = new THREE.Group();
    const corps = piece(new THREE.CylinderGeometry(r, r * .78, 620, 36), BLEU); corps.rotation.z = Math.PI / 2;
    const bouche = piece(new THREE.TorusGeometry(r * .82, 12, 12, 40), CLAIR, -312, 0, 0); bouche.rotation.y = Math.PI / 2;
    const fond = piece(new THREE.CircleGeometry(r * .78, 36), neonDe(p, "propulsion", "#35f0ff", 3), -313, 0, 0, { ombre: false }); fond.rotation.y = -Math.PI / 2;
    const flamme = new THREE.Mesh(new THREE.ConeGeometry(r * .72, 760, 32, 1, true), new THREE.MeshBasicMaterial({ map: degrade, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    flamme.rotation.z = Math.PI / 2; flamme.position.x = -690;
    m.add(corps, bouche, fond, flamme, pave(-120, 120, -20, 60, z < 0 ? 20 : -90, z < 0 ? 130 : -20, NUIT, 6));
    m.position.set(x, y, z); g.add(m); flammes.push(flamme); p.mobiles.push(flamme);
  }
  lampe(p, "propulsion", "#35e8ff", 700, -1750, 0, -350, 1500);

  // Le vide qui défile quand les moteurs poussent.
  const N = 170, traits = new Float32Array(N * 6), graines = Array.from({ length: N }, (_, i) => [(i * 617.3) % 9000, Math.sin(i * 12.9) * 1900, -4200 + (i * 331.7) % 6400, .6 + (i % 7) / 6]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(traits, 3));
  const sillage = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: "#bfe6ff", transparent: true, opacity: 0, depthWrite: false }));
  sillage.frustumCulled = false; g.add(sillage); p.mobiles.push(sillage);
  let chemin = 0;
  p.animer = (t, { poussee = 0, elan = 0, dt = 0, calme = false }) => {
    flammes.forEach((f, i) => { f.visible = poussee > .02; f.scale.set(1, poussee * (calme ? 1 : 1 + .07 * Math.sin(t * 23 + i)), 1); f.position.x = -310 - 380 * f.scale.y; });
    sillage.visible = poussee > .02 && !calme;
    if (!sillage.visible) return;
    chemin += dt * 2600 * poussee * (1 + 2.4 * elan);
    graines.forEach(([x, y, z, v], i) => {
      const a = 5000 - (x + chemin * v) % 9000, haut = Math.abs(y) < 500 && z > -1500 && z < 900 ? y - 1300 : y; // jamais à travers les pièces
      traits.set([a, haut, z, a + (130 + 520 * elan) * v * poussee, haut, z], i * 6);
    });
    geo.attributes.position.needsUpdate = true; sillage.material.opacity = .5 * poussee;
  };
  return p;
}
