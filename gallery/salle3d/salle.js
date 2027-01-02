// La pièce de Lemegéton refaite en vraie 3D : mêmes mesures, mêmes décors et mêmes objets que la
// pièce v2 (espace/piece.js, catalogues/), mais de vrais volumes : lambris, hublot percé dans le
// mur, porte qui coulisse, étagère avec ses livres, plante, Minitel et lampe qui éclaire.
//
// Repère de la pièce v2 : x à droite, y en haut, z vers vous ; demi-côté R, murs de hauteur MUR.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { SOLS, MURS, TAPIS } from "../catalogues/decors.js?v=8ebd8ed847";
import { mur as dessinMur, sol as dessinSol, tapis as dessinTapis } from "../espace/decors.js?v=6c1feeb620";
import { OBJETS, CASE } from "../catalogues/objets.js?v=b9e9aab0da";
import { origine } from "./memoire.js?v=27765f9fc0";
import { couleur, emprise, pieces } from "../espace/objets.js?v=1997f7978b";
import { box, frame } from "../moteur/geometrie.js?v=d755555dd4";
import { BUREAU, MINITEL, PLATEAU, EPAIS, MUR, PORTE, R, SOCLE } from "./plan.js?v=d78dce2e09";
import { boisDe, boiserUv, matiereSvg, suite, texture, toile } from "./textures.js?v=842f951d7b";

const HUB = { x: -326 + 125, y: 340, l: 226, h: 176, r: 30 }; // hublot du mur du fond (centre, vitre)
const K = { wood: "#b0743b", dark: "#3b3936", line: "#2a190b", green: "#69d400", orange: "#ff8a00", red: "#e53935", magenta: "#ff3dff" };

const uni = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
const lueur = (c, i = 1.5) => new THREE.MeshStandardMaterial({ color: "#000", emissive: c, emissiveIntensity: i });
const METAL = () => uni("#59626a", { roughness: .4, metalness: .7 });

