// Le livre « +18 » de Lemegéton (lot 11 de FEUILLE_DE_ROUTE_GALERIE.md) : couverture rouge à
// l'extérieur, catalogue de cartes graphiques et de cartes mères à l'intérieur. Sans DOM : des
// chaînes SVG, en pixels de l'écran. Les gestes sont LECTURE et GENE de catalogues/emotes.js.

/** Le livre fermé, couverture vers vous, centré en (x, y) ; s : échelle (1 = 34 px de large). */
export function couverture(x, y, s = 1, angle = 0) {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${s.toFixed(2)})">
<rect x="-17" y="-22" width="34" height="44" rx="2" fill="#b3122e" stroke="#2a190b" stroke-width="2"/>
<rect x="-14" y="-22" width="3" height="44" fill="#7d0c20"/>
<circle cx="2" cy="-4" r="11" fill="none" stroke="#ffd400" stroke-width="2.2"/>
<text x="2" y="0" font-family="Verdana, sans-serif" font-size="10" font-weight="700" fill="#ffd400" text-anchor="middle">+18</text>
<text x="2" y="16" font-family="Verdana, sans-serif" font-size="4.6" fill="#ffd400" text-anchor="middle" letter-spacing=".5">TRÈS OSÉ</text></g>`;
}

/** Le livre ouvert : une carte graphique et une carte mère, en (x, y), qui s'efface (k de 0 à 1). */
export function pages(x, y, k = 0) {
  const o = Math.max(0, 1 - k * k);
  return `<g transform="translate(${x.toFixed(1)} ${(y - k * 30).toFixed(1)}) scale(1.35)" opacity="${o.toFixed(2)}">
<rect x="-62" y="-36" width="124" height="72" rx="3" fill="#f4efe1" stroke="#2a190b" stroke-width="2"/><path d="M0 -36v72" stroke="#2a190b" stroke-width="1.5"/>
<rect x="-56" y="-24" width="48" height="22" rx="2" fill="#2b2b2b"/><circle cx="-44" cy="-13" r="7" fill="#555" stroke="#999"/><circle cx="-24" cy="-13" r="7" fill="#555" stroke="#999"/>
<rect x="-56" y="-2" width="30" height="3" fill="#e0b341"/>
<text x="-32" y="14" font-family="Verdana, sans-serif" font-size="6" font-weight="700" fill="#2a190b" text-anchor="middle">CARTE GRAPHIQUE</text>
<text x="-32" y="24" font-family="Verdana, sans-serif" font-size="5" fill="#7a5a10" text-anchor="middle">16 Go · 3 ventilos</text>
<rect x="8" y="-28" width="46" height="36" fill="#2f6f3e"/><rect x="14" y="-22" width="14" height="14" fill="#ccc"/><g fill="#e0b341"><rect x="34" y="-24" width="3" height="20"/><rect x="40" y="-24" width="3" height="20"/><rect x="46" y="-24" width="3" height="20"/></g>
<text x="32" y="18" font-family="Verdana, sans-serif" font-size="6" font-weight="700" fill="#2a190b" text-anchor="middle">CARTE MÈRE</text>
<text x="32" y="28" font-family="Verdana, sans-serif" font-size="5" fill="#7a5a10" text-anchor="middle">4 slots · rêve</text></g>`;
}
