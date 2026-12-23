// Commandes de l'atelier v2 (gallery/espace/v2/) : clavier et clic sur le sol.
// Reprises de la pièce v1 (gallery/espace/espace.js, figée), plus les mouvements du lot 1 de
// FEUILLE_DE_ROUTE_GALERIE.md : Maj pour courir, C (bascule) ou Ctrl (maintenu) pour
// s'accroupir, Espace pour sauter. Lot 2 : R pour suivre le pointeur du regard, Échap pour
// arrêter, et le rayon du pointeur dans la pièce (la cascade elle-même est dans regard.js).

/** Flèches et ZQSD (ou WASD), par rapport à l'écran : haut = vers le fond de la pièce. */
export const TOUCHES = { ArrowUp: "up", z: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", q: "left", a: "left", ArrowRight: "right", d: "right" };
const toucheDe = (event) => TOUCHES[event.key.length === 1 ? event.key.toLowerCase() : event.key];

/**
 * Branche le clavier sur le bouton du robot. keys (Set) garde ce qui est enfoncé : les
 * directions, « run » (Maj) et « crouch » (Ctrl). Rappels :
 * - surAppui() à chaque direction enfoncée ;
 * - surSaut() à l'appui sur Espace (sans la répétition automatique de la touche) ;
 * - surAccroupi() à l'appui sur C (bascule accroupi / debout) ;
 * - surChangement() quand Maj ou Ctrl change ;
 * - surRegard() à l'appui sur R (suivre le pointeur ou arrêter), surEchap() sur Échap ;
 * - surLumiere() à l'appui sur L (allumer ou éteindre la pièce, lot 5) ;
 * - surEmote(touche) à l'appui sur un chiffre (emotes, lot 8) ;
 * - surEcran() à l'appui sur E (type d'écran suivant, lot 6) ;
 * - surPieds() à l'appui sur P (pieds suivants : jambes, roulettes, patins, réacteurs).
 * Espace sur un bouton déclenche un clic au relâcher (qui changerait l'humeur) : on l'empêche.
 * Ctrl + une lettre reste un raccourci du navigateur (Ctrl + W ferme l'onglet, même ici) : pour
 * marcher accroupi, C ou les flèches valent mieux.
 */
export function brancherClavier(button, keys, { surAppui, surSaut, surAccroupi, surChangement, surRegard = () => {}, surEchap = () => {}, surLumiere = () => {}, surEmote = () => {}, surEcran = () => {}, surPieds = () => {} }) {
  const modifiers = (event) => {
    const before = keys.has("run") + 2 * keys.has("crouch");
    if (event.shiftKey) keys.add("run"); else keys.delete("run");
    if (event.ctrlKey) keys.add("crouch"); else keys.delete("crouch");
    if (before !== keys.has("run") + 2 * keys.has("crouch")) surChangement();
  };
  button.addEventListener("keydown", (event) => {
    modifiers(event);
    if (event.key === " ") {
      event.preventDefault();
      if (!event.repeat) surSaut();
      return;
    }
    if (event.key.toLowerCase() === "c" && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) surAccroupi();
      return;
    }
    if (event.key.toLowerCase() === "r" && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) surRegard();
      return;
    }
    if (event.key.toLowerCase() === "l" && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) surLumiere();
      return;
    }
    if (event.key === "Escape") { surEchap(); return; }
    if (event.key.toLowerCase() === "e" && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) surEcran();
      return;
    }
    if (event.key.toLowerCase() === "p" && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) surPieds();
      return;
    }
    if (/^[1-9]$/.test(event.key) && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) surEmote(event.key);
      return;
    }
    const key = toucheDe(event);
    if (!key) return;
    keys.add(key);
    event.preventDefault();
    surAppui();
  });
  button.addEventListener("keyup", (event) => {
    modifiers(event);
    if (event.key === " ") event.preventDefault();
    keys.delete(toucheDe(event));
  });
  button.addEventListener("blur", () => { keys.clear(); surChangement(); });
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

/**
 * Rayon de la caméra orthographique sous le pointeur : les points P(d) = a + d · dir du monde
 * qui se projettent sous lui, d croissant vers la caméra (dir unitaire).
 */
export function rayonDuPointeur(clientX, clientY, svg, camYaw, camPitch, view) {
  const point = new DOMPoint(clientX, clientY).matrixTransform(svg.getScreenCTM().inverse());
  const cy = Math.cos(camYaw * Math.PI / 180), sy = Math.sin(camYaw * Math.PI / 180);
  const cp = Math.cos(camPitch * Math.PI / 180), sp = Math.sin(camPitch * Math.PI / 180);
  const r0 = (point.x - view.cx) / view.scale, r1 = (view.cy - point.y) / view.scale;
  // Inverse de la caméra (moteur/rendu.js) : tangage d'abord, puis cap.
  const z1 = -r1 * sp;
  return { a: [r0 * cy + z1 * sy, r1 * cp, -r0 * sy + z1 * cy], dir: [cp * sy, sp, cp * cy] };
}
