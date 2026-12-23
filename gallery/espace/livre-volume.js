// Le livre en volume : un vrai petit modèle (deux moitiés, couverture, bloc de pages, une feuille
// qui tourne autour du dos), que Lemegéton ouvre et feuillette. Ses pages sont des publicités
// d'informatique « à l'ancienne », inventées pour l'atelier (marques et produits fictifs, aucune
// reprise de vraies réclames). Sans DOM : des pièces du moteur (moteur/geometrie.js), dans le
// repère du livre, que la pièce place dans les mains de Leme. Prévu pour d'autres livres plus
// tard (bibliothèque) : un livre = { couverture, quatrieme, pages }.
//
// Repère du livre : le dos sur l'axe y (de −H/2 à H/2), le lecteur du côté −z. Ouvert, la moitié
// gauche (pour le lecteur) part vers +x, la droite vers −x, et les pages regardent le lecteur.

import { DEG, box, frame, rotY, transform as transformer } from "../moteur/geometrie.js?v=d755555dd4";

/** Taille d'une page (unités du modèle du robot) et épaisseurs. */
export const LIVRE = { W: 70, H: 95, couverture: 2.5, bloc: 5, feuille: .8 };

// Une page : dessin de 140 × 190, ramené à la page (70 × 95).
const page = (fond, corps) => `<g transform="scale(.5)"><rect width="140" height="190" fill="${fond}"/>${corps}<rect x="4" y="4" width="132" height="182" fill="none" stroke="#2a190b" stroke-opacity=".25" stroke-width="1.5"/></g>`;
const titre = (y, texte, taille, couleur, extra = "") => `<text x="70" y="${y}" font-family="Verdana, sans-serif" font-size="${taille}" font-weight="700" fill="${couleur}" text-anchor="middle" ${extra}>${texte}</text>`;
const ligne = (y, texte, taille, couleur) => `<text x="70" y="${y}" font-family="Verdana, sans-serif" font-size="${taille}" fill="${couleur}" text-anchor="middle">${texte}</text>`;

