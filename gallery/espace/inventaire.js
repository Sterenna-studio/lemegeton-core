// Inventaire de l'atelier (lot 11 de FEUILLE_DE_ROUTE_GALERIE.md) : ce que l'on possède. Les
// objets « base » du catalogue (catalogues/objets.js) sont à tous ; les autres se gagnent, et ce
// qui est gagné est gardé ici, à part de la pièce (clé « lemegeton.inventaire ») : oublier sa
// place ou ouvrir une pièce reçue n'y touche pas, et un code de partage ne le transmet pas.
// Sans DOM ; le stockage se passe en paramètre (testable sous Node).

export const CLE_INVENTAIRE = "lemegeton.inventaire";
const MAX = 128;

function stockageParDefaut() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/** Les identifiants gagnés (liste propre, sans doublon). */
export function gagnes(stockage = stockageParDefaut()) {
  try {
    const brut = JSON.parse(stockage?.getItem(CLE_INVENTAIRE) ?? "null");
    const liste = Array.isArray(brut?.gagnes) ? brut.gagnes : [];
    return [...new Set(liste.filter((id) => typeof id === "string" && /^[a-z0-9-]{1,32}$/.test(id)))].slice(0, MAX);
  } catch {
    return [];
  }
}

/** Possède-t-on cet objet du catalogue ? */
export const possede = (objet, liste) => objet.origine === "base" || liste.includes(objet.id);

/**
 * Gagne un objet du catalogue (objets : la liste OBJETS). Rend « gagne », « deja » (base ou déjà
 * gagné) ou « inconnu » (pas au catalogue). L'inventaire est enregistré tout de suite.
 */
export function gagner(id, objets, stockage = stockageParDefaut()) {
  const objet = objets.find((o) => o.id === id);
  if (!objet) return "inconnu";
  const liste = gagnes(stockage);
  if (possede(objet, liste)) return "deja";
  try { stockage?.setItem(CLE_INVENTAIRE, JSON.stringify({ v: 1, gagnes: [...liste, id] })); } catch { /* stockage refusé */ }
  return "gagne";
}
