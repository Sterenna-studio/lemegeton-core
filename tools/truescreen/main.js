// « True screen » : le vrai visage de Lemegeton (moteur de minitel-musee, rendu Vidéotex
// 40 × 24 du Minitel) dessiné dans l'écran du corps SVG (gallery/robot.js).
// Assemblé dans gallery/truescreen.js par tools/build-truescreen.mjs.
import { EyesController } from "@musee/eyes/EyesController";
import { EMOTIONS } from "@musee/eyes/lemegetonEyes";
import { defaultEffects, renderTerminal, WIDTH, HEIGHT } from "@musee/videotex/renderer";

window.LemegetonTrueScreen = {
  width: WIDTH,
  height: HEIGHT,
  /**
   * Monte le visage dans un canvas ; style : "lemegeton" (yeux) ou "lemegeton-visage".
   * Les yeux prennent toute la place : taille maximale du moteur, ligne « HUMEUR : … »
   * (ligne 22) effacée, et l'image est recadrée autour des yeux au format `aspect`
   * (largeur / hauteur) de l'écran du SVG.
   */
  mount(canvas, { style = "lemegeton", reducedMotion = false, aspect = 4 / 3 } = {}) {
    const EYE_ROWS = 22;
    const COLS = 40;
    const cellW = WIDTH / COLS;
    const cellH = HEIGHT / 24;
    const controller = new EyesController({ style, palette: "cyan", scale: 99 });
    // Cadre fixe autour des yeux au repos, avec une marge pour le regard et les émotions
    // (4 colonnes, 3 lignes), au format de l'écran, borné aux lignes 0 à 21.
    const lit = (cell) => cell.char !== " " || cell.bg !== 0 || cell.mosaic;
    let left = COLS, right = 0, top = EYE_ROWS, bottom = 0;
    controller.getSnapshot().frame.cells.forEach((cell, index) => {
      const row = Math.floor(index / COLS), col = index % COLS;
      if (row >= EYE_ROWS || !lit(cell)) return;
      left = Math.min(left, col); right = Math.max(right, col);
      top = Math.min(top, row); bottom = Math.max(bottom, row);
    });
    if (left > right) { left = 0; right = COLS - 1; top = 0; bottom = EYE_ROWS - 1; }
    const cx = ((left + right + 1) / 2) * cellW;
    const cy = ((top + bottom + 1) / 2) * cellH;
    let sw = (right - left + 1 + 8) * cellW;
    let sh = (bottom - top + 1 + 6) * cellH;
    if (sw / sh > aspect) sh = sw / aspect; else sw = sh * aspect;
    const scaleDown = Math.min(1, WIDTH / sw, (EYE_ROWS * cellH) / sh);
    sw *= scaleDown; sh *= scaleDown;
    const sx = Math.max(0, Math.min(WIDTH - sw, cx - sw / 2));
    const sy = Math.max(0, Math.min(EYE_ROWS * cellH - sh, cy - sh / 2));
    canvas.width = 640;
    canvas.height = Math.round(640 / aspect);
    const ctx = canvas.getContext("2d");
    const work = document.createElement("canvas");
    work.width = WIDTH;
    work.height = HEIGHT;
    const workCtx = work.getContext("2d");
    // Le cadre du SVG fait déjà la courbure de l'écran : pas de courbure en double.
    const effects = { ...defaultEffects, curvature: false };
    let queued = false;
    let alive = true;
    const draw = () => {
      queued = false;
      if (!alive) return;
      const frame = controller.getSnapshot().frame;
      const blank = { char: " ", fg: 7, bg: 0 };
      const eyesOnly = { ...frame, cells: frame.cells.map((cell, index) => (index >= EYE_ROWS * COLS ? blank : cell)) };
      renderTerminal(workCtx, eyesOnly, effects, performance.now(), reducedMotion);
      ctx.drawImage(work, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    };
    const unsubscribe = controller.subscribe(() => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(draw);
      }
    });
    draw();
    if (!reducedMotion) controller.start();
    return {
      emotion(id) {
        const index = EMOTIONS.indexOf(id);
        if (index >= 0) controller.key(String(index));
      },
      neutral: () => controller.key("Retour"),
      follow: (x, y) => controller.follow(x, y),
      setStyle: (next) => controller.setStyle(next),
      destroy() {
        alive = false;
        controller.stop();
        unsubscribe?.();
      },
    };
  },
};
