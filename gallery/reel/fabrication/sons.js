// Sons de la page Fabrication, fabriqués dans le navigateur (aucun fichier). Coupés tant qu'on ne les demande pas.
let ctx = null, sortie, bruit, moteur, actif = false;

function preparer() {
  ctx = new AudioContext();
  sortie = ctx.createGain(); sortie.gain.value = .35; sortie.connect(ctx.destination);
  bruit = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Le servo : deux dents de scie un peu désaccordées et le grain des engrenages, dans un filtre étroit.
  const f = ctx.createBiquadFilter(), g = ctx.createGain(), a = ctx.createOscillator(), b = ctx.createOscillator(), s = ctx.createBufferSource(), gs = ctx.createGain();
  f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 1.4; g.gain.value = 0; gs.gain.value = .25;
  a.type = b.type = "sawtooth"; b.detune.value = 17; s.buffer = bruit; s.loop = true;
  a.connect(f); b.connect(f); s.connect(gs).connect(f); f.connect(g).connect(sortie);
  for (const n of [a, b, s]) n.start();
  moteur = { f, g, a, b };
}

export function basculer(oui) {
  actif = oui;
  if (oui && !ctx) preparer();
  if (ctx) oui ? ctx.resume() : ctx.suspend();
}

/** Ronflement continu ; force de 0 (silence) à 1, note en hertz : 210 un gros servo, 330 un petit, 120 les roues. */
export function ronfler(force, note = 210) {
  if (!actif || !ctx) return;
  const t = ctx.currentTime;
  moteur.g.gain.setTargetAtTime(force * .22, t, .03);
  for (const o of [moteur.a, moteur.b]) o.frequency.setTargetAtTime(note * (.8 + .4 * force), t, .05);
  moteur.f.frequency.setTargetAtTime(note * 4, t, .05);
}

function choc(quand, freq, duree, volume, type = "bandpass") {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = bruit; f.type = type; f.frequency.value = freq; f.Q.value = 2;
  g.gain.setValueAtTime(volume, quand); g.gain.exponentialRampToValueAtTime(.001, quand + duree);
  s.connect(f).connect(g).connect(sortie); s.start(quand, 0, duree);
}

/** Une pièce qui arrive : grave si elle est grande, sec si elle est petite. */
export function poser(taille) {
  if (!actif || !ctx) return;
  const t = ctx.currentTime, k = Math.min(1, taille / 160);
  choc(t, 2600 - 2100 * k, .05 + .09 * k, .9); choc(t + .02, 300 - 160 * k, .08 + .1 * k, .8, "lowpass");
}

/** Cliquet de tournevis. */
export function visser() {
  if (!actif || !ctx) return;
  for (let i = 0; i < 7; i++) choc(ctx.currentTime + i * .055, 3400 + 120 * i, .018, .45);
}

/** Un fil qu'on branche. */
export function brancher() {
  if (!actif || !ctx) return;
  choc(ctx.currentTime, 1900, .03, .6); choc(ctx.currentTime + .05, 2700, .02, .5);
}
