// Mini-Titan, le petit chien robot de Sniky. Il se promène dans le jardin, suit Lemegéton quand il
// vient, dort quand la lumière est coupée et rapporte la balle. Un compagnon, sans aucune arme.
import * as THREE from "three";
import { boisDe } from "../salle3d/textures.js?v=842f951d7b";
import { CLAIR, CUIVRE, SOMBRE, neon, pave, piece, uni } from "./commun3d.js?v=8d1b6c17fe";
import { fondre } from "../salle3d/fusion.js?v=0cdbc6fee4";
import { BORNES, JARDIN, MEUBLES, NICHE } from "./plan.js?v=1c5e42e11c";
import { elargir, trajet } from "../espace/trajet.js?v=6b85610f58";

const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const OBSTACLES = MEUBLES.filter((m) => m[3] > JARDIN.z0).map((m) => elargir(m, 30));
const dansObstacle = (x, z) => OBSTACLES.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
/** Un endroit du jardin où il peut aller. */
export function endroit(hasard = Math.random) {
  for (let i = 0; i < 60; i += 1) { const x = JARDIN.x0 + 40 + hasard() * (JARDIN.x1 - JARDIN.x0 - 80), z = JARDIN.z0 + 40 + hasard() * (JARDIN.z1 - JARDIN.z0 - 80); if (!dansObstacle(x, z)) return { x, z }; }
  return { x: -440, z: 330 };
}

