// Réglages de l'antenne de LMG-C03 dans le studio et la pièce v2 : sa couleur et sa luminosité.
// Les modes sont ceux de la salle 3D (catalogues/antennes.js), le calcul aussi (salle3d/antenne.js).
import { ANTENNES, ANTENNE_DEFAUT, HUMEURS } from "../catalogues/antennes.js?v=5e8015ea94";
import { etatAntenne } from "../salle3d/antenne.js?v=6f1f565ed3";

export const modeAntenne = (id) => ANTENNES.find((m) => m.id === id) ?? ANTENNES.find((m) => m.id === ANTENNE_DEFAUT.mode);

/** La lumière de la boule à l'instant t ({ c, k }), pour motion.antenne de la v3bis. */
export const lumiereAntenne = (antenne, t, humeur) => etatAntenne(modeAntenne(antenne.mode), t, { ...antenne, humeur, humeurs: HUMEURS });

/**
 * Ajoute à la zone le choix de couleur et le curseur de luminosité. change(antenne) reçoit les
 * nouveaux réglages ; toucher un réglage que le mode ignore passe en « Fixe ».
 * Rend marquer(antenne), qui remet les deux champs d'accord avec des réglages venus d'ailleurs.
 */
export function reglagesAntenne(zone, lire, change) {
  const champ = (texte, type, cle, plus = {}) => {
    const i = Object.assign(document.createElement("input"), { type, ...plus, value: lire()[cle] }), l = document.createElement("label");
    i.className = `salle3d-${type}`; l.className = "salle3d-label"; l.append(texte, i); zone.append(l);
    i.addEventListener("input", () => {
      const a = { ...lire(), [cle]: type === "range" ? +i.value : i.value };
      if (cle === "couleur" && !["fixe", "souffle"].includes(a.mode)) a.mode = "fixe";
      if (cle === "force" && a.mode === "eteinte") a.mode = "fixe";
      change(a);
    });
    return i;
  };
  const couleur = champ("Couleur", "color", "couleur"), force = champ("Luminosité", "range", "force", { min: 0, max: 100, step: 1 });
  return (a) => { couleur.value = a.couleur; force.value = a.force; };
}
