// Regarder un écran de la salle 3D ou du vaisseau : savoir s'il se voit, et s'en approcher.
// Un écran qu'on ne voit pas n'a rien à faire avancer (ecran.js) : ni vidéo, ni dessin.
import * as THREE from "three";

const champ = new THREE.Frustum(), vp = new THREE.Matrix4(), c0 = new THREE.Vector3(), n0 = new THREE.Vector3(), boule = new THREE.Sphere(), RAD = Math.PI / 180;

/**
 * La place d'un écran à l'image : 0 s'il est hors du cadre ou de dos, 1 s'il en prend toute la hauteur.
 * centre, normale : dans la scène ; h : sa hauteur. Ce qui passe devant lui n'est pas compté.
 */
export function placeVue(camera, centre, normale, h) {
  camera.updateMatrixWorld(); boule.set(centre, h * .6);
  if (!champ.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(boule)) return 0;
  const x = camera.position.x - centre.x, y = camera.position.y - centre.y, z = camera.position.z - centre.z, d = Math.hypot(x, y, z) || 1;
  return Math.max(0, (x * normale.x + y * normale.y + z * normale.z) / d) * h / (2 * d * Math.tan(camera.fov * RAD / 2));
}
/** Le centre d'une vitre plate, et la direction qu'elle regarde. */
export const faceDe = (vitre, centre = new THREE.Vector3(), normale = new THREE.Vector3()) => [vitre.getWorldPosition(centre), vitre.getWorldDirection(normale)];
/** La même place, pour une vitre plate (PlaneGeometry) ; 0 aussi si elle, ou ce qui la porte, est caché. */
export function placeVitre(camera, vitre) {
  for (let o = vitre; o; o = o.parent) if (!o.visible) return 0;
  return placeVue(camera, ...faceDe(vitre, c0, n0), vitre.geometry.parameters.height);
}

/** La caméra va devant un écran, y reste, puis retrouve sa place. */
export function creerApproche(camera, orbite) {
  const depart = new THREE.Vector3(), departCible = new THREE.Vector3(), oeil = new THREE.Vector3();
  let pres = false, k = 0;
  return {
    /** On veut être près. */
    get pres() { return pres; },
    /** La caméra est à elle : en chemin, devant l'écran, ou sur le retour. */
    get active() { return pres || k > 0; },
    basculer(oui = !pres) { if (oui && k === 0) { depart.copy(camera.position); departCible.copy(orbite.target); } pres = oui; },
    /** Tout de suite, là où est la caméra. */
    annuler() { if (!this.active) return; pres = false; k = 0; orbite.enabled = true; },
    /** vise : le centre de l'écran ; cap : d'où on le regarde (radians, autour de y) ; loin : à quelle distance ; calme : mouvement réduit. */
    animer(dt, { vise, cap = 0, loin = 250, calme = false }) {
      k = Math.max(0, Math.min(1, k + (pres ? dt : -dt) / (calme ? .01 : .9))); orbite.enabled = false;
      const e = k * k * (3 - 2 * k), d = loin / Math.min(1, camera.aspect * 1.1); // en hauteur sur un téléphone : de plus loin
      oeil.set(vise.x + Math.sin(cap) * d, vise.y + d * .08, vise.z + Math.cos(cap) * d);
      camera.position.lerpVectors(depart, oeil, e); orbite.target.lerpVectors(departCible, vise, e); camera.lookAt(orbite.target);
      if (!pres && k === 0) { camera.position.copy(depart); orbite.target.copy(departCible); orbite.enabled = true; }
    },
  };
}
