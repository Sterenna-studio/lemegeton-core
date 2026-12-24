// Pose du catalogue ramenée aux butées du vrai robot (robot-reel/) : degrés, bras [droit, gauche].
// Sans three.js : tools/check-espace.mjs l'essaie sous Node.
export const borne = (x, a, b) => Math.max(a, Math.min(b, x));

/** Tête ±45°, hochement −9 à 14 ; épaule −45 à 80, écart 0 à 110, coude 0 à 100, épaule et coude ensemble 110. */
export function membres({ lacet = 0, tangage = 0, bras = [] }) {
  return {
    lacet: borne(lacet, -45, 45), tangage: borne(tangage, -9, 14),
    bras: bras.map(({ pitch = 0, roll = 0, coude = 0 }) => {
      const leve = borne(pitch, -45, 80);
      return { leve, ecart: borne(Math.max(roll, 6), 0, 110), coude: borne(coude, 0, Math.min(100, 110 - leve)) };
    }),
  };
}
