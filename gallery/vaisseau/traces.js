// Les traces de l'équipage, posées dans les pièces : une tasse, une caisse à outils, une liane…
// Chaque objet est un groupe à part, pour qu'on puisse cliquer dessus ; un point de lumière signale
// ceux qu'on n'a pas encore regardés.
import * as THREE from "three";
import { boisDe, texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { CLAIR, CUIVRE, SOMBRE, cylindre, metal, neon, pave, piece, tuyau, uni } from "./commun3d.js?v=1349466fda";
import { TRACES } from "./chroniques.js?v=e739581cae";
import { triskel } from "./dehors.js?v=6c5aacbccc";

const boule = (r, m, x, y, z) => piece(new THREE.SphereGeometry(r, 22, 16), m, x, y, z);
const FAIRE = {
  the(g) { // un guéridon, une tasse fumante, le casque de pilotage
    const faience = uni("#f1ead8", { roughness: .3 }), bois = boisDe("#7b4d25");
    g.add(cylindre(22, 20, 4, SOMBRE, 0, 0, 0), cylindre(4, 4, 74, CUIVRE, 0, 0, 0), cylindre(30, 30, 5, bois, 0, 74, 0));
    g.add(cylindre(7, 10, 15, faience, -9, 79, 8), cylindre(9, 9, 1, uni("#7a4a1c"), -9, 92.5, 8));
    const anse = piece(new THREE.TorusGeometry(5, 1.4, 8, 18), faience, -20, 87, 8); g.add(anse);
    const arceau = piece(new THREE.TorusGeometry(12, 2, 8, 24, Math.PI), CLAIR, 12, 86, -6); g.add(arceau, boule(5, neon("#ff3dff", 1.4), 0, 85, -6), boule(5, neon("#ff3dff", 1.4), 24, 85, -6));
    const f = new THREE.SpriteMaterial({ map: texture(toile(64, 64, (c) => { const d = c.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "rgba(255,255,255,.5)"); d.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = d; c.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false });
    const v = [0, 1, 2].map(() => { const s = new THREE.Sprite(f.clone()); g.add(s); return s; });
    return (t) => v.forEach((s, i) => { const k = (t * .28 + i / 3) % 1; s.position.set(-9 + Math.sin(t + i * 2) * 2, 96 + k * 34, 8); s.scale.setScalar(8 + k * 15); s.material.opacity = .55 * Math.sin(k * Math.PI); });
  },
  outils(g) {
    const rouge = metal("#a8322a");
    g.add(pave(-19, 19, 0, 26, -34, 34, rouge, 4), pave(-20, 20, 26, 31, -35, 35, metal("#7d231d"), 2), pave(-3, 3, 31, 36, -14, -10, CLAIR, 1), pave(-3, 3, 31, 36, 10, 14, CLAIR, 1), pave(-3, 3, 36, 40, -14, 14, CLAIR, 1));
    const cle = new THREE.Group(); cle.add(pave(-2.5, 2.5, 0, 46, -1.5, 1.5, CLAIR, 1)); const t = piece(new THREE.TorusGeometry(6, 2.4, 8, 20, 4.9), CLAIR, 0, 50, 0); t.rotation.z = 2.2; cle.add(t);
    cle.position.set(-24, 2, 6); cle.rotation.set(.1, .4, -.35); g.add(cle);
  },
  semences(g) {
    const vert = uni("#3f8f4c"), clair = uni("#7ccf5a"), pts = [[0, 26, 0]];
    g.add(cylindre(16, 22, 28, boisDe("#6d4520"), 0, 0, 0), cylindre(20, 20, 2, uni("#2b1c10"), 0, 27, 0));
    for (let i = 1; i < 9; i += 1) pts.push([10 + Math.min(i, 3) * 3, 26 + i * 27, Math.sin(i * 1.1) * 20]);
    g.add(tuyau(pts, 2.6, vert));
    const feuilles = pts.slice(1).flatMap(([x, y, z], i) => [-1, 1].map((s) => { const f = piece(new THREE.SphereGeometry(9, 12, 8), i % 2 ? vert : clair, x - 5, y + s * 5, z + s * 12); f.scale.set(.25, .75, 1.25); f.rotation.x = s * .6; g.add(f); return f; }));
    const graines = [2, 5, 8].map((i) => { const b = boule(4.5, neon("#b6ff6a", 1.8), pts[i][0] - 9, pts[i][1] - 9, pts[i][2]); g.add(b); return b; });
    return (t) => { feuilles.forEach((f, i) => { f.rotation.z = .16 * Math.sin(t * .9 + i); }); graines.forEach((b, i) => { b.material.emissiveIntensity = 1.5 + .7 * Math.sin(t * 1.3 + i * 2); }); };
  },
  trousse(g) {
    const cuir = uni("#4a2f22", { roughness: .5 });
    g.add(pave(-15, 15, 0, 34, -30, 30, cuir, 7), pave(-16, 16, 24, 28, -31, 31, CUIVRE, 1));
    const p = piece(new THREE.TorusGeometry(10, 2, 8, 20, Math.PI), cuir, 0, 33, 0); p.rotation.y = Math.PI / 2; g.add(p);
    const r = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: texture(toile(128, 128, (c) => triskel(c, 64, 64, 50, "#35f0ff", 9))), emissiveIntensity: 1.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    r.position.set(-15.6, 13, 0); r.rotation.y = -Math.PI / 2; g.add(r);
    return (t) => { r.material.emissiveIntensity = 1.3 + .6 * Math.sin(t * 1.7); };
  },
  pouls(g) {
    const im = toile(256, 128, () => {}), tx = texture(im), c = im.getContext("2d"); let x = 0;
    const v = new THREE.Mesh(new THREE.PlaneGeometry(74, 37), new THREE.MeshStandardMaterial({ color: "#020605", emissive: "#fff", emissiveMap: tx, emissiveIntensity: 1.3 }));
    g.add(pave(0, 8, -25, 25, -42, 42, SOMBRE, 3)); v.rotation.y = Math.PI / 2; v.position.x = 8.6; g.add(v);
    const battement = (p) => (p < .08 ? Math.sin(p / .08 * Math.PI) * 12 : p > .14 && p < .2 ? -Math.sin((p - .14) / .06 * Math.PI) * 44 : p > .2 && p < .26 ? Math.sin((p - .2) / .06 * Math.PI) * 26 : p > .4 && p < .52 ? -Math.sin((p - .4) / .12 * Math.PI) * 10 : 0);
    c.fillStyle = "#04100f"; c.fillRect(0, 0, 256, 128);
    return (t) => {
      const n = Math.floor(t * 70) % 256; if (n === x) return;
      c.fillStyle = "#04100f"; c.fillRect(n, 0, 14, 128); c.strokeStyle = "#ff5a7a"; c.lineWidth = 4; c.beginPath();
      if (n > x) { c.moveTo(x, 70 + battement(x / 128 % 1)); c.lineTo(n, 70 + battement(n / 128 % 1)); c.stroke(); }
      x = n; tx.needsUpdate = true;
    };
  },
  balle(g) {
    const b = boule(13, uni("#d6e84a", { roughness: .9 }), 0, 13, 0), l = piece(new THREE.TorusGeometry(12.6, .9, 8, 30), uni("#f7f7ea"), 0, 13, 0); l.rotation.set(.5, .6, 0);
    const bol = piece(new THREE.CylinderGeometry(17, 21, 11, 28, 1, true), new THREE.MeshStandardMaterial({ color: "#8a949c", metalness: .6, roughness: .4, side: THREE.DoubleSide }), 46, 5.5, 2);
    g.add(b, l, bol, cylindre(16, 16, 5, uni("#7a4a1c"), 46, 0, 2));
  },
  prisme(g) {
    const verre = new THREE.MeshStandardMaterial({ color: "#dff4ff", transparent: true, opacity: .55, roughness: .03, metalness: .3, emissive: "#6a4dff", emissiveIntensity: .5 });
    const p = piece(new THREE.OctahedronGeometry(22, 0), verre, 0, 0, 0); p.scale.set(.75, 1.5, .75); g.add(p);
    const rayons = ["#ff3d5a", "#ffb14a", "#f7ff5a", "#5aff8a", "#35d6ff", "#a06bff"].map((c, i) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 74), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); r.position.set(-10, -52, (i - 2.5) * 8); r.rotation.x = (i - 2.5) * -.13; g.add(r); return r; });
    return (t) => { p.rotation.y = t * .6; p.position.y = 4 * Math.sin(t * 1.1); rayons.forEach((r, i) => { r.material.opacity = .4 + .2 * Math.sin(t * 1.4 + i); }); };
  },
  biniou(g) { // une poche, trois tuyaux de bois, accrochée au mur
    const poche = piece(new THREE.SphereGeometry(20, 24, 16), uni("#274d8f", { roughness: .9 }), 0, 0, 10); poche.scale.set(1.25, .85, .6);
    const noir = boisDe("#2b1a10"), t = (x, y, l, a) => { const c = piece(new THREE.CylinderGeometry(2.4, 3, l, 14), noir, x, y, 12); c.rotation.z = a; const b = piece(new THREE.CylinderGeometry(4, 4, 5, 14), CUIVRE, x - Math.sin(a) * l / 2, y + Math.cos(a) * l / 2, 12); b.rotation.z = a; return [c, b]; };
    const s = new THREE.Group(); s.add(poche, ...t(20, 34, 62, -.35), ...t(-16, 24, 26, .4), ...t(-14, -30, 42, 2.8)); g.add(s, pave(-4, 4, 30, 38, 0, 16, CLAIR, 2));
    return (temps, neuf) => { s.rotation.z = neuf ? .05 * Math.sin(temps * 2.4) : 0; poche.scale.y = .85 + (neuf ? .06 * Math.sin(temps * 3.2) : 0); };
  },
  blip(g) {
    g.add(pave(-17, 17, 0, 42, 0, 4, boisDe("#6d4520"), 2), pave(-20, -16, 0, 46, 0, 7, CUIVRE, 1), pave(16, 20, 0, 46, 0, 7, CUIVRE, 1), pave(-20, 20, 42, 46, 0, 7, CUIVRE, 1), boule(1.8, CLAIR, 11, 20, 5));
    const l = piece(new THREE.CircleGeometry(5.5, 20), neon("#ffd27a", 1.8), 0, 31, 4.6, { ombre: false }); g.add(l);
    return (t) => { l.material.emissiveIntensity = Math.sin(t * .37) > .94 ? .15 : 1.8; }; // il regarde par le judas
  },
};

