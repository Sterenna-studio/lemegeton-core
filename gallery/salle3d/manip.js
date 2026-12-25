// Ce que LMG-A02 fait de ses mains dans la salle 3D : porter un objet et le reposer, allumer le
// lampadaire, ramasser et lancer le ballon, et changer de tête pour de vrai à la garde-robe.
//
// Chaque action est une tâche : il s'approche (le trajet de monde.js), attend d'être debout, puis la
// tâche donne, image par image, où vont ses paumes. pose.js (atteindre) calcule ses bras.
// Repères : « salle » (unités de la pièce) et « corps » (mm du robot, autour de ses pieds).
// Les nouvelles places sont gardées par memoire.js ; la pièce v2 n'est pas touchée.
import * as THREE from "three";
import { BALLON, PRISES } from "../catalogues/prises.js?v=95849f7a87";
import { BORNES, CORPS, LIEUX, MEUBLES, MEUBLES_PONT, PONT, PORTE, R, SOCLE } from "./plan.js?v=d78dce2e09";
import { PANIER, passerPanier, vitesseTir } from "./panier.js?v=7289b5994f";
import { elargir, trajet, longueur } from "../espace/trajet.js?v=6b85610f58";

const RAD = Math.PI / 180, PAUME = 10.6; // du milieu de la main à la surface de la paume (mm)
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const doux = (k) => { const x = borne(k, 0, 1); return x * x * (3 - 2 * x); };
const entre = (t, a, b) => doux((t - a) / (b - a));
const angle = (d) => ((d + 180) % 360 + 360) % 360 - 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/**
 * c : { L, scene, corps, echelle, actif(), salle(), rects(), refaire(), annoncer, aller(x, z, lieu),
 *       ecrans, ecran(), mettreEcran(e), change() } — change : les boutons sont à refaire.
 */
