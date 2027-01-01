// Le lecteur d'écran : il montre un programme (catalogues/programmes.js), ou une image ou une vidéo choisie par le
// visiteur, sur n'importe quel écran dont l'image est une toile. Sans three.js.
//
// Une seule source à la fois, peinte au plus 24 fois par seconde : envoyer une image à la carte graphique coûte cher.
// Un fichier du visiteur reste dans son navigateur : rien n'est envoyé, rien n'est gardé. Une vidéo démarre muette,
// et s'arrête dès qu'on ne la voit plus.
import { programmeDe } from "../catalogues/programmes.js?v=7670376b33";

const L = 512, H = 384;
const toile = (l, h) => Object.assign(document.createElement("canvas"), { width: l, height: h });
/** La plus grande place de w × h dans l × h, centrée : [x, y, largeur, hauteur]. */
export const contenir = (w, h, l, ht) => { const k = Math.min(l / w, ht / h); return [(l - w * k) / 2, (ht - h * k) / 2, w * k, h * k]; };

/** racine : l'adresse de gallery/. */
export function creerLecteur({ racine }) {
  const source = toile(L, H), c = source.getContext("2d");
  let programme = null, media = null, vues = [], t = 0, attente = 0, n = 0, tour = 0, adresse = "", muet = true, montree = "";
  const poser = (m, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, L, H); c.drawImage(m, ...contenir(w, h, L, H)); };
  const image = (src) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error("image illisible")); i.src = src; });
  function vider() {
    if (media?.video) { media.video.pause(); media.video.removeAttribute("src"); media.video.load(); }
    if (adresse) URL.revokeObjectURL(adresse);
    programme = media = null; adresse = ""; vues = []; t = 0; attente = 0; muet = true; montree = ""; n += 1; tour += 1;
    return tour;
  }
  const lecteur = {
    /** L'identifiant du programme, "fichier" pour celui du visiteur, ou null. */
    get id() { return programme?.id ?? (media ? "fichier" : null); },
    get video() { return Boolean(media?.video); },
    get muet() { return muet; },
    get pret() { return Boolean(media || programme?.dessiner || vues.length); },
    /** Un programme du catalogue ; null : plus rien. */
    async choisir(id) {
      const moi = vider(); programme = programmeDe(id);
      for (const src of programme?.images ?? []) { const i = await image(racine + src).catch(() => null); if (moi !== tour) return; if (i) { vues.push(i); n += 1; } }
    },
    /** Une image ou une vidéo du visiteur. Rend faux si ce navigateur ne sait pas la lire ; le programme d'avant reste alors. */
    async fichier(f) {
      const url = URL.createObjectURL(f), video = f.type.startsWith("video/");
      let neuf;
      try {
        if (video) {
          const v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto" });
          await new Promise((ok, non) => { const g = setTimeout(() => non(new Error("vidéo trop longue à ouvrir")), 15000); v.onloadeddata = () => { clearTimeout(g); ok(); }; v.onerror = () => { clearTimeout(g); non(new Error("vidéo illisible")); }; v.src = url; });
          if (!v.videoWidth) throw new Error("pas d'image dans la vidéo");
          neuf = { video: v };
        } else neuf = { image: await image(url) };
      } catch { URL.revokeObjectURL(url); return false; }
      vider(); media = neuf; adresse = url; return true;
    },
    arreter() { vider(); },
    /** Le son d'une vidéo, sur un clic seulement. */
    son(oui) { if (media?.video) { muet = !oui; media.video.muted = muet; } },
    /** Personne ne regarde : la vidéo attend. */
    pause() { media?.video?.pause(); },
    /** Fait avancer la source. vu : elle est à l'écran ; calme : mouvement réduit ; cadence : images par seconde au plus. */
    avancer(dt, { vu = true, calme = false, cadence = 24 } = {}) {
      if (!this.pret) return;
      const v = media?.video;
      if (!vu) { v?.pause(); return; }
      if (v?.paused) v.play().catch(() => {});
      t += dt; attente -= dt;
      if (attente > 0) return;
      attente = Math.max(0, attente + 1 / cadence);
      if (media?.image) { if (media.peint) return; media.peint = true; poser(media.image, media.image.naturalWidth || L, media.image.naturalHeight || H); }
      else if (v) { if (v.readyState < 2 || v.currentTime === media.instant) return; media.instant = v.currentTime; poser(v, v.videoWidth, v.videoHeight); }
      else if (vues.length) { const i = Math.floor(t / programme.duree) % vues.length, cle = `${i}/${vues.length}`; if (cle === montree) return; montree = cle; poser(vues[i], vues[i].naturalWidth, vues[i].naturalHeight); }
      else programme.dessiner(c, L, H, calme ? 4 : t);
      n += 1;
    },
    /**
     * Peint la source sur un écran, avec l'effet du tube. cible : { canvas, vu } (vu : gardé d'une image à l'autre) ;
     * type : une entrée de catalogues/ecrans.js. Rend vrai si la texture est à renvoyer.
     */
    peindre(cible, type = {}) {
      const cle = `${n}|${type.id}`;
      if (cible.vu === cle) return false;
      cible.vu = cle;
      const { width: l, height: h } = cible.canvas, x = cible.canvas.getContext("2d");
      x.save(); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.drawImage(source, 0, 0, l, h);
      if (type.id === "minitel-1b") { x.globalCompositeOperation = "saturation"; x.fillStyle = "#808080"; x.fillRect(0, 0, l, h); x.globalCompositeOperation = "source-over"; }
      const lignes = (type.lignes ?? .3) * .8;
      if (lignes) { x.fillStyle = `rgba(0,0,0,${lignes})`; for (let y = 0; y < h; y += 4) x.fillRect(0, y, l, 1.5); }
      if (type.id !== "lampe" && type.id !== "oled") {
        const v = x.createRadialGradient(l / 2, h / 2, h * .55, l / 2, h / 2, l * .7);
        v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.6)"); x.fillStyle = v; x.fillRect(0, 0, l, h);
      }
      x.restore();
      return true;
    },
  };
  return lecteur;
}

/** Quand Lemegéton réagit, son visage revient, puis le programme reprend un peu après. reagit : maintenant ; rend vrai si le programme est montré. */
export function partageEcran(attente = 1.6) {
  let reste = 0;
  return (dt, reagit) => { reste = reagit ? attente : Math.max(0, reste - dt); return reste === 0; };
}