/** Maillage posé : géométrie, matière, position. */
export function piece(g, m, x = 0, y = 0, z = 0, o = {}) {
  const n = new THREE.Mesh(g, m);
  n.position.set(x, y, z);
  n.castShadow = o.ombre ?? true; n.receiveShadow = true;
  return n;
}
/** Pavé aux arêtes adoucies, donné par ses bornes ; boisé si la matière est du bois. */
export function pave(x0, x1, y0, y1, z0, z1, m, r = 2) {
  const [l, h, p] = [x1 - x0, y1 - y0, z1 - z0];
  let g = r ? new RoundedBoxGeometry(l, h, p, 2, Math.min(r, l / 2.1, h / 2.1, p / 2.1)) : new THREE.BoxGeometry(l, h, p);
  if (m.bumpMap) g = boiserUv(g);
  return piece(g, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}
const cylindre = (r0, r1, h, m, x, y, z, n = 28) => piece(new THREE.CylinderGeometry(r1, r0, h, n), m, x, y + h / 2, z);

function rectangle(l, h, r, C = THREE.Shape) {
  const s = new C(), x = l / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
/** Cadre plat arrondi (hublot, porte) : extérieur l × h, largeur du bord e, saillie p. */
export function cadre(l, h, e, p, r, m) {
  const s = rectangle(l, h, r);
  s.holes.push(rectangle(l - 2 * e, h - 2 * e, Math.max(2, r - e), THREE.Path));
  return piece(new THREE.ExtrudeGeometry(s, { depth: p, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 1.5, bevelSegments: 2, curveSegments: 10 }), m);
}

// --- murs ---
/**
 * Un mur vu de l'intérieur seulement : de dehors on voit à travers, comme une maison de poupée.
 * Dans son repère : x le long du mur, y en haut, z vers la pièce ; trous : formes percées.
 */
function mur(longueur, decor, trous = [], portes = []) {
  const g = new THREE.Group();
  const s = new THREE.Shape([[-longueur / 2, 0], [longueur / 2, 0], [longueur / 2, MUR], [-longueur / 2, MUR]].map(([x, y]) => new THREE.Vector2(x, y)));
  s.holes.push(...trous);
  const geo = new THREE.ShapeGeometry(s, 16), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / longueur + .5, p.getY(i) / MUR);
  const papier = new THREE.Mesh(geo, matiereSvg(decor.couleur, dessinMur(decor, longueur, MUR, K), longueur, MUR));
  papier.receiveShadow = true;
  g.add(papier);
  // Lambris en relief : panneaux, plinthe et cimaise, interrompus aux portes.
  const bois = boisDe("#a86c35"), sombre = boisDe("#7a4d22");
  let debut = -longueur / 2;
  for (const [a, b] of [...portes, [longueur / 2, null]]) {
    if (a - debut > 1) {
      const n = Math.max(1, Math.round((a - debut) / 120)), l = (a - debut) / n;
      for (let i = 0; i < n; i += 1) g.add(pave(debut + i * l + 1, debut + (i + 1) * l - 1, 18, 128, 0, 6, bois, 2), pave(debut + i * l + 16, debut + (i + 1) * l - 16, 34, 112, 5, 10, bois, 3));
      g.add(pave(debut, a, 0, 20, 0, 11, sombre, 2), pave(debut, a, 126, 138, 0, 13, sombre, 3));
    }
    debut = b;
  }
  g.add(pave(-longueur / 2, longueur / 2, MUR - 8, MUR, 0, 10, sombre, 2));
  return g;
}
const affiche = (l, h, svg, fond = "#0a0d0d", o = {}) => {
  const g = new THREE.Group();
  const bord = cadre(l + 14, h + 14, 7, 7, 4, uni("#23201d", { roughness: .5 }));
  const image = new THREE.Mesh(new THREE.PlaneGeometry(l, h), matiereSvg(fond, svg, l, h, { echelle: 3, ...o }));
  image.position.z = 3;
  g.add(bord, image);
  return g;
};
const T = (x, y, t, c, s, extra = "") => `<text x="${x}" y="${y}" font-family="Courier New, monospace" font-size="${t}" font-weight="700" fill="${c}" text-anchor="middle" ${extra}>${s}</text>`;

// --- petits meubles refaits en volume, au lieu des pavés du catalogue ---
const tour = (profil, m, n = 36) => piece(new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), n), m);
function feuille(l, w, courbe, m) {
  const g = new THREE.PlaneGeometry(w, l, 4, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const v = p.getY(i) / l + .5, u = p.getX(i) / w * 2;
    p.setXYZ(i, u * w / 2 * Math.sin(Math.PI * Math.min(.98, v * .86 + .1)), v * l * Math.cos(v * courbe), v * l * Math.sin(v * courbe) + u * u * 4);
  }
  g.computeVertexNormals();
  return piece(g, m);
}
export function plante(hauteur = 90, n = 11, graine = 5) {
  const g = new THREE.Group(), h = suite(graine);
  g.add(tour([[0, 0], [20, 0], [25, 4], [31, 44], [35, 46], [35, 54], [30, 54], [28, 46], [0, 46]], uni("#b5623b", { roughness: .9 })));
  const verts = ["#3f7a3a", "#4f9444", "#2f6632"].map((c) => uni(c, { side: THREE.DoubleSide, roughness: .6 }));
  for (let i = 0; i < n; i += 1) {
    const f = feuille(hauteur * (.7 + h() * .6), 20 + h() * 9, .5 + h() * .8, verts[i % 3]);
    f.position.set(0, 44, 0);
    f.rotation.set(0, i * 2.4 + h() * .4, 0);
    g.add(f);
  }
  return g;
}
const LIVRES = ["#b3122e", "#2f6fb0", "#e0b341", "#3f7a3a", "#a03aa0", "#efe8d6", "#d9743a", "#2b3a55"];
function etagere() { // 112 × 230 × 44, centrée
  const g = new THREE.Group(), b = boisDe("#9a6431"), h = suite(77);
  g.add(pave(-56, -50, 0, 230, -22, 22, b), pave(50, 56, 0, 230, -22, 22, b), pave(-50, 50, 4, 226, -22, -19, boisDe("#7a4d22"), 0));
  for (let e = 0; e < 5; e += 1) {
    const y = 6 + e * 54;
    g.add(pave(-50, 50, y, y + 5, -20, 21, b, 1));
    if (e === 4) break;
    if (e === 2) { // une plante et une disquette au milieu des livres
      const p = plante(20, 7, 11); p.scale.setScalar(.55); p.position.set(28, y + 5, 2); g.add(p);
    }
    for (let x = -47; x < (e === 2 ? 4 : 40);) {
      const l = 5 + h() * 7, t = 30 + h() * 15, p = 24 + h() * 8, penche = h() > .93 ? .12 : 0;
      const n = pave(-l / 2, l / 2, 0, t, -p / 2, p / 2, uni(LIVRES[Math.floor(h() * 8)], { roughness: .8 }), .8);
      n.position.set(x + l / 2, y + 5 + t / 2, 14 - p / 2); n.rotation.z = penche;
      g.add(n);
      x += l + .8 + penche * 40;
    }
  }
  return g;
}
function lampadaire() {
  const g = new THREE.Group();
  g.add(tour([[0, 0], [17, 0], [17, 4], [4, 8], [3, 12], [3, 182], [0, 182]], METAL()));
  const abat = new THREE.Mesh(new THREE.CylinderGeometry(15, 24, 42, 36, 1, true), new THREE.MeshStandardMaterial({ color: "#ffe2a0", emissive: "#ffb84a", emissiveIntensity: .9, side: THREE.DoubleSide }));
  abat.position.y = 200;
  const l = new THREE.PointLight("#ffc66e", 1, 520, 1.3);
  l.position.y = 196;
  g.add(abat, l);
  g.userData.lampes = [{ lumiere: l, force: 900, matiere: abat.material }];
  return g;
}
function pouf(c = "#a83aa8") {
  const g = new THREE.Group(), m = uni(c, { roughness: .95 });
  g.add(tour([[0, 0], [20, 0], [27, 5], [29, 16], [26, 29], [17, 35], [3, 33], [0, 32]], m), cylindre(3, 3, 3, uni("#ffd400"), 0, 32, 0));
  for (let i = 0; i < 8; i += 1) {
    const t = piece(new THREE.TorusGeometry(15.5, .7, 6, 18, 2.6), uni("#7a2a7a"), 0, 17, 0);
    t.rotation.set(0, i * Math.PI / 4, 0); t.position.set(Math.cos(i * Math.PI / 4) * 13.5, 17, -Math.sin(i * Math.PI / 4) * 13.5); t.rotation.z = -1.3;
    g.add(t);
  }
  return g;
}
function tabouret() {
  const g = new THREE.Group(), b = boisDe("#9a6431");
  for (let i = 0; i < 3; i += 1) {
    const a = i * 2.094 + .5, p = cylindre(3.4, 2.8, 56, b, Math.cos(a) * 15, 0, Math.sin(a) * 15, 14);
    p.rotation.set(-Math.sin(a) * .1, 0, Math.cos(a) * .1);
    g.add(p);
  }
  g.add(tour([[0, 50], [21, 50], [23, 53], [23, 57], [20, 61], [0, 62]], uni("#c4302b", { roughness: .55 })));
  const t = piece(new THREE.TorusGeometry(14.5, 1.6, 8, 28), METAL(), 0, 20, 0); t.rotation.x = Math.PI / 2; g.add(t);
  return g;
}
/** Un Minitel beige ; ecran : matière de sa dalle. Largeur 120, posé sur y = 0, face vers +z. */
export function minitel(ecran) {
  const g = new THREE.Group(), beige = uni("#cfc2a3", { roughness: .75 }), brun = uni("#4a3a2c");
  const s = new THREE.Shape([[0, 0], [86, 0], [94, 14], [94, 96], [84, 112], [0, 118], [-6, 108], [-6, 8]].map(([x, y]) => new THREE.Vector2(x, y)));
  const corps = piece(new THREE.ExtrudeGeometry(s, { depth: 114, bevelEnabled: true, bevelSize: 3, bevelThickness: 3, bevelSegments: 3 }), beige);
  corps.rotation.y = Math.PI / 2; corps.position.set(-57, 3, 0); // le biseau descend 3 sous la forme
  g.add(corps);
  const bord = cadre(104, 84, 9, 5, 12, uni("#2b2620", { roughness: .5 })); bord.position.set(-3, 62, 8);
  const dalle = new THREE.Mesh(new THREE.SphereGeometry(190, 24, 18, Math.PI / 2 - .24, .48, Math.PI / 2 - .19, .38), ecran);
  dalle.position.set(-3, 62, -174);
  g.add(bord, dalle, pave(52, 57, 20, 30, 5, 9, uni("#69d400", { emissive: "#69d400", emissiveIntensity: .8 }), 1));
  // Clavier rabattu, une rangée de touches après l'autre.
  g.add(pave(-57, 57, 0, 7, 10, 72, brun, 3));
  const touches = new THREE.InstancedMesh(new RoundedBoxGeometry(8.4, 4, 9, 2, 1), uni("#ffffff", { roughness: .6 }), 44);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 44; i += 1) {
    const r = Math.floor(i / 11), c = i % 11;
    m.makeTranslation(-48 + c * 9.6, 8.5, 21 + r * 13);
    touches.setMatrixAt(i, m);
    touches.setColorAt(i, new THREE.Color(c > 8 ? (r === 3 && c === 10 ? "#69d400" : "#8a8372") : "#e6dcc2"));
  }
  touches.castShadow = true;
  g.add(touches);
  return g;
}
function trophee() {
  const g = new THREE.Group(), or = new THREE.MeshStandardMaterial({ color: "#f2b632", metalness: .85, roughness: .28, side: THREE.DoubleSide });
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), matiereSvg("#f2b632", `<rect width="60" height="28" fill="#f2b632"/><text x="30" y="19" font-family="Verdana, sans-serif" font-size="13" font-weight="700" fill="#3b2a08" text-anchor="middle">LMG-A</text>`, 60, 28, { echelle: 3 }));
  plaque.position.set(0, 30, 20.4);
  g.add(pave(-20, 20, 0, 56, -20, 20, uni("#26221f", { roughness: .4 }), 3), tour([[0, 56], [14, 56], [13, 60], [4, 64], [3, 74], [8, 80], [17, 92], [20, 112], [18, 112], [14, 94], [0, 84]], or, 40), plaque);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(9, 1.8, 10, 24), or); a.position.set(s * 21, 98, 0); a.castShadow = true; g.add(a); }
  return g;
}
const VOLUMES = { trophee, etagere, lampadaire, pouf, tabouret, "plante-haute": () => { const g = plante(96, 13, 23); g.scale.setScalar(.82); return g; } };

