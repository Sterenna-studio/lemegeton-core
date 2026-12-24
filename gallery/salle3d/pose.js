// Poses de Lemegéton en vraie 3D : foulée, appuis au sol et butées du modèle articulé
// (gallery/modeles/lemegeton-rig.glb). Sans three.js : tools/check-espace.mjs l'essaie sous Node.

const RAD = Math.PI / 180;
export const borne = (x, a, b) => Math.max(a, Math.min(b, x));

/** Jambe : hanche → genou → cheville → sol, en mm ; la hanche est à 40 mm du milieu. */
export const JAMBE = { cuisse: 35, tibia: 21, pied: 34, ecart: 40 };
/** Semelle, autour de la cheville : demi-largeur, talon et pointe (mm, relevés sur le modèle). */
export const SEMELLE = { cote: 32, talon: -30, pointe: 49.4 };
const HANCHE = JAMBE.cuisse + JAMBE.tibia + JAMBE.pied;

/** Une jambe à la phase a (radians) d'une foulée d'amplitude ampleur (degrés). */
export function foulee(a, ampleur) {
  const leve = Math.max(0, Math.cos(a));
  const hanche = ampleur * (Math.sin(a) + leve * .7);
  // Le genou ne plie pas plus que la cheville ne peut rattraper (25°) : la pointe reste levée.
  const genou = borne(leve * ampleur * 1.7, 0, borne(hanche + 22, 0, 50));
  return { hanche, genou };
}

/** Inclinaison du torse (degrés) : penché vers l'avant, tourné, appuyé sur le pied qui porte. */
export const allure = (phase, ampleur, pli = 0) => ({ avant: pli * 7 + ampleur * .12, lacet: ampleur * .16 * Math.cos(phase), roulis: -ampleur * .13 * Math.cos(phase) });

/** Les deux jambes (droite, gauche) : foulée, accroupi (pli) et jambes pendantes (vol). */
export function jambes({ phase = 0, ampleur = 0, pli = 0, vol = 0 }) {
  const { avant } = allure(phase, ampleur, pli);
  return [0, Math.PI].map((d, i) => {
    const f = foulee(phase + d, ampleur), leve = Math.max(0, Math.cos(phase + d));
    const hanche = borne(f.hanche + pli * 42 + vol * (i ? -8 : 12), -30, 45);
    const genou = borne(f.genou + pli * 48 + vol * 26, 0, 50);
    // La semelle reste à plat malgré le torse penché ; la pointe se lève un peu en avançant.
    const plat = genou - hanche + avant + leve * Math.min(ampleur, 10) * .3;
    return { hanche, genou, cheville: borne(vol ? -10 * vol : plat, -20, 25) };
  });
}

/**
 * Point le plus bas de chaque semelle (droite, gauche), en mm, torse à sa hauteur neutre :
 * il suffit de monter le torse de l'opposé du plus bas pour poser Lemegéton au sol.
 */
export function semelles(paire, { avant = 0, lacet = 0, roulis = 0 } = {}) {
  const [cx, sx, cy, sy, cz, sz] = [avant, lacet, roulis].flatMap((v) => [Math.cos(v * RAD), Math.sin(v * RAD)]);
  return paire.map(({ hanche, genou, cheville }, i) => {
    const a = hanche * RAD, b = (hanche - genou) * RAD, c = (hanche - genou + cheville) * RAD;
    const y0 = HANCHE - JAMBE.cuisse * Math.cos(a) - JAMBE.tibia * Math.cos(b), z0 = JAMBE.cuisse * Math.sin(a) + JAMBE.tibia * Math.sin(b);
    let bas = Infinity;
    for (const u of [-SEMELLE.cote, SEMELLE.cote]) for (const w of [SEMELLE.talon, SEMELLE.pointe]) {
      const x = (i ? 1 : -1) * JAMBE.ecart + u, y = y0 - JAMBE.pied * Math.cos(c) + w * Math.sin(c), z = z0 + JAMBE.pied * Math.sin(c) + w * Math.cos(c);
      // Rotation du torse, dans l'ordre XYZ de three.js.
      bas = Math.min(bas, (cx * sz + sx * sy * cz) * x + (cx * cz - sx * sy * sz) * y - sx * cy * z);
    }
    return bas;
  });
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

/**
 * Appuyer sur son bouton rouge (LMG-A) : il tourne la tête vers sa main gauche, ce qui dégage le
 * côté de la tête et lui présente le bouton ; le bras monte écarté, puis se rabat et le doigt appuie.
 * Mêmes temps que dans le catalogue. Trajet mesuré sur les maillages : la main ne traverse plus la tête.
 */
const appuyer = { pitch: 86, roll: 35, coude: 90 }, tournee = { lacet: 30, tangage: -6 };
export const BOUTON = {
  doigts: 45,
  cles: [
    { t: 0 },
    { t: .6, gauche: { pitch: 80, roll: 46, coude: 50 }, tete: tournee },
    { t: 1.05, gauche: appuyer, tete: tournee },
    { t: 1.45, gauche: appuyer, tete: tournee },
    { t: 1.85, gauche: { pitch: 78, roll: 46, coude: 45 }, tete: tournee },
    { t: 2.8 },
  ],
};
