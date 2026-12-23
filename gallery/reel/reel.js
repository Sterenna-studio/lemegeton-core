// Page du vrai robot : ses gestes, sa coque transparente et sa vue éclatée, sur le modèle
// modeles/lemegeton-reel.glb (généré par tools/lemegeton-3d/build-reel.mjs).
const vue = document.getElementById("reel");
const curseur = document.querySelector("[data-eclate]");
const gestes = [...document.querySelectorAll("[data-geste]")];
const coque = document.querySelector("[data-coque]");

const pret = new Promise((ok) => (vue.loaded ? ok() : vue.addEventListener("load", ok, { once: true })));
const presser = (nom) => gestes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.geste === nom)));

/** Pose la vue éclatée. Sans geste en cours : les deux se partagent le même squelette. */
async function eclater(v) {
  await pret;
  presser(null);
  if (vue.animationName !== "eclate") { vue.pause(); vue.animationName = "eclate"; await vue.updateComplete; }
  vue.pause();
  vue.currentTime = Math.min(v, .999);
  reculer(v);
}
/** La caméra recule à mesure que les pièces s'écartent, sans changer l'angle choisi. */
let recul = 0;
function reculer(v) {
  if (v === recul) return;
  const o = vue.getCameraOrbit();
  recul = v;
  vue.cameraTarget = `0m ${(.218 + .03 * v).toFixed(3)}m ${(.04 * v).toFixed(3)}m`;
  vue.cameraOrbit = `${o.theta}rad ${o.phi}rad ${v ? `${Math.round(105 + 45 * v)}%` : "auto"}`;
}
curseur.addEventListener("input", () => eclater(curseur.value / 100));

for (const b of gestes) b.addEventListener("click", async () => {
  await pret;
  const joue = b.getAttribute("aria-pressed") === "true";
  curseur.value = 0;
  if (joue) { eclater(0); return; }
  reculer(0);
  presser(b.dataset.geste);
  vue.animationName = b.dataset.geste;
  await vue.updateComplete;
  vue.currentTime = 0;
  vue.play({ repetitions: 1 });
});
vue.addEventListener("finished", () => presser(null));

coque.addEventListener("click", async () => {
  await pret;
  const voir = coque.getAttribute("aria-pressed") !== "true";
  coque.setAttribute("aria-pressed", String(voir));
  for (const m of vue.model.materials.filter((x) => x.name === "coque")) {
    const [r, v, b] = m.pbrMetallicRoughness.baseColorFactor;
    m.setAlphaMode(voir ? "BLEND" : "OPAQUE");
    m.pbrMetallicRoughness.setBaseColorFactor([r, v, b, voir ? .16 : 1]);
  }
});

// Planche des visages : mêmes rangées de pixels et mêmes couleurs que robot-reel/commun/lmg_dessin.h.
const VISAGES = /* visages:début */{"joy":{"nom":"Joie","teinte":"#00e5ff","g":[0,0,114744,520446,932295,792963,526593,0,0]},"sadness":{"nom":"Tristesse","teinte":"#5aa8ff","g":[0,0,14784,63984,260604,1047039,1047039,520446,254076]},"surprise":{"nom":"Surprise","teinte":"#00e5ff","g":[254076,520446,932295,792963,792963,792963,932295,520446,254076]},"anger":{"nom":"Colère","teinte":"#ff4a3d","g":[0,0,917511,1015839,1040511,1047039,1047039,520446,254076]},"fear":{"nom":"Peur","teinte":"#00e5ff","g":[0,0,114744,254076,254076,254076,114744,0,0]},"disgust":{"nom":"Dégoût","teinte":"#00e5ff","g":[0,0,0,0,1047039,1047039,520446,254076,0]},"confusion":{"nom":"Perplexité","teinte":"#00e5ff","g":[253952,520192,1046528,1046528,1047039,1047039,1046782,520316,253952]},"love":{"nom":"Affection","teinte":"#ff3dff","g":[405702,1014255,1047039,1047039,520446,254076,114744,32784,0]},"sleepy":{"nom":"Sommeil","teinte":"#00e5ff","g":[0,0,0,0,0,526593,792963,520446,254076]},"excitement":{"nom":"Excitation","teinte":"#ffd400","g":[32784,114744,114744,1047039,520446,254076,487662,405702,266370]}}/* visages:fin */;
const planche = document.querySelector("[data-visages]");
for (const [, { nom, teinte, g }] of Object.entries(VISAGES)) {
  const fig = document.createElement("figure"), c = document.createElement("canvas"), t = document.createElement("figcaption");
  c.width = 400; c.height = 240; c.setAttribute("role", "img"); c.setAttribute("aria-label", `Visage : ${nom}`); t.textContent = nom;
  const d = c.getContext("2d");
  d.fillStyle = "#081e22"; d.fillRect(0, 0, 400, 240);
  d.fillStyle = teinte;
  g.forEach((bits, y) => { for (let x = 0; x < 20; x++) if (bits >> (19 - x) & 1) d.fillRect(70 + x * 13, 45 + y * 13, 13, 13); });
  d.fillStyle = "rgba(0,0,0,.38)"; for (let y = 0; y < 240; y += 3) d.fillRect(0, y, 400, 1);
  fig.append(c, t); planche.append(fig);
}
