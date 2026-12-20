// Moteur commun des pseudo-modèles 3D de Lemegéton : caméra, dessin des pièces, pose dans une
// scène et plateau tournant. Sorti de gallery/lemegeton-v3.js au lot 0 de
// FEUILLE_DE_ROUTE_GALERIE.md, à l'identique (la v3 garde sa copie figée).
//
// Chaque image est une projection orthographique : une face plane se projette par une
// transformation affine, donc les décors (touches, écran, grille, texte) sont dessinés à plat
// dans le repère de leur face puis posés avec matrix().
//
// Les définitions SVG (dégradés, filtres) appartiennent à chaque robot : le style passé à
// dessinerPiece donne leur préfixe (« lmg3 » : #lmg3-ball, #lmg3-grain, #lmg3-glow) et
// les couleurs du trait et du cœur de l'antenne.

import { DEG, add, centroid, cross, dot, f1, f3, mul, newell, pointsOf, sub, transform, unit } from "./geometrie.js?v=93c573133c";

export function camera(yawDeg, pitchDeg, view) {
  const s = view.scale ?? 1;
  const cy = Math.cos(yawDeg * DEG), sy = Math.sin(yawDeg * DEG);
  const cp = Math.cos(pitchDeg * DEG), sp = Math.sin(pitchDeg * DEG);
  const rot = ([x, y, z]) => {
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  };
  const proj = (p) => {
    const r = rot(p);
    return [view.cx + s * r[0], view.cy - s * r[1], r[2]];
  };
  const matrix = (o, u, v) => {
    const po = proj(o), ru = rot(u), rv = rot(v);
    return `matrix(${f3(s * ru[0])} ${f3(-s * ru[1])} ${f3(s * rv[0])} ${f3(-s * rv[1])} ${f1(po[0])} ${f1(po[1])})`;
  };
  return { rot, proj, matrix, s };
}
/** Lumière en haut à gauche de l'observateur (repère de la vue). */
export const LIGHT = unit([-0.45, 0.6, 0.66]);

/**
 * Dessine une pièce : faces tournées vers la caméra, chacune avec son décor posé par matrix(),
 * le fil du bois si elle en a, puis un voile d'ombre selon la lumière et le trait.
 * style : { prefixe, trait, magenta }.
 */