/** Les six pages du catalogue (trois doubles pages), dans l'ordre de lecture. */
export const PAGES_CATALOGUE = [
  {
    id: "sommaire", label: "Sommaire",
    svg: page("#f4efe1", `${titre(30, "LE CATALOGUE", 15, "#b3122e")}${ligne(44, "Automne 1987", 8, "#7a5a10")}
<path d="M20 54h100" stroke="#b3122e" stroke-width="2"/>
${["Micro-ordinateurs ..... 2", "Disquettes ........... 3", "Télématique .......... 4", "Jeux et manettes ..... 5", "Moniteurs ............ 6"].map((t, i) => `<text x="20" y="${76 + i * 16}" font-family="Courier New, monospace" font-size="8" fill="#2a190b">${t}</text>`).join("")}
<rect x="30" y="158" width="80" height="18" rx="3" fill="#b3122e"/>${ligne(171, "PRIX FOUS !", 9, "#ffd400")}`),
  },
  {
    id: "orbix", label: "Ordinateur Orbix 512",
    svg: page("#ffe9b8", `${titre(26, "ORBIX 512", 18, "#1d3d8f", 'letter-spacing="1"')}${ligne(38, "l’ordinateur de toute la famille", 7, "#1d3d8f")}
<rect x="30" y="52" width="80" height="54" rx="5" fill="#d8ccad" stroke="#2a190b" stroke-width="2"/><rect x="38" y="59" width="64" height="40" rx="3" fill="#123"/>
<text x="44" y="74" font-family="Courier New, monospace" font-size="8" fill="#7dfc9a">READY.</text><rect x="44" y="80" width="6" height="7" fill="#7dfc9a"/>
<path d="M22 118h96l8 14H14z" fill="#d8ccad" stroke="#2a190b" stroke-width="2"/>${Array.from({ length: 3 }, (_, r) => `<path d="M${26 + r * 2} ${121 + r * 3.5}h${88 - r * 4}" stroke="#8c7e60" stroke-width="2" stroke-dasharray="5 2"/>`).join("")}
<circle cx="110" cy="150" r="20" fill="#e2231a"/>${titre(148, "512", 10, "#fff")}${ligne(158, "Ko", 7, "#fff")}
${titre(178, "4 990 F", 13, "#b3122e")}`),
  },
  {
    id: "magna", label: "Disquettes Magna",
    svg: page("#dff1ff", `${titre(26, "MAGNA", 20, "#2b2b2b", 'letter-spacing="3"')}${ligne(38, "disquettes 5¼ double densité", 7, "#2b2b2b")}
${[0, 1, 2].map((i) => `<g transform="translate(${28 + i * 12} ${56 + i * 14}) rotate(${-8 + i * 7})"><rect width="64" height="64" fill="#1b1b1b" stroke="#000"/><rect x="22" y="2" width="20" height="16" fill="#9aa"/><circle cx="32" cy="36" r="9" fill="none" stroke="#555" stroke-width="3"/><rect x="6" y="46" width="52" height="12" fill="${["#ffd400", "#ff3dff", "#00e5ff"][i]}"/></g>`).join("")}
${titre(166, "GARANTIES À VIE", 10, "#1d3d8f")}${ligne(180, "(ou presque)", 7, "#555")}`),
  },
  {
    id: "telestar", label: "Modem Téléstar",
    svg: page("#13202a", `${titre(26, "TÉLÉSTAR", 17, "#00e5ff", 'letter-spacing="2"')}${ligne(38, "modem 1200 bauds", 7, "#9fe8ff")}
<rect x="22" y="60" width="96" height="34" rx="6" fill="#d8ccad" stroke="#000" stroke-width="2"/>${["#7dfc9a", "#ffd400", "#e2231a", "#7dfc9a"].map((c, i) => `<circle cx="${36 + i * 12}" cy="77" r="3.2" fill="${c}"/>`).join("")}<rect x="90" y="70" width="20" height="14" rx="2" fill="#9a8e70"/>
<path d="M118 77c14 0 6 30 -20 36s-40 10 -40 30" fill="none" stroke="#9fe8ff" stroke-width="2.5"/>
${titre(140, "LE MONDE", 12, "#fff")}${titre(156, "AU BOUT DU FIL", 12, "#fff")}${ligne(176, "Branchez-vous sur l’avenir.", 7, "#00e5ff")}`),
  },
  {
    id: "furia", label: "Manette Furia",
    svg: page("#ffd400", `${titre(28, "FURIA", 24, "#e2231a", 'font-style="italic"')}${ligne(40, "la manette des champions", 7, "#2a190b")}
<rect x="40" y="110" width="60" height="26" rx="5" fill="#1b1b1b"/><rect x="66" y="64" width="8" height="48" fill="#333"/><circle cx="70" cy="62" r="13" fill="#e2231a" stroke="#000" stroke-width="2"/><circle cx="52" cy="118" r="5" fill="#e2231a"/>
<path d="M20 70l12 4M20 92l14 -2M120 70l-12 4M120 92l-14 -2" stroke="#2a190b" stroke-width="3" stroke-linecap="round"/>
${titre(162, "LE JEU,", 13, "#2a190b")}${titre(178, "ENFIN PRO.", 13, "#2a190b")}`),
  },
  {
    id: "chroma", label: "Moniteur Chroma",
    svg: page("#f4efe1", `${titre(26, "CHROMA 14”", 17, "#2a190b")}${ligne(38, "le moniteur couleur", 7, "#7a5a10")}
<rect x="24" y="50" width="92" height="76" rx="8" fill="#d8ccad" stroke="#2a190b" stroke-width="2"/><rect x="32" y="57" width="76" height="58" rx="5" fill="#111"/>
${["#e2231a", "#ff8a00", "#ffd400", "#7dfc9a", "#00e5ff", "#1d3d8f", "#ff3dff"].map((c, i) => `<rect x="${36 + i * 10}" y="62" width="10" height="48" fill="${c}"/>`).join("")}
<rect x="56" y="126" width="28" height="10" fill="#b5a98a"/>
${titre(158, "16 COULEURS !", 12, "#b3122e")}${ligne(176, "Vos yeux n’en reviendront pas.", 7, "#2a190b")}`),
  },
];

/** Couverture et quatrième du livre « +18 » (dessins de 70 × 95). */
const COUVERTURE_18 = `<rect width="70" height="95" fill="#b3122e"/><rect x="4" y="0" width="5" height="95" fill="#7d0c20"/>
<circle cx="38" cy="38" r="20" fill="none" stroke="#ffd400" stroke-width="3.5"/>
<text x="38" y="45" font-family="Verdana, sans-serif" font-size="18" font-weight="700" fill="#ffd400" text-anchor="middle">+18</text>
<text x="38" y="74" font-family="Verdana, sans-serif" font-size="7" fill="#ffd400" text-anchor="middle" letter-spacing="1">TRÈS OSÉ</text>`;
const QUATRIEME_18 = `<rect width="70" height="95" fill="#b3122e"/><rect x="61" y="0" width="5" height="95" fill="#7d0c20"/>
<text x="32" y="40" font-family="Verdana, sans-serif" font-size="5" fill="#ffd400" text-anchor="middle">Le catalogue</text>
<text x="32" y="48" font-family="Verdana, sans-serif" font-size="5" fill="#ffd400" text-anchor="middle">le plus chaud</text>
<text x="32" y="56" font-family="Verdana, sans-serif" font-size="5" fill="#ffd400" text-anchor="middle">de 1987.</text>
<rect x="14" y="72" width="36" height="12" fill="#fff"/><path d="M17 74v8M20 74v8M22 74v8M26 74v8M29 74v8M33 74v8M35 74v8M39 74v8M43 74v8M46 74v8" stroke="#000"/>`;

/** Le livre « +18 » : sa couverture cache le catalogue. */
export const LIVRE_18 = { id: "livre-18", couverture: COUVERTURE_18, quatrieme: QUATRIEME_18, pages: PAGES_CATALOGUE, tranche: "#b3122e" };

/**
 * Lecture : ce que fait le livre à l'instant te (secondes) d'une lecture de duree secondes.
 * { ouverture (0 fermé, 1 ouvert), double (double page affichée), feuille (0 à 1 : la feuille
 * qui tourne vers la double page suivante, ou null) }.
 */
export function etatLecture(te, duree, livre = LIVRE_18) {
  const doubles = Math.ceil(livre.pages.length / 2);
  const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const ouverture = lisse((te - .8) / .8) * (1 - lisse((te - (duree - 1.2)) / .8));
  // Les pages tournent régulièrement entre l'ouverture et la fermeture.
  const debut = 1.6, fin = duree - 1.4, pas = (fin - debut) / doubles;
  const k = Math.max(0, Math.min(doubles - 1e-6, (te - debut) / pas));
  const double = Math.floor(k);
  const local = (k - double) * pas;
  const feuille = double < doubles - 1 && local > pas - .9 ? lisse((local - (pas - .9)) / .9) : null;
  return { ouverture, double, feuille };
}

/**
 * Les pièces du livre, dans son repère : fermé (ouverture 0) un pavé, couverture côté lecteur ;
 * ouvert, deux moitiés en V et, si feuille n'est pas null, la feuille qui tourne. outils : { K }.
 */
export function piecesLivre({ ouverture = 1, double = 0, feuille = null } = {}, livre = LIVRE_18, K = { dark: "#2a2622" }) {
  const { W, H, couverture: c, bloc: b, feuille: f } = LIVRE;
  const y0 = -H / 2, y1 = H / 2;
  const blanc = "#f4efe1";
  const p = (i) => livre.pages[i]?.svg ?? "";
  if (ouverture < .04) {
    // Fermé, debout : la couverture côté +z (vers qui regarde Leme de face), la quatrième vers lui.
    const e = 2 * c + 2 * b;
    return [box(-W / 2, W / 2, y0, y1, 0, e, livre.tranche, {
      e0: frame([-W / 2, y1, e], [1, 0, 0], [0, -1, 0], livre.couverture),
      e2: frame([W / 2, y1, 0], [-1, 0, 0], [0, -1, 0], livre.quatrieme),
    })];
  }
  // Pli d'une moitié : 90° fermé, 25° au plus ouvert (le livre en V devant le lecteur).
  const pli = (90 - 65 * ouverture) * DEG;
  // Moitié gauche (vers +x) : la couverture dehors (z de 0 à c), pages à z = −b, face au lecteur.
  const gauche = [
    box(0, W, y0, y1, 0, c, livre.tranche, { e0: frame([0, y1, c], [1, 0, 0], [0, -1, 0], livre.couverture) }),
    box(0, W - 2, y0 + 2, y1 - 2, -b, 0, blanc, { e2: frame([W - 2, y1 - 2, -b], [-1, 0, 0], [0, -1, 0], cadre(p(2 * double))) }),
  ].map((part) => transformer(part, rotY([0, 0, 0], pli)));
  // Moitié droite (vers −x), en miroir ; sous la feuille qui tourne, la page de droite suivante.
  const droite = [
    box(-W, 0, y0, y1, 0, c, livre.tranche, { e0: frame([-W, y1, c], [1, 0, 0], [0, -1, 0], livre.quatrieme) }),
    box(-W + 2, 0, y0 + 2, y1 - 2, -b, 0, blanc, { e2: frame([0, y1 - 2, -b], [-1, 0, 0], [0, -1, 0], cadre(p(2 * double + (feuille === null ? 1 : 3)))) }),
  ].map((part) => transformer(part, rotY([0, 0, 0], -pli)));
  const parts = [...gauche, ...droite];
  if (feuille !== null) {
    // La feuille : recto (page de droite actuelle) côté lecteur, verso (page de gauche suivante).
    const z = -b - f;
    const tourne = box(-W + 2, 0, y0 + 2, y1 - 2, z, -b, blanc, {
      e2: frame([0, y1 - 2, z], [-1, 0, 0], [0, -1, 0], cadre(p(2 * double + 1))),
      e0: frame([-W + 2, y1 - 2, -b], [1, 0, 0], [0, -1, 0], cadre(p(2 * double + 2))),
    });
    // De la droite (−pli) à la gauche (pli − 180°), en passant devant le lecteur (−90°).
    parts.push(transformer(tourne, rotY([0, 0, 0], -pli - feuille * (180 * DEG - 2 * pli))));
  }
  return parts;
}

// La page (70 × 95) ramenée à la page du bloc (66 × 91, marges de 2).
const cadre = (svg) => `<g transform="scale(${(66 / 70).toFixed(4)} ${(91 / 95).toFixed(4)})">${svg}</g>`;

/**
 * Pages volées : la double page `double` jaillit du livre (en lx, ly, pixels de l'écran) vers le
 * milieu de l'image (cx, cy), en grand, s'y tient, puis repart vers les mains de Leme (mx, my)
 * qui la rattrapent. te : secondes depuis le clic. Un voile assombrit la pièce derrière.
 */
export function pagesEnGrand(te, { double = 0, lx, ly, cx, cy, mx, my, largeur, hauteur }, livre = LIVRE_18) {
  const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const sortie = lisse(te / .7), retour = lisse((te - 2.5) / .6);
  if (te > 3.2) return "";
  const grand = Math.min(3, hauteur * .44 / 95);
  const echelle = .3 + (grand - .3) * sortie - (grand - .12) * retour;
  const x = lx + (cx - lx) * sortie + (mx - cx) * retour, y = ly + (cy - ly) * sortie + (my - cy) * retour;
  const tremble = Math.sin(te * 9) * 2.5 * sortie * (1 - retour);
  const voile = (.45 * sortie * (1 - retour)).toFixed(3);
  const page = (i, dx) => `<g transform="translate(${dx} -47.5)">${livre.pages[i]?.svg ?? ""}<rect width="70" height="95" fill="none" stroke="#2a190b" stroke-width="1.2"/></g>`;
  return `<rect width="${largeur}" height="${hauteur}" fill="#000" opacity="${voile}"/>
<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tremble.toFixed(2)}) scale(${Math.max(.05, echelle).toFixed(3)})" opacity="${(1 - retour * retour).toFixed(3)}">
<rect x="-74" y="-51" width="148" height="102" rx="3" fill="#000" opacity=".35" transform="translate(4 5)"/>${page(2 * double, -71)}${page(2 * double + 1, 1)}<path d="M0 -47.5v95" stroke="#2a190b" stroke-width="1.5"/></g>`;
}

/**
 * Gêné : deux pages du catalogue arrachées qui s'envolent (en 2D, pixels de l'écran), centrées
 * en (x, y), et qui s'effacent (k de 0 à 1).
 */
export function pagesEnvol(x, y, k = 0, livre = LIVRE_18) {
  const o = Math.max(0, 1 - k * k);
  const feuille = (i, dx, angle) => `<g transform="translate(${dx} 0) rotate(${angle})"><g transform="translate(-35 -47.5)">${livre.pages[i]?.svg ?? ""}<rect width="70" height="95" fill="none" stroke="#2a190b" stroke-width="1.5"/></g></g>`;
  return `<g transform="translate(${x.toFixed(1)} ${(y - k * 40).toFixed(1)}) scale(1.2)" opacity="${o.toFixed(2)}">${feuille(1, -40 - k * 30, -8 - k * 40)}${feuille(4, 40 + k * 30, 9 + k * 50)}</g>`;
}
