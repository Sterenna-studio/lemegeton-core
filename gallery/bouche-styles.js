// Copie de Sigil (dépôt privé MutenRock/sigil, src/sigil_core/webui_static/bouche-styles.js,
// commit 1307f82), reprise telle quelle pour la galerie : dessin seul, sans adresse ni jeton.
// Une correction se fait dans Sigil, puis se recopie ici. Branchée par gallery/bouche.js.
//
// Styles de bouche : UNE bibliothèque, partagée par la page de réglages (/reglages-visage) et par
// les visages (bouche-visage.js sur /visage, /playground, l'overlay). Ce qu'on
// voit dans l'atelier est donc exactement ce que les visages afficheront.
//
// Chaque style dessine dans un <canvas> à partir de :
//   g = { cx, cy, w, h, e }  — cx, cy : milieu du haut de la bouche ; w, h :
//                               largeur et hauteur d'un œil ; e : échelle
//                               (devicePixelRatio, pour l'épaisseur des traits)
//   n                         — ouverture lissée, de 0 à 1
//   t                         — horloge en ms (styles animés)
//
// Le canon Lemegeton n'a que des yeux : à n = 0, rien n'est dessiné, la bouche
// n'existe que quand elle parle. `lueur` ne dessine même jamais de bouche :
// ce sont les yeux qui s'allument (`yeux(id, n)`).
//
// La liste des identifiants est recopiée dans sigil_core/bouche.py (STYLES) :
// un test vérifie qu'elles ne divergent pas.