export function dessinerPiece(part, cam, { prefixe, trait, magenta }) {
  if (part.kind === "ball") {
    const [x, y] = cam.proj(part.c);
    const r = part.r * cam.s;
    const core = part.extra === "antenna" ? `<circle class="${prefixe}-antenna-core" cx="${f1(x)}" cy="${f1(y)}" r="3.6" fill="${magenta}" filter="url(#${prefixe}-glow)"/>` : "";
    return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="url(#${prefixe}-ball)" stroke="${trait}" stroke-width="1.6"/><circle cx="${f1(x - r * .3)}" cy="${f1(y - r * .35)}" r="${f1(r * .25)}" fill="#fff" fill-opacity=".18"/>${core}`;
  }
  const middle = centroid(part.faces.flatMap((face) => face.pts));
  let out = "";
  for (const face of part.faces) {
    let n = newell(face.pts);
    if (dot(n, sub(centroid(face.pts), middle)) < 0) n = mul(n, -1);
    const nv = cam.rot(n);
    if (nv[2] <= 0.015) continue;
    const projected = face.pts.map(cam.proj);
    const d = `M${projected.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L")}Z`;
    const light = Math.max(0, dot(nv, LIGHT));
    const shade = Math.min(.6, .62 * (1 - light));
    // Repère de la face : celui du décor, sinon u horizontal pour le fil du bois.
    let fr = face.decor;
    if (!fr) {
      const u = Math.abs(n[1]) > .9 ? [1, 0, 0] : unit(cross([0, 1, 0], n));
      fr = { o: face.pts[0], u, v: cross(n, u) };
    }
    // Coordonnées dans le repère (o, u, v) : u et v sont orthogonaux mais pas forcément
    // unitaires (robot réduit dans une scène), d'où la division par leur carré.
    const local = face.pts.map((p) => [dot(sub(p, fr.o), fr.u) / dot(fr.u, fr.u), dot(sub(p, fr.o), fr.v) / dot(fr.v, fr.v)]);
    const dl = `M${local.map(([a, b]) => `${f1(a)} ${f1(b)}`).join("L")}Z`;
    const grain = face.grain ? `<path d="${dl}" fill="url(#${prefixe}-grain)"/>` : "";
    out += `<g transform="${cam.matrix(fr.o, fr.u, fr.v)}"><path d="${dl}" fill="${face.fill}"/>${grain}${face.decor?.svg ?? ""}</g>`;
    out += `<path d="${d}" fill="#000" fill-opacity="${shade.toFixed(2)}" stroke="${trait}" stroke-width="1.6" stroke-linejoin="round"/>`;
  }
  return out;
}

/** Arc d'onde au-dessus d'un point (antenne). */
export const arc = (cx, cy, r) => `M${f1(cx - .866 * r)} ${f1(cy - r / 2)}A${r} ${r} 0 0 1 ${f1(cx + .866 * r)} ${f1(cy - r / 2)}`;
/** Profondeur du centre d'un groupe de pièces dans la vue (plus grand = plus près). */
export const groupDepth = (parts, cam) => cam.rot(centroid(pointsOf(parts)))[2];

/**
 * Pose un modèle dans une scène : taille, cap (degrés, 0 = face à +z), position (x, z) au sol.
 * Le modèle est un objet de groupes : listes de pièces, ou listes de listes (jambes, bras),
 * plus le repère de l'écran (screen : o, u, v).
 */
export function poser(model, { x = 0, z = 0, heading = 0, scale = 1 }) {
  const c = Math.cos(heading * DEG) * scale, sn = Math.sin(heading * DEG) * scale;
  const fn = (p) => [x + p[0] * c + p[2] * sn, p[1] * scale, z - p[0] * sn + p[2] * c];
  const moveAll = (parts) => parts.map((part) => {
    const moved = transform(part, fn);
    if (moved.kind === "ball") moved.r = part.r * scale;
    return moved;
  });
  for (const [key, group] of Object.entries(model)) {
    if (key === "screen" || !Array.isArray(group)) continue;
    model[key] = Array.isArray(group[0]) ? group.map(moveAll) : moveAll(group);
  }
  const o = model.screen.o;
  model.screen = { o: fn(o), u: sub(fn(add(o, model.screen.u)), fn(o)), v: sub(fn(add(o, model.screen.v)), fn(o)) };
}

/**
 * Plateau tournant dans la page : glisser (horizontal = tourner, vertical = incliner),
 * flèches du clavier, boutons de vue ; rotation lente tant qu'on n'y touche pas.
 * Sans mouvement (prefers-reduced-motion) : ni rotation seule, ni respiration.
 * peindre(svg, { yaw, pitch, t, still }) dessine une image ; presets : [{ yaw, label }].
 */
export function plateau({ svg, button, figure, reduced, still, presets, peindre }) {
  const state = { yaw: still.yaw, pitch: still.pitch, target: null, idleUntil: 0, dragging: null, visible: true, last: 0 };
  const bar = figure.querySelector("[data-robot-views]");
  const chips = [];
  const norm = (a) => ((a % 360) + 540) % 360 - 180;
  function mark() {
    for (const chip of chips) chip.setAttribute("aria-pressed", String(Math.abs(norm(state.yaw - Number(chip.dataset.yaw))) < 12));
  }
  function goTo(yaw) {
    state.target = state.yaw + norm(yaw - state.yaw);
    state.idleUntil = performance.now() + 9000;
    wake();
  }
  if (bar) {
    bar.replaceChildren();
    bar.hidden = false;
    for (const preset of presets) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.dataset.yaw = String(preset.yaw);
      chip.textContent = preset.label;
      chip.addEventListener("click", () => goTo(preset.yaw));
      bar.append(chip);
      chips.push(chip);
    }
  }
  button.setAttribute("aria-label", "Changer l’humeur de Lemegéton (glisser ou flèches : tourner et incliner)");
  button.style.touchAction = "pan-y";

  let moved = 0;
  button.addEventListener("pointerdown", (event) => {
    state.dragging = { x: event.clientX, y: event.clientY };
    moved = 0;
    button.setPointerCapture?.(event.pointerId);
  });
  button.addEventListener("pointermove", (event) => {
    if (!state.dragging) return;
    const dx = event.clientX - state.dragging.x;
    const dy = event.clientY - state.dragging.y;
    state.dragging = { x: event.clientX, y: event.clientY };
    moved += Math.abs(dx) + Math.abs(dy);
    state.yaw -= dx * 0.6;
    state.pitch = Math.max(2, Math.min(38, state.pitch + dy * 0.25));
    state.target = null;
    state.idleUntil = performance.now() + 9000;
    wake();
  });
  const release = () => { state.dragging = null; };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  // Un glisser n'est pas un clic : il ne change pas l'humeur.
  button.addEventListener("click", (event) => {
    if (moved > 8) { event.stopImmediatePropagation(); event.preventDefault(); }
    moved = 0;
  }, true);
  button.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: 30, ArrowRight: -30 }[event.key];
    if (step) { goTo(state.yaw + step); event.preventDefault(); }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      state.pitch = Math.max(2, Math.min(38, state.pitch + (event.key === "ArrowUp" ? 6 : -6)));
      state.idleUntil = performance.now() + 9000;
      event.preventDefault();
      wake();
    }
  });

  let raf = 0;
  function tick(now) {
    raf = 0;
    if (!svg.isConnected) return;
    const dt = Math.min(.1, (now - (state.last || now)) / 1000);
    state.last = now;
    const moving = !reduced.matches;
    if (state.target !== null) {
      const gap = state.target - state.yaw;
      state.yaw += Math.abs(gap) < .5 ? gap : gap * Math.min(1, dt * 7);
      if (Math.abs(gap) < .5) state.target = null;
    } else if (moving && !state.dragging && now > state.idleUntil) state.yaw += dt * 16;
    peindre(svg, { yaw: state.yaw, pitch: state.pitch, t: now / 1000, still: !moving });
    mark();
    if (state.visible && (moving || state.target !== null)) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      if (state.visible) wake();
    }).observe(svg);
  }
  reduced.addEventListener?.("change", wake);
  wake();
  return { goTo };
}
