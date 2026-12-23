// Lemegéton animé dans les pages (lemegeton.svg v1, lemegeton-v2.svg en quatre vues).
// Sans JavaScript, chaque SVG tourne seul en CSS. Ici, pour chaque [data-robot] de la page,
// le SVG est inséré dans un bouton : les yeux suivent le pointeur (bornés à un pixel d'œil
// pour rester dans l'écran), clignent, un clic passe à l'émotion suivante ; la v2 se tourne
// par ses boutons de vue, en glissant, ou aux flèches ; « True screen » remplace les yeux
// dessinés par le vrai visage de Lemegeton (truescreen.js, moteur de minitel-musee).
// Avec data-robot-volume (v3), le module du pseudo-modèle 3D le fait tourner sur 360°.
// Avec data-robot-next (accueil), la v1 explose au bout de quelques secondes et les pièces
// se recomposent en v2 ; avec data-robot-then, la v2 explose à son tour et devient la v3
// (data-robot-then-volume : son module, qui la fait tourner une fois rassemblée).
// Avec [data-robot-bouche], une bouche en mode test (bouche.js, reprise de Sigil) peut le faire parler.
// Dans la pièce v2, le regard vient de la pièce (événement lmg-regard), pas du pointeur.
(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const XHTML_NS = "http://www.w3.org/1999/xhtml";
  const GAZE = 6;
  const RESTING = "joy"; // émotion par défaut du canon
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const robots = [];

  async function mount(figure, next = null) {
    const image = next?.replace ?? figure.querySelector("[data-robot-img]");
    if (!image) return;
    let source;
    try {
      const response = await fetch(next?.src ?? (image.currentSrc || image.src));
      if (!response.ok) return;
      source = await response.text();
    } catch {
      return;
    }
    const template = document.createElement("template");
    template.innerHTML = source;
    const svg = template.content.querySelector("svg");
    if (!svg) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = next ? image.className : `${image.className} robot-live`;
    button.setAttribute("aria-label", figure.dataset.robotLabel || "Changer l’humeur de Lemegéton");
    svg.setAttribute("aria-hidden", "true");
    svg.removeAttribute("role");
    svg.dataset.mode = "live";
    button.append(svg);
    image.replaceWith(button);
    const rassemble = next ? assemble(svg) : null;

    const mood = figure.querySelector("[data-robot-mood]");
    if (next?.text && mood) mood.textContent = next.text;
    const restingText = mood?.textContent ?? "";
    const eyes = svg.querySelector(".lmg-eyes");
    const faces = [...svg.querySelectorAll(".lmg-face[data-emotion]")].filter((face) => face.dataset.emotion !== "blink");
    const labels = Object.fromEntries(faces.map((face) => [face.dataset.emotion, face.dataset.label]));
    const order = faces.map((face) => face.dataset.emotion);
    const views = [...svg.querySelectorAll("[data-view].lmg2-view")].map((view) => ({ id: view.dataset.view, label: view.dataset.label }));
    const robot = { svg, current: RESTING, view: views[0]?.id ?? null, screen: null, restTimer: 0, gaze: "", layout: "" };
    // Transformation des yeux : la place de parole (bouche.js) par-dessus le regard.
    robot.applyEyes = () => { if (eyes) eyes.style.transform = `${robot.layout} ${robot.gaze}`.trim(); };
    robots.push(robot);

    const say = (text) => { if (mood) mood.textContent = text; };
    // En true screen, l'humeur se lit sur le visage : pas d'étiquette « Humeur : … ».
    function setMood(emotion, announce = true) {
      robot.current = emotion;
      svg.dataset.emotion = emotion;
      robot.screen?.emotion(emotion);
      say(announce && !robot.screen ? `Humeur : ${labels[emotion]}` : restingText);
    }

    // Vues de la v2 : boutons, glisser, flèches.
    const viewBar = figure.querySelector("[data-robot-views]");
    viewBar?.replaceChildren();
    const viewButtons = [];
    function setView(id) {
      robot.view = id;
      svg.dataset.view = id;
      for (const item of viewButtons) item.setAttribute("aria-pressed", String(item.dataset.view === id));
      say(`Vue : ${views.find((view) => view.id === id)?.label ?? id}`);
    }
    const turn = (step) => {
      const index = views.findIndex((view) => view.id === robot.view);
      setView(views[(index + step + views.length) % views.length].id);
    };
    if (views.length && viewBar) {
      viewBar.hidden = false;
      for (const view of views) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "robot-chip";
        item.dataset.view = view.id;
        item.textContent = view.label;
        item.setAttribute("aria-pressed", String(view.id === robot.view));
        item.addEventListener("click", () => setView(view.id));
        viewBar.append(item);
        viewButtons.push(item);
      }
      button.setAttribute("aria-label", "Changer l’humeur de Lemegéton (flèches : tourner)");
      button.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") { turn(-1); event.preventDefault(); }
        if (event.key === "ArrowRight") { turn(1); event.preventDefault(); }
      });
    }
    let dragStart = null;
    let dragged = false;
    button.addEventListener("pointerdown", (event) => { dragStart = event.clientX; dragged = false; });
    button.addEventListener("pointerup", (event) => {
      if (dragStart !== null && views.length && Math.abs(event.clientX - dragStart) > 40) {
        turn(event.clientX < dragStart ? 1 : -1);
        dragged = true;
      }
      dragStart = null;
    });

    button.addEventListener("click", () => {
      if (dragged) { dragged = false; return; }
      if (views.length && robot.view !== views[0].id) { setView(views[0].id); return; }
      const next = order[(order.indexOf(robot.current) + 1) % order.length];
      setMood(next === RESTING ? order[(order.indexOf(next) + 1) % order.length] : next);
      clearTimeout(robot.restTimer);
      robot.restTimer = setTimeout(() => setMood(RESTING, false), 8000);
    });

    // Regard : décalage borné à un pixel d'œil (6 unités), par demi-pixels.
    const clip = svg.querySelector('clipPath[id$="-screen"] rect');
    const view = svg.viewBox.baseVal;
    const screenBox = svg.querySelector(".lmg-screen-box");
    const regarder = (nx, ny) => {
      robot.gaze = `translate(${Math.round(nx * 2) * GAZE / 2}px, ${Math.round(ny * 2) * GAZE / 2}px)`;
      robot.applyEyes();
      robot.screen?.follow(nx, ny);
    };
    // Pièce v2 (espace/piece.js, lot 2) : c'est elle qui dit où regarder (data-regard="piece"),
    // par l'événement lmg-regard { x, y } entre −1 et 1.
    svg.addEventListener("lmg-regard", (event) => regarder(event.detail.x, event.detail.y));
    // Emotes de la pièce v2 (lot 8) : lmg-humeur { emotion, duree (ms) } tient un visage, puis
    // revient au repos ; sans durée, le visage change tout de suite.
    svg.addEventListener("lmg-humeur", (event) => {
      const { emotion, duree = 0 } = event.detail;
      clearTimeout(robot.restTimer);
      setMood(emotion, false);
      if (duree) robot.restTimer = setTimeout(() => setMood(RESTING, false), duree);
    });
    window.addEventListener("pointermove", (event) => {
      if (!svg.isConnected || svg.dataset.regard === "piece") return;
      const box = svg.getBoundingClientRect();
      let cx;
      let cy;
      if (screenBox) {
        // v3 : l'écran tourne avec la tête, son centre se lit à l'écran.
        const rect = screenBox.getBoundingClientRect();
        cx = rect.left + rect.width / 2;
        cy = rect.top + rect.height / 2;
      } else {
        const sx = clip ? +clip.getAttribute("x") + +clip.getAttribute("width") / 2 : view.width / 2;
        const sy = clip ? +clip.getAttribute("y") + +clip.getAttribute("height") / 2 : view.height / 2;
        cx = box.left + box.width * sx / view.width;
        cy = box.top + box.height * sy / view.height;
      }
      const clamp = (value) => Math.max(-1, Math.min(1, value));
      const nx = clamp((event.clientX - cx) / (box.width * 1.2));
      const ny = clamp((event.clientY - cy) / (box.height * 1.2));
      regarder(nx, ny);
    }, { passive: true });

    function blink() {
      if (!svg.isConnected) return;
      if (!reduced.matches && !robot.screen && !["sleepy", "disgust"].includes(robot.current) && !document.hidden) {
        svg.classList.add("lmg-blinking");
        setTimeout(() => svg.classList.remove("lmg-blinking"), 140);
      }
      setTimeout(blink, 2500 + Math.random() * 3500);
    }
    setTimeout(blink, 2000);

    // True screen : un canvas qui remplit l'écran (foreignObject), recadré sur les yeux.
    const toggle = figure.querySelector("[data-robot-truescreen]");
    if (toggle && clip && window.LemegetonTrueScreen) {
      toggle.hidden = false;
      toggle.setAttribute("aria-pressed", "false");
      toggle.onclick = () => {
        if (robot.screen) {
          robot.screen.destroy();
          robot.screen = null;
          svg.querySelector(".lmg-truescreen-frame")?.remove();
          svg.classList.remove("lmg-truescreen");
          eyes.style.visibility = "";
          toggle.setAttribute("aria-pressed", "false");
          say(restingText);
          return;
        }
        const x = +clip.getAttribute("x");
        const y = +clip.getAttribute("y");
        const w = +clip.getAttribute("width");
        const h = +clip.getAttribute("height");
        const frame = document.createElementNS(SVG_NS, "foreignObject");
        frame.setAttribute("class", "lmg-truescreen-frame");
        frame.setAttribute("x", String(x));
        frame.setAttribute("y", String(y));
        frame.setAttribute("width", String(w));
        frame.setAttribute("height", String(h));
        const canvas = document.createElementNS(XHTML_NS, "canvas");
        canvas.setAttribute("style", "display:block;width:100%;height:100%");
        frame.append(canvas);
        eyes.after(frame);
        svg.classList.add("lmg-truescreen");
        eyes.style.visibility = "hidden";
        robot.screen = window.LemegetonTrueScreen.mount(canvas, { style: "lemegeton", reducedMotion: reduced.matches, aspect: w / h });
        robot.screen.emotion(robot.current);
        toggle.setAttribute("aria-pressed", "true");
        say(restingText);
      };
    }

    // Bouche en mode test (bouche.js, reprise de Sigil), sur les figures qui portent [data-robot-bouche].
    if (!next) window.LemegetonBouche?.mount({ figure, svg, eyes, clip, robot, say, restingText, reduced });

    // v3 : pseudo-modèle 3D, que son module fait tourner (data-robot-volume, adresse versionnée).
    // Au bout du cycle de l'accueil, la v3 n'est confiée à son module qu'une fois rassemblée
    // (il redessine ses calques à chaque image).
    const volume = next ? next.volume : figure.dataset.robotVolume;
    if (volume) {
      // Adresse relative à la page (import() la lirait relative à robot.js).
      Promise.resolve(rassemble)
        .then(() => import(new URL(volume, document.baseURI).href))
        .then((module) => module.attach({ svg, button, figure, reduced }))
        .catch(() => {});
    }
    // On touche au robot : le cycle de l'accueil attend un peu avant l'étape suivante.
    button.addEventListener("pointerdown", () => { figure.dataset.robotTouched = String(performance.now()); });
    button.addEventListener("keydown", () => { figure.dataset.robotTouched = String(performance.now()); });

    // Accueil : la v1 explose, puis les pièces de la v2 se rassemblent à sa place ; puis la v2
    // explose à son tour et la v3 se rassemble (étape « then »).
    const etape = next?.etape ?? 0;
    const suite = etape === 0
      ? figure.dataset.robotNext && { src: figure.dataset.robotNext, text: figure.dataset.robotNextText, delay: figure.dataset.robotNextDelay, volume: null, etape: 1 }
      : etape === 1 && figure.dataset.robotThen && { src: figure.dataset.robotThen, text: figure.dataset.robotThenText, delay: figure.dataset.robotThenDelay, volume: figure.dataset.robotThenVolume, etape: 2 };
    if (suite && !reduced.matches) {
      const delai = Number(suite.delay) || 6000;
      const passer = async () => {
        // Pas pendant qu'on le manipule : on attend que la main se repose.
        const touche = Number(figure.dataset.robotTouched || 0);
        if (performance.now() - touche < 4000) { setTimeout(passer, 4000); return; }
        robot.screen?.destroy();
        robot.screen = null;
        await explode(svg);
        mount(figure, { ...suite, replace: button });
      };
      setTimeout(passer, delai);
    }
  }

  /** Pièces d'un SVG : enfants des groupes du corps, de la tête et des membres. */
  function pieces(svg) {
    const root = svg.querySelector(".lmg2-view-face") ?? svg.querySelector(".lmg-bot") ?? svg.querySelector(".lmg3-bot");
    const list = [];
    for (const child of root.children) {
      if (child.matches(".lmg-head, .lmg2-head, .lmg-body, .lmg-legs, .lmg3-under, .lmg3-over")) list.push(...child.children);
      else list.push(child);
    }
    return list.filter((piece) => !piece.matches("style, defs, title"));
  }
  /** Direction d'éjection : depuis le centre du robot, au hasard autour. */
  function burst(piece, svg) {
    const view = svg.viewBox.baseVal;
    let box;
    try { box = piece.getBBox(); } catch { box = { x: view.width / 2, y: view.height / 2, width: 0, height: 0 }; }
    const dx = box.x + box.width / 2 - view.width / 2;
    const dy = box.y + box.height / 2 - view.height * 0.55;
    const length = Math.hypot(dx, dy) || 1;
    const force = 140 + Math.random() * 160;
    return { x: (dx / length) * force + (Math.random() - .5) * 80, y: (dy / length) * force + (Math.random() - .5) * 80 - 40, r: (Math.random() - .5) * 220 };
  }
  // Les propriétés translate et rotate s'ajoutent à l'attribut transform des pièces.
  // Animation image par image (requestAnimationFrame) : l'API Web Animations laissait
  // les pièces de la v2 en attente plusieurs secondes après leur insertion.
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function tween(svg, { duration, stagger, from, to }) {
    const list = pieces(svg).map((piece, index) => {
      piece.style.transformBox = "fill-box";
      piece.style.transformOrigin = "center";
      return { piece, b: burst(piece, svg), delay: index * stagger };
    });
    const paint = (elapsed) => {
      let done = true;
      for (const { piece, b, delay } of list) {
        const t = Math.max(0, Math.min(1, (elapsed - delay) / duration));
        if (t < 1) done = false;
        const k = from + (to - from) * ease(t); // 0 = en place, 1 = éjectée
        piece.style.translate = `${b.x * k}px ${b.y * k}px`;
        piece.style.rotate = `${b.r * k}deg`;
        piece.style.opacity = String(Math.max(0, Math.min(1, (1 - k) * 2.2)));
      }
      return done;
    };
    paint(0);
    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        if (paint(now - start)) {
          if (to === 0) list.forEach(({ piece }) => { piece.style.translate = piece.style.rotate = piece.style.opacity = ""; });
          resolve();
        } else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  const explode = (svg) => tween(svg, { duration: 900, stagger: 6, from: 0, to: 1 });
  const assemble = (svg) => tween(svg, { duration: 1100, stagger: 18, from: 1, to: 0 });

  for (const figure of document.querySelectorAll("[data-robot]")) mount(figure);
})();
