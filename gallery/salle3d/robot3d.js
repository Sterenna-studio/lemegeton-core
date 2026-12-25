// Lemegéton en vraie 3D : le modèle articulé (gallery/modeles/lemegeton-rig.glb, un nœud par os),
// son visage dessiné sur la vitre, sa foulée et ses gestes. Les gestes sont ceux du catalogue
// commun (catalogues/emotes.js), ramenés aux butées du modèle : ses bras ne traversent pas sa tête.
//
// Repère du modèle : x à droite de l'image, y en haut, z vers l'avant ; unités : millimètres.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { SEMELLE, JAMBE, allure, articuler, borne, enDeuxTemps, epauleNaturelle, jambes, jeuBras, patinage, paumeDe, permise, placerEpaule, repousser, semelles } from "./pose.js?v=197c4521b0";
import { mains3d } from "./mains3d.js?v=3a9d2fea3c";
import { HAUT, pieds3d, tempsRoues } from "./pieds3d.js?v=fcf436f736";
import { antenne3d } from "./antenne3d.js?v=b2efd0dce9";
import { clavier3d } from "./clavier3d.js?v=3c0bd3b624";
import { fil, imageSvg, texture, toile } from "./textures.js?v=842f951d7b";

const RAD = Math.PI / 180;
const VUE = { l: 150, h: 112 }; // repère des yeux dans le SVG de la v3
const TOILE = { l: 512, h: 384 };