(function () {
  const CYAN = "#00ffcc";
  const HALO = "rgba(0,255,204,.85)";

  const STYLES = [
    { id: "egaliseur", nom: "Égaliseur",
      description: "Des barres de VU-mètre sous les yeux : une créature-machine qui parle en signal." },
    { id: "onde", nom: "Onde",
      description: "Une ligne qui ondule avec la voix, comme un oscilloscope." },
    { id: "pixels", nom: "Mosaïque",
      description: "Bouche en gros pixels, en 4 crans, comme sur le Minitel." },
    { id: "lueur", nom: "Lueur des yeux",
      description: "Pas de bouche : les yeux s'illuminent et grossissent un peu quand elle parle. Fidèle au canon." },
  ];
  const IDS = STYLES.map((s) => s.id);
  const DEFAUT = "egaliseur";

  function visibilite(n) {
    return Math.max(0, Math.min(1, n / 0.08));
  }

  function lumiere(ctx, g, alpha) {
    ctx.globalAlpha = alpha;
    ctx.shadowColor = g.halo || HALO;
    ctx.shadowBlur = 14 * g.e;
  }

  function degradeYeux(ctx, x, y, r) {
    const d = ctx.createRadialGradient(x, y - r * 0.2, 0, x, y, r);
    d.addColorStop(0, "#d6fff5");
    d.addColorStop(0.45, CYAN);
    d.addColorStop(1, "#00b3ff");
    return d;
  }

  const DESSINS = {
    egaliseur(ctx, g, n, t) {
      const barres = 7;
      const pas = g.w * 0.22;
      const large = g.w * 0.14;
      const milieu = g.cy + g.h * 0.12;
      ctx.fillStyle = g.couleur || CYAN;
      for (let i = 0; i < barres; i++) {
        const k = i - (barres - 1) / 2;
        const enveloppe = 1 - Math.abs(k) / barres;
        const vie = 0.55 + 0.45 * Math.sin(t / 85 + i * 1.9) * Math.sin(t / 140 + i * 0.7);
        const h = Math.max(2 * g.e, n * g.h * 0.85 * enveloppe * vie);
        const x = g.cx + k * pas - large / 2;
        const r = Math.min(large / 2, h / 2);
        ctx.beginPath();
        ctx.roundRect(x, milieu - h / 2, large, h, r);
        ctx.fill();
      }
    },

    onde(ctx, g, n, t) {
      const demi = g.w * 1.1;
      const amplitude = n * g.h * 0.32;
      const milieu = g.cy + g.h * 0.1;
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const u = i / 64;
        const x = g.cx - demi + u * demi * 2;
        const fenetre = Math.sin(Math.PI * u);
        const y = milieu + Math.sin(u * 14 + t / 70) * Math.sin(u * 5 - t / 210) * amplitude * fenetre;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineWidth = 3 * g.e;
      ctx.lineCap = "round";
      ctx.strokeStyle = g.couleur || CYAN;
      ctx.stroke();
    },

    pixels(ctx, g, n) {
      // Les mêmes crans que le firmware Minitel_Sigil (seuils du relais).
      const cran = n >= 0.65 ? 3 : n >= 0.35 ? 2 : n >= 0.08 ? 1 : 0;
      if (!cran) return;
      const formes = {
        1: ["  #######  "],
        2: [" ######### ", "  #######  "],
        3: ["  #######  ", " ######### ", " ######### ", "  #######  "],
      }[cran];
      const c = g.w * 0.22;
      const x0 = g.cx - (formes[0].length * c) / 2;
      ctx.fillStyle = g.couleur || CYAN;
      formes.forEach((ligne, j) => {
        [...ligne].forEach((car, i) => {
          if (car === "#") ctx.fillRect(x0 + i * c + 1, g.cy + j * c + 1, c - 2, c - 2);
        });
      });
    },

    lueur() { /* pas de bouche : voir yeux() */ },
  };

  function dessiner(id, ctx, g, n, t) {
    const dessin = DESSINS[id] || DESSINS[DEFAUT];
    const a = visibilite(n);
    if (a < 0.01) return;
    ctx.save();
    lumiere(ctx, g, a);
    dessin(ctx, g, Math.max(0, Math.min(1, n)), t);
    ctx.restore();
  }

  // Effet sur les yeux eux-mêmes : seul `lueur` en a un.
  function yeux(id, n) {
    if (id !== "lueur") return { eclat: 1, echelle: 1 };
    const v = Math.max(0, Math.min(1, n));
    return { eclat: 1 + 0.9 * v, echelle: 1 + 0.12 * v };
  }

  // Lissage d'affichage : la bouche s'ouvre vite et se referme plus doucement
  // (les niveaux arrivent ~10 fois par seconde, l'écran en montre 60).
  function lisser(actuel, cible) {
    return actuel + (cible - actuel) * (cible > actuel ? 0.55 : 0.2);
  }

  // Espace entre le bas des yeux et le haut de la bouche, en hauteur d'œil :
  // une bouche collée aux yeux se lisait comme un troisième œil, pas comme
  // une bouche. Commun à l'atelier et aux visages.
  const ECART = 0.42;

  // --- la tête : le style VISAGE du firmware ----------------------------------
  // Mêmes proportions que LemegetonEyes.h (et la carte « Lemegéton · visage »
  // de la galerie) : une tête ovale ~1,3 fois plus large que haute, les yeux
  // centrés dedans, la bouche sous eux. Unités d'affichage, pour une tête de
  // 50 de haut (HEAD_RY = 25 ; pseudo-pixel 1,2 fois plus large que haut).
  //
  // Deux mouvements distincts, comme sur le Minitel : les TRAITS (yeux, bouche)
  // bougent SUR la tête, et la tête bouge et s'incline dans l'espace. Sur trois
  // axes, d'après la webcam : lacet (tourner) = les traits glissent de côté et
  // l'ovale s'amincit un peu ; tangage (hocher) = ils montent ou descendent ;
  // roulis (pencher) = toute la tête tourne (appliqué par l'appelant).
  const VISAGE = { teteL: 64.8, teteH: 50, oeilL: 8.9, oeilH: 13.6, ecartYeux: 12.1,
                   boucheY: 11, boucheL: 16 };

  function geometrieVisage(cx, cy, hauteur, tete = { x: 0, y: 0 }, e = 1) {
    const k = hauteur / VISAGE.teteH;
    const tx = Math.max(-1, Math.min(1, tete.x || 0));
    const ty = Math.max(-1, Math.min(1, tete.y || 0));
    const rx = (VISAGE.teteL / 2) * k * (1 - 0.12 * Math.abs(tx));
    const ry = hauteur / 2;
    // Glissement des traits borné pour que, regard compris, un œil ne touche
    // jamais le bord de l'écran : bord extérieur de l'œil = écart + demi-œil
    // + glissement + regard ≤ ~85 % du rayon (le regard de la lib est ramené
    // au quart, ~7 unités, par bouche-visage.js).
    const dx = tx * 0.12 * rx;
    const dy = ty * 0.16 * ry;
    const w = VISAGE.oeilL * k, h = VISAGE.oeilH * k;
    return {
      tete: { cx, cy, rx, ry, e },
      yeux: { w, h, y: cy + dy, gauche: cx + dx - VISAGE.ecartYeux * k, droite: cx + dx + VISAGE.ecartYeux * k },
      // Le haut de la bouche ; largeur et amplitude ramenées à celles des styles.
      bouche: { cx: cx + dx, cy: cy + dy + VISAGE.boucheY * k, w: VISAGE.boucheL * k * 0.65, h, e },
    };
  }

  // La tête est un ÉCRAN, pas un contour : une plaque sombre teintée sur
  // laquelle les yeux et la bouche s'allument, bordée d'un liseré lumineux.
  // Un anneau seul laissait les yeux flotter devant, « décollés » de l'ovale.
  // À dessiner SOUS les yeux.
  // --- écran rétro ----------------------------------------------------------
  // Le même écran ovale passé en mode cathodique : phosphore vert sur fond
  // presque noir, lignes de balayage, yeux et bouche en gros pixels (la
  // mosaïque du Minitel). Les yeux restent ceux de la lib — on lit leur
  // boîte, animée (regard, émotions, clignements), et on la redessine en
  // pixels : rien n'est perdu de leur vie.
  const RETRO = { phosphore: "#5dff8a", halo: "rgba(80,255,130,.8)", plaque0: "#0a2a14",
                  plaque1: "#041509", plaque2: "#010703", liseré: "#1d3b25" };

  function dessinerTeteRetro(ctx, t) {
    ctx.save();
    const plaque = ctx.createRadialGradient(t.cx, t.cy, t.ry * 0.05, t.cx, t.cy, Math.max(t.rx, t.ry));
    plaque.addColorStop(0, RETRO.plaque0);
    plaque.addColorStop(0.7, RETRO.plaque1);
    plaque.addColorStop(1, RETRO.plaque2);
    ctx.fillStyle = plaque;
    ctx.beginPath();
    ctx.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Le cadre : un boîtier sombre et épais, pas un néon.
    ctx.lineWidth = Math.max(6 * t.e, t.ry * 0.11);
    ctx.strokeStyle = RETRO.liseré;
    ctx.stroke();
    ctx.lineWidth = Math.max(1.5 * t.e, t.ry * 0.012);
    ctx.strokeStyle = "rgba(93,255,138,.35)";
    ctx.beginPath();
    ctx.ellipse(t.cx, t.cy, t.rx * 0.955, t.ry * 0.94, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Par-dessus tout (yeux et bouche compris) : balayage et vignettage, dans
  // l'ovale seulement.
  function balayageRetro(ctx, t, temps) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(t.cx, t.cy, t.rx * 0.95, t.ry * 0.935, 0, 0, Math.PI * 2);
    ctx.clip();
    const pas = Math.max(3, Math.round(t.ry / 70)) * 1;
    ctx.fillStyle = "rgba(0,0,0,.32)";
    for (let y = t.cy - t.ry; y < t.cy + t.ry; y += pas) ctx.fillRect(t.cx - t.rx, y, t.rx * 2, pas / 2);
    // Une bande plus claire qui descend lentement, comme sur un vieux tube.
    const bande = ((temps / 22) % (t.ry * 2.6)) - t.ry * 0.3;
    const d = ctx.createLinearGradient(0, t.cy - t.ry + bande - t.ry * 0.15, 0, t.cy - t.ry + bande + t.ry * 0.15);
    d.addColorStop(0, "rgba(93,255,138,0)");
    d.addColorStop(0.5, "rgba(93,255,138,.05)");
    d.addColorStop(1, "rgba(93,255,138,0)");
    ctx.fillStyle = d;
    ctx.fillRect(t.cx - t.rx, t.cy - t.ry, t.rx * 2, t.ry * 2);
    const v = ctx.createRadialGradient(t.cx, t.cy, Math.min(t.rx, t.ry) * 0.55, t.cx, t.cy, Math.max(t.rx, t.ry));
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,.55)");
    ctx.fillStyle = v;
    ctx.fillRect(t.cx - t.rx, t.cy - t.ry, t.rx * 2, t.ry * 2);
    ctx.restore();
  }

  // Un œil en gros pixels, dans la boîte (x, y, l, h) de l'œil de la lib.
  // `ferme` : la paupière, un trait de pixels.
  function oeilPixels(ctx, x, y, l, h, cellule, ferme = false) {
    ctx.save();
    ctx.fillStyle = RETRO.phosphore;
    ctx.shadowColor = RETRO.halo;
    ctx.shadowBlur = cellule * 1.2;
    const cx = x + l / 2, cy = y + h / 2;
    if (ferme || h < cellule * 1.6) {
      for (let px = x; px < x + l; px += cellule) ctx.fillRect(px, cy - cellule / 2, cellule - 1, cellule - 1);
      ctx.restore();
      return;
    }
    const x0 = Math.floor(x / cellule) * cellule, y0 = Math.floor(y / cellule) * cellule;
    for (let py = y0; py < y + h; py += cellule) {
      for (let px = x0; px < x + l; px += cellule) {
        const nu = (px + cellule / 2 - cx) / (l / 2), nv = (py + cellule / 2 - cy) / (h / 2);
        if (nu * nu + nv * nv <= 1) ctx.fillRect(px, py, cellule - 1, cellule - 1);
      }
    }
    ctx.restore();
  }

  // L'intérieur de l'écran (sous le cadre) : là, et seulement là, s'affichent
  // yeux, bouche et effets ; là aussi se fait l'extinction d'une bascule.
  function interieur(t) {
    return { cx: t.cx, cy: t.cy, rx: t.rx * 0.955, ry: t.ry * 0.94 };
  }

  function decouperInterieur(ctx, t) {
    const i = interieur(t);
    ctx.beginPath();
    ctx.ellipse(i.cx, i.cy, i.rx, i.ry, 0, 0, Math.PI * 2);
    ctx.clip();
  }

  // Bascule d'écran, DANS l'ovale seulement : l'image se referme en une fente
  // horizontale (`ouverture` de 1 à 0), un trait lumineux à la fin, puis se
  // rouvre. Le cadre, dessiné sur un autre calque, ne bouge pas.
  function extinction(ctx, t, ouverture) {
    if (ouverture >= 0.999) return;
    const i = interieur(t);
    const demi = Math.max(0, ouverture) * i.ry;
    ctx.save();
    decouperInterieur(ctx, t);
    ctx.fillStyle = "#000";
    ctx.fillRect(i.cx - i.rx, i.cy - i.ry, i.rx * 2, i.ry - demi);
    ctx.fillRect(i.cx - i.rx, i.cy + demi, i.rx * 2, i.ry - demi);
    if (ouverture < 0.3) {
      const force = 1 - ouverture / 0.3;
      const largeur = i.rx * (0.35 + 0.65 * Math.min(1, ouverture * 6 + 0.2));
      const d = ctx.createLinearGradient(i.cx - largeur, 0, i.cx + largeur, 0);
      d.addColorStop(0, "rgba(255,255,255,0)");
      d.addColorStop(0.5, `rgba(235,255,250,${(0.9 * force).toFixed(2)})`);
      d.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = d;
      ctx.shadowColor = "rgba(180,255,240,.9)";
      ctx.shadowBlur = 18 * t.e;
      const ep = Math.max(2 * t.e, demi * 2);
      ctx.fillRect(i.cx - largeur, i.cy - ep / 2, largeur * 2, ep);
    }
    ctx.restore();
  }

  function dessinerTete(ctx, geo, ecran = "moderne") {
    const t = geo.tete;
    if (ecran === "retro") { dessinerTeteRetro(ctx, t); return; }
    ctx.save();
    const plaque = ctx.createRadialGradient(t.cx, t.cy - t.ry * 0.25, t.ry * 0.1, t.cx, t.cy, Math.max(t.rx, t.ry));
    plaque.addColorStop(0, "#0d3340");
    plaque.addColorStop(0.65, "#071d27");
    plaque.addColorStop(1, "#030d14");
    ctx.fillStyle = plaque;
    ctx.beginPath();
    ctx.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Un reflet discret en haut : la vitre de l'écran.
    const reflet = ctx.createLinearGradient(0, t.cy - t.ry, 0, t.cy - t.ry * 0.2);
    reflet.addColorStop(0, "rgba(160,255,240,.10)");
    reflet.addColorStop(1, "rgba(160,255,240,0)");
    ctx.fillStyle = reflet;
    ctx.beginPath();
    ctx.ellipse(t.cx, t.cy - t.ry * 0.35, t.rx * 0.8, t.ry * 0.55, 0, Math.PI, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.shadowColor = "rgba(0,180,255,.75)";
    ctx.shadowBlur = 18 * t.e;
    const d = ctx.createLinearGradient(0, t.cy - t.ry, 0, t.cy + t.ry);
    d.addColorStop(0, "#00ffcc");
    d.addColorStop(1, "#0077ff");
    ctx.strokeStyle = d;
    ctx.lineWidth = Math.max(3 * t.e, t.ry * 0.07);
    ctx.beginPath();
    ctx.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // La bouche d'un visage : centrée sous les yeux, à ECART sous leur bas, et
  // LARGE COMME LE VISAGE (une part de l'écart entre les yeux) plutôt que comme
  // un œil — sinon elle paraît posée là, pas faire partie de la même figure.
  function boucheDuVisage(g) {
    return { cx: g.cx, cy: g.yeuxY + g.h * (0.5 + ECART), w: g.ecart * 0.7, h: g.h, e: g.e };
  }

  window.BoucheStyles = { STYLES, IDS, DEFAUT, ECART, dessiner, yeux, lisser, degradeYeux,
                          RETRO, balayageRetro, oeilPixels, decouperInterieur, extinction,
                          VISAGE, geometrieVisage, dessinerTete, boucheDuVisage };
})();