export function manipulations(c) {
  const { L, echelle: E } = c;
  let tenu = null; // { o, prise, rel } l'objet porté
  let tache = null, depuis = null, sansTete = 0;
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), HAUT = V(0, 1, 0);

  // --- le ballon ---
  const balle = { p: V(BALLON.x, BALLON.rayon, BALLON.z), v: V(), tenue: false, roule: new THREE.Quaternion() };
  {
    const g = new THREE.Group(), r = BALLON.rayon, c3 = (x) => new THREE.MeshStandardMaterial({ color: x, roughness: .45 });
    const teintes = ["#ff3dff", "#ffd400", "#00e5ff", "#f4efe1", "#ff8a00", "#69d400"].map(c3);
    for (let i = 0; i < 6; i += 1) g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 8, 22, i * Math.PI / 3, Math.PI / 3), teintes[i]));
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r * 1.01, 20, 6, 0, 2 * Math.PI, 0, .3), c3("#f4efe1")); if (s < 0) b.rotation.x = Math.PI; g.add(b); }
    g.traverse((n) => { n.castShadow = n.receiveShadow = true; });
    balle.g = g; c.scene.add(g);
  }

  const versCorps = (v) => c.actif().groupe.worldToLocal(v.clone());
  const versSalle = (v) => c.actif().groupe.localToWorld(v.clone());
  const paumes = () => [0, 1].map((i) => versCorps(c.actif().paume(i)));
  const mel = (a, b, k) => a.clone().lerp(b, k);
  const demi = ([x0, x1, z0, z1]) => Math.max(x1 - x0, z1 - z0) / 2;

  // --- où se mettre, où poser ---
  const dansUn = (x, z, liste) => liste.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
  /** Le côté d'un carré au sol d'où il l'atteint par le plus court chemin : { x, z, cap }. */
  function abord(x, z, h) {
    const d = h + CORPS + 3;
    // Bien en face d'abord ; si les quatre côtés sont pris, un peu de travers.
    const depuis = (decale) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([ax, az]) => {
      const dx = ax * d + az * decale, dz = az * d + ax * decale, p = { x: x + dx, z: z + dz, cap: Math.atan2(-dx, -dz) / RAD };
      if (p.x < BORNES[0] || p.x > BORNES[1] || dansUn(p.x, p.z, c.rects())) return null;
      const route = trajet({ x: L.x, z: L.z }, p, c.rects(), BORNES), fin = route.at(-1);
      if (!fin || Math.hypot(fin.x - p.x, fin.z - p.z) > 1) return null;
      return { ...p, l: longueur(L, route) };
    }).filter(Boolean).sort((a, b) => a.l - b.l)[0];
    return depuis(0) ?? depuis(24) ?? depuis(-24) ?? depuis(42) ?? depuis(-42) ?? null;
  }
  /** Peut-on poser là un carré de demi-côté h ? Ni meuble, ni mur, ni porte, ni place où il doit aller. */
  function libre(x, z, h) {
    const piece = Math.abs(x) <= R - h - 3 && Math.abs(z) <= R - h - 3, pont = x >= PONT.x0 + h && x <= PONT.x1 - h && z >= PONT.z0 + h && z <= PONT.z1 - h;
    if (!piece && !pont) return false;
    const touche = (r, m = 2) => x + h > r[0] - m && x - h < r[1] + m && z + h > r[2] - m && z - h < r[3] + m;
    if ([...MEUBLES, ...MEUBLES_PONT, ...c.salle().solides].some((r) => touche(r))) return false;
    if (touche([SOCLE.x - 72, SOCLE.x + 72, SOCLE.z - 72, SOCLE.z + 72], 0) || touche([R - 110, PONT.x0 + 90, PORTE.z0, PORTE.z1], 0)) return false;
    return !LIEUX.some((l) => touche([l.x - CORPS, l.x + CORPS, l.z - CORPS, l.z + CORPS], 0));
  }
  /** La place libre la plus proche de (x, z), à portée de marche. */
  function place(x, z, h) {
    // Il ne doit pas s'enfermer : son socle reste à portée, sauf si le passage était déjà bouché.
    const sort = (de, murs) => { const f = trajet(de, SOCLE, murs, BORNES).at(-1) ?? de; return Math.hypot(f.x - SOCLE.x, f.z - SOCLE.z) < 60; };
    const passait = sort({ x: L.x, z: L.z }, c.rects()); let essais = 0;
    for (let r = 0; r <= 260; r += 20) {
      const n = r ? Math.ceil(r / 8) : 1;
      for (let i = 0; i < n; i += 1) {
        const a = i / n * 2 * Math.PI, px = x + r * Math.cos(a), pz = z + r * Math.sin(a);
        if (!libre(px, pz, h)) continue;
        const ou = abord(px, pz, h);
        if (!ou || (passait && !sort(ou, [...c.rects(), elargir([px - h, px + h, pz - h, pz + h], CORPS)]) && (essais += 1) < 40)) continue;
        return { x: px, z: pz, ou };
      }
    }
    return null;
  }

  /** Met un objet à une place choisie ; o.place : ce que la salle retient (memoire.js). */
  function installer(o, l, h) {
    o.groupe.position.set(l.x, 0, l.z); o.groupe.rotation.set(0, l.r, 0);
    o.groupe.userData.r0 = undefined; o.groupe.userData.y0 = undefined;
    o.solide = [l.x - h, l.x + h, l.z - h, l.z + h]; o.place = { x: l.x, z: l.z, r: l.r };
  }
  /** Remet les objets d'une pièce toute neuve là où on les avait laissés ; liste : { origine, place, coupes }. */
  function replacer(liste) {
    const s = c.salle(), bouges = [];
    for (const o of s.objets) {
      const g = liste.find((x) => x.origine === o.origine);
      if (!g) continue;
      o.lampes.forEach((l, i) => { l.coupe = g.coupes[i] === true; });
      if (g.place) { bouges.push([o, g.place]); s.solides.splice(s.solides.indexOf(o.solide), 1); }
    }
    // Une place devenue impossible (la pièce v2 a changé) : l'objet reste où la v2 le met.
    for (const [o, l] of bouges) { const h = demi(o.solide); if (libre(l.x, l.z, h)) installer(o, l, h); s.solides.push(o.solide); }
  }

  // --- commandes ---
  const occupe = () => Boolean(tache?.verrou);
  function commencer(t, ou, texte) {
    c.aller(ou.x, ou.z, { id: "manip", label: t.label, x: ou.x, z: ou.z, cap: ou.cap, texte });
    tache = { t: 0, ...t };
    c.annoncer(t.debut);
  }
  function prendre(o) {
    if (occupe()) return false;
    const prise = PRISES[o.id];
    if (!prise) { c.annoncer(`${o.label} : trop lourd pour lui.`); return false; }
    if (tenu || balle.tenue) { c.annoncer("Il a déjà les mains prises : qu’il pose d’abord ce qu’il tient."); return false; }
    const s = o.solide, ou = abord((s[0] + s[1]) / 2, (s[2] + s[3]) / 2, demi(s));
    if (!ou) { c.annoncer(`${o.label} : il ne trouve pas de place pour s’en approcher.`); return false; }
    commencer({ type: "prendre", o, prise, label: o.label, debut: `Lemegéton va prendre : ${o.label.toLowerCase()}.` }, ou, `Il se baisse et soulève : ${o.label.toLowerCase()}.`);
    return true;
  }
  function poserEn(x, z) {
    if (!tenu || occupe()) return false;
    const h = demi(tenu.o.solide), l = place(x, z, h);
    if (!l) { c.annoncer("Pas de place libre par là : essayez un autre endroit."); return false; }
    commencer({ type: "poser", o: tenu.o, prise: tenu.prise, x: l.x, z: l.z, h, label: tenu.o.label, debut: "Il va le poser là." }, l.ou, `Il pose : ${tenu.o.label.toLowerCase()}.`);
    return true;
  }
  const poserIci = () => { const a = L.cap * RAD, d = 90; return poserEn(L.x + d * Math.sin(a), L.z + d * Math.cos(a)); };
  function lampe(o) {
    if (occupe()) return;
    if (tenu || balle.tenue) { c.annoncer("Il a les mains prises."); return; }
    const s = o.solide, ou = abord((s[0] + s[1]) / 2, (s[2] + s[3]) / 2, demi(s));
    if (!ou) { c.annoncer("Il ne trouve pas de place pour s’approcher de la lampe."); return; }
    commencer({ type: "lampe", o, label: o.label, debut: "Lemegéton va vers la lampe." }, ou, "Il cherche le bouton…");
  }
  function ramasser() {
    if (occupe()) return;
    if (tenu || balle.tenue) { c.annoncer(balle.tenue ? "Il a déjà le ballon." : "Il a les mains prises."); return; }
    // Il se place à portée, du côté où il est, ou d'un autre si c'est encombré.
    const a0 = Math.atan2(L.x - balle.p.x, L.z - balle.p.z);
    for (let i = 0; i < 12; i += 1) {
      const a = a0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 6, x = balle.p.x + 66 * Math.sin(a), z = balle.p.z + 66 * Math.cos(a);
      if (x < BORNES[0] || x > BORNES[1] || dansUn(x, z, c.rects())) continue;
      const fin = trajet({ x: L.x, z: L.z }, { x, z }, c.rects(), BORNES).at(-1);
      if (!fin || Math.hypot(fin.x - x, fin.z - z) > 1) continue;
      balle.v.set(0, 0, 0);
      // Le ballon un peu à sa droite : c'est cette main qui le prend.
      commencer({ type: "ramasser", ou: balle.p.clone(), label: "Le ballon", debut: "Lemegéton va chercher le ballon." }, { x, z, cap: a / RAD + 180 + 22 }, "Hop, le ballon !");
      return;
    }
    c.annoncer("Le ballon est coincé : il ne peut pas l’attraper.");
  }
  function lancer(x, z) {
    if (!balle.tenue || occupe()) return false;
    L.route = []; L.lieu = L.arrive = null; L.emote = null;
    tache = { type: "lancer", t: 0, verrou: true, x, z, cap: Math.atan2(x - L.x, z - L.z) / RAD };
    c.annoncer("Il vise… et il lance !");
    return true;
  }
  /** Tirer au panier ; ecart : trop court (-) ou trop long (+), voir panier.js. */
  function tirer(ecart) {
    if (!lancer(PANIER.x, PANIER.z)) return false;
    tache.panier = { ecart };
    return true;
  }
  /** Changer de tête : il va à la garde-robe, ôte la sienne, la range et met l'autre. */
  function changerTete(e) {
    if (occupe()) { c.annoncer("Une chose à la fois : il a la tête ailleurs."); return; }
    if (e.id === c.ecran().id) { c.annoncer(`Il porte déjà la tête « ${e.label} ».`); return; }
    if (tenu || balle.tenue) { c.annoncer("Il lui faut ses deux mains : qu’il pose d’abord ce qu’il tient."); return; }
    commencer({ type: "tete", e, label: "La garde-robe", debut: `Lemegéton va chercher la tête « ${e.label} ».` }, { x: -238, z: 120, cap: -90 }, "Il ôte sa tête… ne vous inquiétez pas.");
  }

  const finir = (texte) => { tache = null; depuis = null; L.arrive = null; if (texte) c.annoncer(texte); c.change(); };

  // --- où est l'objet porté, en mm autour de ses pieds ---
  const tenueDe = (o, prise) => {
    const y = Math.max(24, 92 - prise.y) / E, bob = c.actif().os.torse.position.y;
    return V(0, y + bob, (54 * E + demi(o.solide) * .86 + 8) / E);
  };
  const mainsSur = (base, prise, ouvre = 0) => [-1, 1].map((k) => V(k * (prise.cote / E + PAUME + ouvre), base.y + prise.y / E, base.z));

  /** Les gestes qui demandent aux deux mains de se rencontrer : applaudir. */
  function geste(g, t, p) {
    if (g.id !== "bravo") return;
    const [a, b] = g.frappe;
    if (t < .1 || t > b + .1) return;
    depuis ??= paumes();
    const k = entre(t, .1, a), l = PAUME + 1 + 24 * Math.abs(Math.cos((t - a) * Math.PI * 2.6));
    p.prises = [-1, 1].map((s) => V(s * (l + 30 * (1 - k)), 158, 104));
  }

  /** Une image de la tâche en cours ; p : la pose que monde.js prépare. pret : il est debout, tourné. */
  function image(dt, p, pret) {
    sansTete = 0;
    if (!tache) {
      if (tenu) { const b = tenueDe(tenu.o, tenu.prise); p.prises = mainsSur(b, tenu.prise); p.mains = [tenu.prise.main, tenu.prise.main]; p.tangage = Math.max(p.tangage, 2); }
      else if (balle.tenue) { p.bras = [{ pitch: 34, roll: 14, coude: 74 }, p.bras[1]]; p.mains = [{ nom: "balle", tourne: -84 }, null]; }
      return;
    }
    // Il a changé d'avis en route (flèches, autre endroit) : la tâche est oubliée.
    if (tache.type !== "lancer" && !L.arrive && L.lieu?.id !== "manip") { tache = null; depuis = null; return image(dt, p, pret); }
    if (tache.type !== "lancer" && L.arrive?.id !== "manip") { const t = tache; tache = null; image(dt, p, pret); tache = t; return; }
    if (tache.type === "lancer") { const a = angle(tache.cap - L.cap); L.cap += borne(a, -420 * dt, 420 * dt); pret = Math.abs(a) < 4; }
    if (!pret && !depuis) { const t = tache; tache = null; image(dt, p, pret); tache = t; return; }
    if (!depuis) { depuis = paumes(); tache.verrou = true; c.change(); }
    tache.t += dt;
    ETAPES[tache.type](tache, tache.t, p);
  }

  const ETAPES = {
    prendre(T, t, p) {
      const { o, prise } = T;
      if (!T.sol) { T.sol = versCorps(V(o.groupe.position.x, 0, o.groupe.position.z)); T.rel = o.groupe.rotation.y - L.cap * RAD; }
      const haut = tenueDe(o, prise), k = entre(t, 1, 1.9), base = mel(T.sol, haut, k);
      base.y = T.sol.y + (haut.y - T.sol.y) * entre(t, 1, 1.75);
      p.pli = 1 - entre(t, 1.05, 1.8); p.tangage = -10 * (1 - k); p.visage = t > 1 && t < 1.5 ? "surprise" : null;
      const but = mainsSur(base, prise, 16 * (1 - entre(t, .65, .95)));
      p.prises = but; // robot3d.js place l'épaule, puis tend le bras
      p.mains = t < .6 ? ["ouverte", "ouverte"] : [prise.main, prise.main];
      if (t > 1 && !tenu) { // il le tient : la place au sol est libre
        const s = c.salle(); s.solides.splice(s.solides.indexOf(o.solide), 1); c.refaire();
        tenu = { o, prise, rel: T.rel };
      }
      if (tenu) tenu.base = base;
      if (t >= 1.95) { tenu.base = null; finir(`${o.label} : il le tient. Cliquez où le poser.`); }
    },
    poser(T, t, p) {
      const { o, prise, x, z } = T, haut = tenueDe(o, prise);
      T.sol ??= versCorps(V(x, 0, z));
      const k = entre(t, .05, .95), base = mel(haut, T.sol, k);
      p.pli = entre(t, .05, .9) * (1 - entre(t, 1.25, 1.7)); p.tangage = -10 * k * (1 - entre(t, 1.3, 1.7));
      if (tenu) {
        T.final ??= Math.round((L.cap * RAD + tenu.rel) / (Math.PI / 2)) * Math.PI / 2 - L.cap * RAD;
        tenu.base = base; tenu.tourne = tenu.rel + (T.final - tenu.rel) * k;
      }
      const lache = entre(t, 1, 1.25);
      if (t < 1.3) p.prises = mainsSur(base, prise, 20 * lache);
      p.mains = t < 1 ? [prise.main, prise.main] : ["ouverte", "ouverte"];
      if (t >= 1 && tenu) {
        installer(o, { x, z, r: L.cap * RAD + T.final }, T.h);
        c.salle().solides.push(o.solide); c.refaire(); tenu = null;
      }
      if (t >= 1.75) { finir(`${o.label} : posé.`); c.fait?.("poser"); }
    },
    lampe(T, t, p) {
      // Le bouton est sur le pied, à hauteur de sa main ; il le tourne entre le pouce et l'index.
      const g = T.o.groupe.position, but = versCorps(V(g.x, 118, g.z)); but.x -= PAUME + 4; but.z -= 22;
      p.prises = t < 1.5 ? [but, null] : null;
      p.mains = [t < .55 ? "ouverte" : { nom: "pince", tourne: t > .8 && t < 1.2 ? 30 * Math.sin((t - .8) / .4 * Math.PI) : 0 }, null];
      p.tangage = -3; p.lacet = -8;
      if (t > 1 && !T.fait) { T.fait = true; for (const l of T.o.lampes) l.coupe = !l.coupe; }
      if (t > 1.9) finir(T.o.lampes[0]?.coupe ? "Clic : la lampe est éteinte." : "Clic : la lampe est allumée.");
    },
    ramasser(T, t, p) {
      const but = versCorps(T.ou); but.x -= (BALLON.rayon / E + PAUME) * .8; but.y += (BALLON.rayon / E + PAUME) * .55;
      p.pli = entre(t, 0, .7) * (1 - entre(t, 1.05, 1.6)); p.tangage = -12 * p.pli; p.lacet = -14 * p.pli;
      if (t < 1.05) p.prises = [but, null]; else p.bras = [{ pitch: 34, roll: 14, coude: 74 }, {}];
      p.mains = [t < .7 ? "ouverte" : { nom: "balle", tourne: -84 * entre(t, 1.05, 1.6) }, null];
      if (t > 1 && !balle.tenue) { balle.tenue = true; balle.saisie = { de: balle.p.clone(), k: 0 }; }
      if (t > 1.7) finir("Il tient le ballon. Cliquez où le lancer.");
    },
    lancer(T, t, p) {
      const arme = entre(t, 0, .45), part = entre(t, .45, .72);
      p.bras = [{ pitch: 34 - 74 * arme + 168 * part, roll: 16, coude: 74 * (1 - part * .9), stretch: .25 * part }, { pitch: 30 * arme * (1 - part), roll: 16 }];
      p.vif = 1; p.tangage = 6 * part;
      p.mains = [t < .62 ? { nom: "balle", tourne: -60 * (1 - part) } : "ouverte", null];
      if (t > .64 && balle.tenue) {
        // Une cloche qui retombe là où on a cliqué.
        balle.tenue = false; balle.saisie = null;
        balle.tir = Boolean(T.panier); c.fait?.("lancer");
        if (T.panier) balle.v.copy(vitesseTir(balle.p, T.panier.ecart)); else {
        const d = Math.hypot(T.x - balle.p.x, T.z - balle.p.z), duree = borne(.45 + d / 900, .5, 1.1);
        balle.v.set((T.x - balle.p.x) / duree, (BALLON.rayon - balle.p.y) / duree + 700 * duree, (T.z - balle.p.z) / duree);
        }
      }
      if (t > 1.2) finir(T.panier ? "" : "Bien visé ! Il peut aller le rechercher.");
    },
    tete(T, t, p) {
      const cases = c.salle().cases, meuble = (id) => cases.find((x) => x.id === id).tete.position;
      T.de ??= meuble(c.ecran().id).clone(); T.vers ??= meuble(T.e.id).clone();
      const range = t < 3.1, cel = range ? T.de : T.vers;
      // k : 0 sur son cou, 1 dans la case. Il l'ôte, la range, prend l'autre et la met.
      const leve = range ? entre(t, .8, 1.35) : 1 - entre(t, 5.1, 5.6), k = range ? entre(t, 1.35, 2.75) : 1 - entre(t, 3.85, 5.1);
      const cou = versSalle(V(0, 206, 0)), pris = t > .8 && t < 5.6;
      const haut = cou.clone().add(V(0, 62 * leve, 0)), bord = V(cel.x + 40, cel.y + 4, cel.z), f = 1 - .22;
      const a = borne(k / f, 0, 1), b = borne((k - f) / (1 - f), 0, 1);
      // D'abord une courbe par-dessus ses épaules, puis tout droit dans la case.
      const coude = V(-338, haut.y, (haut.z + cel.z) / 2), pos = mel(mel(haut, coude, a), mel(coude, bord, a), a).lerp(cel, b);
      const taille = E + (.41 - E) * a, tour = 180 * entre(a, .1, .85);
      T.tete = pris || (t >= 2.75 && t < 3.85) ? { pos, taille, tour, k } : null;
      if (t >= 2.95 && !T.fait) { T.fait = true; c.mettreEcran(T.e); } // l'ancienne reste dans sa case
      sansTete = t > .8 && t < 5.6 ? 1 : 0;
      // Ses mains tiennent la tête par les joues ; entre les deux cases, elles s'ouvrent.
      const centre = versCorps(pos), h = taille / E, tient = 100 * h + PAUME, ouvre = range ? 26 * entre(t, 2.75, 2.95) : 26 * (1 - entre(t, 3.55, 3.8)) + 24 * entre(t, 5.7, 5.95);
      const joues = [-1, 1].map((s) => V(centre.x + s * (tient + ouvre), centre.y + 52 * h, centre.z + 26 * (1 - a)));
      const debut = joues.map((j, i) => mel(depuis[i], V(j.x + (i ? 1 : -1) * 22 * (1 - entre(t, .5, .75)), j.y, j.z), entre(t, 0, .6)));
      if (t < 6) p.prises = t < .8 ? debut : t >= 2.95 && t < 3.6 ? (T.avant ??= paumes()).map((x, i) => mel(x, joues[i], entre(t, 2.95, 3.6))) : joues;
      p.eviteTete = t < .8 || t > 5.6; // entre les deux, elle est dans ses mains
      p.mains = t > .6 && t < 5.7 && !(t > 2.75 && t < 3.6) ? ["plate", "plate"] : ["ouverte", "ouverte"];
      p.pli = (cel.y < 60 ? .9 : 0) * entre(k, .3, .9); p.lacet = p.tangage = 0;
      // Il se tourne un peu vers la case.
      L.cap = -90 + (cel.z > 120 ? 14 : -14) * entre(k, .2, .9); if (L.arrive) L.arrive.cap = L.cap;
      p.visage = t < 1.4 ? "surprise" : t < 5.35 ? "sleepy" : t < 5.75 ? "blink" : "excitement";
      if (t > 6.7) { finir(`${T.e.label} : la tête lui va bien.`); c.fait?.("tete"); c.aller(-140, 130); }
    },
  };

  /** Après la pose et la place du corps : ce qu'il tient suit ses mains, sa tête suit son chemin. */
  function apres(dt) {
    const a = c.actif();
    // La tête qu'il porte n'est pas aussi dans le meuble.
    for (const x of c.salle().cases) x.tete.visible = x.id !== c.ecran().id;
    if (tenu) {
      const b = versSalle(tenu.base ?? tenueDe(tenu.o, tenu.prise));
      tenu.o.groupe.position.copy(b); tenu.o.groupe.rotation.set(0, L.cap * RAD + (tenu.tourne ?? tenu.rel), 0);
    }
    if (a.complet) {
      const os = a.os.tete, T = tache?.type === "tete" ? tache.tete : null;
      if (T) {
        q4.setFromAxisAngle(HAUT, (L.cap - T.tour) * RAD);
        // Arrivée dans la case : exactement dans le sens du meuble.
        q4.slerp(new THREE.Quaternion().setFromAxisAngle(HAUT, 90 * RAD), borne((T.k - .78) / .22, 0, 1));
        os.parent.updateWorldMatrix(true, false);
        m4.compose(T.pos, q4, V(T.taille, T.taille, T.taille)).premultiply(os.parent.matrixWorld.clone().invert());
        m4.decompose(os.position, os.quaternion, os.scale); os.userData.partie = true;
      } else if (os.userData.partie) { os.position.set(0, 0, 0); os.scale.setScalar(1); os.userData.partie = false; }
    }
    // En vol, le ballon avance par petits pas : le cercle du panier est fin.
    const n = !balle.tenue && balle.v.lengthSq() > 9e4 ? 4 : 1;
    for (let i = 0; i < n; i += 1) ballon(dt / n, a);
  }
  /** Hauteur d'un meuble au sol : mesurée pour les objets de l'inventaire, le plafond pour les autres. */
  function hauteurDe(q) {
    if (q === MEUBLES[3]) return 318; // la garde-robe
    const o = c.salle().objets.find((x) => x.solide === q);
    return o ? (o.hauteur ??= new THREE.Box3().setFromObject(o.groupe).max.y - o.groupe.position.y) : 260;
  }
  function ballon(dt, a) {
    const { p, v } = balle, r = BALLON.rayon;
    if (balle.tenue) {
      const but = a.os.poignet_d.localToWorld(V(PAUME + r / E - 1, -17, 0));
      const s = balle.saisie; if (s) s.k = Math.min(1, s.k + dt * 7);
      p.copy(s ? mel(s.de, but, s.k) : but);
    } else {
      const h = Math.min(dt, .033);
      if (L.flotte > 1.6 && L.flotte < 12) { v.y += (90 + 20 * Math.sin(L.flotte) - p.y) * h * 1.5; v.multiplyScalar(1 - h * .8); } else { v.y -= 1400 * h; p.y += 700 * h * h; }
      // Il shoote dedans en passant.
      const dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz);
      if (d < 40 + r && p.y < 120 && L.y < 60 && !tache) {
        const force = Math.max(60, L.vitesse * 1.7); v.x = dx / (d || 1) * force; v.z = dz / (d || 1) * force;
        if (L.vitesse > 60 && p.y < r + 2) v.y = L.vitesse * .9;
        p.x = L.x + dx / (d || 1) * (40 + r); p.z = L.z + dz / (d || 1) * (40 + r);
      }
      const avant = p.clone();
      p.addScaledVector(v, h);
      if (passerPanier(avant, p, v, r)) c.panier?.(balle.tir);
      if (p.y < r + 1) balle.tir = false;
      if (p.y < r) { p.y = r; v.y = v.y < -90 ? -v.y * .62 : 0; const f = Math.exp(-h * 1.1); v.x *= f; v.z *= f; }
      // Murs, porte et meubles : il rebondit du côté où il est entré.
      const surPont = p.x > R, z0 = surPont ? (p.x < PONT.x0 ? PORTE.z0 : PONT.z0) : -R, z1 = surPont ? (p.x < PONT.x0 ? PORTE.z1 : PONT.z1) : R;
      const porte = p.z > PORTE.z0 + r && p.z < PORTE.z1 - r, xmax = porte || surPont ? PONT.x1 : R, xmin = p.x > PONT.x0 && !porte ? PONT.x0 : -R;
      const rebond = (axe, lo, hi) => { if (p[axe] < lo + r) { p[axe] = lo + r; v[axe] = Math.abs(v[axe]) * .6; } if (p[axe] > hi - r) { p[axe] = hi - r; v[axe] = -Math.abs(v[axe]) * .6; } };
      rebond("x", xmin, xmax); rebond("z", z0, z1);
      for (const q of [...MEUBLES, ...MEUBLES_PONT, ...c.salle().solides]) {
        const haut = hauteurDe(q);
        if (p.x < q[0] - r || p.x > q[1] + r || p.z < q[2] - r || p.z > q[3] + r || p.y > haut + r) continue;
        if (avant.y > haut + r * .5) { p.y = haut + r; v.y = v.y < -90 ? -v.y * .62 : 0; v.x *= .96; v.z *= .96; if (haut > 150) v.x += (p.x < 0 ? 1 : -1) * 260 * h; continue; } // il rebondit dessus
        const e = [[p.x - q[0] + r, "x", -1], [q[1] + r - p.x, "x", 1], [p.z - q[2] + r, "z", -1], [q[3] + r - p.z, "z", 1]].sort((s, t) => s[0] - t[0])[0];
        p[e[1]] += e[2] * e[0]; v[e[1]] = e[2] * Math.abs(v[e[1]]) * .6;
      }
      const roule = V(p.z - avant.z, 0, -(p.x - avant.x)), l = roule.length();
      if (l > .01) balle.roule.premultiply(q4.setFromAxisAngle(roule.divideScalar(l), l / r));
      if (!Number.isFinite(p.x + p.y + p.z)) { p.set(BALLON.x, r, BALLON.z); v.set(0, 0, 0); }
    }
    balle.g.position.copy(p); balle.g.quaternion.copy(balle.roule);
  }

  return {
    replacer, prendre, poserEn, poserIci, lampe, ramasser, lancer, tirer, changerTete, geste, image, apres, occupe, libre, abord, balle,
    tenu: () => tenu?.o ?? null, tache: () => tache, sansTete: () => sansTete,
    /** Un geste ou une marche commence : les mains repartent d'où elles sont. */
    relacher() { if (!tache) depuis = null; },
    /** La pièce a été refaite, ou un autre corps arrive : ce qu'il tenait retourne à sa place. */
    oublier() { tache = null; depuis = null; tenu = null; balle.tenue = false; balle.saisie = null; },
  };
}
