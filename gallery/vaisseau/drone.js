// LMG-D01, le drone : le plus petit corps de Lemegéton. Une boîte de bois, son écran, quatre hélices
// carénées et deux petits phares. Dessiné par le code ; il se commande comme les autres corps.
import * as THREE from "three";
import { boisDe, texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { CLAIR, CUIVRE, SOMBRE, neon, pave, piece, plaque } from "./commun3d.js?v=3484eebc1c";

const RAD = Math.PI / 180, vers = (a, b, k) => a + (b - a) * k;
export const ALTITUDE = 175; // mm du robot, moteurs en marche

export function construireDrone(visage) {
  const groupe = new THREE.Group(), tete = new THREE.Group(), bois = boisDe("#b0743b");
  tete.add(pave(-58, 58, -42, 42, -34, 34, bois, 9), pave(-46, 46, -34, 34, 32, 40, SOMBRE, 5));
  const geo = new THREE.PlaneGeometry(76, 57), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - uv.getY(i));
  const vitre = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#05090a", emissive: "#ffffff", emissiveMap: visage.texture, emissiveIntensity: 1.25, roughness: .12 }));
  vitre.position.z = 40.6; tete.add(vitre);
  const helices = [], flou = new THREE.MeshBasicMaterial({ color: "#cfe9ff", transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
  for (const x of [-88, 88]) for (const z of [-46, 46]) {
    const o = new THREE.Group(), anneau = piece(new THREE.TorusGeometry(33, 4.5, 10, 32), CLAIR), h = new THREE.Group();
    anneau.rotation.x = Math.PI / 2;
    h.add(pave(-30, 30, -1, 1, -4, 4, SOMBRE, 0), pave(-4, 4, -1, 1, -30, 30, SOMBRE, 0));
    const disque = new THREE.Mesh(new THREE.CircleGeometry(30, 28), flou); disque.rotation.x = -Math.PI / 2; disque.position.y = 1.5;
    o.add(anneau, h, disque, piece(new THREE.CylinderGeometry(6, 6, 14, 14), CUIVRE)); o.position.set(x, 18, z);
    tete.add(o, pave(Math.min(x, x > 0 ? 50 : -50) - 3, Math.max(x, x > 0 ? 50 : -50) + 3, 12, 20, z * .6 - 4, z * .6 + 4, SOMBRE, 2));
    helices.push({ h, disque });
  }
  const rouge = piece(new THREE.CylinderGeometry(7, 7, 6, 18), new THREE.MeshStandardMaterial({ color: "#e53935", roughness: .4 }), 61, 14, 0); rouge.rotation.z = Math.PI / 2;
  const boule = piece(new THREE.SphereGeometry(8, 18, 12), neon("#ffffff", 1.4), 26, 72, -8, { ombre: false });
  tete.add(rouge, piece(new THREE.CylinderGeometry(2, 2.6, 26, 10), CLAIR, 26, 54, -8), boule);
  const ref = plaque("LMG-D01", 60, 15); ref.rotation.y = Math.PI; ref.position.set(0, 12, -34.6); tete.add(ref);
  const phares = [-34, 34].map((x) => { const f = piece(new THREE.CylinderGeometry(7, 5, 10, 18), neon("#fff3d0", 2.4), x, -45, 26, { ombre: false }); f.rotation.x = Math.PI / 2; tete.add(f); return f.material; });
  for (const x of [-38, 38]) tete.add(pave(x - 4, x + 4, -60, -40, -26, 14, SOMBRE, 3)); // patins, pour se poser
  groupe.add(tete);
  // Son ombre portée douce : on voit où il vole.
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .4, map: texture(toile(64, 64, (c) => { const d = c.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, "rgba(0,0,0,.9)"); d.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = d; c.fillRect(0, 0, 64, 64); })) }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 2; groupe.add(ombre);
  const lampe = new THREE.SpotLight("#e8f6ff", 0, 900, .8, .7, 1.2); lampe.position.set(0, -30, 40); lampe.target.position.set(0, -170, 300); tete.add(lampe, lampe.target);
  const vu = { haut: 0, lacet: 0, tangage: 0, penche: 0 };
  return {
    groupe, os: { tete }, lampe, roule: true, vole: true,
    /** eveil : 0 posé, 1 en vol ; monte : mm ajoutés à son altitude. */
    poser(dt, { eveil = 1, lacet = 0, tangage = 0, allant = 0, monte = 0, t = 0, calme = false }) {
      const k = 1 - Math.exp(-dt * 4);
      vu.haut = vers(vu.haut, eveil, k); vu.lacet = vers(vu.lacet, lacet * .5, k * 2 > 1 ? 1 : k * 2); vu.tangage = vers(vu.tangage, tangage * .5, k); vu.penche = vers(vu.penche, allant, k);
      const bat = calme ? 0 : Math.sin(t * 2.6) * 6 * vu.haut;
      tete.position.y = 60 + ALTITUDE * vu.haut + bat + monte;
      tete.rotation.set((vu.penche * 13 - vu.tangage) * RAD, vu.lacet * RAD, (calme ? 0 : Math.sin(t * 1.7) * 2) * vu.haut * RAD, "YXZ");
      for (const [i, { h, disque }] of helices.entries()) { h.rotation.y += dt * 34 * vu.haut * (i % 2 ? 1 : -1); disque.visible = vu.haut > .2; }
      for (const m of phares) m.emissiveIntensity = 2.4 * vu.haut;
      boule.material.emissiveIntensity = .1 + 1.3 * vu.haut;
      ombre.material.opacity = .42 - .2 * vu.haut;
    },
  };
}
