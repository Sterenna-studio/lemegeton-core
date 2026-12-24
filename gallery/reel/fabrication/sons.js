// Sons de la page Fabrication. Coupés tant qu'on ne les demande pas ; rien n'est chargé avant.
//
// Moteurs : de vrais enregistrements CC0 (sons/, sources et découpe dans tools/sons/). Chaque articulation a sa
// boucle, jouée plus ou moins vite selon la vitesse vraie : la hauteur monte au démarrage et retombe à l'arrêt.
// Montage (pièces posées, vis, prises) : sons calculés ici.

/** Suite pseudo-aléatoire fixe : le même moteur sonne toujours pareil. */
function hasard(graine) { let s = graine >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function niveler(d, crete) { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= crete / m; return d; }

/** boucle : durée en s, donnée par fabriquer_sons.py ; allure : vitesse de lecture à la vitesse nominale. */
export const MOTEURS = {
  petit: { boucle: 4.39476, allure: .84, volume: .75 },
  gros: { boucle: 1.33837, allure: .92, volume: .95 },
  roue: { boucle: 1.14381, allure: .95, volume: .6 },
};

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

/** Rend une promesse : les moteurs sont chargés (un moteur introuvable reste muet, la page continue). */
export function basculer(oui) {
  actif = oui;
  let pret = Promise.resolve();
  if (oui && !ctx) {
    ctx = new AudioContext(); sortie = ctx.createDynamicsCompressor(); sortie.threshold.value = -14; sortie.ratio.value = 4;
    const v = ctx.createGain(); v.gain.value = .8; sortie.connect(v).connect(ctx.destination);
    pret = Promise.all(Object.keys(MOTEURS).map(async (type) => {
      try {
        const r = await fetch(new URL(`./sons/${type}.mp3`, import.meta.url)); if (!r.ok) throw new Error(`${type}.mp3 : ${r.status}`);
        boucles.set(type, await ctx.decodeAudioData(await r.arrayBuffer()));
      } catch (e) { console.warn("Son de moteur absent", e); }
    }));
  }
  if (ctx) oui ? ctx.resume() : ctx.suspend();
  return pret;
}

function moteur(axe, type) {
  if (voix.has(axe)) return voix.get(axe);
  const { boucle, allure, volume } = MOTEURS[type], s = ctx.createBufferSource(), g = ctx.createGain(), debut = .1; // le fichier déborde de .15 s de chaque côté
  s.buffer = boucles.get(type); s.loop = true; s.loopStart = debut; s.loopEnd = debut + boucle; g.gain.value = 0;
  s.connect(g).connect(sortie); s.start(0, debut + alea() * boucle);
  const v = { s, g, volume, allure: allure * (.97 + .06 * alea()), tourne: false }; s.playbackRate.value = v.allure * .25; voix.set(axe, v); return v; // deux moteurs ne tournent jamais tout à fait pareil
}
function jouer(d, volume = 1) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = tampon(d); g.gain.value = volume; s.connect(g).connect(sortie); s.start(); }

/** Une articulation tourne : vitesse de 0 (arrêt) à 1 (nominale) ; effort : 1 à vide, plus quand elle soulève. */
export function tourner(axe, type, vitesse, effort = 1) {
  if (!actif || !ctx || (!vitesse && !voix.get(axe)?.tourne) || (!voix.has(axe) && !boucles.has(type))) return;
  const v = moteur(axe, type), t = ctx.currentTime, va = vitesse > .01;
  v.s.playbackRate.setTargetAtTime(v.allure * (.25 + .75 * Math.min(1, vitesse)) * (1.06 - .06 * effort), t, va ? .06 : .05);
  v.g.gain.setTargetAtTime(va ? v.volume * effort * (.45 + .55 * Math.min(1, vitesse)) : 0, t, va ? .02 : .035);
  v.tourne = va;
}
export function taire() { for (const [a] of voix) tourner(a, "", 0); }

export function poser(taille, metal = false) { if (actif && ctx) jouer(sonPoser(ctx.sampleRate, taille, metal, alea)); }
export function visser() { if (actif && ctx) jouer(sonVisser(ctx.sampleRate, alea)); }
export function brancher() { if (actif && ctx) jouer(sonBrancher(ctx.sampleRate, alea)); }
