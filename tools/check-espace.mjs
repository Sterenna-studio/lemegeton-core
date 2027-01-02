// Tests de l'état de la pièce v2, sous Node (FEUILLE_DE_ROUTE_GALERIE.md, §2.7) : aller-retour
// d'une sauvegarde, migration de chaque version, décodage des deux codes de partage, même graine =
// même pièce, pièce mise de côté.
//
//   node tools/check-espace.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const gallery = join(dirname(dirname(fileURLToPath(import.meta.url))), "gallery");
const charger = (chemin) => import(pathToFileURL(join(gallery, ...chemin.split("/"))).href);
const ETAT = await charger("espace/etat.js");
const PARTAGE = await charger("espace/partage.js");
const GRAINE = await charger("espace/graine.js");
const { FAMILLES } = await charger("catalogues/decors.js");
const { OBJETS, CASE } = await charger("catalogues/objets.js");
const OBJ = await charger("espace/objets.js");
const INV = await charger("espace/inventaire.js");
const { EMOTES, GENE, LECTURE } = await charger("catalogues/emotes.js");
const MOTEUR = await charger("moteur/geometrie.js");
const { K, render: dessinerC03 } = await charger("robots/v3bis.js");
const { ANTENNES, HUMEURS } = await charger("catalogues/antennes.js");
const { etatAntenne } = await charger("salle3d/antenne.js");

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
  robot: { ...ETAT.etatParDefaut().robot, x: -120, z: 33, cap: 271, ecran: "videotex", clavier: { mode: "rvb", auto: true }, antenne: { mode: "souffle", couleur: "#12ab34", force: 35 } },
  objets: [{ id: "etagere", x: 5, z: 0, r: 0 }, { id: "livre-18", x: 6, z: 12, r: 3 }],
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
  const { etat } = ETAT.migrer({ ...exemple, decor: { graine: "LMG-IIII-0000", sol: "<b>" }, robot: { ...exemple.robot, ecran: "<script>", clavier: { mode: 3 }, antenne: { mode: "<b>", couleur: "url(x)", force: 900 } } });
  assert.equal(etat.decor.graine, null);
  assert.equal(etat.decor.sol, "lames");
  assert.equal(etat.robot.ecran, "crt");
  assert.equal(etat.robot.clavier.mode, "repos");
  assert.equal(json(etat.robot.antenne), json({ mode: "fixe", couleur: "#ff3dff", force: 100 }));
  assert.equal(json(ETAT.migrer({ v: 8, robot: {} }).etat.robot.antenne), json(ETAT.etatParDefaut().robot.antenne));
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

cas("objets : nettoyage de l'état (lot 11)", () => {
  const { etat } = ETAT.migrer({ ...exemple, objets: [{ id: "caisse", x: 1, z: 2, r: 1 }, { id: "<b>", x: 1, z: 1, r: 0 }, { id: "pouf", x: 1.5, z: 1, r: 0 }, { id: "pouf", x: 1, z: 1, r: 4 }, "rien", { id: "futur", x: 3, z: 3, r: 2, extra: 1 }] });
  assert.deepEqual(etat.objets, [{ id: "caisse", x: 1, z: 2, r: 1 }, { id: "futur", x: 3, z: 3, r: 2 }]);
  assert.equal(ETAT.migrer({ ...exemple, objets: Array.from({ length: 99 }, () => ({ id: "caisse", x: 0, z: 0, r: 0 })) }).etat.objets.length, ETAT.MAX_OBJETS);
  // Une pièce sans objets (version 5, ou 6 encore vide) reçoit l'objet de base ; une pièce meublée garde les siens.
  const { etat: v5 } = ETAT.migrer({ ...exemple, v: 5, objets: undefined });
  assert.deepEqual(v5.objets, ETAT.OBJETS_DEPART);
  assert.deepEqual(ETAT.migrer({ ...exemple, v: 6, objets: [] }).etat.objets, ETAT.OBJETS_DEPART);
  assert.deepEqual(ETAT.migrer({ ...exemple, v: 6 }).etat.objets, exemple.objets);
  assert.ok(ETAT.etatParDefaut().objets.length >= 1 && ETAT.etatParDefaut().objets[0] !== ETAT.OBJETS_DEPART[0], "pièce de départ : au moins un objet, copié");
});

cas("objets : chaque entrée du catalogue se dessine dans les quatre sens", () => {
  const ids = new Set();
  for (const objet of OBJETS) {
    assert.deepEqual(OBJ.verifier(objet), [], objet.id);
    assert.ok(!ids.has(objet.id), `id en double : ${objet.id}`);
    ids.add(objet.id);
    for (let r = 0; r < 4; r += 1) {
      const place = { id: objet.id, x: 2, z: 3, r };
      const rect = OBJ.emprise(objet, place, 420);
      const [l, p] = OBJ.tailleTournee(objet, r);
      assert.deepEqual([rect[1] - rect[0], rect[3] - rect[2]], [l * CASE, p * CASE], objet.id);
      for (const piece of OBJ.pieces(objet, place, 420, { box: MOTEUR.box, frame: MOTEUR.frame, K })) {
        for (const face of piece.faces) for (const [x, , z] of face.pts) assert.ok(x >= rect[0] - 1e-9 && x <= rect[1] + 1e-9 && z >= rect[2] - 1e-9 && z <= rect[3] + 1e-9, `${objet.id} r${r} déborde`);
      }
    }
  }
  assert.ok(OBJETS.some((o) => o.origine === "base") && OBJETS.some((o) => o.origine === "a-gagner"));
  assert.ok(OBJETS.some((o) => o.id === "livre-18"));
});

cas("objets : collisions et place sous le pointeur", () => {
  const caisse = OBJETS.find((o) => o.id === "caisse");
  const commode = OBJETS.find((o) => o.id === "commode");
  const R = 420;
  const a = OBJ.emprise(commode, { x: 0, z: 0, r: 0 }, R);
  assert.deepEqual(a, [-420, -300, -420, -360]);
  assert.deepEqual(OBJ.emprise(commode, { x: 0, z: 0, r: 1 }, R), [-420, -360, -420, -300]);
  assert.equal(OBJ.libre(OBJ.emprise(caisse, { x: 1, z: 0, r: 0 }, R), { R, occupes: [a] }).raison, "meuble");
  assert.ok(OBJ.libre(OBJ.emprise(caisse, { x: 2, z: 0, r: 0 }, R), { R, occupes: [a] }).ok, "bords qui se touchent : libre");
  assert.equal(OBJ.libre(OBJ.emprise(caisse, { x: 13, z: 14, r: 0 }, R), { R }).raison, "dehors");
  assert.equal(OBJ.libre(OBJ.emprise(caisse, { x: 7, z: 7, r: 0 }, R), { R, cercles: [{ x: 0, z: 40, r: 48 }] }).raison, "passage");
  assert.deepEqual(OBJ.placeVers(commode, 1000, 1000, 0, R), { id: "commode", x: 12, z: 13, r: 0 });
  assert.deepEqual(OBJ.placeVers(caisse, -410, -410, 0, R), { id: "caisse", x: 0, z: 0, r: 0 });
});

cas("inventaire : objets de base libres, objets gagnés gardés à part", () => {
  const s = memoire();
  assert.deepEqual(INV.gagnes(s), []);
  assert.equal(INV.gagner("caisse", OBJETS, s), "deja");
  assert.equal(INV.gagner("inconnu-ici", OBJETS, s), "inconnu");
  assert.equal(INV.gagner("trophee", OBJETS, s), "gagne");
  assert.equal(INV.gagner("trophee", OBJETS, s), "deja");
  assert.deepEqual(INV.gagnes(s), ["trophee"]);
  assert.ok(INV.possede(OBJETS.find((o) => o.id === "trophee"), INV.gagnes(s)));
  assert.ok(!INV.possede(OBJETS.find((o) => o.id === "borne"), INV.gagnes(s)));
  // La pièce, son oubli et un code de partage ne touchent pas à l'inventaire.
  ETAT.sauver(exemple, s);
  ETAT.effacer(s);
  assert.deepEqual(INV.gagnes(s), ["trophee"]);
  assert.ok(!PARTAGE.codePiece(exemple).includes("trophee"));
  const lu = PARTAGE.lireCode(PARTAGE.codePiece(exemple));
  assert.deepEqual(lu.etat.objets, exemple.objets);
  assert.deepEqual(INV.gagnes(memoire({ [INV.CLE_INVENTAIRE]: "{abîmé" })), []);
});

cas("livre « +18 » : lecture et gêne bien formées", () => {
  for (const e of [LECTURE, GENE]) {
    assert.equal(e.touche, null);
    assert.equal(e.cles[0].t, 0);
    assert.equal(e.cles.at(-1).t, e.duree);
  }
  assert.ok(LECTURE.attente > 0 && LECTURE.reprise > LECTURE.attente);
});

