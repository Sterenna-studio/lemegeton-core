// Sons de la page Fabrication, calculés dans le navigateur (aucun fichier, aucun enregistrement). Coupés tant
// qu'on ne les demande pas.
//
// Un servo ne bourdonne pas, il engrène : à chaque dent qui passe, un petit choc fait sonner le boîtier.
// On calcule donc une boucle de chocs, train d'engrenages par train d'engrenages, à la vitesse nominale ; la page
// la joue plus ou moins vite selon la vitesse vraie de l'articulation, et la hauteur suit, au démarrage comme à
// l'arrêt. Les résonances du boîtier, elles, ne bougent pas. Chaque articulation a son propre moteur.

/** Suite pseudo-aléatoire fixe : le même moteur sonne toujours pareil. */
function hasard(graine) { let s = graine >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function niveler(d, crete) { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= crete / m; return d; }

/**
 * Trains : tours par seconde de l'arbre, dents du pignon, force. Le premier est l'arbre du moteur.
 * boitier : résonances [Hz, netteté, gain]. balais : souffle du moteur. sol : roulement sur la table.
 */
export const MOTEURS = {
  petit: { trains: [[60, 11, 1], [13, 10, .7], [3, 9, .55], [.75, 8, .3]], balais: .16, sol: 0, boitier: [[1150, 3, 1], [2450, 4, .8], [4300, 3, .4]], grave: 260, volume: 1.35 },
  gros: { trains: [[37, 10, 1], [8, 9, .9], [2, 9, .8], [.5, 8, .45]], balais: .12, sol: 0, boitier: [[520, 2.5, 1], [1350, 3.5, .8], [2900, 3, .35]], grave: 130, volume: 1.35 },
  roue: { trains: [[42, 12, .8], [7, 11, .8], [1.5, 10, .5]], balais: .1, sol: .5, boitier: [[380, 2, 1], [980, 3, .7], [2100, 3, .3]], grave: 80, volume: 1.1 },
};

/** Quatre secondes de moteur à la vitesse nominale, bouclables. */
export function boucleMoteur(type, sr = 44100, graine = 1) {
  const { trains, balais, sol } = MOTEURS[type], n = sr * 4, d = new Float32Array(n), r = hasard(graine);
  for (const [tours, dents, force] of trains) {
    const total = Math.round(tours * 4) * dents, roue = Math.max(dents, Math.round(dents * 3.4)); // la grande roue que mène le pignon
    const pignon = Array.from({ length: dents }, () => .75 + .5 * r()), menee = Array.from({ length: roue }, () => .7 + .6 * r());
    const long = Math.round(sr * Math.min(.004, .7 * 4 / total)), amorti = 5 / long;
    for (let k = 0; k < total; k++) {
      // Dents jamais identiques, pignon un peu excentré : c'est ce motif qui revient à chaque tour qu'on reconnaît.
      const f = force * pignon[k % dents] * menee[k % roue] * (1 + .35 * Math.sin(2 * Math.PI * k / dents)) * (.9 + .2 * r());
      const i0 = Math.round((k + (r() - .5) * .07) * n / total);
      for (let i = 0; i < long; i++) d[(i0 + i + n) % n] += f * Math.exp(-i * amorti) * (Math.sin(Math.PI * i / long * 3) * .7 + (r() - .5) * .9);
    }
  }
  // Balais sur le collecteur : un souffle haché, trois fois par tour ; roulement : un souffle grave.
  const arbre = Math.round(trains[0][0] * 4) * 3; let avant = 0, lent = 0;
  for (let i = 0; i < n; i++) {
    const b = r() * 2 - 1, haut = b - avant; avant = b; lent += (b - lent) * .02;
    d[i] += balais * haut * (.35 + .65 * Math.abs(Math.sin(Math.PI * arbre * i / n))) + sol * lent * 6 * (.8 + .2 * Math.sin(2 * Math.PI * 6 * i / n));
  }
  const m = 256; for (let i = 0; i < m; i++) d[i] = d[i] * i / m + d[n - m + i] * (1 - i / m); // raccord
  return niveler(d.subarray(0, n - m), .95);
}

/** Vibrations propres qu'un choc réveille, chacune s'éteint à son rythme : [Hz, force, durée en s]. */
function frapper(d, sr, t, force, modes, grain, r) {
  const i0 = Math.round(t * sr), g = Math.round(sr * grain);
  for (let i = 0; i < g && i0 + i < d.length; i++) d[i0 + i] += force * (r() * 2 - 1) * (1 - i / g) ** 2;
  for (const [f, a, tau] of modes) { const p = r() * 6.28; for (let i = 0; i0 + i < d.length && i < tau * sr * 6; i++) d[i0 + i] += force * a * Math.min(1, i / 12) * Math.exp(-i / (tau * sr)) * Math.sin(2 * Math.PI * f * i / sr + p); }
}

/** Une pièce posée : le plastique claque sourd, le métal tinte ; plus elle est grande, plus c'est grave. Elle rebondit à peine. */
export function sonPoser(sr, taille, metal, r) {
  const d = new Float32Array(Math.round(sr * .4)), k = Math.min(1, Math.max(.05, taille / 170)), f = (metal ? 2300 : 900) * (1.7 - 1.25 * k), tau = metal ? .045 : .011 + .012 * k;
  const modes = [[f, .8, tau], [f * 1.58, .5, tau * .7], [f * 2.41, .35, tau * .5], [f * 3.9, .18, tau * .35], [120 + 90 * (1 - k), .7 * k, .03]];
  frapper(d, sr, .002, 1, modes, .0025, r); frapper(d, sr, .05 + .02 * r(), .32, modes, .002, r); frapper(d, sr, .083 + .02 * r(), .13, modes, .0015, r);
  return niveler(d, .45 + .4 * k);
}
/** Tournevis à cliquet : trois coups de poignet, puis la vis arrive en butée. */
export function sonVisser(sr, r) {
  const d = new Float32Array(Math.round(sr * .95)), acier = [[3900, .5, .004], [6100, .35, .003], [2150, .4, .006]];
  for (let c = 0; c < 3; c++) for (let i = 0; i < 7; i++) { const u = i / 6; frapper(d, sr, .01 + c * .25 + .15 * (u + .12 * Math.sin(Math.PI * 2 * u)) + .002 * r(), .5 + .3 * r(), acier, .0012, r); }
  frapper(d, sr, .8, .9, [[640, .9, .012], [1500, .5, .008], [3300, .3, .005]], .003, r);
  return niveler(d, .5);
}
/** Une prise : elle glisse, puis elle s'enclenche. */
export function sonBrancher(sr, r) {
  const d = new Float32Array(Math.round(sr * .22)); let b = 0;
  for (let i = 0, n = Math.round(sr * .07); i < n; i++) { b += ((r() * 2 - 1) - b) * .35; d[i] = b * .16 * Math.sin(Math.PI * i / n); }
  frapper(d, sr, .075, .7, [[2700, .6, .005], [4700, .4, .003], [1250, .5, .007]], .001, r); frapper(d, sr, .088, .4, [[1900, .6, .006], [3500, .3, .004]], .001, r);
  return niveler(d, .5);
}

let ctx = null, sortie, actif = false;
const voix = new Map(), boucles = new Map(), alea = hasard(7);
const tampon = (d) => { const b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); return b; };

