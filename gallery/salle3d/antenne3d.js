// La boule de verre de l'antenne et sa lumière, pour les deux corps. Dans les GLB, la boule porte la
// matière « antenne_verre » et ce qui brille dedans « antenne_coeur ».
import * as THREE from "three";
import { couleur } from "./clavier3d.js?v=3c0bd3b624";
import { texture, toile } from "./textures.js?v=842f951d7b";

/** modele : la scène du GLB, en mm et pas encore réduite ; porteur : l'os qui porte la boule. */
export function antenne3d(modele, porteur) {
  let boule, coeur;
  modele.traverse((n) => {
    if (!n.isMesh) return;
    if (n.material.name === "antenne_verre") boule = n;
    if (n.material.name === "antenne_coeur") coeur = n;
  });
  boule.material = new THREE.MeshPhysicalMaterial({ name: "antenne_verre", color: "#e6f8ff", transparent: true, opacity: .26, roughness: .03, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.6, depthWrite: false });
  boule.castShadow = false; boule.renderOrder = 2;
  coeur.material = new THREE.MeshStandardMaterial({ name: "antenne_coeur", color: "#d9d9d9", roughness: .4 });
  coeur.castShadow = false;
  modele.updateWorldMatrix(true, true);
  const centre = new THREE.Box3().setFromObject(boule).getCenter(new THREE.Vector3());
  // La lumière et son halo suivent la boule ; ils sont comptés en mm quelle que soit l'unité du GLB.
  const lampe = new THREE.PointLight("#ffffff", 0, 520, 1.3);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    map: texture(toile(128, 128, (d) => { const g = d.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.25, "rgba(255,255,255,.4)"); g.addColorStop(1, "rgba(255,255,255,0)"); d.fillStyle = g; d.fillRect(0, 0, 128, 128); })),
  }));
  const lueur = new THREE.Group(); lueur.name = "antenne_lueur";
  lueur.position.copy(porteur.worldToLocal(centre));
  lueur.scale.setScalar(1 / porteur.getWorldScale(new THREE.Vector3()).x);
  lueur.add(lampe, halo); porteur.add(lueur);
  return {
    /** etat : { c, k } de etatAntenne() ; nuit : 0 (allumé) à 1 (pièce éteinte). */
    peindre({ c, k }, nuit = 0) {
      const m = coeur.material;
      couleur(m.emissive, c); lampe.color.copy(m.emissive); halo.material.color.copy(m.emissive);
      boule.material.emissive.copy(m.emissive);
      m.emissiveIntensity = k * 2.6; boule.material.emissiveIntensity = k * .9;
      lampe.intensity = k * (160 + 900 * nuit);
      halo.visible = k > .01; halo.material.opacity = Math.min(1, .25 + k * .75); halo.scale.setScalar(26 + 60 * k);
    },
  };
}
