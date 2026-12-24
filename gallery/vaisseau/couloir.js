// Le couloir du Gwen Ha Star : il relie les pièces. Au milieu, la colonne et son grand écran, où le
// vaisseau montre son visage ; à gauche la porte de sa chambre, à droite la passerelle.
import * as THREE from "three";
import { CLAIR, COQUE, CUIVRE, SOMBRE, cloison, ecran, lampe, neonDe, neuve, pave, piece, plaque, porte, poserMur, sol, tuyau } from "./commun3d.js?v=3484eebc1c";
import { BAIE, COULOIR, FUITE, HAUT, JARDIN, MACHINES } from "./plan.js?v=f62675aade";
import { CHEMIN_HAUT } from "./regles.js?v=90d91c61fd";

export function construireCouloir() {
  const p = neuve(), g = p.racine, cyan = neonDe(p, "couloir", "#35d6ff"), { x0, x1, z0, z1 } = COULOIR;
  g.add(sol(COULOIR, "#56616b"));
  // Les bouts du couloir, et leurs portes.
  const gauche = poserMur(p, COULOIR, "gauche", cyan);
  // À droite, le mur s'ouvre sur la passerelle.
  const droite = new THREE.Group();
  droite.add(pave(-160, -114, 0, HAUT, -14, 0, COQUE, 0), pave(114, 160, 0, HAUT, -14, 0, COQUE, 0), pave(-114, 114, 316, HAUT, -14, 0, COQUE, 0), pave(-160, 160, HAUT - 12, HAUT, -14, 14, CLAIR, 2));
  droite.position.set(x1, 0, 0); droite.rotation.y = -Math.PI / 2; g.add(droite); p.mobiles.push(droite); p.murs.push({ groupe: droite, x: x1, z: 0, nx: -1, nz: 0 });
  porte(p, { x: x0 + 14, z: 0, tourne: Math.PI / 2, lumiere: neonDe(p, "couloir", "#ffd400"), scellee: true, couleur: "#d9a821", piece: "chambre" });
  porte(p, { x: x1, z: 0, tourne: -Math.PI / 2, lumiere: cyan, piece: "passerelle" });
  for (const [m, mot] of [[gauche, "CHAMBRE"], [droite, "PASSERELLE"]]) { const e = plaque(mot, 130, 26); e.position.set(0, 338, 22); m.add(e); }
  cloison(p, BAIE, -480, cyan, "baie"); cloison(p, MACHINES, 480, neonDe(p, "couloir", "#ffb14a"), "machines");
  for (const [mot, x] of [["BAIE DES CORPS", -480], ["MACHINES", 480]]) { const e = plaque(mot, 170, 28, { lumineuse: true, encre: "#9fe8ff" }); e.position.set(x, 334, z0 + 16); g.add(e); }
  // Bouts de mur entre les pièces et le fond du couloir.
  for (const [a, b] of [[x0, BAIE.x0], [MACHINES.x1, x1]]) g.add(pave(a, b, 0, HAUT, z0 - 14, z0, COQUE, 2));

  // La colonne : tout le câblage du bord y passe.
  g.add(pave(BAIE.x1 + 14, MACHINES.x0 - 14, 0, HAUT, BAIE.z0, z0, COQUE, 4), pave(-80, 80, HAUT, HAUT + 10, BAIE.z0 + 20, z0 - 20, SOMBRE, 3));
  for (const x of [-84, 84]) g.add(pave(x - 4, x + 4, 20, HAUT - 14, z0, z0 + 5, cyan, 0));
  ecran(p, 140, 105, 0, 250, z0 + 5);
  const nom = plaque("GWEN HA STAR", 150, 24, { lumineuse: true, encre: "#ffffff" }); nom.position.set(0, 336, z0 + 2); g.add(nom);
  // Le tuyau par où l'énergie s'échappe quelquefois.
  g.add(tuyau([[-74, 120, z0 + 14], [-74, FUITE.y, z0 + 14], [74, FUITE.y, z0 + 14], [74, 120, z0 + 14]], 7, CUIVRE));
  // Les câbles, au-dessus des portes : la lumière y file quand il change de corps.
  for (const [y, m] of [[0, CUIVRE], [7, SOMBRE]]) g.add(tuyau([[BAIE.x0, CHEMIN_HAUT + 20 + y, z0], [MACHINES.x1, CHEMIN_HAUT + 20 + y, z0]], 2, m));
  for (const x of [-480, 480]) g.add(tuyau([[x, CHEMIN_HAUT + 20, BAIE.z0], [x, CHEMIN_HAUT + 20, z0]], 2, CUIVRE));

  // Bord avant : la porte du jardin, et la trappe de la pièce à venir.
  for (const [a, b] of [[x0, JARDIN.x0], [JARDIN.x1, x1]]) g.add(pave(a, b, 0, 16, z1, z1 + 14, CLAIR, 3), pave(a + 6, b - 6, 16, 19, z1 + 4, z1 + 8, cyan, 0));
  cloison(p, { x0: JARDIN.x0, x1: JARDIN.x1, z1 }, -440, neonDe(p, "couloir", "#8dff7a"), "jardin");
  const jardin = plaque("JARDIN", 150, 28, { lumineuse: true, encre: "#c8ffb8" }); jardin.position.set(-440, 334, z1 + 16); g.add(jardin);
  for (const [mot, x] of [["SOUTE", 440]]) {
    const t = new THREE.Group(), e = plaque(`${mot} · BIENTÔT`, 170, 24, { fond: "#1a2026", encre: "#c7d0d6" });
    e.rotation.x = -Math.PI / 2; e.position.set(0, 1.6, 44);
    const cadre = piece(new THREE.RingGeometry(92, 98, 4, 1, Math.PI / 4), neonDe(p, "couloir", "#ffb14a", .9), 0, 1.2, 96, { ombre: false }); cadre.rotation.x = -Math.PI / 2; cadre.scale.set(1, .62, 1);
    t.add(e, cadre); t.position.set(x, 0, 0); g.add(t);
  }
  for (const x of [-660, 0, 660]) lampe(p, "couloir", "#dff3ff", 520, x, 340, 60, 640);

  // La fuite : une vapeur que seuls les capteurs de LMG-R01 font apparaître.
  const vapeur = new THREE.Group();
  for (let i = 0; i < 9; i += 1) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), new THREE.MeshBasicMaterial({ color: "#7dffb0", transparent: true, opacity: 0, depthWrite: false }));
    vapeur.add(n);
  }
  vapeur.position.set(FUITE.x, FUITE.y, z0 + 22); vapeur.visible = false;
  g.add(vapeur); p.mobiles.push(vapeur, ...vapeur.children);
  p.fuite = vapeur;
  p.animer = (t, { vue = 0 }) => {
    vapeur.visible = vue > .01;
    if (vapeur.visible) vapeur.children.forEach((n, i) => { const k = (t * .7 + i / 9) % 1; n.position.set(Math.sin(i * 2.4) * 16 * k, 70 * k, 46 * k); n.scale.setScalar(.6 + 1.8 * k); n.material.opacity = vue * .5 * (1 - k); });
  };
  return p;
}