export function construireTraces(vues) {
  const racine = new THREE.Group(), parId = new Map();
  const halo = texture(toile(64, 64, (c) => { const d = c.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "#fff"); d.addColorStop(.2, "rgba(255,220,120,.9)"); d.addColorStop(1, "rgba(255,190,60,0)"); c.fillStyle = d; c.fillRect(0, 0, 64, 64); }));
  for (const tr of TRACES) {
    const g = new THREE.Group(), animer = FAIRE[tr.id](g) ?? (() => {}); g.position.set(...tr.o);
    const signe = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    signe.position.set(0, tr.o[1] ? 62 : { the: 124, semences: 150, blip: 66 }[tr.id] ?? 72, tr.id === "blip" || tr.id === "biniou" ? 24 : 0); g.add(signe); racine.add(g);
    // Une zone de clic un peu plus large que l'objet, invisible.
    const b = new THREE.Box3().setFromObject(g), t = b.getSize(new THREE.Vector3()), z = new THREE.Mesh(new THREE.BoxGeometry(Math.max(56, t.x), Math.max(50, t.y), Math.max(56, t.z)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    b.getCenter(z.position).sub(g.position); g.add(z);
    parId.set(tr.id, { trace: tr, groupe: g, signe, animer });
  }
  return { racine, parId, animer(t, calme) { for (const [id, o] of parId) { const neuf = !vues.has(id); o.signe.visible = neuf; o.signe.scale.setScalar(calme ? 20 : 19 + 5 * Math.sin(t * 2.4 + o.trace.x)); if (!calme || t < 1) o.animer(t, neuf); } } };
}