const OMBRES = await charger("espace/ombres.js");
const GEO = await charger("moteur/geometrie.js");
cas("ombres : à l'opposé de la lumière, plus loin en l'air, coupées à la source", () => {
  const sol = { id: "sol", axe: 1, v: 0 };
  const bornes = (pts, n) => [Math.min(...pts.map((p) => p[n])), Math.max(...pts.map((p) => p[n]))];
  const pave = (y) => GEO.box(-10, 10, y, y + 20, -10, 10, "#000");
  const pose = OMBRES.projeter(pave(0), [-100, 100, 0], sol);
  assert.ok(pose.every((p) => Math.abs(p[1]) < 1e-9), "les points tombent sur le sol");
  assert.ok(bornes(pose, 0)[1] > 10 && Math.abs(bornes(pose, 0)[0] + 10) < 1e-9, "elle part du pied, à l'opposé de la lumière");
  assert.ok(bornes(OMBRES.projeter(pave(40), [-100, 100, 0], sol), 0)[0] > bornes(pose, 0)[0], "en l'air, elle se détache");
  // Plus haut que la lumière : rien d'infini ; entièrement au-dessus : pas d'ombre au sol.
  assert.ok(OMBRES.projeter(GEO.box(-10, 10, 0, 300, -10, 10, "#000"), [-100, 100, 0], sol).flat().every(Number.isFinite));
  assert.equal(OMBRES.projeter(pave(150), [-100, 100, 0], sol).length, 0);
  assert.ok(OMBRES.projeter(GEO.ball([0, 50, 0], 10), [0, 100, 0], sol).length >= 10, "boule");
  assert.equal(OMBRES.enveloppe([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]).length, 4);
  assert.deepEqual(OMBRES.surfaces({ fond: true, gauche: true }, { R: 420, WALL: 520 }).map((p) => p.id), ["sol", "fond", "gauche"]);
  const source = { x: 0, z: 0, lacet: 0 };
  assert.ok(OMBRES.eclaireParEcran(source, [0, 100]) > .9 && OMBRES.eclaireParEcran(source, [0, -100]) === 0 && OMBRES.eclaireParEcran(source, [0, 900]) === 0, "l'écran éclaire devant lui, pas derrière ni au loin");
});

const TRAJET = await charger("espace/trajet.js");
cas("trajets : contourner, viser un meuble, être enfermé, pièces au hasard", () => {
  const bornes = [-372, 402];
  const dedans = (p, r) => p.x > r[0] + .5 && p.x < r[1] - .5 && p.z > r[2] + .5 && p.z < r[3] - .5;
  const suit = (depart, points, rects) => {
    let a = depart;
    for (const b of points) {
      for (let k = 0; k <= 200; k++) assert.ok(!rects.some((r) => dedans({ x: a.x + (b.x - a.x) * k / 200, z: a.z + (b.z - a.z) * k / 200 }, r)), "le trajet traverse un meuble");
      assert.ok(b.x >= bornes[0] && b.x <= bornes[1] && b.z >= bornes[0] && b.z <= bornes[1], "le trajet sort de la pièce");
      a = b;
    }
  };
  const pouf = TRAJET.elargir([-30, 30, -30, 30], 48);
  const a = { x: 200, z: 0 }, b = { x: -200, z: 0 };
  assert.deepEqual(TRAJET.trajet(a, { x: 200, z: 100 }, [pouf], bornes), [{ x: 200, z: 100 }]);
  const autour = TRAJET.trajet(a, b, [pouf], bornes);
  suit(a, autour, [pouf]);
  assert.deepEqual(autour.at(-1), b);
  assert.ok(autour.length === 3 && TRAJET.longueur(a, autour) < 470, "au plus court, par deux coins");
  // Dans le pouf : juste au bord, du côté le plus proche du point visé.
  assert.deepEqual(TRAJET.trajet(a, { x: 60, z: 0 }, [pouf], bornes), [{ x: 78 + TRAJET.MARGE, z: 0 }]);
  // Une cloison d'un mur à l'autre : il s'en approche, sans la traverser.
  const cloison = [-20, 20, -500, 500];
  const contre = TRAJET.trajet(a, b, [cloison], bornes);
  suit(a, contre, [cloison]);
  assert.ok(contre.every((p) => p.x >= 20), "cloison");
  let graine = 7;
  const hasard = () => (graine = graine * 16807 % 2147483647) / 2147483647;
  let detours = 0;
  for (let i = 0; i < 300; i++) {
    const point = () => ({ x: -372 + 774 * hasard(), z: -372 + 774 * hasard() });
    const rects = Array.from({ length: 12 }, () => { const p = point(); return TRAJET.elargir([p.x, p.x + 60 * hasard(), p.z, p.z + 60 * hasard()], 48); });
    let depart = point();
    while (rects.some((r) => dedans(depart, r))) depart = point();
    const points = TRAJET.trajet(depart, point(), rects, bornes);
    suit(depart, points, rects);
    if (points.length > 1) detours++;
  }
  assert.ok(detours > 50, "les pièces au hasard doivent demander des détours");
});

const GESTE = await charger("espace/emotes.js");
const PLAN = await charger("salle3d/plan.js");
const POSE = await charger("salle3d/pose.js");
cas("salle 3D : chaque endroit s'atteint de partout, sans traverser meubles ni vide", () => {
  const rects = [...PLAN.VIDES, ...PLAN.MEUBLES, ...PLAN.MEUBLES_PONT].map((r) => TRAJET.elargir(r, PLAN.CORPS));
  const dans = (p) => rects.some((r) => p.x > r[0] + .5 && p.x < r[1] - .5 && p.z > r[2] + .5 && p.z < r[3] - .5);
  const lieux = [{ id: "départ", x: 0, z: 40 }, ...PLAN.LIEUX];
  for (const l of lieux) assert.ok(!dans(l), `${l.id} est dans un meuble ou dans le vide`);
  for (const a of lieux) for (const b of lieux) {
    if (a === b) continue;
    const points = TRAJET.trajet(a, b, rects, PLAN.BORNES);
    assert.ok(points.length && Math.hypot(points.at(-1).x - b.x, points.at(-1).z - b.z) < 1e-6, `${a.id} → ${b.id} : pas de chemin`);
    let p = a;
    for (const q of points) {
      for (let k = 0; k <= 200; k++) assert.ok(!dans({ x: p.x + (q.x - p.x) * k / 200, z: p.z + (q.z - p.z) * k / 200 }), `${a.id} → ${b.id} : traverse`);
      p = q;
    }
  }
});
const HOLOS = await charger("catalogues/hologrammes.js");
cas("salle 3D : chaque hologramme a son dessin et ses textes", () => {
  const dessin = readFileSync(join(gallery, "salle3d", "holo.js"), "utf8"), places = dessin.match(/const PLACES = \{(.*)\};/)[1], ids = HOLOS.HOLOGRAMMES.map((h) => h.id);
  assert.equal(new Set(ids).size, ids.length); assert.ok(ids.length >= 6);
  for (const h of HOLOS.HOLOGRAMMES) {
    assert.ok(h.label && h.texte && new RegExp(`\\n  (async )?${h.id}\\(`).test(dessin) && places.includes(`${h.id}: [`), `${h.id} : dessin ou place manquants`);
    for (const p of h.points ?? []) assert.ok(p.id && p.label && p.texte && dessin.includes(p.id), `${h.id}/${p.id}`);
  }
});
cas("salle 3D : le Minitel tient sur son bureau, sans toucher le mur", () => {
  const { MINITEL: m, BUREAU: [x0, x1, z0, z1], MEUBLES: [bureau] } = PLAN;
  assert.ok(m.z - m.dos > -PLAN.R + 5, "le dos du Minitel est dans le mur");
  assert.ok(m.x - m.cote >= x0 && m.x + m.cote <= x1 && m.z - m.dos >= z0 && m.z + m.devant <= z1, "le Minitel dépasse du bureau");
  assert.ok(bureau[0] <= x0 && bureau[1] >= x1 && bureau[2] <= z0 && bureau[3] >= z1, "le bureau dépasse de sa place au sol");
});
const BUTEES = await charger("salle3d/butees.js");
cas("salle 3D : le vrai robot reste dans ses butées, quel que soit le geste du catalogue", () => {
  for (const pitch of [-90, -45, 0, 30, 68, 80, 140, 180]) for (const coude of [-20, 0, 40, 96, 140]) for (const roll of [-30, 0, 9, 126]) for (const l of [-90, 0, 90]) {
    const { lacet, tangage, bras: [b] } = BUTEES.membres({ lacet: l, tangage: l, bras: [{ pitch, roll, coude }, {}] });
    assert.ok(Math.abs(lacet) <= 45 && tangage >= -9 && tangage <= 14);
    assert.ok(b.leve >= -45 && b.leve <= 80 && b.ecart >= 0 && b.ecart <= 110 && b.coude >= 0 && b.coude <= 100 && b.leve + b.coude <= 110, `bras hors butées : ${JSON.stringify(b)}`);
  }
  const page = readFileSync(join(gallery, "salle3d", "modeles3d.js"), "utf8");
  for (const [, f] of page.matchAll(/fichier: "([^"]+)"/g)) assert.equal(readFileSync(join(gallery, "modeles", f)).toString("ascii", 0, 4), "glTF");
});
cas("LMG-C03 : antenne en verre, sa couleur, éteinte", () => {
  const image = (antenne) => dessinerC03({ still: true, motion: antenne ? { antenne } : {} });
  assert.ok(image().halo.includes("#ff3dff"), "magenta par défaut");
  const verte = image({ c: "#12ab34", k: .5 });
  assert.ok(verte.over.includes("#12ab34") && verte.over.includes(verte.halo) && !verte.over.includes("#ff3dff"));
  const eteinte = image({ c: "#12ab34", k: 0 });
  assert.ok(!eteinte.halo && !eteinte.over.includes("#12ab34"), "éteinte : ni couleur, ni halo, ni ondes");
});

