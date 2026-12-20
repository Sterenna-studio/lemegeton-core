// Lemegéton animé dans les pages (lemegeton.svg v1, lemegeton-v2.svg en quatre vues).
// Sans JavaScript, chaque SVG tourne seul en CSS. Ici, pour chaque [data-robot] de la page,
// le SVG est inséré dans un bouton : les yeux suivent le pointeur (bornés à un pixel d'œil
// pour rester dans l'écran), clignent, un clic passe à l'émotion suivante ; la v2 se tourne
// par ses boutons de vue, en glissant, ou aux flèches ; « True screen » remplace les yeux
// dessinés par le vrai visage de Lemegeton (truescreen.js, moteur de minitel-musee).
(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const XHTML_NS = "http://www.w3.org/1999/xhtml";
  const GAZE = 6;
  const RESTING = "joy"; // émotion par défaut du canon
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const robots = [];

  async function mount(figure) {
    const image = figure.querySelector("[data-robot-img]");
    if (!image) return;
    let source;
    try {
      const response = await fetch(image.currentSrc || image.src);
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
    button.className = `${image.className} robot-live`;
    button.setAttribute("aria-label", figure.dataset.robotLabel || "Changer l’humeur de Lemegéton");
    svg.setAttribute("aria-hidden", "true");
    svg.removeAttribute("role");
    svg.dataset.mode = "live";
    button.append(svg);
    image.replaceWith(button);

    const mood = figure.querySelector("[data-robot-mood]");
    const restingText = mood?.textContent ?? "";
    const eyes = svg.querySelector(".lmg-eyes");
    const faces = [...svg.querySelectorAll(".lmg-face[data-emotion]")].filter((face) => face.dataset.emotion !== "blink");
    const labels = Object.fromEntries(faces.map((face) => [face.dataset.emotion, face.dataset.label]));
    const order = faces.map((face) => face.dataset.emotion);
    const views = [...svg.querySelectorAll("[data-view].lmg2-view")].map((view) => ({ id: view.dataset.view, label: view.dataset.label }));
    const robot = { svg, current: RESTING, view: views[0]?.id ?? null, screen: null, restTimer: 0 };
    robots.push(robot);

    const say = (text) => { if (mood) mood.textContent = text; };
    function setMood(emotion, announce = true) {
      robot.current = emotion;
      svg.dataset.emotion = emotion;
      robot.screen?.emotion(emotion);
      say(announce ? `Humeur : ${labels[emotion]}` : restingText);
    }

    // Vues de la v2 : boutons, glisser, flèches.
    const viewBar = figure.querySelector("[data-robot-views]");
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
    window.addEventListener("pointermove", (event) => {
      const box = svg.getBoundingClientRect();
      const sx = clip ? +clip.getAttribute("x") + +clip.getAttribute("width") / 2 : view.width / 2;
      const sy = clip ? +clip.getAttribute("y") + +clip.getAttribute("height") / 2 : view.height / 2;
      const clamp = (value) => Math.max(-1, Math.min(1, value));
      const nx = clamp((event.clientX - (box.left + box.width * sx / view.width)) / (box.width * 1.2));
      const ny = clamp((event.clientY - (box.top + box.height * sy / view.height)) / (box.height * 1.2));
      eyes.style.transform = `translate(${Math.round(nx * 2) * GAZE / 2}px, ${Math.round(ny * 2) * GAZE / 2}px)`;
      robot.screen?.follow(nx, ny);
    }, { passive: true });

    function blink() {
      if (!reduced.matches && !robot.screen && !["sleepy", "disgust"].includes(robot.current) && !document.hidden) {
        svg.classList.add("lmg-blinking");
        setTimeout(() => svg.classList.remove("lmg-blinking"), 140);
      }
      setTimeout(blink, 2500 + Math.random() * 3500);
    }
    setTimeout(blink, 2000);

    // True screen : un canvas dans l'écran (foreignObject), au format 4:3 du Minitel, centré.
    const toggle = figure.querySelector("[data-robot-truescreen]");
    if (toggle && clip && window.LemegetonTrueScreen) {
      toggle.hidden = false;
      toggle.addEventListener("click", () => {
        if (robot.screen) {
          robot.screen.destroy();
          robot.screen = null;
          svg.querySelector(".lmg-truescreen-frame")?.remove();
          svg.classList.remove("lmg-truescreen");
          eyes.style.visibility = "";
          toggle.setAttribute("aria-pressed", "false");
          say("Écran : yeux dessinés");
          return;
        }
        const x = +clip.getAttribute("x");
        const y = +clip.getAttribute("y");
        const w = +clip.getAttribute("width");
        const h = +clip.getAttribute("height");
        const height = Math.min(h, w * 3 / 4);
        const width = height * 4 / 3;
        const frame = document.createElementNS(SVG_NS, "foreignObject");
        frame.setAttribute("class", "lmg-truescreen-frame");
        frame.setAttribute("x", String(x + (w - width) / 2));
        frame.setAttribute("y", String(y + (h - height) / 2));
        frame.setAttribute("width", String(width));
        frame.setAttribute("height", String(height));
        const canvas = document.createElementNS(XHTML_NS, "canvas");
        canvas.setAttribute("style", "display:block;width:100%;height:100%");
        frame.append(canvas);
        eyes.after(frame);
        svg.classList.add("lmg-truescreen");
        eyes.style.visibility = "hidden";
        robot.screen = window.LemegetonTrueScreen.mount(canvas, { style: "lemegeton", reducedMotion: reduced.matches });
        robot.screen.emotion(robot.current);
        toggle.setAttribute("aria-pressed", "true");
        say("Écran : vrai visage de Lemegéton");
      });
    }
  }

  for (const figure of document.querySelectorAll("[data-robot]")) mount(figure);
})();
