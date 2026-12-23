// Textures de la salle en vraie 3D : tout est dessiné par le code, dans des canevas, à partir des
// mêmes dessins SVG que la pièce v2 (décors, motifs des objets, pages du livre). Aucune photo.
import * as THREE from "three";

let defs = "";
/** Définitions communes (fil du bois, lueur…) tirées du SVG de Lemegéton v3. */
export function fixerDefs(svg) { defs = [...svg.matchAll(/<defs>([\s\S]*?)<\/defs>/g)].map((m) => m[1]).join(""); }

const uri = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
export const imageSvg = (contenu, l, h, vue = `0 0 ${l} ${h}`) => new Promise((ok, non) => {
  const image = new Image();
  image.onload = () => ok(image);
  image.onerror = () => non(new Error("image SVG illisible"));
  image.src = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="${vue}"><defs>${defs}</defs>${contenu}</svg>`);
});

export function toile(l, h, dessiner) {
  const canvas = document.createElement("canvas");
  canvas.width = l; canvas.height = h;
  dessiner?.(canvas.getContext("2d"), l, h);
  return canvas;
}
export function texture(canvas, { repete = false, donnees = false } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (!donnees) t.colorSpace = THREE.SRGBColorSpace;
  if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Matière dont l'image arrive plus tard : la couleur unie d'abord, le dessin dès qu'il est prêt. */
export function matiereSvg(couleur, contenu, l, h, { echelle = 1.6, ...options } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: couleur, roughness: .85, ...options });
  if (!contenu) return m;
  const pw = Math.min(2048, Math.max(32, Math.round(l * echelle))), ph = Math.min(2048, Math.max(32, Math.round(h * echelle)));
  m.userData.pret = imageSvg(contenu, pw, ph, `0 0 ${l} ${h}`).then((image) => {
    const t = texture(toile(pw, ph, (c) => { c.fillStyle = couleur; c.fillRect(0, 0, pw, ph); c.drawImage(image, 0, 0, pw, ph); }));
    m.map = t;
    m.color.set("#ffffff");
    m.needsUpdate = true;
  }).catch(() => {});
  return m;
}

// Suite de nombres fixe : le même bois à chaque visite.
export function suite(graine) { let s = graine; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/** Fil du bois, en niveaux de gris clairs (multiplié par la couleur de la matière). */
let bois = null, reliefBois = null;
export function fil() {
  if (bois) return { map: bois, bumpMap: reliefBois };
  const h = suite(4711);
  const c = toile(512, 512, (x, l, ht) => {
    x.fillStyle = "#e9e2da"; x.fillRect(0, 0, l, ht);
    for (let i = 0; i < 240; i += 1) {
      const y = h() * ht, e = .4 + h() * 2.4, o = .03 + h() * .1, a = 2 + h() * 6, f = .5 + Math.round(h() * 2);
      x.strokeStyle = h() > .3 ? `rgba(72,38,14,${o})` : `rgba(255,240,215,${o})`;
      x.lineWidth = e;
      for (const dy of [-ht, 0, ht]) {
        x.beginPath();
        for (let k = 0; k <= l; k += 16) x.lineTo(k, y + dy + Math.sin((k / l) * 2 * Math.PI * Math.ceil(f)) * a);
        x.stroke();
      }
    }
  });
  bois = texture(c, { repete: true });
  reliefBois = texture(c, { repete: true, donnees: true });
  return { map: bois, bumpMap: reliefBois };
}
export const boisDe = (couleur = "#b0743b", o = {}) => new THREE.MeshStandardMaterial({ color: couleur, roughness: .62, bumpScale: .25, ...fil(), ...o });

/** Coordonnées de texture d'une géométrie, face par face, à l'échelle du monde (pas unités par motif). */
export function boiserUv(geometrie, pas = 230) {
  const g = geometrie.index ? geometrie.toNonIndexed() : geometrie;
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  g.computeBoundingBox();
  const t = g.boundingBox.getSize(new THREE.Vector3());
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.copy(b).sub(a).cross(c.sub(a));
    const [nx, ny, nz] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    // Les deux axes de la face ; le fil (u) suit le plus long.
    const axes = nx >= ny && nx >= nz ? ["z", "y"] : ny >= nz ? ["x", "z"] : ["x", "y"];
    if (t[axes[0]] < t[axes[1]]) axes.reverse();
    for (let k = 0; k < 3; k += 1) {
      a.fromBufferAttribute(p, i + k);
      uv[(i + k) * 2] = a[axes[0]] / pas + t.x * .013;
      uv[(i + k) * 2 + 1] = a[axes[1]] / pas + t.z * .017;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