// --- visage ---
/** Visages tirés du SVG de la v3 : { id: { label, svg } }. */
export function lireVisages(svg) {
  return Object.fromEntries([...svg.matchAll(/<g class="lmg-face [^"]*" data-emotion="([^"]+)" data-label="([^"]+)">([\s\S]*?)<\/g>/g)].map(([, id, label, d]) => [id, { label, svg: d }]));
}

class Visage {
  constructor(visages) {
    this.visages = visages;
    this.canvas = toile(TOILE.l, TOILE.h);
    this.tampon = toile(TOILE.l, TOILE.h);
    this.texture = texture(this.canvas);
    this.texture.flipY = false; // convention du GLB : v descend
    this.masques = {};
    this.cle = "";
  }

  async preparer() {
    await Promise.all(Object.entries(this.visages).map(async ([id, { svg }]) => {
      this.masques[id] = await imageSvg(`<g fill="#fff" stroke="none">${svg}</g>`, TOILE.l, TOILE.h, `0 0 ${VUE.l} ${VUE.h}`);
    }));
  }

  /** Redessine si quelque chose a changé. regard : [x, y] en pixels d'œil, de −1 à 1. */
  peindre(emotion, ecran, { cligne = false, regard = [0, 0], parole = 0 } = {}) {
    const rx = Math.round(regard[0] * 2) / 2, ry = Math.round(regard[1] * 2) / 2, bouche = Math.round(parole * 4);
    const cle = [emotion, ecran.id, cligne, rx, ry, bouche].join("|");
    if (cle === this.cle) return;
    this.cle = cle;
    const c = this.canvas.getContext("2d"), t = this.tampon.getContext("2d"), { l, h } = TOILE;
    if (ecran.fond) { c.fillStyle = ecran.fond; c.fillRect(0, 0, l, h); } else {
      const g = c.createRadialGradient(l / 2, h * .45, 20, l / 2, h / 2, l * .62);
      g.addColorStop(0, "#0d2f33"); g.addColorStop(1, "#030a0c");
      c.fillStyle = g; c.fillRect(0, 0, l, h);
    }
    const teinte = typeof ecran.yeux === "string" ? ecran.yeux : ecran.yeux ? ecran.yeux[emotion] ?? ecran.yeux.defaut : { love: "#ff3dff", anger: "#ff4a3d", excitement: "#ffd400", sadness: "#5aa8ff" }[emotion] ?? "#00e5ff";
    const masque = this.masques[cligne && emotion !== "sleepy" ? "blink" : emotion] ?? this.masques.joy;
    t.globalCompositeOperation = "source-over";
    t.clearRect(0, 0, l, h);
    const k = l / VUE.l, dy = bouche ? -5 * k : 0;
    if (masque) t.drawImage(masque, rx * 6 * k, ry * 6 * k + dy, l, h);
    if (bouche) { t.fillStyle = "#fff"; t.fillRect((75 - 15) * k, 92 * k, 30 * k, bouche * 3 * k); }
    t.globalCompositeOperation = "source-in";
    t.fillStyle = teinte; t.fillRect(0, 0, l, h);
    c.save();
    if (ecran.lueur) { c.shadowColor = teinte; c.shadowBlur = 26; }
    c.drawImage(this.tampon, 0, 0);
    c.restore();
    if (ecran.grille) {
      c.fillStyle = "rgba(0,0,0,.35)";
      for (let x = 0; x < l; x += 12 * k) c.fillRect(x, 0, 1.5, h);
      for (let y = 0; y < h; y += 18 * k) c.fillRect(0, y, l, 1.5);
    }
    if (ecran.bandeau) {
      c.fillStyle = ecran.bandeau.fond; c.fillRect(0, 14, l, 34);
      c.fillStyle = ecran.bandeau.couleur; c.font = "700 24px 'Courier New', monospace"; c.textAlign = "center";
      c.fillText(ecran.bandeau.texte, l / 2, 39);
    }
    const lignes = ecran.lignes ?? .3;
    if (lignes) { c.fillStyle = `rgba(0,0,0,${lignes})`; for (let y = 0; y < h; y += 5) c.fillRect(0, y, l, 2); }
    // Coins éteints du tube.
    const v = c.createRadialGradient(l / 2, h / 2, h * .5, l / 2, h / 2, l * .66);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.75)");
    if (ecran.id !== "lampe") { c.fillStyle = v; c.fillRect(0, 0, l, h); }
    this.texture.needsUpdate = true;
  }
}

/** Clavier allumé : une lueur devant le torse, réglée par la salle. */
export function lueurTorse(groupe) {
  const lueur = new THREE.PointLight("#00e5ff", 0, 330, 1.4);
  lueur.position.set(0, 168, 112);
  groupe.add(lueur);
  return lueur;
}

/**
 * Charge Lemegéton (LMG-A01 ou LMG-A02) ; rend l'objet à poser dans la scène et ses commandes.
 * partage : le visage d'un corps déjà chargé, pour que les deux montrent le même.
 */
export async function chargerRobot(url, svgV3, partage = null) {
  const visages = lireVisages(svgV3);
  const visage = partage ?? new Visage(visages);
  const [gltf] = await Promise.all([new GLTFLoader().loadAsync(url), partage || visage.preparer()]);
  const modele = gltf.scene;
  modele.scale.setScalar(1000); // le GLB est en mètres, la salle compte en millimètres du robot
  const { map, bumpMap } = fil();
  const os = {}, neutre = {}, matieres = {};
  modele.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = n.receiveShadow = true;
      matieres[n.material.name] = n.material;
    } else if (n.userData && (n.userData.axe || n.userData.glisse || n.name === "torse")) {
      os[n.name] = n;
      n.userData.v = n.userData.axe && new THREE.Vector3(...n.userData.axe);
      neutre[n.name] = n.position.clone();
    }
  });
  for (const nom of ["bois", "bois_sombre"]) Object.assign(matieres[nom], { map, bumpMap, bumpScale: .6 });
  const verre = matieres.verre;
  Object.assign(verre, { emissive: new THREE.Color("#ffffff"), emissiveMap: visage.texture, emissiveIntensity: 1.25, roughness: .12 });
  matieres.orange.emissive = new THREE.Color("#ff8a00"); matieres.orange.emissiveIntensity = .55;
  matieres.touche_verte.emissive = new THREE.Color("#69d400"); matieres.touche_verte.emissiveIntensity = .5;

  const groupe = new THREE.Group();
  groupe.add(modele);
  // L'écran éclaire devant lui, pas dans son dos.
  const lampe = new THREE.SpotLight("#00e5ff", 0, 900, 1.15, .8, 1.25);
  lampe.position.set(-12, 290, 74);
  lampe.target.position.set(-12, 150, 400);
  groupe.add(lampe, lampe.target);

  const clavier = clavier3d(modele), antenne = antenne3d(modele, os.antenne);
  const lueur = lueurTorse(groupe);

  const tourner = (nom, degres) => { const o = os[nom]; o.quaternion.setFromAxisAngle(o.userData.v, degres * RAD); };
  const glisser = (nom, d) => { const o = os[nom], [x, y, z] = o.userData.glisse; o.position.copy(neutre[nom]).add(new THREE.Vector3(x * d, y * d, z * d)); };

  // État affiché, qui rejoint la pose voulue en douceur.
  const vu = { lacet: 0, tangage: 0, bras: [{ pitch: 0, roll: 9, stretch: 0, coude: 0 }, { pitch: 0, roll: 9, stretch: 0, coude: 0 }], pli: 0, marche: 0, antenne: 0, vAntenne: 0, doigts: 12 };
  const vers = (a, b, k) => a + (b - a) * k;

  // LMG-A02 : vraies mains, hanches qui s'écartent, équipements sous les pieds.
  const complet = Boolean(os.hanche_g);
  const mains = complet && mains3d(os, tourner), pieds = complet && pieds3d(os, groupe, matieres);
  const but3 = new THREE.Vector3(), inverse = new THREE.Matrix4(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), HAUTEUR = new THREE.Vector3(0, 1, 0);
  const coins = [-1, 1].flatMap((u) => [SEMELLE.talon, SEMELLE.pointe].map((z) => new THREE.Vector3(u * SEMELLE.cote, -JAMBE.pied, z)));
  /** Le point le plus bas des deux semelles, torse à hauteur 0, d'après les os eux-mêmes. */
  function basDesSemelles() {
    let bas = Infinity;
    os.torse.position.y = 0; os.torse.updateMatrix();
    for (const s of ["d", "g"]) {
      M.copy(os.torse.matrix);
      for (const n of ["hanche", "cuisse", "tibia", "pied"]) { const o = os[`${n}_${s}`]; o.updateMatrix(); M.multiply(o.matrix); }
      for (const c of coins) bas = Math.min(bas, but3.copy(c).applyMatrix4(M).y);
    }
    return bas;
  }

  /**
   * Un bras de LMG-A02. vise : le point du corps où va sa paume (mm), sinon la pose du geste. Dans les
   * deux cas : l'épaule d'abord, l'extension ensuite, et ni le torse ni la tête ne sont traversés (pose.js).
   */
  const Qa = new THREE.Quaternion(), X = new THREE.Vector3(), Xd = new THREE.Vector3(), AXE_X = new THREE.Vector3(1, 0, 0), AXE_Z = new THREE.Vector3(0, 0, 1);
  function brasLibre(s, i, dt, k, { b, v, avant, swing, vise, contact, tete, plus }) {
    const c = i ? 1 : -1, vif = 1 - Math.exp(-dt * 28);
    let j;
    Xd.set(1, 0, 0);
    if (vise) {
      but3.copy(vise).applyMatrix4(inverse);
      const P = [c * but3.x, but3.y, but3.z];
      if (!b.vise) Object.assign(b, { vise: true, u: 0, de: b.joint ?? avant, ep: null });
      b.u = Math.min(1, b.u + dt / .6);
      const but = placerEpaule(P, c, { pref: epauleNaturelle(P), avant: b.ep, tete });
      b.ep = b.ep ? { pitch: vers(b.ep.pitch, but.pitch, vif), roll: vers(b.ep.roll, but.roll, vif) } : but;
      j = enDeuxTemps(b.de, articuler(P, b.ep.pitch, b.ep.roll), b.u, c, tete);
      b.part = 0;
    } else {
      if (b.vise) { b.vise = false; Object.assign(avant, b.joint); b.ep = null; }
      // L'épaule attend que le tuyau rentre ; le tuyau attend que l'épaule soit placée.
      const loin = Math.abs(v.pitch - avant.pitch) + Math.abs(v.roll - avant.roll), ke = k * (v.stretch < avant.stretch - .03 ? 1 - .7 * avant.stretch : 1);
      const sort = v.stretch * (1 - borne((loin - 12) / 40, 0, 1));
      Object.assign(b, { pitch: vers(avant.pitch, v.pitch, ke), roll: vers(avant.roll, v.roll, ke), coude: vers(avant.coude, v.coude, k), stretch: vers(avant.stretch, sort, k), vrille: vers(avant.vrille ?? 0, 0, k) });
      j = { pitch: borne(b.pitch + swing, -60, 180), roll: b.roll, coude: borne(b.coude + plus, 0, 100), stretch: b.stretch, vrille: b.vrille };
      Xd.applyQuaternion(Qa.setFromAxisAngle(AXE_Z, c * j.roll * RAD)).applyQuaternion(Qa.setFromAxisAngle(AXE_X, -j.pitch * RAD));
      const P0 = paumeDe(j), gene = !contact && jeuBras(j.pitch, j.roll, P0, c, tete) < 0;
      b.part = gene ? 1 : vers(b.part ?? 0, 0, vif);
      if (gene) { b.P = repousser(P0, c, tete); b.ep = placerEpaule(b.P, c, { pref: j, avant: b.ep, tete }); }
      if (b.part > .01 && b.ep) {
        const P = P0.map((x, a) => x + (gene ? (b.P[a] - x) * b.part : 0));
        const libre = articuler(P, vers(j.pitch, b.ep.pitch, b.part), vers(j.roll, b.ep.roll, b.part));
        if (libre.trop < 1) j = libre;
      } else b.ep = null;
    }
    b.joint = { pitch: j.pitch, roll: j.roll, coude: j.coude, stretch: j.stretch, vrille: j.vrille ?? 0 };
    tourner(`epaule_${s}`, j.pitch); tourner(`bras_${s}`, j.roll); tourner(`coude_${s}`, j.coude);
    const coude = os[`coude_${s}`], main = os[`main_${s}`];
    coude.quaternion.premultiply(Qa.setFromAxisAngle(HAUTEUR, c * (j.vrille ?? 0) * RAD));
    // La main reste droite : elle rattrape ce que le bras a tourné.
    Qa.copy(os[`epaule_${s}`].quaternion).multiply(os[`bras_${s}`].quaternion).multiply(coude.quaternion).invert(); X.copy(Xd).applyQuaternion(Qa);
    const rattrape = Math.atan2(-X.z, X.x), pres = Math.atan2(Math.sin(rattrape - (b.main ?? 0)), Math.cos(rattrape - (b.main ?? 0)));
    b.main = (b.main ?? 0) + pres * (1 - Math.exp(-dt * 20)); main.quaternion.premultiply(Qa.setFromAxisAngle(HAUTEUR, b.main));
    const e = j.stretch * 110;
    glisser(`avantbras_${s}`, e); glisser(`tuyau1_${s}`, e * .25); glisser(`tuyau2_${s}`, e * .5); glisser(`tuyau3_${s}`, e * .75);
  }

  return {
    complet,
    groupe, os, visages, matieres, lampe, visage, clavier, antenne, lueur,
    emotions: Object.keys(visages).filter((id) => id !== "blink"),
    /**
     * Applique une pose. dt : secondes ; phase et ampleur : la foulée ; pli : 0 debout, 1
     * accroupi ; vol : jambes pendantes ; accel : à-coups, pour le balancement de l'antenne ;
     * vif : 1 suit la pose sans retard (gestes déjà adoucis par le catalogue).
     */
    poser(dt, { lacet = 0, tangage = 0, bras = [{}, {}], pli = 0, phase = 0, ampleur = 0, vol = 0, accel = 0, contact = false, eviteTete = true, appui = 0, doigts = 12, vif = 0, balance = 1,
      mains: tenues = null, prises = null, roues = 0, patins = 0, jets = 0, poussee = 0, roule = 0, foulee = 0, penche = 0, sol = 0, t = 0, calme = false }) {
      const k = 1 - Math.exp(-dt * (vif ? 24 : 9));
      const but = permise({ lacet, tangage, bras }, complet ? 30 : 6);
      vu.lacet = vers(vu.lacet, but.lacet, k); vu.tangage = vers(vu.tangage, but.tangage, k);
      vu.pli = vers(vu.pli, pli, k); vu.marche = vers(vu.marche, ampleur, 1 - Math.exp(-dt * 10)); vu.doigts = vers(vu.doigts, doigts, k);
      tourner("cou", vu.lacet); tourner("tete", vu.tangage);
      const pas = jambes({ phase, ampleur: vu.marche, pli: vu.pli, vol }), torse = allure(phase, vu.marche, vu.pli);
      if (penche) { torse.avant += penche; for (const j of pas) j.cheville = borne(j.cheville + penche, -20, 25); }
      ["d", "g"].forEach((s, i) => { tourner(`cuisse_${s}`, pas[i].hanche); tourner(`tibia_${s}`, pas[i].genou); tourner(`pied_${s}`, pas[i].cheville); });
      // La semelle la plus basse touche le sol : le bassin monte et descend avec la foulée.
      os.torse.position.y = -Math.min(...semelles(pas, torse));
      os.torse.rotation.set(torse.avant * RAD, torse.lacet * RAD, torse.roulis * RAD);
      if (complet) {
        const { sorties, rentrees } = tempsRoues(roues);
        // Patins : la foulée du patineur prend le pas sur la marche ; les pieds restent à plat.
        const g = patins > 0 ? patinage(phase, foulee, vu.pli) : null;
        if (g) os.torse.rotation.z += g.roulis * patins * RAD;
        ["d", "g"].forEach((s, i) => {
          const j = g?.jambes[i];
          tourner(`hanche_${s}`, j ? j.ecart * patins : 0);
          os[`hanche_${s}`].position.y = neutre[`hanche_${s}`].y + HAUT.rentre * rentrees;
          if (!j) return;
          tourner(`cuisse_${s}`, vers(pas[i].hanche, j.hanche, patins)); tourner(`tibia_${s}`, vers(pas[i].genou, j.genou, patins));
          Q.copy(os.torse.quaternion);
          for (const n of ["hanche", "cuisse", "tibia"]) Q.multiply(os[`${n}_${s}`].quaternion);
          os[`pied_${s}`].quaternion.copy(Q.invert()).multiply(Q2.setFromAxisAngle(HAUTEUR, (i ? 1 : -1) * j.ouvre * patins * RAD));
        });
        os.torse.position.y = -basDesSemelles() + HAUT.roues * sorties + HAUT.patin * patins + HAUT.tuyere * jets;
        pieds.poser({ roues, patins, jets, poussee, roule, sol, t, calme });
        // La main ne prend sa pose qu'une fois le bras écarté du corps.
        mains.poser(dt, (tenues ?? []).map((m, i) => (prises?.[i] && (vu.bras[i].vise ? vu.bras[i].u : 0) < .4 ? null : m)));
        os.torse.updateMatrix(); inverse.copy(os.torse.matrix).invert();
      }
      ["d", "g"].forEach((s, i) => {
        const b = vu.bras[i], v = but.bras[i];
        const avant4 = { ...b };
        for (const c of ["pitch", "roll", "stretch", "coude"]) b[c] = vers(b[c], v[c], k);
        const swing = balance * vu.marche * .95 * Math.sin(phase + (i ? 0 : Math.PI));
        if (complet) { brasLibre(s, i, dt, k, { b, v, avant: avant4, swing, vise: prises?.[i], contact, tete: eviteTete ? { lacet: vu.lacet, tangage: vu.tangage } : null, plus: balance * vu.marche * .5 }); return; }
        const vise = false;
        tourner(`epaule_${s}`, borne(b.pitch + (vise ? 0 : swing), -60, 180));
        tourner(`bras_${s}`, b.roll);
        tourner(`coude_${s}`, borne(b.coude + (vise ? 0 : balance * vu.marche * .5), 0, 100));
        const e = b.stretch * 110;
        glisser(`avantbras_${s}`, e); glisser(`tuyau1_${s}`, e * .25); glisser(`tuyau2_${s}`, e * .5); glisser(`tuyau3_${s}`, e * .75);
        if (!complet) tourner(`doigts_${s}`, borne(vu.doigts, 0, 70));
      });
      glisser("bouton_rouge", appui * 3);
      // Antenne : un ressort amorti, excité par les à-coups de la marche.
      const h = Math.min(dt, .04);
      vu.vAntenne += (-160 * vu.antenne - 7 * vu.vAntenne - accel * 30) * h;
      vu.antenne = borne(vu.antenne + vu.vAntenne * h, -15, 15);
      tourner("antenne", vu.antenne);
    },
    /** Le milieu de la paume, dans la salle (LMG-A02). */
    paume(i, cible = new THREE.Vector3()) { return os[`poignet_${i ? "g" : "d"}`].localToWorld(cible.set(0, -14.5, 0)); },
    main(cote, cible = new THREE.Vector3()) { return os[`main_${cote}`].getWorldPosition(cible); },
  };
}
