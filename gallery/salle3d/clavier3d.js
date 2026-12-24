// Le clavier du torse en vraie 3D, pour les deux corps : ses 27 touches de lettres et ses 5 touches de fonction
// s'allument, portent des lettres et s'enfoncent une à une. Les modes sont ceux de la pièce v2
// (catalogues/claviers.js, espace/claviers.js) ; ici, seulement le dessin. Sur LMG-R01, les lettres sont
// d'une seule feuille éclairée par-dessous : elles s'allument sans s'enfoncer (course 0 dans le GLB).
import * as THREE from "three";
import { texture, toile } from "./textures.js?v=842f951d7b";

const COURSE_TOUCHE = 2.2; // mm d'enfoncement
const ECLAT = { c: "#d8ff9a" };
const PENTE = -Math.asin(.3644); // la dalle du clavier est penchée

/** Couleur du catalogue : « #rrggbb » ou « hsl(h s% l%) », que three.js ne lit qu'avec des virgules. */
export function couleur(cible, c) {
  const h = /^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(c);
  return h ? cible.setHSL(h[1] / 360, h[2] / 100, h[3] / 100) : cible.set(c);
}

/** modele : la scène du GLB. Rend { touches, peindre(dt, etat), appuyer(maillage) }. */
export function clavier3d(modele) {
  const touches = { lettres: [], fonction: [] }, forme = new THREE.PlaneGeometry(12, 12), lettres = new Map();
  modele.traverse((n) => {
    if (!n.userData.touche) return;
    const maille = n.isMesh ? n : n.children.find((c) => c.isMesh);
    touches[n.userData.touche][n.userData.rang] = { n, maille, unite: n.userData.unite, course: n.userData.course * COURSE_TOUCHE, origine: maille.material, propre: null, lettre: null, bas: 0, appui: 0 };
  });
  const image = (l, c) => {
    const cle = l + c;
    if (!lettres.has(cle)) lettres.set(cle, new THREE.MeshBasicMaterial({
      transparent: true, toneMapped: false, depthWrite: false,
      map: texture(toile(64, 64, (d) => { d.fillStyle = d.shadowColor = c; d.shadowBlur = 9; d.font = "700 50px 'Courier New', monospace"; d.textAlign = "center"; d.textBaseline = "middle"; d.fillText(l, 32, 35); })),
    }));
    return lettres.get(cle);
  };
  const peindreTouche = (t, e, dt) => {
    if (!t.course && t.appui && !e) e = ECLAT; // une lettre qui ne bouge pas répond par sa lumière
    // Allumée : la couleur vient de la lumière, le plastique reste sombre ; sous une lettre, comme éteinte.
    if (e?.c || e?.l) {
      t.propre ??= t.origine.clone();
      couleur(t.propre.emissive, e.c ?? "#000000"); t.propre.emissiveIntensity = .5;
      if (e.c) t.propre.color.copy(t.propre.emissive).multiplyScalar(.12); else t.propre.color.set("#2f2e2c");
      t.maille.material = t.propre;
    } else t.maille.material = t.origine;
    if (e?.l) {
      if (!t.lettre) {
        t.lettre = new THREE.Mesh(forme, image(e.l, e.lc));
        t.lettre.rotation.x = PENTE;
        const [x, y, z] = t.n.userData.centre;
        t.lettre.scale.setScalar(t.unite);
        t.lettre.position.set(x, y + .3644 * .15, z + .9312 * .15).multiplyScalar(t.unite); // juste au-dessus de la touche
        t.n.add(t.lettre);
      }
      t.lettre.material = image(e.l, e.lc);
    }
    if (t.lettre) t.lettre.visible = !!e?.l;
    t.appui = Math.max(0, t.appui - dt);
    t.bas += ((e?.p || t.appui ? t.course : 0) - t.bas) * (1 - Math.exp(-dt * 40));
    const [x, y, z] = t.n.userData.glisse_touche;
    t.n.position.set(x, y, z).multiplyScalar(t.bas * t.unite);
  };
  return {
    touches,
    /** etat : celui de touches() (espace/claviers.js), ou null au repos. */
    peindre(dt, etat) {
      touches.lettres.forEach((t, i) => peindreTouche(t, etat?.lettres[i], dt));
      touches.fonction.forEach((t, i) => peindreTouche(t, etat?.fonction[i], dt));
    },
    /** Enfonce un instant la touche cliquée ; faux si ce n'en est pas une. */
    appuyer(maillage) {
      const t = [...touches.lettres, ...touches.fonction].find((x) => x.maille === maillage || x.lettre === maillage);
      if (t) t.appui = .16;
      return !!t;
    },
  };
}
