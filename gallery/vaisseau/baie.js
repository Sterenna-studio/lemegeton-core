// La baie des corps : un socle par corps, son dossier de bois, sa jauge de charge et ses câbles.
import * as THREE from "three";
import { boisDe } from "../salle3d/textures.js?v=842f951d7b";
import { CLAIR, CUIVRE, SOMBRE, cylindre, ecran, lampe, metal, neon, neonDe, neuve, pave, piece, plaque, poserMur, sol, tuyau } from "./commun3d.js?v=8d1b6c17fe";
import { BAIE, PUPITRE, SOCLES } from "./plan.js?v=1c5e42e11c";
import { CHEMIN_HAUT, corpsDe } from "./regles.js?v=9618c3db29";

export function construireBaie() {
  const p = neuve(), g = p.racine, cyan = neonDe(p, "baie", "#35d6ff"), bois = boisDe("#8a5a2c"), fonce = boisDe("#5d3b1b");
  g.add(sol(BAIE, "#4d5a68"));
  poserMur(p, BAIE, "fond", cyan); poserMur(p, BAIE, "gauche", cyan);
  const jauges = {};
  p.anneaux = {};
  for (const [id, { x, z }] of Object.entries(SOCLES)) {
    const anneau = neonDe(p, "baie", "#35d6ff", 1.6), s = new THREE.Group();
    s.add(cylindre(66, 60, 9, SOMBRE, 0, 0, 0, 40));
    const r = piece(new THREE.TorusGeometry(56, 3, 10, 48), anneau, 0, 9, 0, { ombre: false }); r.rotation.x = Math.PI / 2;
    s.add(r);
    // Le dossier : deux montants, un panneau de bois, la plaque et la jauge.
    s.add(pave(-68, 68, 0, 236, -118, -104, bois, 5), pave(-76, -66, 0, 246, -122, -98, CUIVRE, 4), pave(66, 76, 0, 246, -122, -98, CUIVRE, 4), pave(-76, 76, 238, 250, -122, -98, fonce, 4));
    const e = plaque(corpsDe(id).ref, 96, 22); e.position.set(0, 218, -103); s.add(e);
    s.add(pave(52, 60, 30, 190, -106, -101, SOMBRE, 0));
    const jauge = piece(new THREE.BoxGeometry(5, 156, 4), neon("#69d400", 1.6), 56, 110, -100, { ombre: false });
    s.add(jauge); p.mobiles.push(jauge); jauges[id] = jauge;
    s.position.set(x, 0, z); g.add(s);
    g.add(tuyau([[x - 40, 250, z - 112], [x - 40, CHEMIN_HAUT + 16, z - 112]], 5, SOMBRE), tuyau([[x + 40, 250, z - 112], [x + 40, CHEMIN_HAUT + 16, z - 112]], 5, CUIVRE));
    p.anneaux[id] = { x, z, matiere: anneau };
  }
  g.add(tuyau([[BAIE.x0, CHEMIN_HAUT + 16, -722], [BAIE.x1, CHEMIN_HAUT + 16, -722]], 5, SOMBRE));

  // Le pupitre d'envoi : un dôme de lumière, où passe tout ce qu'il est quand il voyage.
  const pu = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(20, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#9fe8ff", transparent: true, opacity: .3, roughness: .05, depthWrite: false }));
  pu.add(pave(-34, 26, 0, 84, -62, 62, metal("#46535f"), 6), pave(-38, 34, 84, 92, -68, 68, fonce, 4));
  const lueurDome = neonDe(p, "baie", "#ff3dff", 2.2), coeur = piece(new THREE.IcosahedronGeometry(9, 1), lueurDome, 0, 106, 0, { ombre: false });
  dome.position.y = 92; pu.add(dome, coeur); p.mobiles.push(coeur);
  for (let i = 0; i < 6; i += 1) pu.add(pave(14, 22, 92, 95, -52 + i * 9, -46 + i * 9, neonDe(p, "baie", ["#69d400", "#ffd400", "#35d6ff"][i % 3], 1.3), 1));
  pu.position.set(PUPITRE.x, 0, PUPITRE.z); g.add(pu);
  for (const x of [-846, -834]) g.add(tuyau([[x, 0, PUPITRE.z - 30], [x, CHEMIN_HAUT + 16, PUPITRE.z - 30]], 5, x < -840 ? CLAIR : CUIVRE));

  ecran(p, 150, 112, -487, 322, BAIE.z0 + 60);
  lampe(p, "baie", "#d8ecff", 640, -660, 350, -430); lampe(p, "baie", "#ffe2bd", 560, -290, 350, -400);
  p.animer = (t, { charges = {}, voyage = false }) => {
    coeur.rotation.set(t * .7, t * (voyage ? 9 : 1.1), 0); coeur.position.y = 106 + Math.sin(t * 2) * 2;
    for (const [id, j] of Object.entries(jauges)) {
      const c = Math.max(.02, (charges[id] ?? 0) / 100);
      j.scale.y = c; j.position.y = 32 + 78 * c; j.material.emissive.set(c > .5 ? "#69d400" : c > .15 ? "#ff8a00" : "#e53935");
    }
  };
  return p;
}