export function construireTitan() {
  const racine = new THREE.Group(), chien = new THREE.Group(), bois = boisDe("#d09a58"), tete = new THREE.Group(), queue = new THREE.Group();
  chien.add(pave(-13, 13, 22, 44, -26, 24, bois, 6), pave(-14, 14, 26, 32, -20, 18, CUIVRE, 2), pave(-10, 10, 40, 46, -18, 12, SOMBRE, 2));
  const pattes = [[-10, 17], [10, 17], [-10, -19], [10, -19]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 25, z); p.add(pave(-3.5, 3.5, -23, 3, -3.5, 3.5, CLAIR, 1), pave(-5, 5, -25, -19, -4, 7, SOMBRE, 2)); chien.add(p); return p; });
  tete.position.set(0, 46, 24); tete.add(pave(-13, 13, -4, 20, -8, 14, bois, 5), pave(-10, 10, 2, 16, 13, 16, SOMBRE, 1), pave(-7, 7, -5, 3, 12, 25, bois, 3), piece(new THREE.SphereGeometry(2.8, 12, 10), uni("#111"), 0, 3, 25));
  const yeux = [-5, 5].map((x) => { const o = piece(new THREE.SphereGeometry(2.7, 14, 10), neon("#ffb14a", 2), x, 10, 16, { ombre: false }); tete.add(o); return o; });
  const oreilles = [-1, 1].map((s) => { const o = new THREE.Group(); o.position.set(s * 12, 18, 0); o.add(pave(-2.5, 2.5, -14, 2, -5, 5, SOMBRE, 2)); o.rotation.z = s * .35; tete.add(o); return o; });
    queue.position.set(0, 40, -25); const q = piece(new THREE.CylinderGeometry(1.3, 2, 20, 8), CLAIR, 0, 9, -3); q.rotation.x = -.3; queue.add(q, piece(new THREE.SphereGeometry(3.2, 12, 10), neon("#35d6ff", 1.8), 0, 19, -6, { ombre: false }));
  chien.add(tete, queue); racine.add(chien); racine.scale.setScalar(1.35);
  fondre(chien, [...pattes, ...oreilles, ...yeux, tete, queue]);
  // Une zone de clic plus généreuse que lui, invisible.
  racine.add(new THREE.Mesh(new THREE.BoxGeometry(52, 74, 84), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })).translateY(36));
  const balle = piece(new THREE.SphereGeometry(7, 18, 14), uni("#d6e84a", { roughness: .9 }), 0, 7, 0); balle.visible = false;

  const m = { x: NICHE.x - 90, z: NICHE.z - 95, cap: 0, v: 0, route: [], etat: "assis", reste: 2, phase: 0, joie: 0 };
  let vol = null;
  const vers = (but) => { m.route = trajet(m, but, OBSTACLES, BORNES); };
  /** La balle part de la main, en cloche. */
  function lancer(de, vers3) { vol = { de, a: vers3, t: 0 }; balle.visible = true; m.etat = "attend"; m.route = []; }
  function caresser() { m.joie = 2.6; if (m.etat === "dort") return false; if (m.etat === "flane" || m.etat === "suit") { m.etat = "assis"; m.reste = 3; m.route = []; } return true; }
  /** maitre : { x, z } du corps éveillé s'il est au jardin. Rend « rapportee » quand la balle revient. */
  function animer(t, dt, { maitre = null, lumiere = 1, calme = false }) {
    let fait = null; m.joie = Math.max(0, m.joie - dt); m.reste -= dt;
    if (vol) {
      vol.t += dt; const k = Math.min(1, vol.t / .95), { de, a } = vol;
      balle.position.set(de.x + (a.x - de.x) * k, Math.max(7, de.y + (7 - de.y) * k + 130 * 4 * k * (1 - k) * .55), de.z + (a.z - de.z) * k);
      if (k === 1) { vol = null; m.etat = "cherche"; vers(a); m.but = a; }
    }
    const jeu = m.etat === "attend" || m.etat === "cherche" || m.etat === "rapporte";
    if (!jeu && lumiere < .3 && m.etat !== "dort") { m.etat = "dort"; m.route = []; } else if (m.etat === "dort" && lumiere > .7) { m.etat = "assis"; m.reste = 2; }
    const pres = maitre ? Math.hypot(maitre.x - m.x, maitre.z - m.z) : Infinity;
    if (m.etat === "assis" && m.reste < 0) { if (maitre && pres > 210) { m.etat = "suit"; vers(maitre); } else { m.etat = "flane"; vers(endroit()); } }
    let max = { flane: 60, suit: 130, cherche: 250, rapporte: 190 }[m.etat] ?? 0;
    if (m.etat === "suit" && (!maitre || pres < 150)) { m.route = []; }
    if (m.etat === "rapporte" && maitre && pres < 125) m.route = [];
    const p = m.route[0];
    if (p && max) {
      const ex = p.x - m.x, ez = p.z - m.z, d = Math.hypot(ex, ez), a = angle(Math.atan2(ex, ez) - m.cap);
      m.cap += Math.max(-7 * dt, Math.min(7 * dt, a)); m.v += (max * Math.max(.15, 1 - Math.abs(a) / 1.6) - m.v) * (1 - Math.exp(-dt * 7));
      const pas = Math.min(d, m.v * dt); if (d > .01) { m.x += ex / d * pas; m.z += ez / d * pas; } if (d - pas < 3) m.route.shift();
    } else {
      m.v = 0;
      if (m.etat === "cherche") { m.etat = "rapporte"; vers(maitre ?? endroit()); } else if (m.etat === "rapporte") {
        balle.position.set(m.x + Math.sin(m.cap) * 52, 7, m.z + Math.cos(m.cap) * 52); m.etat = "assis"; m.reste = 5; m.joie = 2.6; fait = "rapportee";
      } else if (m.etat === "flane" || m.etat === "suit") { m.etat = "assis"; m.reste = 2.5 + (t * 3.7 % 4); }
      if (maitre && m.etat !== "dort" && pres < 400) m.cap += Math.max(-4 * dt, Math.min(4 * dt, angle(Math.atan2(maitre.x - m.x, maitre.z - m.z) - m.cap)));
    }
    if (m.etat === "rapporte" && balle.visible) balle.position.set(m.x + Math.sin(m.cap) * 66, 58, m.z + Math.cos(m.cap) * 66);
    // Sa pose.
    m.phase += m.v * dt / 12; const marche = Math.min(1, m.v / 50), dort = m.etat === "dort", assis = m.etat === "assis" || m.etat === "attend", s = 1 - Math.exp(-dt * 8), va = (o, k, c) => { o[k] += (c - o[k]) * s; };
    pattes.forEach((q2, i) => { const arr = i > 1; q2.rotation.x = Math.sin(m.phase + (i % 3 ? Math.PI : 0)) * .65 * marche + (dort ? (arr ? 1.3 : -1.3) : assis && arr ? -1.2 : 0) * (1 - marche); });
    va(chien.position, "y", dort ? -17 : (assis ? -4 : 0) + Math.abs(Math.sin(m.phase)) * 2.5 * marche); va(chien.rotation, "x", assis ? -.3 : 0);
    const bond = m.joie > 0 && !calme && !dort ? Math.abs(Math.sin(t * 9)) * 6 : 0; racine.position.set(m.x, bond, m.z); racine.rotation.y = m.cap;
    va(tete.rotation, "x", dort ? .5 : assis ? .12 : 0); tete.rotation.z = m.joie > 0 ? .18 * Math.sin(t * 5) : 0;
    queue.rotation.z = dort || calme ? 0 : Math.sin(t * (m.joie > 0 ? 17 : 6)) * (m.joie > 0 ? .7 : .28);
    oreilles.forEach((o, i) => { o.rotation.x = -.25 * marche; o.rotation.z = (i ? 1 : -1) * (.35 + .1 * marche * Math.sin(m.phase)); });
    const ferme = dort || t % 4.3 < .12; for (const o of yeux) { o.scale.y = ferme ? .15 : 1; o.material.emissiveIntensity = dort ? .25 : 2; }
    return fait;
  }
  return { racine, balle, m, lancer, caresser, animer, get libre() { return !vol && !["attend", "cherche", "rapporte"].includes(m.etat); } };
}