/** Pièces du moteur pseudo-3D (pavés à motifs) → maillages : le catalogue sert tel quel. */
function convertir(parts) {
  const g = new THREE.Group();
  for (const part of parts) for (const f of part.faces) {
    const [a, b] = [new THREE.Vector3(...f.pts[0]), new THREE.Vector3(...f.pts[1])];
    const geo = new THREE.BufferGeometry(), pos = [], uv = [];
    const d = f.decor;
    const dans = (p) => d && [0, 1, 2].reduce(([u, v], i) => [u + (p[i] - d.o[i]) * d.u[i], v + (p[i] - d.o[i]) * d.v[i]], [0, 0]);
    const l = d ? Math.max(...f.pts.map((p) => dans(p)[0])) : 1, h = d ? Math.max(...f.pts.map((p) => dans(p)[1])) : 1;
    const c = part.centre ??= part.faces.flatMap((x) => x.pts).reduce((s, p, _, t) => s.map((v, i) => v + p[i] / t.length), [0, 0, 0]);
    const n = b.clone().sub(a).cross(new THREE.Vector3(...f.pts[2]).sub(a));
    const dehors = n.dot(a.clone().sub(new THREE.Vector3(...c))) > 0;
    for (let i = 1; i < f.pts.length - 1; i += 1) for (const p of dehors ? [f.pts[0], f.pts[i], f.pts[i + 1]] : [f.pts[0], f.pts[i + 1], f.pts[i]]) {
      pos.push(...p);
      if (d) { const [u, v] = dans(p); uv.push(u / l, 1 - v / h); }
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (d) geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const bois = f.fill === K.wood;
    const m = d ? matiereSvg(f.fill, `${bois ? `<rect width="${l}" height="${h}" fill="url(#lmg3-grain)"/>` : ""}${d.svg}`, l, h, { echelle: 3 }) : bois ? boisDe() : uni(f.fill);
    const maille = new THREE.Mesh(d || !bois ? geo : boiserUv(geo), m);
    maille.geometry.computeVertexNormals();
    maille.castShadow = maille.receiveShadow = true;
    g.add(maille);
  }
  return g;
}

/** Un objet du catalogue à sa place : { groupe, solide, lampes }. */
export function objet(place) {
  const o = OBJETS.find((x) => x.id === place.id);
  if (!o) return null;
  const solide = emprise(o, place, R);
  const centre = [(solide[0] + solide[1]) / 2, (solide[2] + solide[3]) / 2];
  const groupe = new THREE.Group();
  groupe.position.set(centre[0], 0, centre[1]);
  let corps;
  if (VOLUMES[o.id]) { corps = VOLUMES[o.id](); corps.rotation.y = place.r * Math.PI / 2; } else {
    corps = convertir(pieces(o, place, R, { box, frame, K }));
    corps.position.set(-centre[0], 0, -centre[1]);
  }
  groupe.add(corps);
  groupe.userData = { id: o.id, label: o.label, lampes: corps.userData.lampes ?? [] };
  return { groupe, solide, lampes: groupe.userData.lampes };
}

/**
 * Toute la pièce. decor : { sol, murs, tapis } ; places : objets posés ; tetes(ecran) : une tête
 * de rechange pour la garde-robe. Rend ce que monde.js anime : murs, lampes, solides, porte…
 */
export function construireSalle({ decor, places, ecrans, tete }) {
  const racine = new THREE.Group(), objets = [], solides = [], lampes = [], murs = [], flottants = [];
  const choix = (l, id) => l.find((c) => c.id === id) ?? l[0];
  const dSol = choix(SOLS, decor.sol), dMur = choix(MURS, decor.murs), dTapis = choix(TAPIS, decor.tapis);

  // Sol : le dessin de la v2 en texture, sur un plateau à la tranche de métal.
  const plateau = pave(-R - EPAIS, R + EPAIS, -26, -.5, -R - EPAIS, R + EPAIS, uni("#3b4248", { metalness: .6, roughness: .5 }), 6);
  const cote = 2 * R + 16;
  const grain = dSol.grain ? `<rect width="${cote}" height="${cote}" fill="url(#lmg3-grain)"/>` : "";
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), matiereSvg(dSol.couleur, `${grain}${dessinSol(dSol, R)}`, 2 * R, 2 * R, { echelle: 2.4, roughness: dSol.id === "damier" ? .35 : dSol.id === "moquette" ? 1 : .6 }));
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; sol.name = "sol";
  racine.add(plateau, sol);
  if (dTapis.motif) {
    const g = pave(-230, 150, 0, 3, -150, 210, uni(dTapis.couleur, { roughness: 1 }), 1.4);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(376, 356), matiereSvg(dTapis.couleur, dessinTapis(dTapis, 380, 360), 380, 360, { echelle: 2.4, roughness: 1 }));
    d.rotation.x = -Math.PI / 2; d.position.set(-40, 3.3, 30); d.receiveShadow = true;
    racine.add(g, d);
  }

  // Quatre murs ; chacun disparaît quand la caméra passe derrière lui.
  const poser = (g, x, z, angle) => {
    g.position.set(x, 0, z); g.rotation.y = angle;
    murs.push({ groupe: g, x, z, nx: Math.sin(angle), nz: Math.cos(angle) });
    racine.add(g);
    return g;
  };
  const trou = rectangle(HUB.l, HUB.h, HUB.r, THREE.Path);
  const decale = new THREE.Path(trou.getPoints(10).map((p) => p.add(new THREE.Vector2(HUB.x, HUB.y))));
  const fond = poser(mur(2 * R, dMur, [decale]), 0, -R, 0);
  const cercle = cadre(HUB.l + 44, HUB.h + 44, 24, 16, 44, METAL()); cercle.position.set(HUB.x, HUB.y, -2);
  const gorge = cadre(HUB.l + 4, HUB.h + 4, 3, 44, HUB.r + 2, uni("#2b3034", { metalness: .5 })); gorge.position.set(HUB.x, HUB.y, -44);
  const vitre = new THREE.Mesh(new THREE.ShapeGeometry(rectangle(HUB.l, HUB.h, HUB.r)), new THREE.MeshStandardMaterial({ color: "#9fd8ff", transparent: true, opacity: .05, roughness: .05, envMapIntensity: .4 }));
  vitre.position.set(HUB.x, HUB.y, -30);
  const rivet = new THREE.InstancedMesh(new THREE.SphereGeometry(3, 10, 8), METAL(), 24), mr = new THREE.Matrix4();
  rectangle(HUB.l + 20, HUB.h + 20, 38).getSpacedPoints(24).slice(0, 24).forEach((p, i) => rivet.setMatrixAt(i, mr.makeTranslation(HUB.x + p.x, HUB.y + p.y, 15.5)));
  const a1 = affiche(230, 160, `<rect width="230" height="160" fill="#020606"/>${T(115, 54, 34, "#00e5ff", "3615", 'letter-spacing="2"')}${T(115, 90, 24, "#ffd400", "LEMEGETON", 'letter-spacing="2"')}<g fill="#ff3dff">${Array.from({ length: 12 }, (_, i) => `<rect x="${30 + i * 14}" y="${108 + (i % 2) * 6}" width="10" height="10"/>`).join("")}</g>${T(115, 144, 12, "#7dfc9a", "CONNEXION ...")}`, "#020606");
  a1.position.set(215, 344, 0);
  fond.add(cercle, gorge, vitre, rivet, a1);

  const gauche = poser(mur(2 * R, dMur), -R, 0, Math.PI / 2);
  const fiche = affiche(200, 150, `<rect width="200" height="150" fill="#efe8d6"/><text x="100" y="28" font-family="Verdana, sans-serif" font-size="15" font-weight="700" fill="#222" text-anchor="middle">LEMEGETON</text><text x="100" y="44" font-family="Verdana, sans-serif" font-size="9" fill="#a02aa0" text-anchor="middle">FICHE TECHNIQUE</text>
<g fill="none" stroke="#555" stroke-width="2"><rect x="30" y="58" width="50" height="40" rx="6"/><rect x="37" y="65" width="30" height="24" rx="3"/><rect x="36" y="100" width="38" height="24" rx="4"/><path d="M44 124v10M66 124v10M55 58v-8M36 104l-10 18M74 104l10 18"/><rect x="118" y="58" width="50" height="40" rx="6"/><path d="M126 100h34v24h-34zM134 124v10M152 124v10M143 58v-8"/></g>`, "#efe8d6");
  fiche.position.set(150, 330, 0); fiche.rotation.z = .03;
  gauche.add(fiche);

  const porte0 = PORTE.z0, porte1 = PORTE.z1; // dans le repère du mur de droite, x suit z
  const ouverture = new THREE.Path([[porte0, 0], [porte1, 0], [porte1, PORTE.h], [porte0, PORTE.h]].map(([x, y]) => new THREE.Vector2(x, y + .01)));
  const droite = poser(mur(2 * R, dMur, [ouverture], [[porte0 - 14, porte1 + 14]]), R, 0, -Math.PI / 2);
  const milieu = (porte0 + porte1) / 2, large = porte1 - porte0;
  const chambranle = METAL();
  droite.add(pave(porte0 - 16, porte0, 0, PORTE.h + 16, -EPAIS, 14, chambranle, 3), pave(porte1, porte1 + 16, 0, PORTE.h + 16, -EPAIS, 14, chambranle, 3), pave(porte0 - 16, porte1 + 16, PORTE.h, PORTE.h + 16, -EPAIS, 14, chambranle, 3));
  const enseigne = affiche(150, 30, `<rect width="150" height="30" fill="#020606"/>${T(75, 20, 13, "#ffd400", "PONT D'OBSERVATION")}`, "#020606", { emissive: "#332a00" });
  enseigne.position.set(milieu, PORTE.h + 48, 0);
  droite.add(enseigne);
  const battants = [-1, 1].map((s) => {
    const b = new THREE.Group(), l = large / 2;
    b.add(pave(-l / 2, l / 2, 0, PORTE.h, -9, -3, uni("#40464b", { metalness: .6, roughness: .45 }), 1), pave(-l / 2 + 10, l / 2 - 10, 20, 150, -4, 0, uni("#2b3034", { metalness: .5 }), 3), pave(-l / 2 + 10, l / 2 - 10, 170, PORTE.h - 20, -4, 0, uni("#2b3034", { metalness: .5 }), 3));
    const bande = new THREE.Mesh(new THREE.PlaneGeometry(l - 6, 14), matiereSvg("#ffd400", `<rect width="94" height="14" fill="#ffd400"/><path d="${Array.from({ length: 6 }, (_, i) => `M${i * 18 - 6} 14l10 -14h8l-10 14z`).join("")}" fill="#111"/>`, 94, 14, { echelle: 3 }));
    bande.position.set(0, 160, .2);
    b.add(bande);
    b.userData.ferme = milieu + s * l / 2; b.userData.ouvert = milieu + s * (l * 1.46);
    b.position.x = b.userData.ferme;
    droite.add(b);
    return b;
  });

  const devant = poser(mur(2 * R, dMur), 0, R, Math.PI);
  const consigne = affiche(200, 120, `<rect width="200" height="120" fill="#0a0d0d"/>${T(100, 40, 18, "#00e5ff", "PONT ???")}${T(100, 68, 12, "#ffd400", "VAISSEAU INCONNU")}${T(100, 96, 11, "#7dfc9a", "GRAVITE : OK")}`);
  consigne.position.set(0, 330, 0);
  devant.add(consigne);

  // Socle de recharge : un disque de métal, un anneau de lumière.
  const socle = new THREE.Group();
  const anneau = piece(new THREE.TorusGeometry(54, 3.4, 12, 64), lueur("#00e5ff", 2.2), 0, 9, 0); anneau.rotation.x = Math.PI / 2;
  socle.add(tour([[0, 0], [70, 0], [72, 3], [66, 9], [0, 9]], uni("#2f3438", { metalness: .7, roughness: .4 }), 56), anneau);
  const lueurSocle = new THREE.PointLight("#00e5ff", 260, 260, 1.4); lueurSocle.position.y = 34;
  socle.add(lueurSocle);
  socle.position.set(SOCLE.x, 0, SOCLE.z);
  racine.add(socle);
  lampes.push({ lumiere: lueurSocle, force: 260, veille: true });

  // Bureau, Minitel dont l'écran vit, lampe d'architecte et chaise.
  const bureau = new THREE.Group(), b = boisDe("#a86c35"), sous = PLATEAU - 16;
  bureau.add(pave(BUREAU[0], BUREAU[1], sous, PLATEAU, BUREAU[2], BUREAU[3], b, 4));
  for (const [x, z] of [[158, -402], [370, -402], [158, -254], [370, -254]]) bureau.add(pave(x, x + 14, 0, sous, z, z + 14, b, 3));
  bureau.add(pave(292, 366, sous - 52, sous, -398, -244, boisDe("#9a6431"), 3));
  for (const y of [sous - 48, sous - 24]) bureau.add(pave(297, 361, y, y + 20, -247, -240, b, 2), pave(322, 336, y + 8, y + 12, -240, -236, METAL(), 1));
  const toileMinitel = toile(320, 250);
  const texMinitel = texture(toileMinitel);
  // La dalle est un morceau de sphère : on étire l'image sur son étendue.
  const dalle = new THREE.MeshStandardMaterial({ color: "#05080a", emissive: "#fff", emissiveMap: texMinitel, emissiveIntensity: 1.3, roughness: .15 });
  const mini = minitel(dalle); mini.position.set(MINITEL.x, PLATEAU, MINITEL.z);
  const lueurMini = new THREE.PointLight("#7ddfff", 160, 260, 1.4); lueurMini.position.set(MINITEL.x, PLATEAU + 71, -262);
  const lampe = new THREE.Group(), m = uni("#c4302b", { roughness: .4, metalness: .2 });
  const bras = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0), p = cylindre(2, 2, l, METAL(), 0, 0, 0, 10); p.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); p.rotation.z = -Math.atan2(x1 - x0, y1 - y0); return p; };
  const abat = tour([[6, 0], [9, -4], [22, -26], [21, -26], [7, -4]], uni("#c4302b", { side: THREE.DoubleSide, roughness: .4 })); abat.position.set(-22, 96, 0); abat.rotation.z = -.35;
  const ampoule = piece(new THREE.SphereGeometry(6, 16, 12), lueur("#ffe2a0", 3), -27, 80, 0, { ombre: false });
  const lum = new THREE.PointLight("#ffd28a", 1, 460, 1.3); lum.position.set(-30, 72, 20);
  lampe.add(tour([[0, 0], [16, 0], [16, 4], [3, 7], [0, 7]], m), bras(0, 5, 20, 55), bras(20, 55, -20, 98), abat, ampoule, lum);
  lampe.position.set(364, PLATEAU, -386);
  bureau.add(mini, lueurMini, lampe);
  racine.add(bureau);
  lampes.push({ lumiere: lueurMini, force: 160, veille: true }, { lumiere: lum, force: 520, matiere: ampoule.material });

  // Caisses de planches, dans le coin.
  const caisse = (l, h, p, nom) => {
    const g = new THREE.Group(), c = boisDe("#b58049"), f = boisDe("#8a5a2b");
    for (let i = 0; i < 4; i += 1) g.add(pave(-l / 2 + 2, l / 2 - 2, i * h / 4 + 1, (i + 1) * h / 4 - 1, -p / 2 + 2, p / 2 - 2, c, 1.5));
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(pave(x * l / 2 - 7, x * l / 2 + 7, 0, h, z * p / 2 - 3, z * p / 2 + 3, f, 1.5).translateX(-x * 5), pave(x * l / 2 - 3, x * l / 2 + 3, 0, h, z * p / 2 - 7, z * p / 2 + 7, f, 1.5).translateZ(-z * 5));
    const e = new THREE.Mesh(new THREE.PlaneGeometry(l * .62, 26), matiereSvg("#efe8d6", `<rect width="90" height="28" fill="#efe8d6"/><text x="45" y="20" font-family="Verdana, sans-serif" font-size="14" font-weight="700" fill="#c4302b" text-anchor="middle">${nom}</text>`, 90, 28, { echelle: 3 }));
    e.position.set(0, h / 2, p / 2 + 3.5);
    g.add(e);
    return g;
  };
  const c1 = caisse(130, 130, 130, "FRAGILE"); c1.position.set(-338, 0, -338);
  const c2 = caisse(100, 88, 100, "MINITEL"); c2.position.set(-342, 130, -342); c2.rotation.y = .14;
  racine.add(c1, c2);
  flottants.push(c2);

  const p1 = plante(100, 14, 5); p1.position.set(340, 0, -160); p1.scale.setScalar(1.05);
  racine.add(p1);

  // Garde-robe de têtes : une vraie tête par type d'écran, dans sa case.
  const meuble = new THREE.Group(), w = boisDe("#9a6431"), mh = 306;
  meuble.add(pave(-R, -414, 0, mh, 10, 230, boisDe("#6e451f"), 1), pave(-R, -318, 0, 12, 10, 230, w), pave(-R - 0, -312, mh, mh + 12, 4, 236, w, 4));
  for (const z of [10, 116, 224]) meuble.add(pave(-R, -318, 0, mh, z, z + 6, w, 1.5));
  for (const y of [102, 204]) meuble.add(pave(-R, -319, y, y + 6, 10, 230, w, 1.5));
  const cases = ecrans.map((e, i) => {
    const t = tete(e);
    t.scale.setScalar(.41);
    t.position.set(-372, 12 + Math.floor(i / 2) * 102, i % 2 ? 173 : 67);
    t.rotation.y = Math.PI / 2;
    meuble.add(t);
    return { id: e.id, tete: t };
  });
  racine.add(meuble);

  for (const place of places) {
    const o = objet(place);
    if (!o) continue;
    racine.add(o.groupe);
    solides.push(o.solide); lampes.push(...o.lampes); flottants.push(o.groupe);
    objets.push({ id: place.id, origine: origine(place), label: o.groupe.userData.label, ...o });
  }

  let page = "";
  return {
    racine, solides, objets, murs, lampes, flottants, battants, cases, anneau, sol,
    /** Le même écran, prêté au lecteur (ecran.js) ; oublier() : au texte de revenir. */
    ecranMinitel: { canvas: toileMinitel, texture: texMinitel, x: MINITEL.x, y: PLATEAU + 64, z: MINITEL.z, h: 50, vu: "", oublier() { page = ""; this.vu = ""; } },
    /** Écran du Minitel : des lignes de texte, un curseur qui clignote. */
    ecrire(lignes, curseur) {
      const cle = `${lignes.join("\n")}|${curseur}`;
      if (cle === page) return;
      page = cle;
      const c = toileMinitel.getContext("2d");
      c.fillStyle = "#041012"; c.fillRect(0, 0, 320, 250);
      const teintes = ["#00e5ff", "#ffd400", "#7dfc9a", "#ffffff", "#ff3dff", "#7dfc9a"];
      c.font = "700 25px 'Courier New', monospace";
      lignes.forEach((l, i) => { c.fillStyle = teintes[i % 6]; c.fillText(l + (curseur && i === lignes.length - 1 ? "█" : ""), 22, 44 + i * 35); });
      texMinitel.needsUpdate = true;
    },
  };
}