export function basculer(oui) {
  actif = oui;
  if (oui && !ctx) {
    ctx = new AudioContext(); sortie = ctx.createDynamicsCompressor(); sortie.threshold.value = -14; sortie.ratio.value = 4;
    const v = ctx.createGain(); v.gain.value = .8; sortie.connect(v).connect(ctx.destination);
  }
  if (ctx) oui ? ctx.resume() : ctx.suspend();
}

function moteur(axe, type) {
  if (voix.has(axe)) return voix.get(axe);
  const { boitier, grave, volume } = MOTEURS[type];
  if (!boucles.has(type)) boucles.set(type, tampon(boucleMoteur(type, ctx.sampleRate, 11 + type.length)));
  const s = ctx.createBufferSource(), g = ctx.createGain(), bas = ctx.createBiquadFilter(), direct = ctx.createGain(); s.buffer = boucles.get(type); s.loop = true;
  bas.type = "highpass"; bas.frequency.value = grave; direct.gain.value = .22; g.gain.value = 0; s.connect(bas); bas.connect(direct).connect(g);
  for (const [f, q, a] of boitier) { const b = ctx.createBiquadFilter(), p = ctx.createGain(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; p.gain.value = a; bas.connect(b).connect(p).connect(g); }
  g.connect(sortie); s.start(0, alea() * 3);
  const v = { s, g, volume, ecart: .96 + .08 * alea(), tourne: false }; voix.set(axe, v); return v; // deux servos ne tournent jamais tout à fait pareil
}
function jouer(d, volume = 1) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = tampon(d); g.gain.value = volume; s.connect(g).connect(sortie); s.start(); }

/** Une articulation tourne : vitesse de 0 (arrêt) à 1 (nominale) ; effort : 1 à vide, plus quand elle soulève. */
export function tourner(axe, type, vitesse, effort = 1) {
  if (!actif || !ctx || (!vitesse && !voix.get(axe)?.tourne)) return;
  const v = moteur(axe, type), t = ctx.currentTime, va = vitesse > .01;
  v.s.playbackRate.setTargetAtTime(Math.max(.12, vitesse * v.ecart * (1.06 - .06 * effort) * (.985 + .03 * alea())), t, va ? .07 : .05);
  v.g.gain.setTargetAtTime(va ? v.volume * effort * (.35 + .65 * Math.min(1, vitesse)) : 0, t, va ? .02 : .035);
  if (va !== v.tourne) { v.tourne = va; const d = new Float32Array(Math.round(ctx.sampleRate * .08)), k = type === "petit" ? 1 : .55; frapper(d, ctx.sampleRate, .001, 1, [[1700 * k, .7, .006], [3100 * k, .4, .004], [420 * k, .6, .01]], .0015, alea); jouer(niveler(d, va ? .18 : .3)); } // le jeu des dents se rattrape
}
export function taire() { for (const [a] of voix) tourner(a, "", 0); }

export function poser(taille, metal = false) { if (actif && ctx) jouer(sonPoser(ctx.sampleRate, taille, metal, alea)); }
export function visser() { if (actif && ctx) jouer(sonVisser(ctx.sampleRate, alea)); }
export function brancher() { if (actif && ctx) jouer(sonBrancher(ctx.sampleRate, alea)); }
