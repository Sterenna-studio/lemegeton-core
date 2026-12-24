// L'autre corps de Lemegéton pour la salle en 3D : le vrai robot (modeles/lemegeton-reel.glb).
// Il se commande comme le personnage de robot3d.js : même visage,
// même poser(). Le personnage reste chargé : ses têtes garnissent la garde-robe.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { antenne3d } from "./antenne3d.js?v=b2efd0dce9";
import { clavier3d } from "./clavier3d.js?v=3c0bd3b624";
import { chargerRobot, lueurTorse } from "./robot3d.js?v=2aef5ed2c8";
import { membres } from "./butees.js?v=72fed09e33";

const RAD = Math.PI / 180;
const vers = (a, b, k) => a + (b - a) * k;

/** cle : dans l'adresse de la page (?robot=…) ; fichier : à côté du GLB de LMG-A02, chargé avec la salle. */
export const MODELES = [
  { cle: "a02", label: "LMG-A02, l’animé", texte: "LMG-A02 : de vraies mains, des roulettes, des patins, des réacteurs, et des têtes qu’il change lui-même." },
  { cle: "personnage", label: "LMG-A01, le premier animé", anime: true, fichier: "lemegeton-rig.glb", texte: "LMG-A01, le personnage animé : il marche, s’accroupit et fait tous ses gestes." },
  { cle: "vrai", label: "LMG-R01, le vrai robot", fichier: "lemegeton-reel.glb", texte: "LMG-R01, le vrai robot : il roule, sans marcher ni sauter, et ses bras gardent leurs limites." },
];

function lampeDe(groupe) {
  const l = new THREE.SpotLight("#00e5ff", 0, 900, 1.15, .8, 1.25);
  l.position.set(-12, 290, 78); l.target.position.set(-12, 150, 400);
  groupe.add(l, l.target);
  return l;
}
const ombres = (o) => o.traverse((n) => { if (n.isMesh) n.castShadow = n.receiveShadow = true; });

function vraiRobot(modele, perso) {
  const groupe = new THREE.Group(), os = {};
  modele.scale.setScalar(1000); groupe.add(modele); ombres(modele);
  modele.traverse((n) => {
    if (/^(torse|cou|tete|(epaule|bras|avantbras)_[gd])$/.test(n.name)) os[n.name] = n;
    if (n.isMesh && n.material.name === "c00e5ff") n.visible = false; // ses yeux dessinés : remplacés par le visage qui bouge
  });
  // Le visage, dans l'ouverture du cadre (150 × 114 mm, centrée 12 mm à droite de l'axe).
  const plan = new THREE.PlaneGeometry(.15, .114), uv = plan.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - uv.getY(i)); // la texture du visage descend, comme dans le GLB
  const vitre = new THREE.Mesh(plan, new THREE.MeshStandardMaterial({ color: "#05090a", emissive: "#ffffff", emissiveMap: perso.visage.texture, emissiveIntensity: 1.25, roughness: .12 }));
  vitre.position.set(-.012, .058, .0733); os.tete.add(vitre);
  const tourner = (o, axe, d) => o.quaternion.setFromAxisAngle(axe, d * RAD);
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const cotes = [["d", -1], ["g", 1]].map(([s, k]) => ({ s, k, coude: new THREE.Vector3(Math.cos(6 * RAD), k * Math.sin(6 * RAD), 0) }));
  const vu = { lacet: 0, tangage: 0, bras: [{ leve: 0, ecart: 6, coude: 0 }, { leve: 0, ecart: 6, coude: 0 }] };
  return {
    groupe, os, lampe: lampeDe(groupe), clavier: clavier3d(modele), antenne: antenne3d(modele, os.tete), lueur: lueurTorse(groupe), roule: true,
    poser(dt, { lacet = 0, tangage = 0, bras = [{}, {}], vif = 0 }) {
      const k = 1 - Math.exp(-dt * (vif ? 24 : 9)), but = membres({ lacet, tangage, bras });
      vu.lacet = vers(vu.lacet, but.lacet, k); vu.tangage = vers(vu.tangage, but.tangage, k);
      tourner(os.cou, Y, vu.lacet); tourner(os.tete, X, -vu.tangage);
      cotes.forEach((c, i) => {
        const b = vu.bras[i]; for (const q of ["leve", "ecart", "coude"]) b[q] = vers(b[q], but.bras[i][q], k);
        tourner(os[`epaule_${c.s}`], X, -b.leve); tourner(os[`bras_${c.s}`], Z, c.k * (b.ecart - 6)); tourner(os[`avantbras_${c.s}`], c.coude, -b.coude);
      });
    },
  };
}

/** perso : LMG-A02, dont le visage sert à tous ; svg : la source des visages. */
export async function chargerModele({ fichier, anime }, base, perso, svg) {
  const url = new URL(fichier, new URL(base, document.baseURI)).href;
  if (anime) return chargerRobot(url, svg, perso.visage);
  const { scene } = await new GLTFLoader().loadAsync(url);
  return vraiRobot(scene, perso);
}
