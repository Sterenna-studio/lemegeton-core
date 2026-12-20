// Commandes de l'atelier v2 (gallery/espace/v2/) : clavier et clic sur le sol.
// Reprises de la pièce v1 (gallery/espace/espace.js, figée). Le suivi du regard (§2.3 de
// FEUILLE_DE_ROUTE_GALERIE.md) et les mouvements du lot 1 (course, accroupi, saut) viendront ici.

/** Flèches et ZQSD (ou WASD), par rapport à l'écran : haut = vers le fond de la pièce. */
export const TOUCHES = { ArrowUp: "up", z: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", q: "left", a: "left", ArrowRight: "right", d: "right" };
const toucheDe = (event) => TOUCHES[event.key.length === 1 ? event.key.toLowerCase() : event.key];

/**
 * Branche le clavier sur le bouton du robot : keys (Set) garde les directions enfoncées ;
 * surAppui() est appelé à chaque direction enfoncée.
 */
export function brancherClavier(button, keys, surAppui) {
  button.addEventListener("keydown", (event) => {
    const key = toucheDe(event);
    if (!key) return;
    keys.add(key);
    event.preventDefault();
    surAppui();
  });
  button.addEventListener("keyup", (event) => keys.delete(toucheDe(event)));
  button.addEventListener("blur", () => keys.clear());
}

/**
 * Direction de marche au sol voulue par le clavier, pour une caméra de cap camYaw (degrés) :
 * { dx, dz } unitaire, ou null si aucune touche.
 */
export function directionClavier(keys, camYaw) {
  const yaw = camYaw * Math.PI / 180;
  // Directions de l'écran posées au sol : droite = (cos, -sin), fond = (-sin, -cos).
  let sx = 0, sy = 0;
  if (keys.has("right")) sx += 1;
  if (keys.has("left")) sx -= 1;
  if (keys.has("up")) sy += 1;
  if (keys.has("down")) sy -= 1;
  if (!sx && !sy) return null;
  const dx = sx * Math.cos(yaw) - sy * Math.sin(yaw);
  const dz = -sx * Math.sin(yaw) - sy * Math.cos(yaw);
  const n = Math.hypot(dx, dz);
  return { dx: dx / n, dz: dz / n };
}

/** Point du sol (y = 0) sous un clic : projection inverse de la caméra orthographique. */
export function pointDuSol(event, svg, camYaw, camPitch, view) {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const yaw = camYaw * Math.PI / 180, pitch = camPitch * Math.PI / 180;
  const xr = (point.x - view.cx) / view.scale;
  const zr = (point.y - view.cy) / (view.scale * Math.sin(pitch));
  return { x: xr * Math.cos(yaw) + zr * Math.sin(yaw), z: -xr * Math.sin(yaw) + zr * Math.cos(yaw) };
}
