// Les mains de LMG-A02 : trois doigts à deux phalanges, un pouce opposable et un poignet, par côté.
// Les poses sont dans catalogues/mains.js ; ici, on les rejoint en douceur. Sans navigateur.
import { MAINS, MAINS_DES_GESTES } from "../catalogues/mains.js?v=c81c65a0ac";

const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const PLAT = (m) => [...m.a, ...m.b, m.pouce, m.pouceb, m.tourne ?? 0, m.plie ?? 0];
const NOMS = ["doigt1", "doigt2", "doigt3", "doigt1b", "doigt2b", "doigt3b", "pouce", "pouceb", "main", "poignet"];

/** « poing », { nom: "deux", tourne: 78 } ou une main complète → une main complète. */
export function mainDe(m) {
  if (!m) return MAINS.repos;
  if (typeof m === "string") return MAINS[m] ?? MAINS.repos;
  return m.nom ? { ...(MAINS[m.nom] ?? MAINS.repos), ...m } : m;
}
/** Les deux mains [droite, gauche] d'un geste à l'instant t. */
export function mainsDuGeste(geste, t) {
  if (geste.mains) {
    const m = geste.mains.findLast((x) => x.t <= t) ?? {}, avec = (nom) => nom && { nom, tourne: m.tourne ?? 0 };
    return [avec(m.droite), avec(m.gauche)];
  }
  const paire = MAINS_DES_GESTES[geste.id];
  return paire && t < geste.duree - .4 ? paire : [null, null];
}

/** os : les os du modèle ; tourner(nom, degrés). */
export function mains3d(os, tourner) {
  const vu = ["d", "g"].map(() => PLAT(MAINS.repos));
  return {
    poser(dt, mains = []) {
      const k = 1 - Math.exp(-dt * 13);
      ["d", "g"].forEach((s, i) => PLAT(mainDe(mains[i])).forEach((but, j) => {
        const nom = `${NOMS[j]}_${s}`, { min, max } = os[nom].userData;
        // L'axe de l'avant-bras est le même des deux côtés : la main gauche tourne en miroir.
        vu[i][j] += (borne(NOMS[j] === "main" && s === "g" ? -but : but, min, max) - vu[i][j]) * k;
        tourner(nom, vu[i][j]);
      }));
    },
  };
}