const MEMOIRE = await charger("salle3d/memoire.js");
cas("salle 3D : elle se souvient, sans toucher à la pièce v2", () => {
  const { lireSalle, departSalle, texteSalle, ecrireSalle, oublierSalle, origine, CLE_SALLE } = MEMOIRE;
  const s = memoire();
  assert.ok(ETAT.sauver(exemple, s));
  const v2 = s.getItem(ETAT.CLE), vide = departSalle(exemple, lireSalle(s).memo);
  assert.equal(vide.ecran, "videotex"); assert.equal(vide.decor.sol, "chevrons"); assert.equal(vide.robot, null);
  const etagere = origine(exemple.objets[0]);
  const choix = { decor: { sol: "lames", murs: "vert", tapis: "aucun" }, ecran: "crt", lumiere: true, clavier: { mode: "repos", auto: false },
    objets: [{ origine: etagere, place: { x: 101.25, z: -40, r: 1.5 }, coupes: [true] }], ballon: { x: 5, z: 6, r: 0 }, robot: { x: 900, z: 10, r: -30 }, pieds: "patins", humeur: "love", antenne: { mode: "fixe", couleur: "#12ab34", force: 20 },
    vie: { libre: false, besoins: { jeu: 40 } }, panneau: { ouvert: true, vue: "missions" }, programme: { id: "balle", sur: "minitel" }, holo: { id: "plan", grand: true, projette: false } };
  assert.ok(ecrireSalle(texteSalle(exemple, choix), s));
  assert.equal(json(departSalle(exemple, lireSalle(s).memo)), json(choix), "tout est retrouvé");
  assert.equal(s.getItem(ETAT.CLE), v2, "la pièce v2 est intacte");
  // Un décor changé ensuite dans la v2 l'emporte ; le reste est gardé.
  const apres = departSalle({ ...exemple, decor: { ...exemple.decor, sol: "damier" } }, lireSalle(s).memo);
  assert.equal(apres.decor.sol, "damier"); assert.equal(apres.ecran, "crt"); assert.equal(apres.objets.length, 1);
  // Mémoire abîmée : rien ne casse, on repart de la v2.
  for (const brut of ["{", "[]", "3", '{"v":0}']) assert.equal(lireSalle(memoire({ [CLE_SALLE]: brut })).memo, null, brut);
  const abime = departSalle(exemple, { v: 1, objets: [null, 3, { origine: etagere, place: { x: "a" } }], robot: { x: null }, ballon: [], antenne: 4, humeur: "<b>" });
  assert.equal(abime.objets[0].place, null); assert.equal(abime.robot, null); assert.equal(abime.antenne, null); assert.equal(abime.humeur, null);
  assert.deepEqual(lireSalle(memoire({ [CLE_SALLE]: '{"v":99}' })), { memo: null, ecriture: false }, "une version plus récente n'est pas écrasée");
  oublierSalle(s);
  assert.equal(lireSalle(s).memo, null); assert.equal(s.getItem(ETAT.CLE), v2);
});
const PROG = await charger("catalogues/programmes.js"), LECTEUR = await charger("salle3d/ecran.js");
cas("salle 3D : les programmes de l'écran se dessinent, et son visage revient quand il réagit", () => {
  const { PROGRAMMES, SUR, programmeDe, rebond, surDe } = PROG;
  assert.equal(new Set(PROGRAMMES.map((p) => p.id)).size, PROGRAMMES.length); assert.deepEqual(SUR.map((s) => s.id), ["lui", "minitel", "pupitre"]);
  for (const s of SUR) { assert.ok(s.label && /^sur /.test(s.ou), s.id); if (s.format) assert.ok(s.format.length === 2 && s.format.every((x) => x > 100 && x <= 1024), s.id); }
  for (const s of SUR) assert.equal(MEMOIRE.departSalle(exemple, { v: 1, programme: { id: "mire", sur: s.id } }).programme.sur, s.id, "l'écran choisi est retrouvé");
  assert.equal(surDe("zz").id, "lui"); assert.equal(surDe(undefined).id, "lui"); assert.equal(surDe("pupitre").id, "pupitre");
  assert.equal(programmeDe("toString"), null); assert.equal(programmeDe(null), null);
  for (const p of PROGRAMMES) {
    assert.match(p.id, /^[a-z]+$/); assert.ok(p.label && p.texte, p.id); assert.ok(Boolean(p.dessiner) !== Boolean(p.images), p.id);
    for (const i of p.images ?? []) assert.ok(readFileSync(join(gallery, i)).length > 1000, i);
    if (!p.dessiner) { assert.ok(p.duree > 0); continue; }
    for (const t of [0, 1.7, 400, 90000]) {
      let traits = 0; const bon = (...v) => { traits += 1; for (const x of v) assert.ok(Number.isFinite(x), `${p.id} à ${t} s`); };
      p.dessiner({ fillRect: bon, fillText: (texte, ...v) => { assert.ok(texte); bon(...v); } }, 512, 384, t, new Date(2027, 0, 1, 9, 5)); assert.ok(traits > 2, p.id);
    }
  }
  for (let x = -50; x < 50; x += .7) { const v = rebond(x, 2, 9); assert.ok(v >= 2 && v <= 9); }
  assert.deepEqual(LECTEUR.contenir(100, 200, 512, 384), [160, 0, 192, 384]);
  const libre = LECTEUR.partageEcran(1); assert.equal(libre(.1, false), true); assert.equal(libre(.1, true), false); assert.equal(libre(.5, false), false); assert.equal(libre(.6, false), true);
});
const VIE = await charger("salle3d/vie.js"), TOUS_GESTES = [...EMOTES, ...(await charger("catalogues/mains.js")).GESTES_MAINS];
/** Une salle de papier : chaque étape prend quelques secondes ; rend ce qu'il a fait. */
function faireVivre(vie, secondes, m, graine = 5) {
  const faits = []; let fin = 0;
  for (let t = 0; t < secondes; t += .1) {
    m.pret = t >= fin;
    if (m.surSocle) m.batterie = Math.min(100, m.batterie + .6); else m.batterie = Math.max(0, m.batterie - .02);
    vie.vivre(.1, m, (e) => {
      assert.ok(m.pret || e.faire === "arret", "il n'agit que s'il est prêt");
      faits.push({ t, ...e }); fin = t + 3 + graine % 3;
      if (e.faire === "lieu") m.surSocle = e.id === "socle"; else if (e.faire !== "pieds") m.surSocle = false;
      if (e.faire === "ballon") m.balle = true; if (e.faire === "lancer") m.balle = false; if (e.faire === "poser") m.tenu = false; if (e.faire === "lampe") m.lampe = false;
    });
  }
  return faits;
}
const auHasard = (g) => () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
const CALME = () => ({ pret: true, batterie: 100, lumiere: true, lampe: false, present: true, complet: true, tenu: false, balle: false });
cas("salle 3D : il vit trois heures sans se lasser ni tomber en panne", () => {
  const lieux = new Set(PLAN.LIEUX.map((l) => l.id)), gestes = new Set(TOUS_GESTES.map((e) => e.id));
  for (const g of [1, 22, 333]) {
    const m = CALME(), vie = VIE.creerVie({ hasard: auHasard(g) }), faits = faireVivre(vie, 10800, m);
    for (const e of faits) { if (e.faire === "lieu") assert.ok(lieux.has(e.id), e.id); if (e.faire === "geste") assert.ok(gestes.has(e.id), e.id); }
    for (const f of ["lieu", "geste", "venir", "ballon", "lancer", "flaner", "pieds"]) assert.ok(faits.some((e) => e.faire === f), `jamais : ${f}`);
    assert.ok(new Set(faits.filter((e) => e.faire === "lieu").map((e) => e.id)).size >= 5, "il va partout");
    assert.ok(faits.some((e) => e.id === "socle") && m.batterie > 20, `il se recharge à temps (${m.batterie})`);
    assert.ok(faits.length > 500 && faits.length < 3000, `${faits.length} actions`);
  }
});
cas("salle 3D : le visiteur passe avant, et il réagit", () => {
  const m = CALME(), vie = VIE.creerVie({ hasard: auHasard(9) });
  faireVivre(vie, 60, m); vie.commande();
  assert.equal(faireVivre(vie, VIE.REGLES.attente - 1, m).length, 0, "il laisse la main");
  assert.ok(faireVivre(vie, 30, m).length > 0, "puis il reprend");
  for (const [n, h] of [["caresse", "love"], ["nuit", "surprise"], ["jour", "excitement"], ["retour", "joy"], ["decor", "surprise"], ["pesanteur", "confusion"]]) { assert.ok(vie.evenement(n), n); assert.equal(vie.humeur(m), h, n); }
  for (let i = 0; i < 9; i += 1) vie.evenement("caresse");
  assert.equal(vie.humeur(m), "anger", "trop de caresses");
  Object.assign(m, { lumiere: false, lampe: true }); assert.ok(faireVivre(vie, 600, m).some((e) => e.faire === "lampe"), "dans le noir, il allume");
  m.tenu = true; assert.ok(faireVivre(vie, 120, m).some((e) => e.faire === "poser"), "il finit par poser");
  m.complet = false; m.lampe = true; assert.ok(!faireVivre(vie, 1200, m).some((e) => ["ballon", "lampe"].includes(e.faire)), "sans mains, ni ballon ni lampe");
  vie.libre = false;
  assert.equal(faireVivre(vie, 300, m).length, 0); assert.equal(vie.evenement("caresse"), null); assert.equal(vie.humeur(m), null);
});
const JEU = await charger("salle3d/jeu.js"), CADEAUX = await charger("catalogues/missions.js"), PAN = await charger("salle3d/panier.js");
cas("amitié : toutes les missions se font, les cadeaux arrivent, rien ne se perd", () => {
  const s = memoire(), ctx = { portable: true, libre: true }, jour = () => "2026-1-1";
  let jeu = JEU.creerJeu({ stockage: s, jour });
  assert.equal(jeu.actives(ctx).length, 3); assert.equal(jeu.evenement("rien", 1, ctx).length, 0); assert.equal(s.getItem(JEU.CLE_JEU), null, "rien d'écrit pour rien");
  const recus = [];
  for (let k = 0; k < 400 && jeu.actives(ctx).length; k += 1) {
    const m = jeu.actives(ctx)[0], n = m.record ? jeu.tir(true, ctx) : jeu.evenement(m.fait, m.unite ? .3 : 1, ctx);
    recus.push(...n); if (k % 7 === 0) jeu = JEU.creerJeu({ stockage: s, jour }); // la page est rechargée en route
    if (m.record) for (let i = 0; i < 3; i += 1) recus.push(...jeu.tir(true, ctx));
  }
  assert.equal(jeu.faites, CADEAUX.MISSIONS.length); assert.equal(recus.filter((r) => r.mission).length, CADEAUX.MISSIONS.length, "chacune fêtée une fois");
  assert.equal(recus.filter((r) => r.cadeau).length, 4); assert.equal(jeu.niveau(), CADEAUX.NIVEAUX.length - 1, "les missions seules mènent au bout");
  assert.ok(CADEAUX.MISSIONS.reduce((a, m) => a + m.amitie, 0) >= CADEAUX.NIVEAUX.at(-1).points);
  assert.ok(JEU.creerJeu({ stockage: s, jour }).a("borne"));
  const avant = jeu.points; for (let i = 0; i < 50; i += 1) jeu.evenement("caresse", 1, ctx); assert.ok(jeu.points - avant <= CADEAUX.JOUR);
  // Sans objet à porter, ou s'il ne vit pas sa vie : ces missions attendent, sans bloquer.
  const autre = JEU.creerJeu({ stockage: memoire(), jour }); for (let i = 0; i < 40; i += 1) { const a = autre.actives({ portable: false, libre: false }); if (!a.length) break; assert.ok(!a.some((m) => m.si)); if (a[0].record) for (let j = 0; j < 3; j += 1) autre.tir(true, {}); else autre.evenement(a[0].fait, a[0].combien, { portable: false, libre: false }); }
  assert.equal(autre.faites, CADEAUX.MISSIONS.length - 2);
  for (const b of ["{", "[]", '{"v":1,"points":-4,"faites":["x"],"progres":3}']) assert.equal(JEU.creerJeu({ stockage: memoire({ [JEU.CLE_JEU]: b }) }).points, 0, b);
  const futur = memoire({ [JEU.CLE_JEU]: '{"v":9}' }); JEU.creerJeu({ stockage: futur, jour }).evenement("caresse", 1, ctx); assert.equal(futur.getItem(JEU.CLE_JEU), '{"v":9}');
  const lieux = new Set(PLAN.LIEUX.map((l) => l.id)), gestes = new Set(TOUS_GESTES.map((g) => g.id));
  for (const m of CADEAUX.MISSIONS) { const [t, id] = m.fait.split(":"); if (t === "lieu") assert.ok(lieux.has(id)); if (t === "geste") assert.ok(gestes.has(id)); }
});
cas("salle 3D : les objets gagnés trouvent une place sans gêner personne", () => {
  for (const objets of [[], ETAT.OBJETS_DEPART, [{ id: "caisse", x: 13, z: 12, r: 0 }, { id: "caisse", x: 0, z: 5, r: 0 }]]) {
    const places = JEU.placesCadeaux(["trophee", "borne"], objets, OBJETS, PLAN.R); assert.equal(places.length, 2);
    const r = [...objets, ...places].map((p) => OBJ.emprise(OBJETS.find((o) => o.id === p.id), p, PLAN.R));
    for (let i = 0; i < r.length; i += 1) for (const q of [...r.slice(i + 1), ...PLAN.MEUBLES]) assert.ok(!OBJ.chevauche(r[i], q));
    const murs = [...PLAN.VIDES, ...PLAN.MEUBLES, ...PLAN.MEUBLES_PONT, ...r].map((q) => TRAJET.elargir(q, PLAN.CORPS));
    for (const l of PLAN.LIEUX) { const f = TRAJET.trajet({ x: 0, z: 40 }, l, murs, PLAN.BORNES).at(-1); assert.ok(f && Math.hypot(f.x - l.x, f.z - l.z) < 1, `${l.id} inaccessible`); }
  }
  assert.equal(JEU.placesCadeaux(["trophee"], [{ id: "trophee", x: 3, z: 3, r: 0 }], OBJETS, PLAN.R).length, 0, "déjà posé dans la v2");
});
cas("panier : dans le vert ça rentre, loin du vert non", () => {
  const tirer = (x, z, g, dt) => {
    const p = { x, y: 175, z }, d = Math.hypot(x - PAN.PANIER.x, z - PAN.PANIER.z), v = PAN.vitesseTir(p, PAN.ecartDe(g, d));
    for (let t = 0; t < 4 && p.y > 15; t += dt) { const a = { ...p }; v.y -= PAN.G * dt; p.x += v.x * dt; p.y += v.y * dt + PAN.G / 2 * dt * dt; p.z += v.z * dt; if (PAN.passerPanier(a, p, v, 15)) return true; }
    return false;
  };
  let rates = 0, hors = 0, n = 0;
  for (let x = -130; x <= 260; x += 30) for (let z = -110; z <= 330; z += 40) {
    const d = Math.hypot(x - PAN.PANIER.x, z - PAN.PANIER.z); if (d < 200 || d > 560) continue;
    for (const dt of [1 / 240, 1 / 80]) { for (const k of [-.98, -.5, 0, .5, .98]) { n += 1; if (!tirer(x, z, k * PAN.vert(d), dt)) rates += 1; } for (const g of [-1, -.8, .8, 1]) hors += tirer(x, z, g, dt); }
  }
  assert.equal(rates, 0, `${rates} tirs dans le vert ratés sur ${n}`); assert.ok(hors < n * .12, `${hors} tirs hors du vert réussis`);
});
const ALLURE = await charger("salle3d/allure.js");
cas("salle 3D : le rendu s'allège sur un appareil lent, et seulement là", () => {
  for (let i = 1; i < ALLURE.PALIERS.length; i += 1) {
    const a = ALLURE.PALIERS[i - 1], b = ALLURE.PALIERS[i];
    assert.ok(b.ombres >= a.ombres && b.carte <= a.carte && b.pixels < a.pixels && a.lampes >= b.lampes, `palier ${i} plus lourd que le précédent`);
  }
  const jouer = (doigt, ms, n) => { const e = ALLURE.depart({ doigt, ratio: 3 }), f = ALLURE.suivreAllure(e); for (let i = 0; i < n; i += 1) f(ms(i)); return e; };
  assert.equal(jouer(false, () => 16.7, 5000).palier, 0, "fluide : on ne touche à rien");
  assert.equal(jouer(false, (i) => (i % 5 ? 16.7 : 200), 5000).palier, 0, "des accrocs isolés ne comptent pas");
  assert.equal(jouer(true, () => 16.7, 5000).palier, 1);
  assert.equal(jouer(true, () => 45, 5000).palier, ALLURE.PALIERS.length - 1, "lent : jusqu'au dernier palier, pas plus loin");
  assert.equal(ALLURE.depart({ ratio: 3 }).finesse, 1.75);
});
const lireModele = (f) => { const b = readFileSync(join(gallery, "modeles", f)); return JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12))); };
const { MAINS, MAINS_DES_GESTES, GESTES_MAINS } = await charger("catalogues/mains.js"), { PRISES, BALLON } = await charger("catalogues/prises.js");
cas("LMG-A02 : ses os, ses mains et ses équipements", () => {
  const a02 = lireModele("lemegeton-a02.glb"), a01 = lireModele("lemegeton-rig.glb"), os = Object.fromEntries(a02.nodes.filter((x) => x.extras).map((x) => [x.name, x.extras]));
  const doigts = ["doigt1", "doigt2", "doigt3", "doigt1b", "doigt2b", "doigt3b"];
  for (const s of ["g", "d"]) {
    for (const o of ["main", "poignet", "pouce", "pouceb", "hanche", ...doigts]) assert.ok(os[`${o}_${s}`]?.axe, `os ${o}_${s} manquant`);
    for (const o of ["roues", "patin", "tuyere"]) assert.ok(a02.nodes.some((x) => x.name === `${o}_${s}` && x.extras.accessoire && x.scale[0] < .01), `${o}_${s} : absent, ou pas replié`);
    // Chaque pose de main tient dans les butées des deux côtés.
    for (const [nom, m] of Object.entries(MAINS)) {
      const v = { main: m.tourne, poignet: m.plie, pouce: m.pouce, pouceb: m.pouceb };
      doigts.forEach((d, i) => { v[d] = [...m.a, ...m.b][i]; });
      for (const [o, x] of Object.entries(v)) { const { min, max } = os[`${o}_${s}`]; assert.ok(x >= min && x <= max, `main ${nom} : ${o} à ${x}`); }
    }
  }
  // Tout le reste vient de LMG-A01 : mêmes os, sauf les anciens doigts d'une pièce.
  for (const n of a01.nodes.filter((x) => x.extras?.axe && !x.name.startsWith("doigts"))) assert.ok(os[n.name], `${n.name} perdu`);
  assert.deepEqual(a02.animations.map((a) => a.name), ["marche", "salut", "mains"]);
  for (const m of [...Object.values(MAINS_DES_GESTES).flat(), ...GESTES_MAINS.flatMap((g) => g.mains.flatMap((x) => [x.droite, x.gauche])), ...Object.values(PRISES).map((p) => p.main)]) assert.ok(m === undefined || MAINS[m], `main inconnue : ${m}`);
  for (const id of Object.keys(PRISES)) assert.deepEqual(OBJETS.find((o) => o.id === id)?.taille, [1, 1], `${id} ne se porte pas`);
  for (const r of [...PLAN.MEUBLES, ...PLAN.VIDES]) assert.ok(BALLON.x + BALLON.rayon < r[0] || BALLON.x - BALLON.rayon > r[1] || BALLON.z + BALLON.rayon < r[2] || BALLON.z - BALLON.rayon > r[3], "le ballon part d'un meuble");
});
cas("LMG-A02 : ses mains arrivent où il faut, et ses patins le portent", () => {
  const D = Math.PI / 180, { BRAS } = POSE;
  for (const k of [-1, 1]) for (let x = 65; x <= 150; x += 17) for (let y = 10; y <= 260; y += 25) for (let z = 45; z <= 180; z += 15) {
    const a = POSE.atteindre([k * x, y, z], k), b = BRAS.bas + BRAS.tuyau * a.stretch, r = k * a.roll * D, p = a.pitch * D;
    assert.ok(a.pitch >= -60 && a.pitch <= 180 && a.roll >= -BRAS.dedans && a.roll <= 126 && a.coude >= 0 && a.coude <= 100 && a.stretch >= 0 && a.stretch <= 1);
    // On refait le chemin de l'épaule à la paume, sans la formule d'atteindre().
    const v = [0, -BRAS.haut - b * Math.cos(a.coude * D), b * Math.sin(a.coude * D)], w = [-v[1] * Math.sin(r), v[1] * Math.cos(r), v[2]];
    const e = Math.hypot(w[0] + k * (BRAS.x - x), w[1] * Math.cos(p) + w[2] * Math.sin(p) + BRAS.y - y, w[2] * Math.cos(p) - w[1] * Math.sin(p) - z);
    assert.ok(Math.abs(e - a.reste) < 1e-6, "reste mal annoncé");
    const d = Math.hypot(x - BRAS.x, y - BRAS.y, z);
    if (d > 68 && d < 205 && x < 130 && a.roll > -BRAS.dedans) assert.ok(e < 8, `la main manque sa cible de ${e.toFixed(1)} mm en ${[x, y, z]}`);
  }
  for (let f = 0; f < 6.3; f += .1) for (const force of [0, .5, 1]) for (const pli of [0, 1]) for (const j of POSE.patinage(f, force, pli).jambes) assert.ok(j.ecart >= -12 && j.ecart <= 28 && j.hanche >= -30 && j.hanche <= 45 && j.genou >= 0 && j.genou <= 50);
  const appui = POSE.BOUTON_A02.cles.find((c) => c.t === 1.05).gauche, tenu = POSE.permise({ lacet: 30, bras: [{}, appui] }, BRAS.dedans).bras[1];
  for (const c of ["pitch", "roll", "coude"]) assert.equal(tenu[c], appui[c], "bouton rouge : pose rabotée");
  for (const g of GESTES_MAINS) for (let t = 0; t <= g.duree; t += .05) for (const b of POSE.permise({ bras: GESTE.pose(g, t).armPoses }, BRAS.dedans).bras) assert.ok(b.roll >= -BRAS.dedans && b.coude <= 100);
});
cas("LMG-A02 : l'épaule d'abord, puis le bras, et rien ne traverse son corps", () => {
  const repos = { pitch: 0, roll: 9, coude: 0, stretch: 0, vrille: 0 }, devant = { lacet: 0, tangage: 0 };
  let cibles = 0, chemins = 0, touches = 0;
  for (const k of [-1, 1]) for (let x = 30; x <= 130; x += 20) for (let y = 60; y <= 180; y += 20) for (let z = 90; z <= 170; z += 20) {
    if (Math.hypot(x - 93, y - 176, z) > 190) continue;
    const P = [x, y, z], e = POSE.placerEpaule(P, k, { pref: POSE.epauleNaturelle(P), tete: devant }), a = POSE.articuler(P, e.pitch, e.roll), q = POSE.paumeDe(a);
    cibles += 1;
    assert.ok(e.pitch >= -60 && e.pitch <= 180 && e.roll >= -POSE.BRAS.dedans && e.roll <= 126 && a.coude <= 100 && a.stretch <= 1, "épaule hors butées");
    assert.ok(Math.hypot(q[0] - x, q[1] - y, q[2] - z) < 6, `la main manque sa cible en ${P}`);
    assert.ok(POSE.jeuBras(a.pitch, a.roll, P, k, devant) > -2, `bras dans le corps en ${P}`);
    for (let u = 0; u <= 1; u += .05) {
      const j = POSE.enDeuxTemps(repos, a, u, k, devant); chemins += 1;
      if (u < .5) assert.equal(j.stretch, 0, "le bras s'étend avant que l'épaule soit placée");
      if (POSE.jeuBras(j.pitch, j.roll, POSE.paumeDe(j), k, devant) < -4) touches += 1;
    }
    assert.deepEqual(POSE.enDeuxTemps(repos, a, 1, k), a);
  }
  assert.ok(cibles > 200 && touches / chemins < .01, `${touches} poses sur ${chemins} touchent le corps en route`);
  assert.ok(POSE.jeuCorps(0, 140, 0) < 0 && POSE.jeuCorps(0, 140, 80) > 0 && POSE.jeuCorps(0, 300, 0, devant) < 0 && POSE.jeuCorps(0, 300, 0) > 0);
  assert.equal(POSE.BOUTON_A02.contact, true);
});
cas("salle 3D : poses dans les butées du modèle, semelles au sol", () => {
  const glb = readFileSync(join(gallery, "modeles", "lemegeton-rig.glb"));
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  const { nodes, animations } = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  const os = Object.fromEntries(nodes.filter((x) => x.extras).map((x) => [x.name, x.extras]));
  for (const nom of ["cou", "tete", "antenne", "bouton_rouge", ...["g", "d"].flatMap((s) => ["epaule", "bras", "coude", "avantbras", "main", "doigts", "cuisse", "tibia", "pied"].map((o) => `${o}_${s}`))]) assert.ok(os[nom], `os ${nom} manquant`);
  assert.deepEqual(animations.map((a) => a.name), ["marche", "salut"]);
  const tient = (nom, v) => assert.ok(v >= os[nom].min - 1e-9 && v <= os[nom].max + 1e-9, `${nom} : ${v} hors de ${os[nom].min} à ${os[nom].max}`);
  // Clavier adressable : une touche par maillage, dans l'ordre de catalogues/claviers.js.
  for (const [genre, n] of [["lettres", 27], ["fonction", 5]]) for (let i = 0; i < n; i += 1) assert.ok(nodes.some((x) => x.extras?.touche === genre && x.extras.rang === i && x.mesh != null && x.extras.centre?.length === 3), `touche ${genre} ${i} manquante`);
  // LMG-R01 : les mêmes touches, et les deux corps ont une antenne en verre et une lumière dedans.
  const lireGlb = (f) => { const b = readFileSync(join(gallery, "modeles", f)); return JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12))); };
  const reel = lireGlb("lemegeton-reel.glb"), rig = lireGlb("lemegeton-rig.glb");
  for (const [genre, n] of [["lettres", 27], ["fonction", 6]]) for (let i = 0; i < n; i += 1) assert.ok(reel.nodes.some((x) => x.extras?.touche === genre && x.extras.rang === i && x.extras.unite === .001 && x.children?.length === 1 && reel.nodes[x.children[0]].mesh != null), `LMG-R01 : touche ${genre} ${i} manquante`);
  for (const g of [rig, reel]) for (const m of ["antenne_verre", "antenne_coeur"]) { const k = g.materials.findIndex((x) => x.name === m); assert.ok(k >= 0 && g.meshes.some((x) => x.primitives.some((p) => p.material === k)), `${m} absente`); }
  for (const m of ANTENNES) for (const force of [0, 40, 100]) for (let t = 0; t < 12; t += .1) {
    const e = etatAntenne(m, t, { couleur: "#ff3dff", force, humeur: "anger", humeurs: HUMEURS });
    assert.ok(e.k >= 0 && e.k <= force / 100 + 1e-9 && /^(#[0-9a-f]{6}|hsl\([\d.]+ 100% 55%\))$/.test(e.c), `antenne ${m.id}`);
    if (m.type === "eteinte") assert.equal(e.k, 0);
  }
  // Bouton rouge : pendant l'appui, la pose passe les butées telle quelle, tête tournée vers la main.
  const appui = POSE.BOUTON.cles.find((c) => c.t === 1.05), tenu = POSE.permise({ ...appui.tete, bras: [{}, appui.gauche] });
  assert.ok(tenu.lacet >= 25 && tenu.bras[1].pitch === appui.gauche.pitch && tenu.bras[1].roll === appui.gauche.roll && tenu.bras[1].coude === appui.gauche.coude, "bouton rouge : pose rabotée par les butées");
  for (const e of [...EMOTES, { ...EMOTES.find((x) => x.id === "bouton"), ...POSE.BOUTON }]) for (let t = 0; t <= e.duree; t += .05) {
    const p = GESTE.pose(e, t), q = POSE.permise({ lacet: p.headYaw, tangage: p.headPitch, bras: p.armPoses });
    tient("cou", q.lacet); tient("tete", q.tangage);
    for (const b of q.bras) { tient("epaule_g", b.pitch); tient("coude_g", b.coude); assert.ok(b.roll >= -6 && b.roll <= 126); if (b.pitch >= 140) assert.ok(b.roll >= 40, "bras levé trop près de la tête"); }
  }
  // La marche, avec les vraies semelles du modèle : rien sous le sol, et un pied levé à mi-pas.
  const doc = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12))), bin = glb.subarray(28 + glb.readUInt32LE(12)), D = Math.PI / 180;
  const semelle = (nom) => nodes.find((x) => x.name === nom).children.map((c) => nodes[c]).filter((c) => c.mesh != null).flatMap((c) => doc.meshes[c.mesh].primitives.flatMap((p) => {
    const a = doc.accessors[p.attributes.POSITION], v = doc.bufferViews[a.bufferView], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    assert.ok(a.componentType === 5126 && !c.scale && !c.translation, "semelle : format de maillage inattendu");
    return Array.from({ length: a.count }, (_, k) => [0, 4, 8].map((d) => bin.readFloatLE(o + k * (v.byteStride ?? 12) + d)));
  })).filter((p) => p[1] < -28);
  const pieds = ["pied_d", "pied_g"].map(semelle);
  assert.ok(pieds.every((p) => p.length > 20), "semelles introuvables");
  const tx = ([x, y, z], t) => [x, y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
  const ty = ([x, y, z], t) => [x * Math.cos(t) + z * Math.sin(t), y, z * Math.cos(t) - x * Math.sin(t)];
  const tz = ([x, y, z], t) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t), z];
  for (const pli of [0, .5, 1]) for (const ampleur of pli === 1 ? [0, 10, 21] : [0, 10, 20, 27, 30]) for (let k = 0; k < 48; k++) {
    const phase = k * Math.PI / 24, pas = POSE.jambes({ phase, ampleur, pli }), t = POSE.allure(phase, ampleur, pli);
    for (const j of pas) { tient("cuisse_g", j.hanche); tient("tibia_g", j.genou); tient("pied_g", j.cheville); }
    const h = -Math.min(...POSE.semelles(pas, t));
    assert.ok(Math.abs(h) < 12, `le bassin saute de ${h} mm`);
    const bas = pieds.map((points, i) => Math.min(...points.map((p) => {
      let q = tx(p, -pas[i].cheville * D);
      q = tx([q[0], q[1] - 21, q[2]], pas[i].genou * D);
      q = tx([q[0], q[1] - 35, q[2]], -pas[i].hanche * D);
      return tx(ty(tz([q[0] + (i ? 40 : -40), q[1] + 90, q[2]], t.roulis * D), t.lacet * D), t.avant * D)[1] + h;
    })));
    const ou = `amplitude ${ampleur}, pli ${pli}, phase ${phase.toFixed(2)}`;
    assert.ok(Math.min(...bas) > -.3 && Math.min(...bas) < .8, `${ou} : semelle à ${Math.min(...bas).toFixed(1)} mm du sol`);
    if (pli === 0 && ampleur >= 20 && (k === 0 || k === 24)) assert.ok(bas[k ? 1 : 0] - bas[k ? 0 : 1] > 3, `${ou} : le pied qui avance traîne`);
  }
  // L'animation « marche » enregistrée dans le GLB (page Modèles 3D), entre les images clés aussi.
  const anim = animations.find((x) => x.name === "marche"), indice = Object.fromEntries(nodes.map((x, i) => [x.name, i]));
  const valeurs = (i, d) => { const a = doc.accessors[i], v = doc.bufferViews[a.bufferView]; return Array.from({ length: a.count }, (_, k) => Array.from({ length: d }, (_, q) => bin.readFloatLE((v.byteOffset ?? 0) + (a.byteOffset ?? 0) + 4 * (k * d + q)))); };
  const piste = (nom, path) => { const c = anim.channels.find((x) => x.target.node === indice[nom] && x.target.path === path); assert.ok(c, `marche : piste ${nom}/${path} absente`); return valeurs(anim.samplers[c.sampler].output, path === "rotation" ? 4 : 3); };
  const entre = (l, t) => { const i = Math.min(Math.floor(t), l.length - 2), m = l[i].map((x, q) => x + (l[i + 1][q] - x) * (t - i)); return m; };
  const tourne = (p, q) => { const n = Math.hypot(...q), [a, b, c, w] = q.map((x) => x / n), [x, y, z] = p, u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), s = 2 * (a * y - b * x); return [x + w * u + b * s - c * v, y + w * v + c * u - a * s, z + w * s + a * v - b * u]; };
  const P = Object.fromEntries(["d", "g"].flatMap((s) => ["cuisse", "tibia", "pied"].map((o) => [`${o}_${s}`, piste(`${o}_${s}`, "rotation")]))), tR = piste("torse", "rotation"), tT = piste("torse", "translation");
  for (let t = 0; t <= tT.length - 1; t += .25) {
    const h = entre(tT, t), r = entre(tR, t);
    const bas = pieds.map((points, i) => Math.min(...points.map((p) => {
      let q = p;
      for (const o of ["pied", "tibia", "cuisse"]) { const nom = `${o}_${i ? "g" : "d"}`, d = nodes[indice[nom]].translation; q = tourne(q, entre(P[nom], t)).map((x, k) => x + d[k]); }
      return tourne(q, r)[1] + h[1];
    })));
    assert.ok(Math.min(...bas) > -.5 && Math.min(...bas) < 1, `marche du GLB, image ${t} : semelle à ${Math.min(...bas).toFixed(1)} mm du sol`);
  }
});

