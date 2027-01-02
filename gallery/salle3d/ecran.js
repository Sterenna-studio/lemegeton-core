// Le lecteur d'écran : il montre un programme (catalogues/programmes.js), ou une image ou une vidéo choisie par le
// visiteur, sur n'importe quel écran dont l'image est une toile. Sans three.js.
//
// Une source par lecteur, peinte au plus 24 fois par seconde : envoyer une image à la carte graphique coûte cher.
// Un fichier du visiteur reste dans son navigateur : rien n'est envoyé, rien n'est gardé. Une vidéo démarre muette,
// et s'arrête dès qu'on ne la voit plus.
import { programmeDe } from "../catalogues/programmes.js?v=1eb2b20667";

const L = 512, H = 384; // le format ordinaire, 4/3
const toile = (l, h) => Object.assign(document.createElement("canvas"), { width: l, height: h });
/** La plus grande place de w × h dans l × h, centrée : [x, y, largeur, hauteur]. */
export const contenir = (w, h, l, ht) => { const k = Math.min(l / w, ht / h); return [(l - w * k) / 2, (ht - h * k) / 2, w * k, h * k]; };

/** racine : l'adresse de gallery/. */
export function creerLecteur({ racine }) {
  const source = toile(L, H), c = source.getContext("2d");
  let l0 = L, h0 = H, programme = null, media = null, vues = [], t = 0, attente = 0, n = 0, tour = 0, adresse = "", muet = true, montree = "";
  const poser = (m, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, l0, h0); c.drawImage(m, ...contenir(w, h, l0, h0)); };
  const image = (src) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error("image illisible")); i.src = src; });
  /** Certaines images SVG rendent une toile illisible pour la carte graphique : mieux vaut les refuser que figer la salle. */
  const lisible = (i) => { const e = toile(1, 1).getContext("2d"); e.drawImage(i, 0, 0, 1, 1); e.getImageData(0, 0, 1, 1); return i; };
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
        } else neuf = { image: lisible(await image(url)) };
      } catch { URL.revokeObjectURL(url); return false; }
      vider(); media = neuf; adresse = url; return true;
    },
    arreter() { vider(); },
    /** Le format de l'écran où elle passe : la source est redessinée à cette taille, sans bandes ni étirement. */
    format(l = L, h = H) {
      if (l === l0 && h === h0) return;
      source.width = l0 = l; source.height = h0 = h; attente = 0; montree = ""; n += 1; if (media) { media.peint = false; media.instant = -1; }
    },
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
      if (media?.image) { if (media.peint) return; media.peint = true; poser(media.image, media.image.naturalWidth || l0, media.image.naturalHeight || h0); }
      else if (v) { if (v.readyState < 2 || v.currentTime === media.instant) return; media.instant = v.currentTime; poser(v, v.videoWidth, v.videoHeight); }
      else if (vues.length) { const i = Math.floor(t / programme.duree) % vues.length, cle = `${i}/${vues.length}`; if (cle === montree) return; montree = cle; poser(vues[i], vues[i].naturalWidth, vues[i].naturalHeight); }
      else programme.dessiner(c, l0, h0, calme ? 4 : t);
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

/** Le choix d'un fichier de l'appareil : ajouter le champ à la page, puis champ.click() sur un geste ; faire(fichier) s'il y en a un. */
export function champFichier(faire) {
  const champ = Object.assign(document.createElement("input"), { type: "file", accept: "image/*,video/*", hidden: true });
  champ.addEventListener("change", () => { const f = champ.files[0]; champ.value = ""; if (f) faire(f); });
  return champ;
}
/** Ce qu'on dit d'un fichier : ouvert par ce lecteur, ou illisible ; ou : sur quel écran. */
export const direFichier = (ouvert, lecteur, ou) => (ouvert ? `${lecteur.video ? "Votre vidéo, sans le son" : "Votre image"} : ${ou}. Le fichier ne quitte pas votre appareil.` : "Ce navigateur ne sait pas lire ce fichier. Essayez une image JPEG ou PNG, ou une vidéo MP4.");

/** Quand Lemegéton réagit, son visage revient, puis le programme reprend un peu après. reagit : maintenant ; rend vrai si le programme est montré. */
export function partageEcran(attente = 1.6) {
  let reste = 0;
  return (dt, reagit) => { reste = reagit ? attente : Math.max(0, reste - dt); return reste === 0; };
}
