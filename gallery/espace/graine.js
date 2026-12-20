// Graine de la pièce v2 (lot 9 de FEUILLE_DE_ROUTE_GALERIE.md, I-15 et §2.4) : un code court, par
// exemple « LMG-7K3Q-9XPA », qui régénère toujours la même pièce. Sans DOM, testable sous Node.
//
// Le tirage passe par un générateur à graine (mulberry32), jamais par Math.random() : une graine
// recopiée ailleurs donne la même pièce. Seule la création d'une graine neuve utilise le hasard du
// navigateur.

/** Alphabet des graines : sans 0/O, 1/I/L ni U, pour se dicter et se recopier sans erreur. */
export const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const FORME = new RegExp(`^LMG-[${ALPHABET}]{4}-[${ALPHABET}]{4}$`);

/** Met une graine tapée au propre (majuscules, espaces retirés, tirets remis) ; null si invalide. */
export function normaliser(texte) {
  if (typeof texte !== "string") return null;
  let brut = texte.toUpperCase().replace(/[\s-]/g, "");
  if (brut.startsWith("LMG")) brut = brut.slice(3);
  const graine = `LMG-${brut.slice(0, 4)}-${brut.slice(4)}`;
  return FORME.test(graine) ? graine : null;
}

/** Une graine neuve ; hasard : fonction rendant un nombre dans [0, 1). */
export function nouvelleGraine(hasard = Math.random) {
  const lettre = () => ALPHABET[Math.floor(hasard() * ALPHABET.length) % ALPHABET.length];
  const bloc = () => Array.from({ length: 4 }, lettre).join("");
  return `LMG-${bloc()}-${bloc()}`;
}

/** Empreinte 32 bits d'un texte (FNV-1a). */
export function empreinte(texte) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i += 1) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Générateur mulberry32 : rend une fonction qui donne la suite des nombres de [0, 1). */
export function generateur(graine) {
  let a = empreinte(graine);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Le décor d'une graine : un choix par famille, tirés dans l'ordre de FAMILLES.
 * Rend { sol, murs, tapis } (identifiants du catalogue).
 */
export function decorDeGraine(familles, graine) {
  const suivant = generateur(graine);
  const decor = {};
  for (const famille of familles) decor[famille.cle] = famille.choix[Math.floor(suivant() * famille.choix.length)].id;
  return decor;
}
