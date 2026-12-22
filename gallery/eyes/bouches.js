// Vitrine de la bouche de Lemegéton, sous les moteurs d'yeux (page eyes/).
//
// Le dessin vient tel quel de Sigil (../bouche-styles.js : styles, tête ovale, écran rétro) et la
// parole simulée de ../bouche.js : les mêmes que sur le robot. Ici, les quatre styles disent la
// même phrase ensemble, pour les comparer. Rien ne parle tout seul : il faut « Dire » ou le
// curseur, et au repos aucune bouche n'est dessinée (le canon n'a que des yeux). Ni son, ni micro.

(function () {
  const B = window.BoucheStyles;
  const Parole = window.LemegetonBouche;
  const section = document.getElementById("bouche");
  if (!B || !Parole || !section) return;

  const L = 640;
  const H = 480;
  const TETE = 340; // hauteur de la tête ovale, en pixels de canvas
  const TRAIT = 1.6; // épaisseur des traits : le canvas est affiché environ deux fois plus petit
  const CELLULE = 9; // gros pixels de l'écran rétro
  const BASCULE = 520; // ms pour éteindre puis rallumer l'écran
  const CLIN = 150; // ms de clignement
  const BONJOUR = "Bonjour, je suis Lemegéton.";
  const calme = matchMedia("(prefers-reduced-motion: reduce)");

  const $ = (id) => document.getElementById(id);
  const champ = $("bouche-phrase");
  const curseur = $("bouche-ouverture");
  const valeur = $("bouche-valeur");
  const statut = $("bouche-statut");
  const ruban = $("bouche-ruban");
  const boutonsEcran = [...section.querySelectorAll("[data-ecran]")];
  const suivi = $("eye-tracking");

  const cartes = [...section.querySelectorAll("[data-bouche]")].map((hote) => {
    const canvas = document.createElement("canvas");
    canvas.width = L;
    canvas.height = H;
    canvas.setAttribute("aria-hidden", "true");
    hote.append(canvas);
    return { style: hote.dataset.bouche, ctx: canvas.getContext("2d") };
  });

  const etat = {
    n: 0, // ouverture affichée, lissée
    manuel: 0, // ouverture tenue au curseur
    parole: null, // { debut, segments, lettres }
    pas: 0, // heure du dernier lissage
    lettre: -1,
    ecran: "moderne",
    bascule: null, // { debut, vers }
    regard: { x: 0, y: 0 },
    cible: { x: 0, y: 0 },
    clin: 2500, // heure du prochain clignement
    visible: false,
    boucle: 0,
  };

  const ouvertureOeil = (maintenant) => {
    if (calme.matches) return 1;
    const passe = maintenant - etat.clin;
    if (passe < 0) return 1;
    if (passe > CLIN) {
      etat.clin = maintenant + 2200 + Math.random() * 3600;
      return 1;
    }
    return Math.max(0.06, Math.abs(1 - (2 * passe) / CLIN));
  };

  function dessinerOeil(ctx, cx, cy, w, h, effet) {
    const retro = etat.ecran === "retro";
    const rx = (w / 2) * effet.echelle;
    const ry = (h / 2) * effet.echelle;
    const trace = () => {
      if (retro) {
        B.oeilPixels(ctx, cx - rx, cy - ry, rx * 2, ry * 2, CELLULE);
        return;
      }
      ctx.fillStyle = B.degradeYeux(ctx, cx, cy, Math.max(rx, ry));
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    ctx.save();
    ctx.shadowColor = retro ? B.RETRO.halo : "rgba(0,255,204,.7)";
    ctx.shadowBlur = 16 * TRAIT * effet.eclat;
    trace();
    if (effet.eclat > 1.01) {
      // « Lueur » : la même forme ajoutée en lumière (ctx.filter manque à Safari).
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(1, (effet.eclat - 1) * 0.6);
      trace();
    }
    ctx.restore();
  }

  function dessinerCarte({ style, ctx }, maintenant, paupiere, ouvertureEcran) {
    const retro = etat.ecran === "retro";
    const geo = B.geometrieVisage(L / 2, H / 2, TETE, etat.regard, TRAIT);
    const couleur = retro ? B.RETRO.phosphore : "#00ffcc";
    ctx.clearRect(0, 0, L, H);
    B.dessinerTete(ctx, geo, etat.ecran);
    ctx.save();
    B.decouperInterieur(ctx, geo.tete);
    const effet = B.yeux(style, etat.n);
    for (const x of [geo.yeux.gauche, geo.yeux.droite]) {
      dessinerOeil(ctx, x, geo.yeux.y, geo.yeux.w, geo.yeux.h * paupiere, effet);
    }
    B.dessiner(style, ctx, { ...geo.bouche, couleur, halo: retro ? B.RETRO.halo : undefined }, etat.n, maintenant);
    ctx.restore();
    if (retro) B.balayageRetro(ctx, geo.tete, calme.matches ? 0 : maintenant);
    B.extinction(ctx, geo.tete, ouvertureEcran);
  }

  // Le ruban : une colonne par lettre, haute comme la bouche est ouverte.
  function ecrireRuban(lettres, segments) {
    ruban.replaceChildren(
      ...lettres.map((lettre, i) => {
        const colonne = document.createElement("span");
        const barre = document.createElement("i");
        barre.style.height = `${Math.round(segments[i][1] * 50)}px`;
        const signe = document.createElement("b");
        signe.textContent = lettre === " " ? "\u00a0" : lettre;
        colonne.append(barre, signe);
        return colonne;
      }),
    );
    etat.lettre = -1;
  }

  function marquer(index) {
    if (index === etat.lettre) return;
    ruban.children[etat.lettre]?.classList.remove("dite");
    ruban.children[index]?.classList.add("dite");
    etat.lettre = index;
  }

  function preparer(texte) {
    const phrase = texte.trim().slice(0, champ.maxLength) || BONJOUR;
    const lettres = [...phrase.toUpperCase()];
    const segments = Parole.segmentsParole(phrase, null, Parole.graineDe(phrase));
    ecrireRuban(lettres, segments);
    return { phrase, lettres, segments };
  }

  function tenir(ouverture) {
    etat.manuel = ouverture;
    curseur.value = String(Math.round(ouverture * 100));
    valeur.textContent = `${curseur.value} %`;
  }

  function parler(texte) {
    const { phrase, segments } = preparer(texte);
    tenir(0);
    etat.parole = { debut: performance.now(), segments };
    statut.textContent = `Il dit : « ${phrase} »`;
    lancer();
  }

  function lettreDite(segments, ecoule) {
    let i = 0;
    while (i < segments.length && ecoule >= segments[i][0]) ecoule -= segments[i++][0];
    return i;
  }

  function image(maintenant) {
    etat.boucle = etat.visible ? requestAnimationFrame(image) : 0;
    let cible = etat.manuel;
    if (etat.parole) {
      const ecoule = Math.max(0, (maintenant - etat.parole.debut) / 1000);
      const niveau = Parole.niveauParole(etat.parole.segments, ecoule);
      if (niveau === null) {
        etat.parole = null;
        marquer(-1);
        statut.textContent = "Il se tait : la bouche disparaît.";
      } else {
        cible = niveau;
        marquer(lettreDite(etat.parole.segments, ecoule));
      }
    }
    // lisser() est réglé pour 60 images par seconde : même vitesse sur un écran plus rapide.
    if (maintenant - etat.pas > 14) {
      etat.n = B.lisser(etat.n, cible);
      etat.pas = maintenant;
    }
    if (etat.n < 0.001) etat.n = 0;

    const vise = suivi?.getAttribute("aria-pressed") === "false" ? { x: 0, y: 0 } : etat.cible;
    for (const axe of ["x", "y"]) etat.regard[axe] += (vise[axe] - etat.regard[axe]) * (calme.matches ? 1 : 0.14);

    let ouvertureEcran = 1;
    if (etat.bascule) {
      const p = (maintenant - etat.bascule.debut) / BASCULE;
      if (p >= 0.5) etat.ecran = etat.bascule.vers;
      if (p >= 1) etat.bascule = null;
      else ouvertureEcran = Math.abs(1 - 2 * Math.max(0, p));
    }
    const paupiere = ouvertureOeil(maintenant);
    for (const carte of cartes) dessinerCarte(carte, maintenant, paupiere, ouvertureEcran);
  }

  function lancer() {
    if (!etat.boucle && etat.visible) etat.boucle = requestAnimationFrame(image);
  }

  $("bouche-dire").addEventListener("submit", (event) => {
    event.preventDefault();
    parler(champ.value);
  });
  for (const bouton of section.querySelectorAll("[data-phrase]")) {
    bouton.addEventListener("click", () => {
      champ.value = bouton.dataset.phrase;
      parler(champ.value);
    });
  }
  curseur.addEventListener("input", () => {
    etat.parole = null;
    marquer(-1);
    tenir(curseur.valueAsNumber / 100);
    statut.textContent = etat.manuel ? "Ouverture tenue au curseur." : "Bouche fermée : rien n’est dessiné.";
  });
  for (const bouton of boutonsEcran) {
    bouton.addEventListener("click", () => {
      const vers = bouton.dataset.ecran;
      for (const autre of boutonsEcran) autre.setAttribute("aria-pressed", String(autre === bouton));
      if (calme.matches) etat.ecran = vers;
      else etat.bascule = { debut: performance.now(), vers };
    });
  }
  section.addEventListener("pointermove", (event) => {
    const hote = event.target.closest("[data-bouche]");
    if (!hote) return;
    const boite = hote.getBoundingClientRect();
    etat.cible = {
      x: ((event.clientX - boite.left) / boite.width) * 2 - 1,
      y: ((event.clientY - boite.top) / boite.height) * 2 - 1,
    };
  });
  section.querySelector(".eye-grid").addEventListener("pointerleave", () => {
    etat.cible = { x: 0, y: 0 };
  });

  // Hors de l'écran, rien ne tourne.
  new IntersectionObserver((entrees) => {
    etat.visible = entrees.at(-1).isIntersecting;
    lancer();
  }).observe(section);

  preparer(champ.value);
  tenir(0);
  for (const carte of cartes) dessinerCarte(carte, 0, 1, 1);
})();
