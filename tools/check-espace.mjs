// Tests de l'état de la pièce v2, sous Node (FEUILLE_DE_ROUTE_GALERIE.md, §2.7) : aller-retour
// d'une sauvegarde, migration de chaque version, décodage des deux codes de partage, même graine =
// même pièce, pièce mise de côté.
//
//   node tools/check-espace.mjs

import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const gallery = join(dirname(dirname(fileURLToPath(import.meta.url))), "gallery");
const charger = (chemin) => import(pathToFileURL(join(gallery, ...chemin.split("/"))).href);
const ETAT = await charger("espace/etat.js");
const PARTAGE = await charger("espace/partage.js");
const GRAINE = await charger("espace/graine.js");
const { FAMILLES } = await charger("catalogues/decors.js");

/** Un stockage en mémoire, comme localStorage. */
function memoire(depart = {}) {
  const m = new Map(Object.entries(depart));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}
const json = (x) => JSON.stringify(x);
let n = 0;
const cas = (nom, fn) => { fn(); n += 1; console.log(`ok  ${nom}`); };

const exemple = {
  ...ETAT.etatParDefaut(), lumiere: false, decorateur: true,
  decor: { graine: "LMG-7K3Q-9XPA", sol: "chevrons", murs: "bordeaux", tapis: "videotex" },
  robot: { ...ETAT.etatParDefaut().robot, x: -120, z: 33, cap: 271, ecran: "videotex", clavier: { mode: "rvb", auto: true } },
};

cas("aller-retour d'une sauvegarde", () => {
  const s = memoire();
  assert.equal(ETAT.charger(s).statut, "vide");
  assert.ok(ETAT.sauver(exemple, s));
  const lu = ETAT.charger(s);
  assert.equal(lu.statut, "ok");
  assert.equal(json(lu.etat), json(exemple));
});

cas("migration de chaque version jusqu'à la courante", () => {
  const v1 = { v: 1, piece: "v2", robot: { version: "v3bis", x: 10, z: 20, cap: 30 } };
  for (let v = 1; v <= ETAT.VERSION; v += 1) {
    const { etat, statut } = ETAT.migrer(v === 1 ? v1 : { ...ETAT.migrer(v1).etat, v });
    assert.equal(etat.v, ETAT.VERSION, `version ${v}`);
    assert.equal(statut, v < ETAT.VERSION ? "migre" : "ok", `version ${v}`);
    assert.deepEqual([etat.robot.x, etat.robot.z, etat.robot.cap], [10, 20, 30], `version ${v} : place perdue`);
  }
  assert.equal(ETAT.migrer({ v: ETAT.VERSION + 1 }).statut, "plus-recent");
  assert.equal(ETAT.migrer("n'importe quoi").statut, "illisible");
});

cas("valeurs invalides ramenées au défaut", () => {
  const { etat } = ETAT.migrer({ ...exemple, decor: { graine: "LMG-IIII-0000", sol: "<b>" }, robot: { ...exemple.robot, ecran: "<script>", clavier: { mode: 3 } } });
  assert.equal(etat.decor.graine, null);
  assert.equal(etat.decor.sol, "lames");
  assert.equal(etat.robot.ecran, "crt");
  assert.equal(etat.robot.clavier.mode, "repos");
});

cas("même graine, même pièce", () => {
  const a = GRAINE.decorDeGraine(FAMILLES, "LMG-7K3Q-9XPA");
  assert.equal(json(a), json(GRAINE.decorDeGraine(FAMILLES, GRAINE.normaliser("lmg 7k3q9xpa"))));
  assert.equal(json(a), json({ sol: "chevrons", murs: "bordeaux", tapis: "videotex" }));
});

cas("code graine : seul, dans une ancre, dans un lien", () => {
  assert.equal(PARTAGE.lireCode("LMG-7K3Q-9XPA").graine, "LMG-7K3Q-9XPA");
  assert.equal(PARTAGE.lireCode("#graine=lmg-7k3q-9xpa").graine, "LMG-7K3Q-9XPA");
  assert.equal(PARTAGE.lireCode(`https://sterenna.fr/lemegeton/espace/v2/${PARTAGE.ancre("LMG-7K3Q-9XPA")}`).graine, "LMG-7K3Q-9XPA");
});

cas("code pièce : aller-retour, lien, abîmé, plus récent", () => {
  const code = PARTAGE.codePiece(exemple);
  assert.match(code, new RegExp(`^LMGP${ETAT.VERSION}-[A-Z0-9]{4}-[A-Za-z0-9_-]+$`));
  const lu = PARTAGE.lireCode(code);
  assert.equal(lu.type, "piece");
  assert.equal(json(lu.etat), json(exemple));
  assert.equal(json(PARTAGE.lireCode(`https://exemple/espace/v2/${PARTAGE.ancre(code)}`).etat), json(exemple));
  assert.equal(PARTAGE.lireCode(`${code.slice(0, -2)}${code.endsWith("AA") ? "BB" : "AA"}`).type, "erreur");
  assert.equal(PARTAGE.lireCode(code.replace(/^LMGP\d+/, `LMGP${ETAT.VERSION + 1}`)).type, "erreur");
  assert.equal(PARTAGE.lireCode("bonjour").type, "erreur");
});

cas("code pièce d'une ancienne version : migré", () => {
  // Un code comme en version 4 (sans décor) : la somme de contrôle est recalculée comme le fait partage.js.
  const { v, decor, decorateur, ...ancien } = exemple;
  const charge = Buffer.from(json(ancien)).toString("base64url");
  let h = GRAINE.empreinte(charge);
  let somme = "";
  for (let i = 0; i < 4; i += 1) { somme += GRAINE.ALPHABET[h % GRAINE.ALPHABET.length]; h = Math.floor(h / GRAINE.ALPHABET.length); }
  const lu = PARTAGE.lireCode(`LMGP4-${somme}-${charge}`);
  assert.equal(lu.type, "piece");
  assert.equal(lu.statut, "migre");
  assert.equal(lu.etat.decor.sol, "lames");
  assert.equal(lu.etat.robot.ecran, "videotex");
});

cas("pièce mise de côté, puis reprise", () => {
  const s = memoire();
  assert.equal(ETAT.mettreDeCote(s), false, "rien à mettre de côté pour un nouveau visiteur");
  ETAT.sauver(exemple, s);
  assert.ok(ETAT.mettreDeCote(s));
  ETAT.sauver(ETAT.etatParDefaut(), s);
  assert.ok(ETAT.mettreDeCote(s), "une seconde ouverture garde la première copie");
  assert.equal(json(JSON.parse(s.getItem(ETAT.CLE_AVANT))), json(exemple));
  assert.ok(ETAT.reprendreDeCote(s));
  assert.equal(json(ETAT.charger(s).etat), json(exemple));
  assert.equal(ETAT.aDeCote(s), false);
});

console.log(`État de l'atelier : ${n} cas OK`);
