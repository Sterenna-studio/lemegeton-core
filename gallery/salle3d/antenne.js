// L'antenne lumineuse à l'instant t : sa couleur et sa force. Sans DOM, essayé sous Node.
// Le programme du vrai robot fait le même calcul (robot-reel/commun/lmg_lumieres.h).

/** Rend { c : « #rrggbb » ou « hsl(…) », k : de 0 à 1 }. force : 0 à 100. */
export function etatAntenne(mode, t, { couleur, force, humeur, humeurs }) {
  const k = Math.max(0, Math.min(100, force)) / 100;
  if (mode.type === "eteinte") return { c: couleur, k: 0 };
  if (mode.type === "souffle") return { c: couleur, k: k * (mode.bas + (1 - mode.bas) * (.5 + .5 * Math.cos(2 * Math.PI * t / mode.periode))) };
  if (mode.type === "arc") return { c: `hsl(${(t * mode.tours * 360 % 360).toFixed(1)} 100% 55%)`, k };
  if (mode.type === "humeur") return { c: humeurs[humeur] ?? humeurs.defaut, k };
  return { c: couleur, k };
}
