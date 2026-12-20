// « True screen » : le vrai visage de Lemegeton (moteur de minitel-musee, rendu Vidéotex
// 40 × 24 du Minitel) dessiné dans l'écran du corps SVG (gallery/robot.js).
// Assemblé dans gallery/truescreen.js par tools/build-truescreen.mjs.
import { EyesController } from "@musee/eyes/EyesController";
import { EMOTIONS } from "@musee/eyes/lemegetonEyes";
import { defaultEffects, renderTerminal, WIDTH, HEIGHT } from "@musee/videotex/renderer";

window.LemegetonTrueScreen = {
  width: WIDTH,
  height: HEIGHT,
  /** Monte le visage dans un canvas ; style : "lemegeton" (yeux) ou "lemegeton-visage". */
  mount(canvas, { style = "lemegeton", reducedMotion = false } = {}) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    const controller = new EyesController({ style, palette: "cyan" });
    // Le cadre du SVG fait déjà la courbure de l'écran : pas de courbure en double.
    const effects = { ...defaultEffects, curvature: false };
    let queued = false;
    let alive = true;
    const draw = () => {
      queued = false;
      if (alive) renderTerminal(ctx, controller.getSnapshot().frame, effects, performance.now(), reducedMotion);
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
