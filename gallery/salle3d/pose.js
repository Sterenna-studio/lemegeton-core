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
 * dedans : jusqu'où un bras tendu devant lui peut se rabattre vers l'intérieur (6° pour LMG-A01).
 */
export function permise({ lacet = 0, tangage = 0, bras = [] }, dedans = 6) {
  const l = borne(lacet, -60, 60);
  const place = 1 - borne((Math.abs(l) - 15) / 30, 0, 1); // 1 de face, 0 dès 45°
  const t = borne(tangage, -8 - 12 * place, 8 + 17 * place);
  return {
    lacet: l, tangage: t,
    bras: bras.map(({ pitch = 0, roll = 0, stretch = 0, coude = 0 }) => {
      const p = borne(pitch, -60, 180);
      const mini = p > 95 ? borne(20 + (p - 110) * .67, 6, 42) : p > 60 ? borne(6 - (p - 60) * .4 * dedans / 6, -dedans, 6) : 6;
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

/** Le même geste pour LMG-A02 : le bout de son index se pose au milieu du bouton (main « presse »). */
const avant02 = { pitch: 61.7, roll: 57, coude: 63.5, stretch: .08 }, appuyer02 = { pitch: 76.9, roll: 53, coude: 75 };
export const BOUTON_A02 = {
  contact: true, // le doigt touche exprès
  cles: [
    { t: 0 },
    { t: .7, gauche: avant02, tete: tournee },
    { t: 1.05, gauche: appuyer02, tete: tournee },
    { t: 1.45, gauche: appuyer02, tete: tournee },
    { t: 1.85, gauche: avant02, tete: tournee },
    { t: 2.8 },
  ],
};

// --- LMG-A02 : bras qui vont où on leur dit, et foulée du patineur ---
/** Épaule (à ±93, 176, 0), haut du bras, de coude à milieu de la paume, allongement (mm). */
export const BRAS = { x: 93, y: 176, haut: 43, bas: 54.5, tuyau: 110, dedans: 30 };
/**
 * Le bras qui met le milieu de la paume au point voulu (repère du torse, mm) : { pitch, roll, coude,
 * stretch, reste }, reste étant la distance manquante. k : 1 à gauche, −1 à droite. Près de lui, le coude plie ; plus loin, le tuyau s'allonge.
 */
export function atteindre([x, y, z], k) {
  const dx = k * x - BRAS.x, dy = y - BRAS.y, d = Math.max(1, Math.hypot(dx, dy, z));
  const { haut: a, bas: b } = BRAS;
  const stretch = borne((d - a - b) / BRAS.tuyau, 0, 1);
  const c = stretch > 0 ? 0 : Math.acos(borne((d * d - a * a - b * b) / (2 * a * b), Math.cos(100 * RAD), 1));
  // Dans le repère du bras avant l'écart : la paume est à (0, −H, V).
  const H = a + (b + BRAS.tuyau * stretch) * Math.cos(c), V = b * Math.sin(c);
  const roll = borne(Math.asin(borne(dx / Math.max(H, 1), -1, 1)) / RAD, -BRAS.dedans, 126), C = Math.cos(roll * RAD) * H;
  let pitch = (Math.atan2(z, -dy) - Math.atan2(V, C)) / RAD;
  if (pitch < -120) pitch += 360;
  pitch = borne(pitch, -60, 180);
  const p = pitch * RAD, r = roll * RAD, ey = -C * Math.cos(p) + V * Math.sin(p), ez = C * Math.sin(p) + V * Math.cos(p);
  return { pitch, roll, coude: c / RAD, stretch, reste: Math.hypot(H * Math.sin(r) - dx, ey - dy, ez - z) };
}

// --- LMG-A02 : ses bras contournent son corps ---
// Côté bras, x est toujours compté vers l'extérieur (k : 1 à gauche, −1 à droite). Le haut du bras
// sait tourner sur lui-même (vrille) : le coude reste au large et l'avant-bras revient devant lui.
const deg = (x) => x / RAD, Lmax = BRAS.bas + BRAS.tuyau;
/** Son torse (repère du torse, mm), relevé sur le modèle : un coffre au devant penché. */
export const TORSE = { x: 80, y0: 86, y1: 196, z0: -53, z1: 57.5, pente: .471, seuil: 114 };
/** Sa tête, autour de son cou (0, 206, 0). */
export const TETE = { cou: 206, x: 100, y1: 177, z0: -100, z1: 75.4 };
/** Distance d'un point (vrai repère du torse) au torse et à la tête ; négative : dedans. tete : { lacet, tangage } ou null. */
export function jeuCorps(x, y, z, tete = null) {
  const t = TORSE, torse = Math.max(Math.abs(x) - t.x, t.y0 - y, y - t.y1, t.z0 - z, z - t.z1, (z - t.z1 + t.pente * (y - t.seuil)) / 1.105);
  if (!tete) return torse;
  const a = -(tete.lacet ?? 0) * RAD, b = (tete.tangage ?? 0) * RAD, v = y - TETE.cou;
  const hx = x * Math.cos(a) + z * Math.sin(a), w = z * Math.cos(a) - x * Math.sin(a), hy = v * Math.cos(b) - w * Math.sin(b), hz = v * Math.sin(b) + w * Math.cos(b);
  return Math.min(torse, Math.max(Math.abs(hx) - TETE.x, -hy, hy - TETE.y1, TETE.z0 - hz, hz - TETE.z1));
}
const coudeEn = (p, r) => { const C = BRAS.haut * Math.cos(r * RAD); return [BRAS.x + BRAS.haut * Math.sin(r * RAD), BRAS.y - C * Math.cos(p * RAD), C * Math.sin(p * RAD)]; };
/** Où arrive le milieu de la paume : [x vers l'extérieur, y, z]. */
export function paumeDe({ pitch, roll, coude, stretch = 0, vrille = 0 }) {
  const L = BRAS.bas + BRAS.tuyau * stretch, c = coude * RAD, t = vrille * RAD, r = roll * RAD, p = pitch * RAD;
  const v = [L * Math.sin(c) * Math.sin(t), -BRAS.haut - L * Math.cos(c), L * Math.sin(c) * Math.cos(t)];
  const w = [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r), v[2]];
  return [BRAS.x + w[0], BRAS.y + w[1] * Math.cos(p) + w[2] * Math.sin(p), w[2] * Math.cos(p) - w[1] * Math.sin(p)];
}
/** L'épaule est placée (pitch, roll) : ce que font la vrille, le coude et le tuyau pour que la paume soit en P. */
export function articuler(P, pitch, roll) {
  const E = coudeEn(pitch, roll), [x, y, z] = [P[0] - E[0], P[1] - E[1], P[2] - E[2]], L = Math.max(1, Math.hypot(x, y, z)), p = pitch * RAD, r = roll * RAD;
  const w1 = y * Math.cos(p) - z * Math.sin(p), w2 = y * Math.sin(p) + z * Math.cos(p), v0 = x * Math.cos(r) + w1 * Math.sin(r), v1 = w1 * Math.cos(r) - x * Math.sin(r);
  return { pitch, roll, coude: Math.min(100, deg(Math.acos(borne(-v1 / L, -1, 1)))), vrille: Math.hypot(v0, w2) < L * .02 ? 0 : deg(Math.atan2(v0, w2)), stretch: borne((L - BRAS.bas) / BRAS.tuyau, 0, 1), L, trop: Math.max(0, deg(Math.acos(borne(-v1 / L, -1, 1))) - 100) };
}
/** Le jeu le plus petit entre un bras (épaule, coude, paume P) et le corps. */
export function jeuBras(pitch, roll, P, k, tete = null) {
  const E = coudeEn(pitch, roll), S = [BRAS.x, BRAS.y, 0], L = Math.hypot(P[0] - E[0], P[1] - E[1], P[2] - E[2]) || 1;
  let m = Infinity;
  const voir = (A, B, u, rayon) => { m = Math.min(m, jeuCorps(k * (A[0] + (B[0] - A[0]) * u), A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, tete) - rayon); };
  voir(S, E, .62, 12); voir(S, E, 1, 11.5);
  for (const [d, rayon] of [[16, 12], [30, 14], [L * .5, 13], [L - 16, 14], [L, 12], [L + 14, 9], [L + 30, 6]]) voir(E, P, Math.max(0, d) / L, rayon);
  return m;
}
/**
 * Où placer l'épaule pour que la paume soit en P sans que rien ne traverse le corps : la position libre
 * la plus proche de pref. avant : la réponse de l'image précédente, d'où l'on repart aussi.
 */
export function placerEpaule(P, k, { pref, avant = null, tete = null, marge = 1.5 }) {
  const cout = (p, r) => {
    if (p < -60 || p > 180 || r < -BRAS.dedans || r > 126) return Infinity;
    const j = articuler(P, p, r), manque = Math.max(0, marge - jeuBras(p, r, P, k, tete)), loin = Math.max(0, BRAS.bas - j.L, j.L - Lmax);
    return 9 * manque * manque + 6 * loin * loin + 2 * j.trop * j.trop + .02 * (p - pref.pitch) ** 2 + .03 * (r - pref.roll) ** 2 + .0015 * j.vrille ** 2;
  };
  let mieux = null;
  for (const d of avant ? [pref, avant] : [pref, { pitch: pref.pitch, roll: pref.roll + 30 }, { pitch: pref.pitch - 40, roll: pref.roll + 10 }]) {
    let p = borne(d.pitch, -60, 180), r = borne(d.roll, -BRAS.dedans, 126), c = cout(p, r);
    for (let pas = 20; pas > .4; pas /= 2) for (let tours = 0; tours < 4; tours += 1) {
      let [bp, br, bc] = [p, r, c];
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [.7, -.7], [-.7, .7], [-.7, -.7]]) { const e = cout(p + u * pas, r + v * pas); if (e < bc) [bp, br, bc] = [p + u * pas, r + v * pas, e]; }
      if (bc === c) break;
      [p, r, c] = [bp, br, bc];
    }
    if (!mieux || c < mieux.c - .01) mieux = { pitch: p, roll: r, c };
  }
  return mieux;
}
/** L'épaule qu'on aimerait pour viser P : coude bas, jamais rentré. */
export function epauleNaturelle([x, y, z]) {
  const dx = x - BRAS.x, dy = y - BRAS.y, d = Math.hypot(dx, dy, z);
  return { pitch: borne(deg(Math.atan2(z, -dy)) - 32 * borne(1 - (d - 90) / 130, .25, 1), -60, 170), roll: borne(deg(Math.asin(borne(dx / Math.max(d, 1), -1, 1))), 5, 100) };
}
/** Un point trop près du corps est repoussé juste devant (ou sur le côté). rayon : la place de la main. */
export function repousser(P, k, tete = null, rayon = 13) {
  const Q = [...P], f = (q) => jeuCorps(k * q[0], q[1], q[2], tete);
  for (let i = 0; i < 6; i += 1) {
    const d = f(Q); if (d >= rayon) break;
    const g = [0, 1, 2].map((a) => { const q = [...Q]; q[a] += .5; return (f(q) - d) / .5; }), n = Math.hypot(...g) || 1;
    for (let a = 0; a < 3; a += 1) Q[a] += g[a] / n * (rayon - d + .1);
  }
  return Q;
}
const doux = (x) => { const u = borne(x, 0, 1); return u * u * (3 - 2 * u); };
/**
 * Le chemin d'une pose à l'autre, u de 0 à 1 : le tuyau rentre, l'épaule se place, puis seulement
 * l'avant-bras s'étend. En route, l'épaule s'écarte autant qu'il faut pour ne rien toucher.
 */
export function enDeuxTemps(de, vers, u, k, tete = null) {
  if (u >= 1) return vers;
  const a = doux(u / .55), mel = (c) => (de[c] ?? 0) + ((vers[c] ?? 0) - (de[c] ?? 0)) * a;
  const j = { pitch: mel("pitch"), roll: mel("roll"), coude: mel("coude"), vrille: mel("vrille"), stretch: (de.stretch ?? 0) * (1 - doux(u / .3)) + vers.stretch * doux((u - .5) / .5) };
  const jeu = (r) => jeuBras(j.pitch, r, paumeDe({ ...j, roll: r }), k, tete);
  if (jeu(j.roll) < 0 && u < .97) {
    let [bas, haut] = [j.roll, j.roll]; while (haut < 100 && jeu(haut) < 0) haut += 6;
    if (jeu(haut) >= 0) { for (let i = 0; i < 6; i += 1) { const m = (bas + haut) / 2; if (jeu(m) < 0) bas = m; else haut = m; } j.roll += (haut - j.roll) * Math.min(1, (1 - u) * 5); }
  }
  return j;
}

/**
 * Les deux jambes (droite, gauche) sur patins : un pied pousse sur le côté et vers l'arrière, puis
 * revient levé ; l'autre porte, genou souple. force : 0 (il glisse sur ses deux pieds) à 1.
 */
export function patinage(phase, force, pli = 0) {
  const s = Math.sin(phase) * force, retour = Math.max(0, -Math.sin(2 * phase)) * force;
  return {
    roulis: 6 * s,
    jambes: [-1, 1].map((k) => {
      const u = Math.max(0, k * s), leve = u > 0 ? retour : 0, porte = Math.max(0, -k * s);
      return {
        ecart: 21 * u, ouvre: 20 * u,
        hanche: borne(14 + 4 * porte - 34 * u + 24 * leve + 26 * pli, -30, 45),
        genou: borne(24 + 8 * porte - 20 * u + 34 * leve + 24 * pli, 0, 50),
      };
    }),
  };
}
