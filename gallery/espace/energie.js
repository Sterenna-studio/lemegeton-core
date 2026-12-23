// L'énergie de Lemegéton (pièce v2) : une petite jauge de batterie en haut à gauche de l'image.
// Elle baisse avec le temps, plus vite quand il marche, court, saute ou fait une emote, et
// remonte sur le socle « RECHARGE ». Basse, il ralentit ; vide, il ne court ni ne saute plus.
// Gardée dans le navigateur (localStorage, clé à part de l'état de la pièce) avec l'heure : en
// revenant plus tard, elle a un peu baissé (mais jamais sous BAS par l'absence seule).

export const ENERGIE = {
  /** Perte par seconde (en %) : au repos, en marchant, en courant, pendant une emote, réacteurs allumés. */
  repos: .05, marche: .25, course: .6, emote: .2, vol: .35,
  /** Perte d'un saut (en %), gain par seconde sur le socle (en %). */
  saut: 1.5, recharge: 6,
  /** Seuils : basse (il ralentit, le dit), vide. */
  bas: 20, vide: 0,
  /** Perte par heure d'absence (en %), qui s'arrête à bas. */
  absence: 4,
  cle: "lemegeton-energie",
};

/** Nouveau niveau (0 à 100) après dt secondes ; activite : { marche, course, emote, vol, socle } (0 à 1). */
export function niveauApres(niveau, dt, { marche = 0, course = 0, emote = 0, vol = 0, socle = false } = {}) {
  if (socle) return Math.min(100, niveau + ENERGIE.recharge * dt);
  const perte = ENERGIE.repos + ENERGIE.marche * marche + ENERGIE.course * course * marche + ENERGIE.emote * emote + ENERGIE.vol * vol;
  return Math.max(0, niveau - perte * dt);
}

/** Facteur de vitesse : 1 au-dessus de bas, puis jusqu'à .45 à vide. */
export const vitesse = (niveau) => (niveau >= ENERGIE.bas ? 1 : .45 + .55 * niveau / ENERGIE.bas);

/** Couleur de la jauge : vert, orange, rouge. */
export const couleur = (niveau) => (niveau > 50 ? "#7dfc9a" : niveau > ENERGIE.bas ? "#ffb000" : "#ff4d4d");

/** La jauge (pixels de l'image) en (x, y) ; recharge : un éclair. */
export function jauge(niveau, x = 24, y = 22, recharge = false) {
  const n = Math.max(0, Math.min(100, niveau));
  const c = couleur(n);
  const w = 150 * n / 100;
  const clignote = n <= ENERGIE.bas && !recharge ? ' class="esp-energie-basse"' : "";
  return `<g transform="translate(${x} ${y})" pointer-events="none"${clignote}>
<rect width="196" height="44" rx="10" fill="#0b1012" fill-opacity=".78" stroke="#2a3a3c" stroke-width="2"/>
<rect x="10" y="10" width="154" height="24" rx="4" fill="none" stroke="${c}" stroke-width="2.5"/><rect x="165" y="17" width="6" height="10" rx="1.5" fill="${c}"/>
<rect x="12" y="12" width="${w.toFixed(1)}" height="20" rx="2.5" fill="${c}" fill-opacity=".85"/>
${recharge ? `<path d="M90 13l-9 11h7l-4 9 11-12h-7l4-8z" fill="#ffd400" stroke="#0b1012" stroke-width="1.2"/>` : ""}
<text x="87" y="27" font-family="Verdana, sans-serif" font-size="12" font-weight="700" fill="#fff" stroke="#0b1012" stroke-width="3" paint-order="stroke" text-anchor="middle" opacity="${recharge ? 0 : 1}">${Math.round(n)} %</text></g>`;
}

/** Feuille de style : la jauge basse clignote (pas avec le mouvement réduit, règle de piece.js). */
export const style = () => `.esp .esp-energie-basse{animation:esp-energie 1.1s steps(1,end) infinite}@keyframes esp-energie{50%{opacity:.35}}`;

/** Niveau enregistré, baissé du temps passé ailleurs ; 100 la première fois. */
export function lire(stockage = globalThis.localStorage, maintenant = Date.now()) {
  try {
    const v = JSON.parse(stockage?.getItem(ENERGIE.cle) ?? "null");
    if (!v || typeof v.niveau !== "number" || !Number.isFinite(v.niveau)) return 100;
    const heures = Math.max(0, (maintenant - (v.quand ?? maintenant)) / 3600000);
    const niveau = Math.max(0, Math.min(100, v.niveau));
    return niveau <= ENERGIE.bas ? niveau : Math.max(ENERGIE.bas, niveau - heures * ENERGIE.absence);
  } catch {
    return 100;
  }
}

export function ecrire(niveau, stockage = globalThis.localStorage, maintenant = Date.now()) {
  try { stockage?.setItem(ENERGIE.cle, JSON.stringify({ niveau: Math.round(niveau * 10) / 10, quand: maintenant })); } catch { /* stockage plein ou interdit */ }
}
