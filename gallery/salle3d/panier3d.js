// Le dessin du panier (panier.js) : une planche, un cercle et son filet, qui bouge quand on marque.
import * as THREE from "three";
import { PANIER } from "./panier.js?v=7289b5994f";
import { boisDe, matiereSvg } from "./textures.js?v=842f951d7b";

export function construirePanier() {
  const g = new THREE.Group(), { x, y, z, rayon, planche: b } = PANIER, h = b.y1 - b.y0, l = 2 * b.demi;
  const orange = new THREE.MeshStandardMaterial({ color: "#ff6a1f", roughness: .4, metalness: .3 });
  const ajoute = (geo, m, px, py, pz) => { const n = new THREE.Mesh(geo, m); n.position.set(px, py, pz); n.castShadow = n.receiveShadow = true; g.add(n); return n; };
  ajoute(new THREE.BoxGeometry(6, h, l), boisDe("#d9b98a"), b.x - 4, (b.y0 + b.y1) / 2, z);
  const face = ajoute(new THREE.PlaneGeometry(l - 6, h - 6), matiereSvg("#f4efe1", `<rect width="118" height="108" fill="#f4efe1"/><rect x="3" y="3" width="112" height="102" fill="none" stroke="#c4302b" stroke-width="5"/><rect x="37" y="38" width="44" height="36" fill="none" stroke="#c4302b" stroke-width="4"/>`, 118, 108, { echelle: 3 }), b.x - .6, (b.y0 + b.y1) / 2, z);
  face.rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) ajoute(new THREE.BoxGeometry(70, 6, 6), boisDe("#9a6431"), b.x - 40, b.y0 + 2, z + s * 34);
  ajoute(new THREE.BoxGeometry(12, 5, 22), orange, b.x + 4, y - 2, z);
  const cercle = ajoute(new THREE.TorusGeometry(rayon, 1.9, 10, 40), orange, x, y, z);
  cercle.rotation.x = Math.PI / 2;
  // Le filet : des mailles en losange, du cercle vers un bas plus étroit.
  const pts = [], n = 12, etages = 4, en = (i, k) => { const a = (i + (k % 2) / 2) / n * 2 * Math.PI, r = rayon * (1 - .42 * k / etages); return [r * Math.cos(a), -k * 11, r * Math.sin(a)]; };
  for (let k = 0; k < etages; k += 1) for (let i = 0; i < n; i += 1) { const j = k % 2 ? 1 : -1; pts.push(...en(i, k), ...en(i, k + 1), ...en(i, k), ...en(i + j, k + 1)); }
  const filet = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: "#f4f1e6" }));
  filet.position.set(x, y, z); g.add(filet);
  let vif = 0;
  return { groupe: g, marquer() { vif = 1; }, animer(dt, t) { vif = Math.max(0, vif - dt * 1.4); filet.scale.set(1 - .12 * vif, 1 + .35 * vif * Math.abs(Math.sin(t * 13)), 1 - .12 * vif); } };
}
