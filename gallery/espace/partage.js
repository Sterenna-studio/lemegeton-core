// Codes de partage de la pièce v2 (lot 10 de FEUILLE_DE_ROUTE_GALERIE.md, I-16 et §2.4). Sans DOM,
// testable sous Node.
//
// Deux codes :
// - la graine (espace/graine.js), courte : « LMG-7K3Q-9XPA » ; elle ne redonne que le décor ;
// - le code pièce : l'état complet (décor, lumière, écran, clavier, place du robot, objets posés ;
//   pas l'inventaire de ce qui est gagné, qui reste à chacun), en JSON puis
//   base64url, préfixé de sa version et d'une somme de contrôle : « LMGP5-K7QD-eyJwaWVjZSI6… ».
//   Un code d'une version plus ancienne passe par les migrations de etat.js : il marche toujours.
// Les deux passent par le champ « Coller un code » et par l'ancre d'URL (#graine=… ou #piece=…).
// L'ancre ne quitte jamais le navigateur : rien ne part sur un serveur.

import { VERSION, migrer } from "./etat.js?v=4bfb57976e";
import { ALPHABET, empreinte, normaliser } from "./graine.js?v=8aacf2ff8c";

const PREFIXE = "LMGP";

/** Somme de contrôle : quatre signes de l'alphabet des graines, tirés de l'empreinte FNV-1a. */
function controle(texte) {
  let h = empreinte(texte);
  let s = "";
  for (let i = 0; i < 4; i += 1) {
    s += ALPHABET[h % ALPHABET.length];
    h = Math.floor(h / ALPHABET.length);
  }
  return s;
}

function versBase64url(texte) {
  const octets = new TextEncoder().encode(texte);
  let binaire = "";
  for (const o of octets) binaire += String.fromCharCode(o);
  return btoa(binaire).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function depuisBase64url(code) {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const binaire = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binaire, (c) => c.charCodeAt(0)));
}

/** Le code pièce d'un état (de la version courante). */
export function codePiece(etat) {
  const { v, ...reste } = etat;
  const charge = versBase64url(JSON.stringify(reste));
  return `${PREFIXE}${VERSION}-${controle(charge)}-${charge}`;
}

/**
 * Lit un code collé : une graine, un code pièce, une ancre (#graine=…, #piece=…) ou un lien entier
 * de l'atelier. Rend { type: "graine", graine }, { type: "piece", etat, statut } (statut de
 * migrer : « ok » ou « migre ») ou { type: "erreur", raison } (phrase à montrer).
 */
export function lireCode(texte) {
  if (typeof texte !== "string" || !texte.trim()) return { type: "erreur", raison: "Collez d’abord un code ou un lien." };
  let code = texte.trim();
  // Un lien entier ou une ancre : on ne garde que ce qui suit #graine= ou #piece=.
  const ancre = code.match(/#(graine|piece)=([^#&\s]+)/);
  if (ancre) code = decodeURIComponent(ancre[2]);
  const graine = normaliser(code);
  if (graine) return { type: "graine", graine };
  const m = code.replace(/\s+/g, "").match(/^LMGP(\d+)-([A-Z0-9]{4})-([A-Za-z0-9_-]+)$/);
  if (!m) return { type: "erreur", raison: "Ce n’est ni une graine (LMG-…) ni un code pièce (LMGP…)." };
  const [, version, somme, charge] = m;
  if (controle(charge) !== somme) return { type: "erreur", raison: "Ce code pièce est abîmé (la somme de contrôle ne correspond pas) : recopiez-le en entier." };
  let brut = null;
  try { brut = JSON.parse(depuisBase64url(charge)); } catch { /* illisible */ }
  if (!brut || typeof brut !== "object" || Array.isArray(brut)) return { type: "erreur", raison: "Ce code pièce est illisible." };
  const { etat, statut } = migrer({ ...brut, v: Number(version) });
  if (statut === "plus-recent") return { type: "erreur", raison: "Ce code vient d’une version plus récente de l’atelier : rechargez la page." };
  if (statut === "illisible") return { type: "erreur", raison: "Ce code pièce est illisible." };
  return { type: "piece", etat, statut };
}

/** L'ancre d'URL d'un code (« #graine=LMG-… » ou « #piece=LMGP… »). */
export function ancre(code) {
  return code.startsWith(PREFIXE) ? `#piece=${code}` : `#graine=${code}`;
}
