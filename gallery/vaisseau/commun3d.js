// Ce que toutes les pièces du Gwen Ha Star partagent : sols, murs, portes, câbles, néons, écrans.
// Une pièce = un fichier qui rend { racine, lampes, neons, murs, portes, ecrans, mobiles, animer }.
import * as THREE from "three";
import { pave, piece } from "../salle3d/salle.js?v=023073e882";
import { texture, toile } from "../salle3d/textures.js?v=842f951d7b";
import { BAS, HAUT, PORTE } from "./plan.js?v=f62675aade";

export { pave, piece };
export const uni = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
export const metal = (c = "#59626a", o = {}) => uni(c, { roughness: .42, metalness: .65, ...o });
export const neon = (c, i = 1.8) => { const m = new THREE.MeshStandardMaterial({ color: "#050708", emissive: c, emissiveIntensity: i }); m.userData.force = i; return m; };
export const cylindre = (r0, r1, h, m, x, y, z, n = 28) => piece(new THREE.CylinderGeometry(r1, r0, h, n), m, x, y + h / 2, z);

export const COQUE = metal("#3d4853"), SOMBRE = metal("#20272e"), CLAIR = metal("#8a949c"), CUIVRE = metal("#b87333", { metalness: .85, roughness: .32 });
const PANNEAU = metal("#46535f"), LISERE = metal("#27303a");

/** Une pièce vide, à remplir. */
export const neuve = () => ({ racine: new THREE.Group(), lampes: [], neons: [], murs: [], portes: [], ecrans: [], mobiles: [], animer() {} });

/** Sol en plaques de métal ; teinte : couleur des plaques. */
export function sol({ x0, x1, z0, z1 }, teinte) {
  const t = texture(toile(256, 256, (c) => {
    c.fillStyle = teinte; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(6, 6, 118, 118); c.fillRect(134, 134, 116, 116);
    c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 5; c.strokeRect(0, 0, 128, 128); c.strokeRect(128, 128, 128, 128); c.strokeRect(0, 0, 256, 256);
    c.fillStyle = "rgba(0,0,0,.4)"; for (const x of [16, 112, 144, 240]) for (const y of [16, 112, 144, 240]) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
  }), { repete: true });
  const l = x1 - x0, p = z1 - z0, n = new THREE.Mesh(new THREE.PlaneGeometry(l, p), uni("#ffffff", { map: t, metalness: .3, roughness: .6 }));
  t.repeat.set(l / 190, p / 190);
  n.rotation.x = -Math.PI / 2; n.position.set((x0 + x1) / 2, .2, (z0 + z1) / 2);
  n.receiveShadow = true; n.name = "sol";
  return n;
}

/** Mur plein, vu de l'intérieur ; dans son repère : x le long, y en haut, z vers la pièce. */
export function mur(longueur, eclairage) {
  const g = new THREE.Group(), n = Math.round(longueur / 120), l = longueur / n;
  g.add(pave(-longueur / 2, longueur / 2, 0, HAUT, -14, 0, COQUE, 0));
  for (let i = 0; i < n; i += 1) {
    const x = -longueur / 2 + i * l;
    g.add(pave(x + 5, x + l - 5, 34, 214, 0, 6, PANNEAU, 3), pave(x + 5, x + l - 5, 232, HAUT - 22, 0, 6, PANNEAU, 3));
  }
  g.add(pave(-longueur / 2, longueur / 2, 0, 24, 0, 12, LISERE, 2), pave(-longueur / 2, longueur / 2, HAUT - 12, HAUT, -14, 14, CLAIR, 2), pave(-longueur / 2 + 6, longueur / 2 - 6, 221, 225, 0, 7, eclairage, 0));
  return g;
}
/** Pose un mur : au fond (« fond »), à gauche ou à droite d'une pièce. */
export function poserMur(p, r, cote, eclairage) {
  const large = cote === "fond", g = mur(large ? r.x1 - r.x0 : r.z1 - r.z0, eclairage);
  const x = large ? (r.x0 + r.x1) / 2 : cote === "gauche" ? r.x0 : r.x1, z = large ? r.z0 : (r.z0 + r.z1) / 2;
  g.position.set(x, 0, z); g.rotation.y = large ? 0 : cote === "gauche" ? Math.PI / 2 : -Math.PI / 2;
  p.racine.add(g); p.mobiles.push(g);
  p.murs.push({ groupe: g, x, z, nx: large ? 0 : cote === "gauche" ? 1 : -1, nz: large ? 1 : 0 });
  return g;
}

