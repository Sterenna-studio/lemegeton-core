// Alléger la salle 3D : tout ce qui ne bouge pas et partage la même matière devient un seul maillage.
// Chaque maillage coûte un ordre de dessin, et un second quand les ombres se refont : c'est ce qui
// pèse le plus sur un téléphone. L'image ne change pas.
import * as THREE from "three";
import { mergeGeometries } from "../vendor/three/utils/BufferGeometryUtils.js?v=fda7e946b8";

const hex = (c) => c?.getHexString() ?? "";
/** Deux matières de même signature se dessinent pareil. Les images encore en chargement restent à part. */
function signature(m, fixes) {
  if (m.type !== "MeshStandardMaterial" || m.name || m.userData.pret || m.emissiveMap || fixes.has(m)) return m.uuid;
  return [hex(m.color), m.roughness, m.metalness, hex(m.emissive), m.emissiveIntensity, m.envMapIntensity, m.side, m.map?.uuid, m.bumpMap?.uuid, m.bumpScale, m.normalMap?.uuid, m.roughnessMap?.uuid, m.flatShading, m.vertexColors].join("|");
}

/**
 * Fusionne sous racine. mobiles : les objets qui bougent ou se cachent seuls ; leurs pièces restent avec
 * eux. fixes : les matières que la page anime. Rend [maillages avant, après].
 */
export function fondre(racine, mobiles = [], fixes = []) {
  const bases = new Set([racine, ...mobiles]), lots = new Map(), inverse = new Map(), gardes = new Set(fixes);
  let avant = 0, retires = 0;
  racine.updateWorldMatrix(true, true);
  racine.traverse((n) => {
    if (!n.isMesh) return;
    avant += 1;
    const m = n.material;
    if (n.isInstancedMesh || bases.has(n) || n.children.length || n.name === "sol" || Array.isArray(m) || m.transparent || m.isShaderMaterial || m.wireframe) return;
    let base = n, vu = true;
    while (!bases.has(base)) { vu &&= base.visible; base = base.parent; }
    if (!vu) return;
    const g = n.geometry, noms = Object.keys(g.attributes).filter((a) => !a.startsWith("tangent")).sort();
    const cle = [base.uuid, signature(m, gardes), n.castShadow, n.receiveShadow, n.renderOrder, ...noms.map((a) => `${a}${g.attributes[a].itemSize}${g.attributes[a].array.constructor.name}${g.attributes[a].normalized}`)].join("/");
    if (!lots.has(cle)) lots.set(cle, { base, liste: [] });
    lots.get(cle).liste.push(n);
  });
  for (const { base, liste } of lots.values()) {
    if (liste.length < 2) continue;
    if (!inverse.has(base)) inverse.set(base, base.matrixWorld.clone().invert());
    const place = (n) => new THREE.Matrix4().multiplyMatrices(inverse.get(base), n.matrixWorld);
    if (liste.some((n) => place(n).determinant() < 0)) continue; // en miroir : les faces se retourneraient
    const geos = liste.map((n) => {
      const g = n.geometry.clone().applyMatrix4(place(n));
      g.morphAttributes = {};
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
      return g;
    });
    const tout = mergeGeometries(geos);
    for (const g of geos) g.dispose();
    if (!tout) continue;
    const n = new THREE.Mesh(tout, liste[0].material);
    Object.assign(n, { name: liste[0].name, castShadow: liste[0].castShadow, receiveShadow: liste[0].receiveShadow, renderOrder: liste[0].renderOrder });
    base.add(n);
    for (const v of liste) v.removeFromParent();
    retires += liste.length - 1;
  }
  return [avant, avant - retires];
}

/** Les parties d'un corps qui bougent seules : ses os, ses touches et ce qu'il a sous les pieds. */
export function mobilesDuCorps(corps) {
  const l = [];
  corps.groupe.traverse((n) => { const u = n.userData; if (u.axe || u.glisse || u.touche || u.accessoire || u.essieu || corps.os[n.name] === n) l.push(n); });
  return l;
}