// --- le Gwen Ha Star (gallery/vaisseau/) ---
const PLANV = await charger("vaisseau/plan.js"), BORD = await charger("vaisseau/regles.js"), CHRO = await charger("vaisseau/chroniques.js"), VIEV = await charger("vaisseau/vie.js");
const { trajet: cheminBord, elargir: elargirBord } = await charger("espace/trajet.js");
cas("vaisseau : tous les endroits et tous les postes s'atteignent, dans les deux sens", () => {
  const rects = [...PLANV.VIDES, ...PLANV.MEUBLES].map((r) => elargirBord(r, PLANV.ENCOMBRE)), points = { ...Object.fromEntries(PLANV.LIEUX.map((l) => [l.id, l])), ...PLANV.SOCLES, ...PLANV.POSTES, lancer: PLANV.LANCER, ...Object.fromEntries(PLANV.BACS.map((b) => [`bac ${b.id}`, { x: b.px, z: b.z }])), ...Object.fromEntries(CHRO.TRACES.map((t) => [`trace ${t.id}`, t])) };
  for (const [a, p] of Object.entries(points)) for (const [b, q] of Object.entries(points)) {
    if (a === b) continue;
    const f = cheminBord({ x: p.x, z: p.z }, { x: q.x, z: q.z }, rects, PLANV.BORNES).at(-1);
    assert.ok(f && Math.hypot(f.x - q.x, f.z - q.z) < 1, `${a} → ${b} : pas de chemin`);
  }
});
cas("vaisseau : chaque panne a son corps, chaque corps a sa panne", () => {
  for (const p of Object.keys(BORD.PANNES)) {
    assert.ok(BORD.corpsPour(p, "a02"), p);
    assert.ok(p === "programme" || PLANV.POSTES[p], `${p} : poste manquant`);
    const e = { ...BORD.etatNeuf(), panne: p }, non = BORD.CORPS.find((c) => !c.sait.includes(p));
    assert.equal(BORD.reparer(e, non.id), false); assert.equal(e.panne, p);
    assert.equal(BORD.reparer(e, BORD.corpsPour(p, "a02")), true); assert.equal(e.panne, null); assert.equal(e.reparations, 1);
  }
  for (const c of BORD.CORPS) assert.ok(c.sait.every((p) => BORD.PANNES[p]) && c.sait.length, c.id);
  assert.equal(BORD.corpsPour("disjoncteur", "a01"), "a01", "il garde son corps s'il sait faire");
});
cas("vaisseau : l'énergie reste dans ses bornes, et laissé seul le bord ne meurt jamais", () => {
  let h = 7; const hasard = () => (h = (h * 16807) % 2147483647) / 2147483647;
  for (const regime of ["veille", "normal", "pousse"]) {
    const e = BORD.etatNeuf(); e.regime = regime; for (const r of BORD.RESEAUX) e.reseau[r.id] = true;
    const vus = new Set();
    for (let t = 0; t < 7200; t += .5) {
      for (const f of BORD.passer(e, .5, hasard)) vus.add(f.id);
      assert.ok(e.cellules >= 0 && e.cellules <= 10 && e.stabilite >= 24 && e.stabilite <= 100);
      if (e.panne && t % 300 === 0) BORD.reparer(e, BORD.corpsPour(e.panne, "a02"));
    }
    assert.ok(vus.has("panne")); if (regime !== "pousse") assert.ok(vus.has("coupure"), regime);
    assert.ok(e.reseau.couloir, "le couloir reste allumé");
  }
  const e = BORD.etatNeuf(), suite = []; let avant = null;
  for (let t = 0; t < 4000; t += 1) { BORD.passer(e, 1, hasard); if (e.panne) { assert.notEqual(e.panne, avant); avant = e.panne; suite.push(avant); BORD.reparer(e, BORD.corpsPour(e.panne, "a02")); } }
  assert.equal(new Set(suite).size, 5, "les cinq pannes arrivent");
});
cas("vaisseau : l'envoi suit les câbles, de n'importe quel corps à n'importe quel autre", () => {
  const la = [null, ...Object.values(PLANV.SOCLES), ...Object.values(PLANV.POSTES)];
  for (const a of la) for (const b of la) {
    const l = BORD.cables(a, b); if (a === b) continue;
    assert.ok(l.length >= 3 && l.flat().every(Number.isFinite));
    for (let i = 1; i < l.length; i += 1) assert.equal(l[i].filter((v, k) => Math.abs(v - l[i - 1][k]) > 1e-6).length, 1, "un câble suit un seul axe à la fois");
  }
  const e = BORD.etatNeuf(); assert.equal(BORD.refus(e, "a02", "d01"), null); e.reseau.baie = false; assert.match(BORD.refus(e, "a02", "d01"), /rallumez/);
});
cas("vaisseau : traces et escales, sans doublon, gardées, et l'inconnu ignoré", () => {
  for (const l of [CHRO.TRACES, CHRO.ESCALES]) assert.equal(new Set(l.map((x) => x.id)).size, l.length);
  for (const t of CHRO.TRACES) assert.ok(t.qui && t.titre && t.texte && t.indice && (t.id === "semences" ? !t.carte : /^BZH02_/.test(t.carte)) && PLANV.pieceDe(t.x, t.z) === t.piece, t.id);
  for (const e of CHRO.ESCALES) assert.ok(e.texte && e.carte[0] > 20 && e.carte[0] < 300 && e.carte[1] < 172 && (e.id === "large" || /^BZH02_/.test(e.source)), e.id);
  const s = memoire(), n = BORD.lire(s); assert.deepEqual([n.escale, n.traces.size, [...n.escales]], ["large", 0, ["large"]]);
  n.traces.add("the"); n.escale = "echo"; n.escales.add("echo"); BORD.ecrire(n, s);
  const l = BORD.lire(s); assert.deepEqual([l.escale, [...l.traces], [...l.escales]], ["echo", ["the"], ["large", "echo"]]);
  const p = BORD.lire(memoire({ [BORD.CLE_VAISSEAU]: JSON.stringify({ v: 1, escale: "?", traces: ["the", "zz", 3], escales: "x" }) }));
  assert.deepEqual([p.escale, [...p.traces], [...p.escales]], ["large", ["the"], ["large"]]);
});
cas("vaisseau : le jardin pousse à la lumière et à l'eau, attend sinon, et nourrit les bonbonnes", () => {
  const j = BORD.jardinNeuf(), e = BORD.etatNeuf(); assert.equal(j.bacs.length, PLANV.BACS.length);
  j.bacs.forEach((b) => { b.pousse = 0; b.eau = 0; });
  assert.deepEqual(BORD.pousser(j, 60, true), []); assert.equal(j.bacs[0].pousse, 0, "sans eau, il attend");
  assert.equal(BORD.soignerBac(j, e, 0), "arroser"); BORD.pousser(j, 60, false); assert.equal(j.bacs[0].pousse, 0, "dans le noir, il attend");
  let t = 0, eaux = 1; while (j.bacs[0].pousse < 1 && t < 2000) { BORD.pousser(j, .5, true); t += .5; if (BORD.besoin(j.bacs[0]) === "arroser") { BORD.soignerBac(j, e, 0); eaux += 1; } }
  assert.ok(Math.abs(t - BORD.MURIR) < 5 && eaux <= 3, `${t} s, ${eaux} arrosages`);
  e.cellules = 3; assert.equal(BORD.soignerBac(j, e, 0), "recolter"); assert.equal(e.cellules, 3 + BORD.RECOLTE); assert.equal(j.recoltes, 1); assert.equal(j.bacs[0].pousse, 0);
  for (const q of ["arroser", "recolter", "balle"]) for (const c of BORD.CORPS) assert.ok(BORD.jardinierPour(q, c.id) && BORD.SOINS[q].duree > 0);
  const s = memoire(), n = BORD.lire(s); n.jardin.bacs[2].pousse = .42; n.jardin.recoltes = 3; BORD.ecrire(n, s);
  assert.equal(BORD.lire(s).jardin.bacs[2].pousse, .42); assert.equal(BORD.lire(s).jardin.recoltes, 3);
  const p = BORD.lire(memoire({ [BORD.CLE_VAISSEAU]: JSON.stringify({ v: 1, jardin: { bacs: [{ pousse: 9, eau: "x" }], recoltes: -2 } }) })); assert.equal(p.jardin.bacs[0].pousse, 1); assert.equal(p.jardin.bacs.length, 4); assert.equal(p.jardin.recoltes, 0);
});
cas("vaisseau : la barre se tient, un anneau raté ne coûte rien, et l'on peut tous les traverser", () => {
  const joue = (ordre) => { const b = BORD.barreNeuve(); for (let t = 0; t < 60; t += 1 / 30) BORD.barrer(b, 1 / 30, ordre(b)); return b; };
  const suit = (b) => { const [x, y] = BORD.anneau(Math.floor(b.t / BORD.ANNEAUX.ecart)); return [(x - b.x) * 5, (y - b.y) * 5]; };
  const bon = joue(suit), rien = joue(() => [0, 0]);
  assert.ok(bon.vus >= 39 && bon.passes === bon.vus && bon.elan === 1, `${bon.passes}/${bon.vus}`); assert.ok(rien.passes < rien.vus / 2 && rien.elan >= 0);
  const fou = joue(() => [9, -9]); assert.ok(Math.abs(fou.x) <= 1.1 && Math.abs(fou.y) <= .9);
  const arret = BORD.barreNeuve(); assert.equal(BORD.barrer(arret, 5, [0, 0], 0), null); assert.equal(arret.t, 0, "moteurs coupés, les anneaux attendent");
  for (const c of BORD.CORPS) assert.ok(BORD.corpsDe(BORD.pilotePour(c.id))); assert.equal(BORD.pilotePour("d01"), "a02"); assert.equal(BORD.pilotePour("navire"), "navire");
  for (const p of PLANV.PIECES.filter((q) => q.prete)) assert.ok(BORD.RESEAUX.some((r) => r.id === BORD.reseauDe(p.id)), p.id);
  for (const l of PLANV.LIEUX) assert.equal(PLANV.pieceDe(l.x, l.z), l.piece, l.id);
  const s = memoire(), n = BORD.lire(s); assert.equal(n.anneaux, 0); n.anneaux = 12; BORD.ecrire(n, s); assert.equal(BORD.lire(s).anneaux, 12);
  const la = [null, ...PLANV.LIEUX]; for (const a of la) for (const b of la) { const l = BORD.cables(a, b); for (let i = 1; i < l.length; i += 1) assert.equal(l[i].filter((v, k) => Math.abs(v - l[i - 1][k]) > 1e-6).length, 1); }
});
cas("vaisseau : une caisse par escale, un casier par caisse, et les souvenirs restent", () => {
  assert.equal(BORD.CAISSES.length, PLANV.CASIERS.length); assert.ok(!BORD.CAISSES.includes("large"));
  for (const e of CHRO.ESCALES.filter((x) => x.id !== "large")) assert.ok(e.souvenir.nom && e.souvenir.texte, e.id);
  assert.deepEqual(BORD.enAttente(new Set(["large"]), new Set()), []); assert.deepEqual(BORD.enAttente(new Set(["large", "echo", "cryo"]), new Set(["cryo"])), ["echo"]);
  const rects = [...PLANV.VIDES, ...PLANV.MEUBLES].map((r) => elargirBord(r, PLANV.ENCOMBRE)), quai = { x: PLANV.QUAI.x, z: PLANV.QUAI.pz };
  for (const q of [...PLANV.CASIERS.map((c) => ({ x: c.x, z: c.pz })), { x: PLANV.LEVIER.px, z: PLANV.LEVIER.z }, PLANV.SOCLES.a02]) for (const [a, b] of [[quai, q], [q, quai]]) { const f = cheminBord(a, b, rects, PLANV.BORNES).at(-1); assert.ok(f && Math.hypot(f.x - b.x, f.z - b.z) < 1, `quai et ${q.x}, ${q.z}`); }
  const s = memoire(), n = BORD.lire(s); assert.equal(n.souvenirs.size, 0); n.souvenirs.add("echo"); BORD.ecrire(n, s); assert.deepEqual([...BORD.lire(s).souvenirs], ["echo"]);
  assert.deepEqual([...BORD.lire(memoire({ [BORD.CLE_VAISSEAU]: JSON.stringify({ v: 1, souvenirs: ["cryo", "large", "zz", 4] }) })).souvenirs], ["cryo"]);
});
cas("vaisseau : laissé seul il vit, le visiteur passe avant, et il ne décide pas à sa place", () => {
  let h = 11; const hasard = () => (h = (h * 16807) % 2147483647) / 2147483647, faits = new Map(), CONNUS = ["arroser", "recolter", "balle", "souvenir", "trace", "lieu", "corps", "danse", "tada", "rentrer", "panne"];
  const vie = VIEV.creerVieBord({ hasard }), m = { pret: true, panne: null, actif: "a02", charge: 80, jardin: true, baie: true, bacs: BORD.jardinNeuf().bacs, titan: true, souvenirs: new Set(["echo", "cryo"]), traces: new Set(["the"]) };
  let avant = "";
  for (let t = 0; t < 7200; t += .1) {
    if (t > 3600) m.actif = ["d01", "r01", "navire"][Math.floor(t / 400) % 3];
    m.charge = t % 900 < 60 ? 10 : 95; m.panne = t % 1000 > 900 ? "fuite" : null;
    const e = vie.vivre(.1, m); if (!e) continue;
    assert.ok(CONNUS.includes(e.faire) && e.pensee, e.faire); faits.set(e.faire, (faits.get(e.faire) ?? 0) + 1);
    if (m.actif !== "a02" && m.actif !== "a01") assert.ok(!["recolter", "balle", "danse", "tada"].includes(e.faire), `${m.actif} : ${e.faire}`);
    const c = `${e.faire}:${e.id}`; if (!["panne", "rentrer"].includes(e.faire)) { if (e.faire === "lieu") assert.notEqual(c, avant); avant = c; }
    if (e.faire === "souvenir") assert.ok(m.souvenirs.has(e.id)); if (e.faire === "trace") assert.ok(m.traces.has(e.id));
  }
  for (const f of CONNUS.filter((x) => x !== "recolter")) assert.ok(faits.get(f), `${f} n'arrive jamais`);
  vie.visiteur(); for (let t = 0; t < VIEV.RYTHME.attente - 1; t += .1) assert.equal(vie.vivre(.1, { ...m, panne: null }), null, "il laisse la main au visiteur");
  vie.libre = false; for (let t = 0; t < 200; t += 1) assert.equal(vie.vivre(1, m), null);
  const s = memoire(), n = BORD.lire(s); assert.equal(n.vie, null); n.vie = false; BORD.ecrire(n, s); assert.equal(BORD.lire(s).vie, false);
});
cas("vaisseau : mémoire gardée, abîmée, hors du sol ou plus récente", () => {
  const s = memoire(), n = BORD.lire(s); n.actif = "d01"; n.corps.r01.x = 300; n.corps.r01.z = 0; n.energie.reparations = 4; BORD.ecrire(n, s);
  const l = BORD.lire(s); assert.equal(l.actif, "d01"); assert.equal(l.corps.r01.x, 300); assert.equal(l.energie.reparations, 4);
  assert.equal(BORD.lire(memoire({ [BORD.CLE_VAISSEAU]: "{oups" })).actif, "a02");
  const p = BORD.lire(memoire({ [BORD.CLE_VAISSEAU]: JSON.stringify({ v: 1, actif: "x", corps: { a02: { x: 0, z: -500 } }, energie: { regime: "?", panne: "toString", cellules: 99 } }) }));
  assert.deepEqual([p.actif, p.corps.a02.x, p.energie.regime, p.energie.panne, p.energie.cellules], ["a02", PLANV.SOCLES.a02.x, "normal", null, 10]);
  assert.equal(BORD.lire(memoire({ [BORD.CLE_VAISSEAU]: JSON.stringify({ v: 9 }) })).ecriture, false);
});

console.log(`État de l'atelier : ${n} cas OK`);
