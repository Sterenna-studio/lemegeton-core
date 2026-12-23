// Poses de Lemegéton en vraie 3D : foulée, appuis au sol et butées du modèle articulé
// (gallery/modeles/lemegeton-rig.glb). Sans three.js : tools/check-espace.mjs l'essaie sous Node.

const RAD = Math.PI / 180;
export const borne = (x, a, b) => Math.max(a, Math.min(b, x));

/** Jambe : hanche → genou → cheville → sol, en mm. */
export const JAMBE = { cuisse: 35, tibia: 21, pied: 34 };
/** Hauteur de la hanche au-dessus de la semelle, pour une pose de jambe (degrés). */
export function portee({ hanche, genou, cheville }) {
  const penche = (hanche - genou + cheville) * RAD;
  return JAMBE.cuisse * Math.cos(hanche * RAD) + JAMBE.tibia * Math.cos((hanche - genou) * RAD) + JAMBE.pied * Math.cos(penche) + 38 * Math.abs(Math.sin(penche));
}
/** Une jambe à la phase a (radians) d'une foulée d'amplitude ampleur (degrés). */
export function foulee(a, ampleur) {
  const hanche = ampleur * Math.sin(a), leve = Math.max(0, Math.cos(a));
  const genou = borne(leve * ampleur * 1.7, 0, 50);
  return { hanche, genou, cheville: borne(genou - hanche + leve * 6, -20, 25) };
}

/**
 * Pose permise la plus proche : butées du modèle, menton contre le torse quand la tête tourne,
 * bras écartés quand ils montent au-dessus de la tête. Les gestes du catalogue y passent tous.
 */
export function permise({ lacet = 0, tangage = 0, bras = [] }) {
  const l = borne(lacet, -60, 60);
  const place = 1 - borne((Math.abs(l) - 15) / 30, 0, 1); // 1 de face, 0 dès 45°
  const t = borne(tangage, -8 - 12 * place, 8 + 17 * place);
  return {
    lacet: l, tangage: t,
    bras: bras.map(({ pitch = 0, roll = 0, stretch = 0, coude = 0 }) => {
      const p = borne(pitch, -60, 180);
      const mini = p > 95 ? borne(20 + (p - 110) * .67, 6, 42) : p > 60 ? borne(6 - (p - 60) * .4, -6, 6) : 6;
      // Le repos du catalogue est 0 : le bras pend alors à 9°, comme sur le modèle.
      return { pitch: p, roll: borne(Math.max(roll, roll > -1 && roll < 9 && p < 60 ? 9 : roll), mini, 126), stretch: borne(stretch, 0, 1), coude: borne(coude, 0, p > 30 ? 96 : 100) };
    }),
  };
}
