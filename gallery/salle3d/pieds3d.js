// Sous les pieds de LMG-A02 : roulettes, patins et rétroréacteurs. Ils sont dans le GLB, repliés ;
// ici, on les sort, on fait tourner les roues et on allume les flammes. Les modèles et leurs vitesses
// sont ceux de LMG-C03 (catalogues/pieds.js), les mesures celles du GLB (tools/lemegeton-3d/build-a02.mjs).
import * as THREE from "three";
import { texture, toile } from "./textures.js?v=842f951d7b";

export const RAYON = 15, GALET = 7.5; // roulette, roue de patin (mm)
/** Hauteur gagnée sous la semelle ; les jambes, sur roulettes, remontent de « rentre » dans le torse. */
export const HAUT = { roues: 21, patin: 19, tuyere: 18, rentre: 50 };
/** Deux temps : les roulettes sortent, puis les jambes rentrent. */
export const tempsRoues = (r) => ({ sorties: Math.min(1, r / .35), rentrees: Math.max(0, (r - .35) / .65) });
const FLAMME = 105;

function flamme() {
  const g = new THREE.Group();
  const fondu = texture(toile(4, 128, (c) => { const d = c.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, "#fff"); d.addColorStop(.35, "#999"); d.addColorStop(1, "#000"); c.fillStyle = d; c.fillRect(0, 0, 4, 128); }));
  // Trois langues : orange, jaune, cœur clair ; pointe en bas, longueur 1.
  for (const [r, l, c, o] of [[19, 1, "#ff5a00", .55], [13, .74, "#ffb400", .7], [7, .5, "#dff6ff", .95]]) {
    const profil = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return new THREE.Vector2(r * (1 - u) ** .7 * (1 + .55 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u)), -u * l); });
    const m = new THREE.Mesh(new THREE.LatheGeometry(profil, 20), new THREE.MeshBasicMaterial({ color: c, opacity: o, alphaMap: fondu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    // v va de 0 (tuyère) à 1 (pointe) : l'image de fondu est lue de haut en bas.
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - uv.getY(i));
    g.add(m);
  }
  g.position.set(0, -52, 9); g.visible = false;
  return g;
}

export function pieds3d(os, groupe, matieres) {
  const cotes = ["d", "g"].map((s) => {
    const pied = os[`pied_${s}`], trouve = (n) => pied.getObjectByName(`${n}_${s}`), f = flamme();
    pied.add(f);
    const jeu = Object.fromEntries(["roues", "patin", "tuyere"].map((n) => { const o = trouve(n); o.visible = false; return [n, { o, y: o.position.y, essieux: o.children.filter((c) => c.userData.essieu) }]; }));
    f.traverse((n) => { n.castShadow = n.receiveShadow = false; });
    return { ...jeu, flamme: f };
  });
  const feu = new THREE.PointLight("#ff8a2a", 0, 460, 1.3);
  feu.position.set(0, -40, 9); groupe.add(feu);
  return {
    /** Tout de 0 à 1 ; roule : distance roulée (mm) ; sol : hauteur du vol (mm) ; t : secondes ; calme : sans vacillement. */
    poser({ roues = 0, patins = 0, jets = 0, poussee = 0, roule = 0, sol = 0, t = 0, calme = false }) {
      const sorti = { roues: tempsRoues(roues).sorties, patin: patins, tuyere: jets };
      cotes.forEach((c, i) => {
        for (const n of ["roues", "patin", "tuyere"]) {
          const k = sorti[n], { o, y, essieux } = c[n];
          o.visible = k > .01;
          if (!o.visible) continue;
          o.scale.setScalar(.35 + .65 * k); o.position.y = y + (1 - k) * 15;
          for (const e of essieux) e.rotation.x = roule / (n === "roues" ? RAYON : GALET);
        }
        c.flamme.visible = poussee > .02 && jets > .5;
        if (c.flamme.visible) {
          const vacille = calme ? 1 : 1 + .1 * Math.sin(t * 47 + i * 2) + .07 * Math.sin(t * 83 + i);
          const voulue = FLAMME * poussee * vacille, longue = Math.max(6, Math.min(voulue, sol + 6)), ecrase = Math.min(1.8, voulue / longue);
          c.flamme.scale.set(.75 + .25 * ecrase, longue, .75 + .25 * ecrase);
        }
      });
      feu.intensity = poussee * jets * 2600; feu.position.y = -Math.min(40, sol * .5);
      matieres.tuyere_chaude.emissiveIntensity = 1 + poussee * 5;
    },
  };
}
