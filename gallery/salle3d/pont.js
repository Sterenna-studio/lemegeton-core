// Le pont d'observation : la nouvelle scène de Lemegéton, derrière la porte de la pièce. Une
// plateforme sous une verrière, au milieu de l'espace : une planète et ses anneaux, une lune, un
// télescope, une banquette, un pupitre et une table holographique (holo.js). Et le ciel, qu'on voit aussi par le hublot.
import * as THREE from "three";
import { boisDe, suite, texture, toile } from "./textures.js?v=842f951d7b";
import { BANC, BANQUETTE, PLANTES_PONT, PONT, PORTE, PUPITRE, R, TABLE, TELESCOPE, VERRE } from "./plan.js?v=d78dce2e09";
import { pave, piece, plante } from "./salle.js?v=b2b06c0682";

const uni = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
const metal = (c = "#59626a") => uni(c, { roughness: .4, metalness: .7 });

/** Étoiles, planète à anneaux, lune ; soleil : direction de la lumière. */
export function construireCiel(soleil) {
  const g = new THREE.Group(), h = suite(2718);
  const n = 5200, p = new Float32Array(n * 3), c = new Float32Array(n * 3), teinte = new THREE.Color();
  for (let i = 0; i < n; i += 1) {
    const u = h() * 2 - 1, a = h() * 6.2832, r = Math.sqrt(1 - u * u);
    p.set([r * Math.cos(a) * 9000, u * 9000, r * Math.sin(a) * 9000], i * 3);
    teinte.setHSL([.58, .1, .62, .85][Math.floor(h() * 4)], .5, .5 + h() * .45);
    const e = .45 + h() ** 3;
    c.set([teinte.r * e, teinte.g * e, teinte.b * e], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(p, 3)); geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
  const point = texture(toile(32, 32, (x) => { const d = x.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, "#fff"); d.addColorStop(.3, "rgba(255,255,255,.8)"); d.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = d; x.fillRect(0, 0, 32, 32); }));
  const etoiles = new THREE.Points(geo, new THREE.PointsMaterial({ size: 74, map: point, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(etoiles);
  // Nébuleuses : de grandes taches pâles, très loin.
  for (const [x, y, z, t, coul, o] of [[-5200, 1400, -6200, 7600, "255,61,255", .2], [4200, -1200, -7000, 7000, "0,229,255", .15], [6500, 2200, 3000, 7600, "120,90,255", .17]]) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(toile(128, 128, (d) => { const q = d.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, `rgba(${coul},${o})`); q.addColorStop(1, `rgba(${coul},0)`); d.fillStyle = q; d.fillRect(0, 0, 128, 128); })), depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(x, y, z); s.scale.set(t, t * .6, 1);
    g.add(s);
  }
  // Un astre : sa carte, éclairée par le soleil seul (les lampes de la pièce ne l'atteignent pas).
  const astre = (rayon, carte, halo) => new THREE.Mesh(new THREE.SphereGeometry(rayon, 64, 48), new THREE.ShaderMaterial({
    uniforms: { carte: { value: carte }, soleil: { value: soleil.clone().normalize() }, halo: { value: new THREE.Color(halo) } },
    vertexShader: "varying vec2 u;varying vec3 n;varying vec3 v;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: "uniform sampler2D carte;uniform vec3 soleil;uniform vec3 halo;varying vec2 u;varying vec3 n;varying vec3 v;void main(){float l=smoothstep(-.18,.9,dot(n,soleil));float b=pow(1.-max(dot(n,v),0.),2.6);vec3 c=texture2D(carte,u).rgb*(.02+1.15*l)+halo*b*(.12+l);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}",
  }));
  const bandes = toile(1024, 512, (x) => {
    const tons = ["#e7b878", "#c98446", "#f0d2a0", "#a85f32", "#dba468", "#f6e3bd", "#b87038", "#e2b184"];
    for (let y = 0; y < 512; y += 1) {
      x.fillStyle = tons[Math.floor((y / 512) * 23 + Math.sin(y * .05) * .6 + 8) % 8]; x.globalAlpha = .55;
      x.fillRect(0, y, 1024, 1);
    }
    for (let i = 0; i < 900; i += 1) { x.globalAlpha = .12; x.fillStyle = tons[Math.floor(h() * 8)]; x.fillRect(h() * 1024, h() * 512, 40 + h() * 200, 1 + h() * 4); }
    x.globalAlpha = .8; x.fillStyle = "#a5492a"; x.beginPath(); x.ellipse(690, 330, 62, 26, 0, 0, 7); x.fill();
  });
  const planete = new THREE.Group();
  const boule = astre(1150, texture(bandes), "#ffcf96");
  const anneaux = texture(toile(512, 4, (x) => { for (let i = 0; i < 512; i += 1) { x.fillStyle = `rgba(${225 - h() * 50},${190 - h() * 40},${140 - h() * 30},${i > 300 && i < 330 ? .03 : .2 + .55 * Math.abs(Math.sin(i * .05)) * h()})`; x.fillRect(i, 0, 1, 4); } }));
  const gAnneau = new THREE.RingGeometry(1450, 2450, 128, 1), pa = gAnneau.attributes.position, ua = gAnneau.attributes.uv;
  for (let i = 0; i < pa.count; i += 1) ua.setXY(i, (Math.hypot(pa.getX(i), pa.getY(i)) - 1450) / 1000, .5);
  const anneau = new THREE.Mesh(gAnneau, new THREE.MeshBasicMaterial({ map: anneaux, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  anneau.rotation.x = Math.PI / 2;
  planete.add(boule, anneau);
  planete.rotation.set(.42, 0, -.3);
  planete.position.set(4300, 500, -4600);
  const cratere = toile(512, 256, (x) => { x.fillStyle = "#8f9aa5"; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 160; i += 1) { const r = 2 + h() ** 3 * 22; x.fillStyle = `rgba(${h() > .5 ? "60,68,78" : "190,200,210"},.35)`; x.beginPath(); x.arc(h() * 512, h() * 256, r, 0, 7); x.fill(); } });
  const lune = astre(230, texture(cratere), "#9fb8d0");
  // Une planète bleue, plus bas : c'est elle qu'on voit par le hublot.
  const oceans = toile(512, 256, (x) => {
    x.fillStyle = "#1d4f9e"; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 46; i += 1) { x.fillStyle = ["#2f7d5b", "#3c8f5a", "#8a8a4e"][i % 3]; x.globalAlpha = .8; x.beginPath(); x.ellipse(h() * 512, 40 + h() * 176, 8 + h() * 46, 5 + h() * 20, h() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 120; i += 1) { x.fillStyle = "#fff"; x.globalAlpha = .1 + h() * .25; x.beginPath(); x.ellipse(h() * 512, h() * 256, 14 + h() * 60, 1.5 + h() * 5, (h() - .5) * .5, 0, 7); x.fill(); }
    x.globalAlpha = .9; x.fillStyle = "#eef6ff"; x.fillRect(0, 0, 512, 12); x.fillRect(0, 246, 512, 10);
  });
  const bleue = astre(560, texture(oceans, { repete: true }), "#6fc3ff");
  bleue.position.set(-3750, -1150, -5600);
  g.add(planete, lune, bleue);
  return {
    groupe: g, planete,
    animer(t) {
      etoiles.rotation.y = t * .0035;
      boule.rotation.y = t * .012; bleue.rotation.y = t * .015;
      lune.position.set(-900 + Math.cos(t * .02 + 2.2) * 3300, 1150, -3600 + Math.sin(t * .02 + 2.2) * 1500);
      lune.rotation.y = t * .01;
    },
  };
}

/** Le pont : plateforme et son anneau de verre, verrière, télescope, table, pupitre, banquette, banc. */
export function construirePont() {
  const g = new THREE.Group(), lampes = [];
  const { x0, x1, z0, z1 } = PONT, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = x1 - x0;
  const coque = metal("#4a535b"), clair = metal("#7b858d"), sombre = uni("#23282c", { roughness: .6, metalness: .4 });

  // Couloir : plancher, montants, bandes lumineuses.
  const bande = () => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffb84a", emissiveIntensity: 1.6 });
  g.add(pave(R - 2, x0 + 4, -18, -.4, PORTE.z0 - 12, PORTE.z1 + 12, coque, 3));
  for (const z of [PORTE.z0 - 4, PORTE.z1 + 2]) g.add(pave(R + 18, x0 + 6, 0, 2.4, z, z + 3, bande(), .6));
  for (const x of [R + 50, x0 - 4]) for (const z of [PORTE.z0 - 10, PORTE.z1 + 2]) g.add(pave(x, x + 8, 0, 96, z, z + 8, clair, 2));
  for (const z of [PORTE.z0 - 8, PORTE.z1 + 4]) g.add(pave(R + 18, x0 + 4, 92, 98, z, z + 5, clair, 2));

  // Plateforme octogonale, en caillebotis de métal, et son cercle de lumière.
  const octogone = (r) => new THREE.Shape(Array.from({ length: 8 }, (_, i) => new THREE.Vector2(Math.cos((i + .5) * Math.PI / 4) * r, Math.sin((i + .5) * Math.PI / 4) * r)));
  const rayon = L / 2 / Math.cos(Math.PI / 8);
  // Un anneau de verre dans le sol : on marche au-dessus des étoiles.
  const trou = (forme, r) => { forme.holes.push(new THREE.Path().absarc(0, 0, r, 0, Math.PI * 2, true)); return forme; }, rondDe = (r) => new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2);
  const quadrille = texture(toile(256, 256, (c) => { c.fillStyle = "#6a747c"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#454d54"; c.lineWidth = 5; for (let i = 0; i <= 256; i += 64) { c.strokeRect(i, -5, 64, 266); c.strokeRect(-5, i, 266, 64); } c.fillStyle = "#565f66"; for (let i = 0; i < 16; i += 1) for (let j = 0; j < 16; j += 1) c.fillRect(i * 16 + 5, j * 16 + 7, 6, 2); }), { repete: true });
  quadrille.repeat.set(1 / 130, 1 / 130);
  const tole = uni("#ffffff", { map: quadrille, metalness: .35, roughness: .55 });
  const plat = (geo, m, y) => { const n = new THREE.Mesh(geo, m); n.rotation.x = -Math.PI / 2; n.position.set(cx, y, cz); return n; };
  for (const [bas, haut] of [[trou(octogone(rayon), VERRE.r1 + 6), trou(octogone(rayon - 8), VERRE.r1)], [rondDe(VERRE.r0 - 6), rondDe(VERRE.r0)]]) {
    const dalle = piece(new THREE.ExtrudeGeometry(bas, { depth: 22, bevelEnabled: true, bevelSize: 6, bevelThickness: 4, bevelSegments: 3, curveSegments: 48 }), coque);
    dalle.rotation.x = -Math.PI / 2; dalle.position.set(cx, -26.6, cz);
    const sol = plat(new THREE.ShapeGeometry(haut, 48), tole, .2); sol.receiveShadow = true; sol.name = "sol";
    g.add(dalle, sol);
  }
  g.add(plat(new THREE.RingGeometry(VERRE.r0, VERRE.r1, 96), new THREE.MeshStandardMaterial({ color: "#7cc8ff", transparent: true, opacity: .16, roughness: .05, metalness: .4, depthWrite: false }), -2));
  const eau = () => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#35d6ff", emissiveIntensity: 1.5 });
  for (const r of [VERRE.r0 - 3, VERRE.r1]) g.add(plat(new THREE.RingGeometry(r, r + 3, 96), eau(), .9));
  for (let i = 0; i < 12; i += 1) { const a = i * Math.PI / 6, r = (VERRE.r0 + VERRE.r1) / 2, b = pave(-(VERRE.r1 - VERRE.r0) / 2 - 8, (VERRE.r1 - VERRE.r0) / 2 + 8, -16, -4, -4, 4, clair, 1); b.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -a).add(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r)); b.rotation.y = -a; g.add(b); }
  const rond = plat(new THREE.RingGeometry(134, 138, 72), bande(), 1); g.add(rond);

  // Garde-corps sur sept côtés, le huitième donne sur le couloir ; arceaux de la verrière.
  const lisse = metal("#8a949c");
  for (let i = 0; i < 8; i += 1) {
    const [a, b] = [i + .5, i + 1.5].map((k) => new THREE.Vector3(cx + Math.cos(k * Math.PI / 4) * (rayon - 10), 0, cz + Math.sin(k * Math.PI / 4) * (rayon - 10)));
    const pilier = piece(new THREE.CylinderGeometry(5, 7, 110, 14), clair, a.x, 55, a.z);
    g.add(pilier);
    const m = a.clone().add(b).multiplyScalar(.5);
    if (m.x < x0 + 40 && Math.abs(m.z - cz) < 30) continue; // côté du couloir
    for (const y of [52, 104]) {
      const t = piece(new THREE.CylinderGeometry(y > 60 ? 4.5 : 2.5, y > 60 ? 4.5 : 2.5, a.distanceTo(b), 12), lisse, m.x, y, m.z);
      t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      g.add(t);
    }
  }
  const verriere = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const arc = piece(new THREE.TorusGeometry(rayon - 8, 6.5, 10, 96, Math.PI), clair, 0, 0, 0);
    arc.rotation.y = (i + .5) * Math.PI / 4;
    verriere.add(arc);
  }
  for (const [y, r] of [[240, 1], [430, 1]]) {
    const c = Math.sqrt(Math.max(0, (rayon - 8) ** 2 - y * y)) * r;
    const t = piece(new THREE.TorusGeometry(c, 3.5, 8, 72), clair, 0, y, 0); t.rotation.x = Math.PI / 2;
    verriere.add(t);
  }
  const verre = new THREE.Mesh(new THREE.SphereGeometry(rayon - 6, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#8fd0ff", transparent: true, opacity: .045, roughness: .05, metalness: .3, side: THREE.DoubleSide, depthWrite: false }));
  verriere.add(verre);
  verriere.position.set(cx, 0, cz); verriere.scale.y = 1.16; // assez haute pour sa tête au bord
  verriere.traverse((n) => { n.castShadow = false; });
  g.add(verriere);

  // Télescope de laiton sur son trépied, pointé vers la planète.
  const laiton = uni("#c99a3f", { metalness: .85, roughness: .3 }), t = new THREE.Group(), bois = boisDe("#7a4d22");
  for (let i = 0; i < 3; i += 1) {
    const a = i * 2.094 + .4, j = piece(new THREE.CylinderGeometry(3, 4.5, 158, 12), bois, Math.cos(a) * 26, 76, Math.sin(a) * 26);
    j.rotation.set(-Math.sin(a) * .33, 0, Math.cos(a) * .33);
    t.add(j);
  }
  const lunette = new THREE.Group();
  const tour = (p, m) => piece(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 32), m);
  lunette.add(tour([[0, -78], [8, -78], [8, -62], [5, -60], [5, -44], [12, -40], [12, 40], [17, 44], [17, 118], [20, 119], [20, 128], [16, 128], [16, 122], [0, 121]], laiton), piece(new THREE.SphereGeometry(13, 20, 14), metal("#3b4248"), 0, 0, 0));
  for (const y of [-38, 38, 60]) { const b = piece(new THREE.TorusGeometry(y > 50 ? 17.5 : 12.5, 1.8, 8, 32), metal("#3b4248"), 0, y, 0); b.rotation.x = Math.PI / 2; lunette.add(b); }
  lunette.position.y = 162;
  lunette.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(.62, .2, -.76).normalize());
  t.add(lunette);
  t.position.set(TELESCOPE.x, 0, TELESCOPE.z);
  g.add(t);

  // Table holographique : le socle et sa lumière ; ce qu'elle montre est dans holo.js.
  const table = new THREE.Group();
  table.add(tour([[0, 0], [66, 0], [70, 6], [34, 18], [26, 58], [70, 74], [76, 78], [76, 84], [68, 87], [0, 86]], sombre));
  for (const [r, e] of [[72, 2.4], [40, 1.2]]) { const c = piece(new THREE.TorusGeometry(r, e, 10, 64), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#35e8ff", emissiveIntensity: 2.4 }), 0, 87.5, 0, { ombre: false }); c.rotation.x = Math.PI / 2; table.add(c); }
  for (let i = 0; i < 6; i += 1) { const a = i * Math.PI / 3, c = piece(new THREE.CylinderGeometry(4, 5, 5, 16), laiton, Math.cos(a) * 58, 89, Math.sin(a) * 58); table.add(c); }
  const faisceau = new THREE.Mesh(new THREE.CylinderGeometry(112, 66, 130, 48, 1, true), new THREE.MeshBasicMaterial({ color: "#35e8ff", transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  faisceau.position.y = 153;
  const l = new THREE.PointLight("#35e8ff", 620, 620, 1.3); l.position.y = 170;
  table.add(faisceau, l);
  table.position.set(TABLE.x, 0, TABLE.z);
  g.add(table);
  const lampeTable = { lumiere: l, force: 620, veille: true };
  lampes.push(lampeTable);

  // Le pupitre qui règle la table, et son écran.
  const pupitre = new THREE.Group(), toileP = toile(512, 288, () => {}), imageP = texture(toileP);
  pupitre.add(pave(-46, 46, 0, 8, -26, 26, sombre, 3), pave(-34, 34, 8, 92, -14, 18, coque, 4), pave(-58, 58, 92, 100, -34, 26, clair, 3));
  const couleurs = ["#35e8ff", "#ffb84a", "#ff7bff", "#7dffb0"];
  for (let i = 0; i < 12; i += 1) pupitre.add(pave(-47 + (i % 6) * 16.4, -36 + (i % 6) * 16.4, 100, 103, i < 6 ? -28 : -14, i < 6 ? -18 : -4, new THREE.MeshStandardMaterial({ color: "#000", emissive: couleurs[(i * 5) % 4], emissiveIntensity: 1.1 }), 1));
  const cadre = pave(-52, 52, 0, 62, -3, 3, sombre, 3), vitreP = new THREE.Mesh(new THREE.PlaneGeometry(96, 54), new THREE.MeshBasicMaterial({ map: imageP, toneMapped: false })), dos = new THREE.Group();
  vitreP.position.set(0, 31, -3.8); vitreP.rotation.y = Math.PI; dos.add(cadre, vitreP); dos.position.set(0, 100, 14); dos.rotation.x = .18; pupitre.add(dos);
  pupitre.position.set(PUPITRE.x, 0, PUPITRE.z); pupitre.rotation.y = -Math.PI / 4; g.add(pupitre);
  let menu = ["", []];
  /** L'écran du pupitre, prêté au lecteur (ecran.js) ; oublier() : au menu de la table de revenir. */
  const ecranP = { canvas: toileP, texture: imageP, vitre: vitreP, vu: "", oublier() { this.vu = ""; ecrireP(...menu); } };
  const ecrireP = (titre, lignes) => {
    menu = [titre, lignes]; if (ecranP.vu) return; // un programme est dessus : le menu attend
    const c = toileP.getContext("2d"); c.fillStyle = "#04161c"; c.fillRect(0, 0, 512, 288); c.fillStyle = "#35e8ff"; c.fillRect(0, 0, 512, 54);
    c.textBaseline = "middle"; c.font = '700 30px "Courier New", monospace'; c.fillStyle = "#04161c"; c.fillText("TABLE HOLOGRAPHIQUE", 20, 29, 472);
    c.fillStyle = "#d8f6ff"; c.font = '700 42px "Courier New", monospace'; c.fillText(titre.toUpperCase(), 20, 112, 472);
    c.fillStyle = "#7dffb0"; c.font = '700 28px "Courier New", monospace'; lignes.forEach((x, i) => c.fillText(x, 20, 176 + i * 42, 472)); imageP.needsUpdate = true;
  };

  // La banquette en arc, et le banc, pour regarder passer les étoiles.
  {
    const { r0, r1, a0, a1 } = BANQUETTE, tissu = uni("#24508a", { roughness: .85 }), rad = Math.PI / 180, ouvert = (a1 - a0) * rad;
    const arc = (profil, m) => { const n = piece(new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), 40, Math.PI / 2 - a1 * rad, ouvert), m); n.material.side = THREE.DoubleSide; n.position.set(cx, 0, cz); g.add(n); };
    arc([[r0 + 8, 0], [r0 + 8, 30], [r1 - 4, 30], [r1 - 4, 0]], uni("#23282c", { roughness: .6, metalness: .4 }));
    arc([[r0, 30], [r0 - 2, 36], [r0, 48], [r0 + 6, 52], [r1 - 20, 50], [r1 - 14, 92], [r1 - 8, 98], [r1, 94], [r1, 30], [r0, 30]], tissu);
    arc([[r0 + 5, 8], [r0 + 5, 12]], bande());
    for (const a of [a0, a1]) { const n = pave(-(r1 - r0) / 2 - 2, (r1 - r0) / 2 + 2, 0, 62, -5, 5, boisDe("#7a4d22"), 3), r = (r0 + r1) / 2; n.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -a * rad).add(new THREE.Vector3(cx + Math.cos(a * rad) * r, 0, cz + Math.sin(a * rad) * r)); n.rotation.y = -a * rad; g.add(n); }
  }
  const banc = new THREE.Group();
  for (let i = 0; i < 4; i += 1) banc.add(pave(-90, 90, 46, 53, -26 + i * 13.5, -15 + i * 13.5, boisDe("#a86c35"), 2));
  for (const x of [-70, 62]) banc.add(pave(x, x + 8, 0, 46, -24, 24, metal("#3b4248"), 2));
  banc.position.set(BANC.x, 0, BANC.z);
  g.add(banc);

  // Une comète, de temps en temps.
  const queue = texture(toile(256, 16, (c) => { const d = c.createLinearGradient(0, 0, 256, 0); d.addColorStop(0, "rgba(160,220,255,0)"); d.addColorStop(.9, "rgba(210,240,255,.8)"); d.addColorStop(1, "#fff"); c.fillStyle = d; c.beginPath(); c.moveTo(0, 8); c.lineTo(250, 1); c.lineTo(256, 8); c.lineTo(250, 15); c.fill(); }));
  const comete = new THREE.Sprite(new THREE.SpriteMaterial({ map: queue, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); comete.scale.set(900, 34, 1); comete.visible = false; g.add(comete);
  for (const [x, z, s] of PLANTES_PONT) { const p = plante(110, 13, s); p.position.set(x, 0, z); g.add(p); }

  return {
    racine: g, lampes, table, lampeTable, pupitre, ecran: ecranP, ecrire: ecrireP, mobiles: [table, pupitre],
    /** projette : la table est allumée ; grand : l'hologramme remplit la verrière ; calme : mouvement réduit. */
    animer(tps, { projette = true, grand = 0, calme = false } = {}) {
      faisceau.visible = projette; faisceau.material.opacity = (.05 + (calme ? 0 : .012 * Math.sin(tps * 7))) * (1 - .6 * grand);
      const n = Math.floor(tps / 17), k = (tps / 17 - n) * 17 / 2.6; // une toutes les 17 s, pendant 2,6 s
      comete.visible = !calme && k < 1;
      if (!comete.visible) return;
      const a = (n * 2.4) % 1.6 - .8, x = -2600 + 5200 * k;
      comete.position.set(cx + 900 + x, 1500 - x * .22 + a * 500, cz - 4200); comete.material.rotation = -.22; comete.material.opacity = Math.sin(Math.PI * k);
    },
  };
}