/** Mur coupé bas, du côté du couloir, avec sa porte de verre qui coulisse au milieu. */
export function cloison(p, { x0, x1, z1 }, centre, lumiere, piece3) {
  const g = p.racine;
  for (const [a, b] of [[x0, centre - PORTE.demi - 14], [centre + PORTE.demi + 14, x1]]) g.add(pave(a, b, 0, BAS, z1 - 7, z1 + 7, COQUE, 2), pave(a, b, BAS, BAS + 4, z1 - 4, z1 + 4, lumiere, 0));
  porte(p, { x: centre, z: z1, lumiere, piece: piece3 });
}
export function porte(p, { x, z, tourne = 0, lumiere, scellee = false, couleur = "#7fd8ff", piece: id = null }) {
  const g = new THREE.Group(), { demi, h } = PORTE;
  g.add(pave(-demi - 14, -demi, 0, h + 14, -13, 13, CLAIR, 3), pave(demi, demi + 14, 0, h + 14, -13, 13, CLAIR, 3), pave(-demi - 14, demi + 14, h, h + 16, -13, 13, CLAIR, 3), pave(-demi + 8, demi - 8, h + 4, h + 9, -15, 15, lumiere, 0));
  const verre = scellee ? metal(couleur) : new THREE.MeshStandardMaterial({ color: couleur, transparent: true, opacity: .2, roughness: .1, metalness: .2, depthWrite: false });
  const battants = [-1, 1].map((s) => {
    const b = new THREE.Group(), v = pave(-demi / 2 + 1, demi / 2 - 1, 2, h - 2, -3, 3, verre, 0);
    v.castShadow = scellee;
    b.add(v, pave(-s * (demi / 2) - 3, -s * (demi / 2) + 3, 2, h - 2, -5, 5, SOMBRE, 0));
    Object.assign(b.userData, { ferme: s * demi / 2, ouvert: s * (demi * 1.46) });
    b.position.x = b.userData.ferme;
    g.add(b); p.mobiles.push(b);
    return b;
  });
  g.position.set(x, 0, z); g.rotation.y = tourne;
  p.racine.add(g); p.mobiles.push(g);
  p.portes.push({ x, z, groupe: g, battants, scellee, piece: id, ouverture: 0, tenue: false });
  return g;
}

/** Une lampe de plafond qui suit un réseau du bord. */
export function lampe(p, reseau, couleur, force, x, y, z, portee = 720) {
  const l = new THREE.PointLight(couleur, force, portee, 1);
  l.position.set(x, y, z);
  p.racine.add(l); p.lampes.push({ lumiere: l, force, reseau });
  return l;
}
export function neonDe(p, reseau, couleur, i) { const m = neon(couleur, i); p.neons.push({ matiere: m, force: m.userData.force, reseau }); return m; }

/** Écran du bord : son image (l'état du vaisseau, ou son visage) est posée par navire.js. */
export function ecran(p, l, h, x, y, z, tourne = 0) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(l, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - uv.getY(i)); // ses textures descendent, comme son visage
  const vitre = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#04080a", emissive: "#ffffff", emissiveIntensity: 1.1, roughness: .2 }));
  vitre.position.z = 7;
  g.add(pave(-l / 2 - 10, l / 2 + 10, -h / 2 - 10, h / 2 + 10, -4, 6, SOMBRE, 4), vitre);
  g.position.set(x, y, z); g.rotation.y = tourne;
  p.racine.add(g); p.mobiles.push(g); p.ecrans.push(vitre);
  return g;
}
/** Une plaque avec un mot dessus. */
export function plaque(mot, l, h, { fond = "#0c1114", encre = "#e8edf0", taille = .55, lumineuse = false } = {}) {
  const t = texture(toile(Math.round(l * 4), Math.round(h * 4), (c, w, k) => {
    c.fillStyle = fond; c.fillRect(0, 0, w, k); c.fillStyle = encre; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `700 ${Math.round(k * taille)}px "Courier New", monospace`; c.fillText(mot, w / 2, k / 2 + k * .03, w * .92);
  }));
  return new THREE.Mesh(new THREE.PlaneGeometry(l, h), lumineuse ? new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: t, emissiveIntensity: 1.2 }) : uni("#ffffff", { map: t }));
}
/** Un tuyau qui passe par des points. */
export function tuyau(points, r, m) {
  const c = new THREE.CurvePath(), p = points.map((q) => new THREE.Vector3(...q));
  for (let i = 1; i < p.length; i += 1) c.add(new THREE.LineCurve3(p[i - 1], p[i]));
  const g = new THREE.Group();
  for (let i = 1; i < p.length; i += 1) {
    const d = p[i].clone().sub(p[i - 1]), n = piece(new THREE.CylinderGeometry(r, r, d.length(), 14), m, ...p[i - 1].clone().addScaledVector(d, .5).toArray());
    n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.add(n, piece(new THREE.SphereGeometry(r * 1.25, 14, 10), m, ...p[i].toArray()));
  }
  return g;
}
