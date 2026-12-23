// Bouche de Lemegéton, en mode test : la bouche de Sigil (bouche-styles.js, copiée telle quelle)
// posée sur l'écran des modèles SVG. Le canon n'a que des yeux : la bouche est coupée par défaut,
// et même allumée elle ne dessine rien au repos (elle n'existe que quand il parle).
//
// La parole simulée reprend segments_parole() de Sigil (src/sigil_core/bouche.py) : voyelles
// ouvertes, M/B/P fermées, pauses aux espaces et à la ponctuation, ~15 lettres par seconde. Même
// règle, mais pas les mêmes tirages : Sigil tire au hasard avec Python, ici avec mulberry32.
//
// Monté par robot.js sur chaque figure qui porte [data-robot-bouche].

(function () {
  const LETTRE = 0.065;
  const ESPACE = 0.09;
  const PONCTUATION = 0.28;
  const TEXTE_MAX = 300;
  const BONJOUR = "Bonjour, je suis Lemegéton.";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const XHTML_NS = "http://www.w3.org/1999/xhtml";

  // Géométrie commune aux trois modèles : des yeux de 9 × 9 pixels de 6 unités, centrés dans
  // l'écran, leurs centres à 66 unités l'un de l'autre.
  const OEIL = 54;
  const ECART_YEUX = 66;
  // Pendant la parole, les yeux rapetissent et montent pour laisser la place à la bouche.
  const REDUCTION = 0.72;
  const BOUCHE_H = 0.75; // place prise sous l'écart par la bouche, en hauteur d'œil
  const SILENCE = 700; // ms après la dernière syllabe avant que les yeux reviennent
  const RESOLUTION = 4; // pixels de canvas par unité d'écran

  function hasard(graine) {
    let a = graine >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function graineDe(texte) {
    let h = 2166136261;
    for (const car of texte) {
      h ^= car.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) & 0xffff;
  }

  /** [durée en s, ouverture 0..1] pour faire « dire » un texte, ou parler `duree` secondes. */
  function segmentsParole(texte, duree, graine = 0) {
    const tirer = hasard(graine);
    const segments = [];
    if (texte) {
      for (const car of texte.toUpperCase()) {
        if ("AEOÀÂÉÈÊÔ".includes(car)) segments.push([LETTRE, 0.6 + tirer() * 0.4]);
        else if ("IUYÎÏÛÙ".includes(car)) segments.push([LETTRE, 0.35 + tirer() * 0.3]);
        else if ("MBP".includes(car)) segments.push([LETTRE, 0]);
        else if (/[\p{L}\p{Nd}]/u.test(car)) segments.push([LETTRE, 0.12 + tirer() * 0.22]);
        else if (".,;:!?…".includes(car)) segments.push([PONCTUATION, 0]);
        else segments.push([ESPACE, 0]);
      }
    } else if (duree) {
      let ecoule = 0;
      while (ecoule < duree) {
        let seg;
        if (tirer() < 0.15) seg = [0.12 + tirer() * 0.25, 0];
        else {
          const longueur = 0.08 + tirer() * 0.12;
          seg = [longueur, tirer() < 0.55 ? 0.55 + tirer() * 0.45 : 0.12 + tirer() * 0.25];
        }
        seg[0] = Math.min(seg[0], duree - ecoule);
        segments.push(seg);
        ecoule += seg[0];
      }
    }
    return segments;
  }

  /** Ouverture à `ecoule` secondes du début ; null une fois la parole finie. */
  function niveauParole(segments, ecoule) {
    if (ecoule < 0) return 0;
    for (const [duree, niveau] of segments) {
      if (ecoule < duree) return niveau;
      ecoule -= duree;
    }
    return null;
  }

  function chip(texte, attributs = {}) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "robot-chip";
    bouton.textContent = texte;
    for (const [nom, valeur] of Object.entries(attributs)) bouton.setAttribute(nom, valeur);
    return bouton;
  }

  function mount({ figure, svg, eyes, clip, robot, say, restingText, reduced }) {
    const place = figure.querySelector("[data-robot-bouche]");
    const B = window.BoucheStyles;
    if (!place || !clip || !eyes || !B) return;

    const x = +clip.getAttribute("x") || 0;
    const y = +clip.getAttribute("y") || 0;
    const w = +clip.getAttribute("width");
    const h = +clip.getAttribute("height");
    const cx = x + w / 2;
    const hautYeux = y + h / 2 - OEIL / 2;
    const petit = OEIL * REDUCTION;
    const hautParole = y + (h - petit * (1 + B.ECART + BOUCHE_H)) / 2;
    const filtre = eyes.getAttribute("filter") ? `url(${eyes.getAttribute("filter").match(/#[^)]+/)[0]})` : "";
    const couleur = getComputedStyle(eyes.querySelector("path") ?? eyes).fill || "#00ffcc";

    // L'interface : une bascule, puis les styles et « Faire dire ».
    place.hidden = false;
    place.replaceChildren();
    const bascule = chip("Bouche (test)", { "aria-pressed": "false" });
    const panneau = document.createElement("div");
    panneau.className = "page-card__row robot-bouche";
    panneau.hidden = true;
    const styles = B.STYLES.map((style) => {
      const bouton = chip(style.nom, { "aria-pressed": String(style.id === B.DEFAUT), title: style.description, "data-style": style.id });
      bouton.addEventListener("click", () => choisir(style.id));
      return bouton;
    });
    const formulaire = document.createElement("form");
    formulaire.className = "robot-dire";
    const champ = document.createElement("input");
    champ.type = "text";
    champ.maxLength = TEXTE_MAX;
    champ.placeholder = "Faire dire…";
    champ.setAttribute("aria-label", "Phrase à faire dire à Lemegéton");
    const dire = chip("Dire");
    dire.type = "submit";
    formulaire.append(champ, dire);
    panneau.append(...styles, formulaire);
    place.append(bascule, panneau);

    const etat = { actif: false, style: B.DEFAUT, n: 0, k: 0, parole: null, finParole: -Infinity, avant: null, frame: null, ctx: null, boucle: 0 };

    function choisir(id) {
      etat.style = id;
      for (const bouton of styles) bouton.setAttribute("aria-pressed", String(bouton.dataset.style === id));
    }

    function parler(texte) {
      const phrase = texte.trim().slice(0, TEXTE_MAX) || BONJOUR;
      etat.parole = { debut: performance.now(), segments: segmentsParole(phrase, null, graineDe(phrase)) };
      if (!robot.screen) say(`« ${phrase} »`);
    }

    // Yeux : position de parole (k de 0 à 1) et effet du style « lueur ».
    function poserYeux(effet) {
      const s = 1 - (1 - REDUCTION) * etat.k;
      const haut = hautYeux + (hautParole - hautYeux) * etat.k;
      const e = effet.echelle;
      const centreY = haut + (OEIL * s) / 2;
      robot.layout = etat.k > 0.001 || e !== 1
        ? `translate(${cx}px, ${centreY}px) scale(${s * e}) translate(${-cx}px, ${-(hautYeux + OEIL / 2)}px)`
        : "";
      robot.applyEyes();
      eyes.style.filter = effet.eclat !== 1 ? `${filtre} brightness(${effet.eclat.toFixed(2)})`.trim() : "";
    }

    function image(maintenant) {
      if (!etat.actif) return;
      etat.boucle = requestAnimationFrame(image);
      let cible = 0;
      if (etat.parole) {
        const niveau = niveauParole(etat.parole.segments, (maintenant - etat.parole.debut) / 1000);
        if (niveau === null) {
          etat.parole = null;
          etat.finParole = maintenant;
          if (!robot.screen) say(restingText);
        } else cible = niveau;
      }
      etat.n = B.lisser(etat.n, cible);
      const parle = etat.parole || maintenant - etat.finParole < SILENCE;
      const kCible = parle && etat.style !== "lueur" && !robot.screen ? 1 : 0;
      // Glissement des yeux réglé sur le temps (~0,1 s), pas sur la cadence d'affichage.
      const pas = Math.min(1, (maintenant - (etat.avant ?? maintenant)) / 100);
      etat.avant = maintenant;
      etat.k = reduced.matches ? kCible : etat.k + (kCible - etat.k) * pas;
      poserYeux(robot.screen ? { eclat: 1, echelle: 1 } : B.yeux(etat.style, etat.n));

      const { ctx } = etat;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      if (robot.screen || etat.style === "lueur") return;
      ctx.setTransform(RESOLUTION, 0, 0, RESOLUTION, -x * RESOLUTION, -y * RESOLUTION);
      const oeil = OEIL * REDUCTION;
      const haut = hautYeux + (hautParole - hautYeux) * etat.k;
      B.dessiner(etat.style, ctx, {
        cx, cy: haut + oeil * (1 + B.ECART), w: ECART_YEUX * REDUCTION * 0.7, h: oeil, e: 1, couleur, halo: couleur,
      }, etat.n, maintenant);
    }

    function allumer() {
      etat.actif = true;
      const frame = document.createElementNS(SVG_NS, "foreignObject");
      frame.setAttribute("class", "lmg-bouche-frame");
      for (const [nom, valeur] of Object.entries({ x, y, width: w, height: h })) frame.setAttribute(nom, String(valeur));
      frame.style.pointerEvents = "none";
      const canvas = document.createElementNS(XHTML_NS, "canvas");
      canvas.width = Math.round(w * RESOLUTION);
      canvas.height = Math.round(h * RESOLUTION);
      canvas.setAttribute("style", "display:block;width:100%;height:100%");
      frame.append(canvas);
      eyes.after(frame);
      etat.frame = frame;
      etat.ctx = canvas.getContext("2d");
      eyes.style.transition = "none";
      panneau.hidden = false;
      bascule.setAttribute("aria-pressed", "true");
      etat.boucle = requestAnimationFrame(image);
      parler(BONJOUR);
    }

    function eteindre() {
      etat.actif = false;
      cancelAnimationFrame(etat.boucle);
      etat.frame?.remove();
      etat.frame = null;
      etat.parole = null;
      etat.n = 0;
      etat.k = 0;
      etat.avant = null;
      robot.layout = "";
      robot.applyEyes();
      eyes.style.filter = "";
      eyes.style.transition = "";
      panneau.hidden = true;
      bascule.setAttribute("aria-pressed", "false");
      if (!robot.screen) say(restingText);
    }

    bascule.addEventListener("click", () => (etat.actif ? eteindre() : allumer()));
    formulaire.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!etat.actif) return;
      parler(champ.value);
      champ.select();
    });
  }

  window.LemegetonBouche = { segmentsParole, niveauParole, graineDe, mount };
})();
