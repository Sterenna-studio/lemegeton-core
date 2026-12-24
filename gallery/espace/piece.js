// L'atelier de Lemegéton, pièce v2 (gallery/espace/v2/) : la pièce v1 (gallery/espace/espace.js,
// figée) reprise sur le moteur commun (gallery/moteur/) avec la v3bis (gallery/robots/v3bis.js),
// et un état enregistré dans le navigateur (etat.js) : Lemegéton retrouve sa place d'une visite
// à l'autre. Lot 0 de FEUILLE_DE_ROUTE_GALERIE.md : au départ, la même pièce que la v1 ; les lots
// suivants la feront évoluer (lumière, objets, personnalisation…). Lot 1 : course (Maj),
// accroupi (C ou Ctrl) et saut (Espace), sans traverser les meubles ni sauter par-dessus.
// Lot 2 : tête articulée et regard en cascade (regard.js) ; il suit le pointeur sur demande
// (bouton « Suivre du regard » ou R, jusqu'au clic suivant ou Échap) ou après 20 s d'immobilité.
// Lot 5 : la lumière (bouton ou L) ; dans le noir, seuls l'écran, l'antenne, le socle, la fenêtre
// et le Minitel du bureau éclairent (lumiere.js). Elle est enregistrée avec le reste.
// Lot 8 : emotes (catalogues/emotes.js, lues par emotes.js) par les boutons ou les chiffres ;
// les bras se lèvent, s'allongent (tuyau spiralé) et reviennent ; bouger les interrompt.
// Lot 6 : types d'écran (catalogues/ecrans.js, rendus par ecrans.js) par les boutons ou E ;
// chacun projette sa propre lumière dans la pièce éteinte (le mode lampe l'éclaire toute).
// Lot 7 : clavier du torse actif (catalogues/claviers.js, rendu par claviers.js) : lettres, RVB,
// pixel art, simulation des touches tapées sur la page, et mode auto qui respecte votre choix.
// Lot 9 : décor (catalogues/decors.js, rendu par decors.js) : sol, murs et tapis au choix, ou tirés
// d'une graine (graine.js : même graine, même pièce) ; Leme peut redécorer seul si on le permet.
// Lot 10 : partage (partage.js) : code pièce, graine, lien (#piece=… ou #graine=…) et « Coller un
// code » ; la pièce d'avant est mise de côté pour pouvoir y revenir.
// Lot 12 : garde-robe de têtes (catalogues/tetes.js, dessinée par tetes.js) contre le mur de
// gauche : choisir un écran (boutons ou E) l'y envoie ; il pose sa tête et en prend une autre.
// Lot 11 : objets (catalogues/objets.js, dessinés et placés par objets.js) : un inventaire, la pose
// sur la grille du sol (aperçu vert ou rouge), déplacer, tourner, ranger ; enregistrés avec la
// pièce. Les objets de base sont libres ; les autres se gagnent (inventaire.js, lmg-gagner).
// Énergie (energie.js) : une jauge en haut à gauche ; elle baisse avec l'activité, remonte sur le
// socle RECHARGE ; basse, Leme ralentit ; vide, il ne court ni ne saute plus.
// Porter un objet : un objet posé d'une case, choisi, « Lemegéton le porte » puis un clic sur la
// place voulue ; il va le chercher, se baisse, le soulève, le porte devant lui et le repose.
// Et quand il s'ennuie, Leme sort son livre « +18 » : un vrai livre en volume (livre-volume.js)
// qu'il ouvre et feuillette (des réclames d'informatique d'époque) ; cliquer sur lui le rend gêné.
// Hublot (hublot.js) : la pièce est dans un vaisseau inconnu ; la fenêtre donne sur l'espace
// (étoiles qui défilent, nébuleuse, planètes de passage) et, de temps en temps, le vaisseau est
// secoué : toute la pièce tremble et Leme sursaute (pas avec le mouvement réduit). Parfois la
// secousse dure et la gravité disparaît (APESANTEUR) : Leme flotte, les objets lévitent, puis
// tout retombe. L'évènement lmg-secousse { longue } sur le SVG en déclenche une tout de suite.
// Rotation de la pièce : boutons « ⟲ » et « ⟳ » (ou [ et ]) ; la caméra tourne d'un quart de tour
// autour de la pièce. Les quatre murs existent, seuls les deux du fond (vus de l'intérieur) sont
// dessinés, comme une maison de poupée. La direction choisie n'est pas enregistrée.
// Chargé par robot.js (data-robot-volume) sur la figure qui porte lemegeton-v3.svg.
// Commandes (controles.js) : flèches ou ZQSD (par rapport à l'écran), clic sur le sol pour y
// envoyer le robot, clic sur lui pour changer d'humeur (robot.js).

import * as robot from "../robots/v3bis.js?v=e3e25d8aea";
import { groupDepth } from "../moteur/rendu.js?v=fb14ff9fd7";
import { transform } from "../moteur/geometrie.js?v=d755555dd4";
import { brancherClavier, directionClavier, pointDuSol, rayonDuPointeur } from "./controles.js?v=30b4e13895";
import { ETATS, direction as directionDe, etatSuivi, regardInitial, suivre } from "./regard.js?v=4891402e5f";
import { AUTO, CLAVIER_DEFAUT, FONCTION, MODES } from "../catalogues/claviers.js?v=92b4b21427";
import { auto as clavierAuto, lueur as lueurClavier, toucheDe, touches } from "./claviers.js?v=b171356f2c";
import { DECOR_DEFAUT, DECORATEUR, FAMILLES, MURS, SOLS, TAPIS } from "../catalogues/decors.js?v=8ebd8ed847";
import { mur as decorMur, sol as decorSol, tapis as decorTapis } from "./decors.js?v=6c1feeb620";
import { decorDeGraine, normaliser as normaliserGraine, nouvelleGraine } from "./graine.js?v=8aacf2ff8c";
import { ECRANS, ECRAN_DEFAUT } from "../catalogues/ecrans.js?v=1415bc02b3";
import { extras as ecranExtras, lumiereDe, style as ecranStyle } from "./ecrans.js?v=14644976df";
import { GARDE_ROBE } from "../catalogues/tetes.js?v=c4d3468dbf";
import { levee as leveeTete, meuble as dessinerMeuble } from "./tetes.js?v=c7f34c1ba1";
import { OBJETS } from "../catalogues/objets.js?v=b9e9aab0da";
import { emprise, libre, pieces as piecesObjet, placeVers } from "./objets.js?v=1997f7978b";
import { gagner, gagnes, possede } from "./inventaire.js?v=5dffa25880";
import { LIVRE_18, etatLecture, pagesEnGrand, pagesEnvol, piecesLivre } from "./livre-volume.js?v=a4f9f5fe4e";
import { EMOTES, GENE, LECTURE, PAGES_VOLEES } from "../catalogues/emotes.js?v=09103b2be0";
import { effets as effetsEmote, pose as poseEmote, repos as reposEmote } from "./emotes.js?v=7f59ede212";
import { ANTENNES } from "../catalogues/antennes.js?v=5e8015ea94";
import { lumiereAntenne, modeAntenne, reglagesAntenne } from "./antenne-reglages.js?v=6dd3b10845";
import { NUIT, definitions as nuitDefinitions, sourcesFixes, sourcesRobot } from "./lumiere.js?v=90b0e90705";
import { ENERGIE, ecrire as ecrireEnergie, jauge, lire as lireEnergie, niveauApres, style as styleEnergie, vitesse as vitesseEnergie } from "./energie.js?v=536a6c861c";
import { APESANTEUR, HUBLOT, SECOUSSES, hublot, style as styleHublot } from "./hublot.js?v=6a0c2590a4";
import { FORCE, LUNE, PLAFONNIER, decoupes, dessiner as dessinerOmbre, eclaireParEcran, eclaireParLune, surfaces, trace as traceOmbre } from "./ombres.js?v=a224e38e95";
import { elargir, libre as voieLibre, longueur, trajet } from "./trajet.js?v=6b85610f58";
import { PIEDS, piedsDe } from "../catalogues/pieds.js?v=70b074007e";
import { ancre, codePiece, lireCode } from "./partage.js?v=e0343c8b8f";
import { MAX_OBJETS, aDeCote, charger, effacer, etatParDefaut, mettreDeCote, oublierDeCote, reprendreDeCote, sauver } from "./etat.js?v=4bfb57976e";

const R = 420; // demi-côté de la pièce
const WALL = 520;
const SIZE = .75; // le robot à 75 % dans la pièce
const BODY = 48; // rayon d'encombrement du robot
const SPEED = 150; // unités par seconde
// Mouvements (lot 1) : course plus rapide, accroupi plus lent, saut en unités du modèle.
const RUN = 1.9;
const SNEAK = .5;
const JUMP_HEIGHT = 110;
const JUMP_TIME = .62; // durée en l'air, en secondes
const GRAVITY = 8 * JUMP_HEIGHT / JUMP_TIME ** 2;
const JUMP_SPEED = 4 * JUMP_HEIGHT / JUMP_TIME;
// Élan : avant de décoller, Leme fléchit un instant les genoux (inertie), ELAN secondes.
const ELAN = .16;
// Porter un objet : temps pour le prendre et le poser (secondes), hauteur des mains (modèle),
// distance de l'objet devant lui (modèle) et à laquelle il s'arrête de son centre (pièce).
const PORTER = { prendre: 1, poser: 1, mains: 150, devant: 118, approche: BODY + 46 };
const CAM = { yaw: 40, pitch: 30 };
const VIEW = { cx: 600, cy: 770, scale: 1, width: 1200, height: 1080 };
const PAD = { x: 270, z: 190 };
const SVG_NS = "http://www.w3.org/2000/svg";

// decor (lot 9) : { sol, murs, tapis }, les choix du catalogue catalogues/decors.js.
// porte (lot 12) : l'id de l'écran que porte Lemegéton ; sans lui, pas de garde-robe (la pièce
// d'origine), avec lui, la garde-robe et la case vide de la tête qu'il porte.
/** Murs vus de l'intérieur depuis une caméra de cap yaw (degrés) : ceux du fond, à dessiner. */
export function mursVisibles(yaw = CAM.yaw) {
  const a = yaw * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a);
  return { fond: dz > 1e-6, gauche: dx > 1e-6, droite: dx < -1e-6, devant: dz < -1e-6 };
}

export function scene(robot, decor = DECOR_DEFAUT, porte = null, yaw = CAM.yaw) {
  const vus = mursVisibles(yaw);
  const { K, box, prism, frame } = robot;
  const choix = (liste, id) => liste.find((c) => c.id === id) ?? liste[0];
  const solChoisi = choix(SOLS, decor.sol);
  const murChoisi = choix(MURS, decor.murs);
  const tapisChoisi = choix(TAPIS, decor.tapis);
  const C = {
    wall: murChoisi.couleur, wallDark: "#1c2321", floor: solChoisi.couleur, beige: "#cfc2a3", brown: "#4a3a2c",
    rug: tapisChoisi.couleur, cyan: "#00e5ff", magenta: "#ff3dff",
  };

  // Sol : un plateau épais pour l'effet maquette (en lames de bois dans la pièce d'origine).
  // Il s'étend sous les murs dessinés (de 16) ; vu de la caméra d'origine : comme avant.
  const fx0 = vus.gauche ? -R - 16 : -R, fx1 = vus.droite ? R + 16 : R;
  const fz0 = vus.fond ? -R - 16 : -R, fz1 = vus.devant ? R + 16 : R;
  const floor = box(fx0, fx1, -16, 0, fz0, fz1, C.floor, {
    e1: frame([fx0, 0, fz0], [1, 0, 0], [0, 0, 1], decorSol(solChoisi, R)),
  }, { grain: solChoisi.grain });

  // Murs du fond (la caméra est du côté +x, +z) : papier peint au-dessus d'un lambris en bois.
  const wainscot = (w) => decorMur(murChoisi, w, WALL, K);
  // Affiche Vidéotex et hublot sur le mur du fond.
  const poster = `<g transform="translate(520 96)"><rect width="230" height="160" rx="6" fill="#0a0d0d" stroke="${K.line}" stroke-width="4"/>
<rect x="12" y="12" width="206" height="136" fill="#020606"/>
<text x="115" y="54" font-family="Courier New, monospace" font-size="30" font-weight="700" fill="${C.cyan}" text-anchor="middle" letter-spacing="2">3615</text>
<text x="115" y="88" font-family="Courier New, monospace" font-size="22" font-weight="700" fill="#ffd400" text-anchor="middle" letter-spacing="2">LEMEGETON</text>
<g fill="${C.magenta}">${Array.from({ length: 12 }, (_, i) => `<rect x="${30 + i * 14}" y="${106 + (i % 2) * 6}" width="10" height="10"/>`).join("")}</g>
<text x="115" y="140" font-family="Courier New, monospace" font-size="11" fill="#7dfc9a" text-anchor="middle">CONNEXION ...</text></g>`;
  // Hublot sur l'espace (hublot.js), à la place de l'ancienne fenêtre de nuit.
  const windowArt = hublot(K);
  const backWall = box(-R - 16, R, 0, WALL, -R - 16, -R, C.wall, {
    e0: frame([-R - 16, WALL, -R], [1, 0, 0], [0, -1, 0], `${wainscot(2 * R + 16)}${windowArt}${poster}`),
  });
  // Mur de gauche : fiche technique épinglée et prise murale.
  const sheet = `<g transform="translate(470 120) rotate(-2)"><rect width="200" height="150" fill="#efe8d6" stroke="${K.line}" stroke-width="3"/>
<text x="100" y="30" font-family="Verdana, sans-serif" font-size="15" font-weight="700" fill="#222" text-anchor="middle">LEMEGETON</text>
<text x="100" y="48" font-family="Verdana, sans-serif" font-size="10" fill="${C.magenta}" text-anchor="middle">FICHE TECHNIQUE</text>
<g fill="none" stroke="#555" stroke-width="2"><rect x="30" y="62" width="50" height="40" rx="6"/><rect x="38" y="70" width="34" height="24" rx="3"/><rect x="34" y="104" width="42" height="30" rx="4"/>
<rect x="120" y="62" width="50" height="40" rx="6"/><path d="M120 104h50v30h-50z"/></g><circle cx="100" cy="8" r="6" fill="${K.red}"/></g>
<g transform="translate(160 ${WALL - 190})"><rect width="40" height="56" rx="6" fill="${C.beige}" stroke="${K.line}" stroke-width="3"/><circle cx="14" cy="22" r="4" fill="#333"/><circle cx="26" cy="22" r="4" fill="#333"/></g>`;
  const leftWall = box(-R - 16, -R, 0, WALL, -R, R, C.wall, {
    // Vu de la pièce, la droite de ce mur va vers le fond (-z).
    x1: frame([-R, WALL, R], [0, 0, -1], [0, -1, 0], `${wainscot(2 * R)}${sheet}`),
  });

  // Murs de devant et de droite (vus quand la pièce a tourné) : une écoutille et une consigne.
  const ecoutille = `<g transform="translate(300 ${WALL - 330})"><rect width="200" height="300" rx="40" fill="#40464b" stroke="${K.line}" stroke-width="4"/>
<rect x="16" y="16" width="168" height="268" rx="30" fill="#2b3034" stroke="#6b737a" stroke-width="2"/><circle cx="100" cy="150" r="34" fill="none" stroke="#ffd400" stroke-width="8"/>
<path d="M100 116v68M66 150h68" stroke="#ffd400" stroke-width="6"/><rect x="40" y="250" width="120" height="16" fill="#ffd400"/><path d="M48 250l-8 16M72 250l-8 16M96 250l-8 16M120 250l-8 16M144 250l-8 16M168 250l-8 16" stroke="#111" stroke-width="6"/></g>`;
  const consigne = `<g transform="translate(330 110)"><rect width="200" height="120" rx="6" fill="#0a0d0d" stroke="${K.line}" stroke-width="4"/>
<text x="100" y="40" font-family="Courier New, monospace" font-size="18" font-weight="700" fill="${C.cyan}" text-anchor="middle">PONT ???</text>
<text x="100" y="68" font-family="Courier New, monospace" font-size="12" fill="#ffd400" text-anchor="middle">VAISSEAU INCONNU</text>
<text x="100" y="96" font-family="Courier New, monospace" font-size="11" fill="#7dfc9a" text-anchor="middle">GRAVITE : OK</text></g>`;
  const rightWall = box(R, R + 16, 0, WALL, -R, R, C.wall, {
    x0: frame([R, WALL, -R], [0, 0, 1], [0, -1, 0], `${wainscot(2 * R)}${ecoutille}`),
  });
  const frontWall = box(-R - 16, R + 16, 0, WALL, R, R + 16, C.wall, {
    e2: frame([R + 16, WALL, R], [-1, 0, 0], [0, -1, 0], `${wainscot(2 * R + 32)}${consigne}`),
  });
  // Relief : un cadre de métal en saillie (14 d'épaisseur) autour du hublot et de l'écoutille,
  // la vitre et la porte restent dans le plan du mur, en retrait derrière lui.
  const METAL = "#4a5157", SAILLIE = 14, CADRE = 14;
  const hx0 = -R - 16 + HUBLOT.x, hx1 = hx0 + HUBLOT.w, hy1 = WALL - HUBLOT.y, hy0 = hy1 - HUBLOT.h;
  const zH = [-R, -R + SAILLIE];
  const cadreHublot = [
    box(hx0, hx1, hy1 - CADRE, hy1, ...zH, METAL),
    box(hx0, hx1, hy0, hy0 + CADRE, ...zH, METAL),
    box(hx0, hx0 + CADRE, hy0 + CADRE, hy1 - CADRE, ...zH, METAL),
    box(hx1 - CADRE, hx1, hy0 + CADRE, hy1 - CADRE, ...zH, METAL),
  ];
  const dz0 = -R + 300, dz1 = dz0 + 200, dyHaut = 330, dyBas = 30;
  const xE = [R - SAILLIE, R];
  const cadreEcoutille = [
    box(...xE, dyHaut, dyHaut + CADRE, dz0 - CADRE, dz1 + CADRE, METAL),
    box(...xE, dyBas - CADRE, dyBas, dz0 - CADRE, dz1 + CADRE, METAL),
    box(...xE, dyBas, dyHaut, dz0 - CADRE, dz0, METAL),
    box(...xE, dyBas, dyHaut, dz1, dz1 + CADRE, METAL),
  ];
  const walls = [[vus.fond, [backWall, ...cadreHublot]], [vus.gauche, [leftWall]], [vus.droite, [rightWall, ...cadreEcoutille]], [vus.devant, [frontWall]]].filter(([vu]) => vu).flatMap(([, murs]) => murs);

  // Tapis aux couleurs du personnage et socle de recharge : on marche dessus.
  const rug = tapisChoisi.motif && box(-230, 150, 0, 3, -150, 210, C.rug, {
    e1: frame([-230, 3, -150], [1, 0, 0], [0, 0, 1], decorTapis(tapisChoisi, 380, 360)),
  });
  const pad = box(PAD.x - 70, PAD.x + 70, 0, 10, PAD.z - 70, PAD.z + 70, K.dark, {
    e1: frame([PAD.x - 70, 10, PAD.z - 70], [1, 0, 0], [0, 0, 1], `<circle class="esp-pad-ring" cx="70" cy="70" r="52" fill="none" stroke="${C.cyan}" stroke-width="6" filter="url(#lmg3-glow)"/>
<circle cx="70" cy="70" r="36" fill="${C.cyan}" fill-opacity=".12"/><text x="70" y="128" font-family="Verdana, sans-serif" font-size="11" fill="${C.cyan}" text-anchor="middle" letter-spacing="2">RECHARGE</text>`),
  });

  // Bureau contre le mur du fond, avec un vrai Minitel 1 (beige, clavier rabattu).
  const desk = [
    ...[[156, -404], [374, -404], [156, -276], [374, -276]].map(([x, z]) => box(x, x + 14, 0, 150, z, z + 14, K.wood)),
    box(150, 390, 148, 166, -410, -260, K.wood),
  ];
  const minitelScreen = `<rect x="8" y="8" width="108" height="86" rx="8" fill="#2b2620" stroke="${K.line}" stroke-width="2"/>
<rect x="16" y="15" width="92" height="70" rx="5" fill="#041012"/>
<g font-family="Courier New, monospace" font-weight="700"><text x="24" y="34" font-size="13" fill="${C.cyan}">3615</text><text x="24" y="52" font-size="10" fill="#ffd400">LEMEGETON</text>
<text class="esp-cursor" x="24" y="72" font-size="11" fill="#7dfc9a">&gt;_</text></g>`;
  const minitel = [
    prism([[-292, 166], [-292, 282], [-376, 282], [-392, 266], [-392, 184], [-372, 166]], 205, 325, C.beige, {
      e0: frame([205, 282, -292], [1, 0, 0], [0, -1, 0], minitelScreen),
      e1: frame([205, 282, -376], [1, 0, 0], [0, 0, 1], `<rect x="30" y="10" width="60" height="40" rx="6" fill="#b5a98a" stroke="${K.line}" stroke-width="1.5"/>`),
    }),
    box(208, 322, 166, 174, -292, -238, C.brown, {
      e1: frame([208, 174, -292], [1, 0, 0], [0, 0, 1], `${Array.from({ length: 3 }, (_, r) => Array.from({ length: 9 }, (_, c) => `<rect x="${8 + c * 11}" y="${8 + r * 12}" width="8" height="8" rx="1.5" fill="${c > 6 ? (r === 0 ? K.green : K.orange) : "#2a2622"}"/>`).join("")).join("")}`),
    }),
  ];
  // Caisses empilées dans le coin.
  const crateFace = (w, h, label) => `<g stroke="#5a3b1f" stroke-width="4" fill="none"><rect x="6" y="6" width="${w - 12}" height="${h - 12}"/><path d="M6 6L${w - 6} ${h - 6}"/></g>${label ? `<rect x="${w / 2 - 44}" y="${h / 2 - 14}" width="88" height="28" fill="#efe8d6" stroke="${K.line}" stroke-width="2"/><text x="${w / 2}" y="${h / 2 + 6}" font-family="Verdana, sans-serif" font-size="13" font-weight="700" fill="${K.red}" text-anchor="middle">${label}</text>` : ""}`;
  const crates = [
    box(-400, -270, 0, 130, -400, -270, K.wood, {
      e0: frame([-400, 130, -270], [1, 0, 0], [0, -1, 0], crateFace(130, 130, "FRAGILE")),
      x1: frame([-270, 130, -270], [0, 0, -1], [0, -1, 0], crateFace(130, 130, "")),
    }),
    box(-390, -290, 130, 220, -390, -290, K.wood, {
      e0: frame([-390, 220, -290], [1, 0, 0], [0, -1, 0], crateFace(100, 90, "MINITEL")),
      x1: frame([-290, 220, -290], [0, 0, -1], [0, -1, 0], crateFace(100, 90, "")),
    }),
  ];
  // Plante en pot (pot en bois, feuilles en prismes plats).
  const plant = [
    box(300, 380, 0, 80, -150, -70, K.wood),
    box(304, 376, 78, 84, -146, -74, "#2b2017", undefined, { grain: false }),
    ...[[-20, 0], [18, 4], [0, -22], [4, 20]].map(([dx, dz], i) => prism([[-110 + dz - 6, 84], [-110 + dz + 6, 84], [-110 + dz + 4, 170 + i * 12], [-110 + dz - 4, 170 + i * 12]], 340 + dx - 14, 340 + dx + 14, "#3f7a3a")),
  ];

  // Garde-robe de têtes (lot 12) contre le mur de gauche : une case par type d'écran.
  const m = GARDE_ROBE.meuble;
  const gardeRobe = porte === null ? null : [
    box(m.x0, m.x1, 0, m.hauteur, m.z0, m.z1, K.wood, {
      x1: frame([m.x1, m.hauteur, m.z1], [0, 0, -1], [0, -1, 0], dessinerMeuble(ECRANS, porte, K, { ...m, largeur: m.z1 - m.z0 })),
    }),
    box(m.x0, m.x1 + 8, m.hauteur, m.hauteur + 14, m.z0 - 8, m.z1 + 8, K.wood),
  ];

  return {
    floor: [floor, ...(rug ? [rug] : []), pad],
    walls,
    objects: [
      { parts: [...desk, ...minitel], solid: [150, 390, -R, -255] },
      { parts: crates, solid: [-R, -270, -R, -270] },
      { parts: plant, solid: [300, 380, -150, -70] },
      ...(gardeRobe ? [{ parts: gardeRobe, solid: [m.x0, m.x1, m.z0, m.z1] }] : []),
    ],
  };
}

export async function attach({ svg, button, figure, reduced }) {
  let cam = robot.camera(CAM.yaw, CAM.pitch, VIEW);
  const draw = (parts) => parts.map((part) => robot.drawPart(part, cam)).join("");
  // La caméra ne bouge pas : sol, murs et meubles se dessinent une fois pour toutes.
  // Plateau d'abord, murs ensuite (ils couvrent le bord du plateau), puis tapis et socle.
  const dessinerBase = (piece) => draw([piece.floor[0]]) + draw(piece.walls) + draw(piece.floor.slice(1));
  const dessinerObjets = (piece) => piece.objects.map((object) => ({ ...object, svg: draw(object.parts), depth: groupDepth(object.parts, cam) }));
  // Redessinés quand le décor ou la tête portée changent (appliquerDecor) ; les meubles, eux, ne bougent pas.
  let base = "";
  let objects = dessinerObjets(scene(robot, DECOR_DEFAUT, ECRAN_DEFAUT, CAM.yaw));
  // Meubles fixes de la pièce (leurs rectangles au sol) : les objets posés ne peuvent pas y aller.
  let meublesFixes = objects.map((o) => o.solid);
  const outils = { box: robot.box, frame: robot.frame, K: robot.K };
  // Objets posés (lot 11) : ceux du catalogue, à une place libre (sinon laissés de côté au dessin) ;
  // celui que l'on déplace n'est pas dessiné. Chacun porte data-objet (son rang dans etat.objets).
  function dessinerPoses() {
    const pris = [...meublesFixes];
    const liste = [];
    etat.objets.forEach((place, i) => {
      const objet = OBJETS.find((o) => o.id === place.id);
      if (!objet || i === pose.deplace || i === transport?.i) return;
      const rect = emprise(objet, place, R);
      if (!libre(rect, { R, occupes: pris }).ok) return;
      pris.push(rect);
      const parts = piecesObjet(objet, place, R, outils);
      liste.push({ parts, solid: rect, index: i, svg: `<g data-objet="${i}">${draw(parts)}</g>`, depth: groupDepth(parts, cam) });
    });
    return liste;
  }
  // Pose en cours : l'objet à poser, son quart de tour, le rang de celui qu'on déplace, la place survolée.
  const pose = { objet: null, r: 0, deplace: null, survol: null };
  // Objet que Leme porte (voir lancerPorte), ou null.
  let transport = null;

  svg.setAttribute("viewBox", `0 0 ${VIEW.width} ${VIEW.height}`);
  svg.classList.add("esp");
  const layer = (name) => {
    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", name);
    return g;
  };
  const back = layer("esp-back");
  const front = layer("esp-front");
  svg.querySelector(".lmg3-under").before(back);
  // Sol et murs à part, réécrits seulement quand le décor change : les animations du hublot
  // (hublot.js) y tournent sans repartir de zéro à chaque image.
  const fond = layer("esp-fond");
  back.before(fond);
  // Ombres portées (ombres.js) : sur le sol et les murs, sous les objets et le robot.
  const ombres = layer("esp-ombres");
  ombres.setAttribute("pointer-events", "none");
  back.before(ombres);
  ombres.innerHTML = `<defs></defs><g></g>`;
  let ombresFixes = null; // tracés des meubles au plafonnier, gardés tant que rien ne bouge
  svg.querySelector(".lmg3-over").after(front);
  // Nuit (lot 5) : par-dessus tout ; rien n'y est dessiné tant que la lumière est allumée.
  const nuit = layer("esp-nuit");
  nuit.innerHTML = nuitDefinitions(VIEW);
  nuit.setAttribute("display", "none");
  nuit.setAttribute("pointer-events", "none");
  front.after(nuit);
  // Effets des emotes (cœurs, étincelles…), par-dessus la nuit : ils brillent dans le noir.
  const effetsLayer = layer("esp-effets");
  effetsLayer.setAttribute("pointer-events", "none");
  // Jauge d'énergie, tout en haut (redessinée quand le pourcentage ou la recharge changent).
  const jaugeLayer = layer("esp-energie");
  jaugeLayer.setAttribute("pointer-events", "none");
  nuit.after(effetsLayer);
  const poserSourcesFixes = () => {
    const fixes = sourcesFixes(cam, { R, WALL, PAD, pitch: CAM.pitch, hublot: mursVisibles(CAM.yaw).fond });
    nuit.querySelector(".esp-trous-fixes").innerHTML = fixes.trous;
    nuit.querySelector(".esp-lueurs-fixes").innerHTML = fixes.lueurs;
  };
  poserSourcesFixes();
  const trousRobot = nuit.querySelector(".esp-trous-robot");
  const lueursRobot = nuit.querySelector(".esp-lueurs-robot");
  const voile = nuit.querySelector(".esp-voile");
  const style = document.createElementNS(SVG_NS, "style");
  style.textContent = `.esp .esp-pad-ring{animation:esp-pad 2.4s ease-in-out infinite}@keyframes esp-pad{50%{opacity:.45}}
.esp .esp-cursor{animation:esp-blink 1s steps(1,end) infinite}@keyframes esp-blink{50%{opacity:0}}
.esp .esp-target{animation:esp-target 1s ease-out infinite;transform-box:fill-box;transform-origin:center}@keyframes esp-target{from{transform:scale(.5);opacity:1}to{transform:scale(1.2);opacity:0}}
${styleHublot()}
${styleEnergie()}
.esp .lmg3-shadow{opacity:.14}
.lmg3-appui .lmg3-bouton{fill:#ffcfc9;transform-box:fill-box;transform-origin:center;transform:scale(.8)}.lmg3-appui .lmg3-led{fill:#fff;filter:url(#lmg3-glow)}
@media (prefers-reduced-motion:reduce){.esp,.esp *{animation:none!important}}`;
  svg.prepend(style);
  // Types d'écran (lot 6) : une feuille de style et des éléments ajoutés à la vitre.
  const styleEcrans = document.createElementNS(SVG_NS, "style");
  styleEcrans.textContent = ecranStyle(ECRANS);
  svg.prepend(styleEcrans);
  const vitre = svg.querySelector(".lmg3-screen > g");
  vitre?.insertAdjacentHTML("beforeend", ecranExtras(ECRANS));

  const blocked = (x, z) => {
    if (Math.abs(x) > R - BODY + 30 || Math.abs(z) > R - BODY + 30) return true;
    if (x < -R + BODY || z < -R + BODY) return true;
    return objects.some(({ solid: [x0, x1, z0, z1] }) => x > x0 - BODY && x < x1 + BODY && z > z0 - BODY && z < z1 + BODY);
  };

  // État sauvegardé (etat.js) : le robot reprend sa dernière place, si elle est libre.
  const lu = charger();
  let etat = lu.etat;
  objects = [...objects, ...dessinerPoses()];
  if (blocked(etat.robot.x, etat.robot.z)) {
    const { x, z, cap } = etatParDefaut().robot;
    etat = { ...etat, robot: { ...etat.robot, x, z, cap } };
  }
  const state = { x: etat.robot.x, z: etat.robot.z, heading: etat.robot.cap, walk: 0, phase: 0, target: null, keys: new Set(), last: 0, visible: true, onPad: false, energie: lireEnergie(),
    run: 0, crouch: 0, crouchToggle: false, squash: 0, elan: 0, y: 0, vy: 0, apesanteur: 0, lev: 0,
    pieds: piedsDe(etat.robot.pieds).id, roues: piedsDe(etat.robot.pieds).roues ? 1 : 0, roule: 0, v: 0, penche: 0,
    // Rétroréacteurs : tuyères sorties, puissance des flammes, coup de gaz, secondes sans rien faire, panne sèche.
    jets: piedsDe(etat.robot.pieds).vol ? 1 : 0, poussee: 0, gaz: 0, repos: 0, panne: false,
    // Patins : sortis (0 à 1), amplitude de la foulée.
    patins: piedsDe(etat.robot.pieds).patins ? 1 : 0, foulee: 0,
    regard: regardInitial(), suivi: ETATS.libre, stillSince: 0, pointer: null, yeux: null,
    nuit: etat.lumiere ? 0 : 1, emote: null, geste: reposEmote() };
  const mood = figure.querySelector("[data-robot-mood]");
  const restingText = mood?.textContent ?? "";
  const tell = (text) => { if (mood && !svg.classList.contains("lmg-truescreen")) mood.textContent = text; };
  if (lu.statut === "ok" || lu.statut === "migre") tell("Lemegéton reprend la place où vous l’aviez laissé.");
  else if (lu.statut === "plus-recent") tell("Une version plus récente de l’atelier est ouverte ailleurs : rien ne sera enregistré ici.");

  // Enregistre la place du robot quand il s'arrête et quand on quitte la page.
  let ecriture = lu.ecriture;
  // L'état du moment : la place du robot et la lumière viennent de l'animation.
  const etatCourant = () => ({ ...etat, lumiere: state.lumiere, robot: { ...etat.robot, x: Math.round(state.x), z: Math.round(state.z), cap: Math.round(state.heading), pieds: state.pieds } });
  const enregistrer = () => {
    if (!ecriture || state.oubli) return;
    etat = etatCourant();
    sauver(etat);
  };
  addEventListener("pagehide", enregistrer);
  addEventListener("pagehide", () => ecrireEnergie(state.energie));
  document.addEventListener("visibilitychange", () => { if (document.hidden) enregistrer(); });

  button.addEventListener("click", (event) => {
    if (event.target.closest?.(".lmg3-under, .lmg3-over, .lmg3-screen")) {
      // Clic sur lui : humeur (robot.js) ; mais pendant sa lecture, les pages s'envolent vers vous.
      if (state.emote?.e.id === LECTURE.id) {
        event.stopImmediatePropagation();
        event.preventDefault();
        volerPages();
      }
      return;
    }
    event.stopImmediatePropagation();
    event.preventDefault();
    // Pendant sa lecture, un clic n'importe où dans la pièce fait aussi s'envoler les pages.
    if (state.emote?.e.id === LECTURE.id && !pose.objet) { volerPages(); return; }
    const { x, z } = pointDuSol(event, svg, CAM.yaw, CAM.pitch, VIEW);
    // Objets (lot 11) : en pose, le clic pose ; sinon, un clic sur un objet posé le choisit.
    if (pose.objet) { poser(x, z); return; }
    const touche = event.target.closest?.("[data-objet]");
    if (touche) { choisirObjet(Number(touche.dataset.objet)); return; }
    if (choisi !== null) choisirObjet(null);
    if (Math.abs(x) <= R && Math.abs(z) <= R) {
      annulerGarde();
      annulerPorte();
      state.target = { x: Math.max(-R + BODY, Math.min(R - BODY + 30, x)), z: Math.max(-R + BODY, Math.min(R - BODY + 30, z)) };
      arreterEmote();
      wake();
    }
  }, true);
  const crouchChip = figure.querySelector("[data-espace-accroupi]");
  const crouching = () => state.crouchToggle || state.keys.has("crouch");
  const markCrouch = () => crouchChip?.setAttribute("aria-pressed", String(crouching()));
  // Saut : seulement depuis le sol ; la hauteur et la gravité donnent JUMP_TIME en l'air.
  const jump = () => {
    if (state.energie <= ENERGIE.vide) { tell("Plus assez d’énergie pour sauter… direction le socle RECHARGE."); return; }
    if (state.jets >= 1 && piedsDe(state.pieds).vol && !state.apesanteur && !(state.garde && state.garde.phase !== "aller")) {
      // En vol : un coup de gaz.
      if (state.gaz > .3) return;
      state.gaz = 1;
      state.repos = 0;
      state.energie = Math.max(0, state.energie - ENERGIE.saut);
      wake();
      return;
    }
    if (state.y > 0 || state.vy > 0 || state.elan > 0 || state.apesanteur) return;
    // Élan : il fléchit d'abord (tick décolle à la fin) ; aussitôt avec le mouvement réduit.
    if (reduced.matches) state.vy = JUMP_SPEED;
    else state.elan = ELAN;
    wake();
  };
  const toggleCrouch = () => {
    state.crouchToggle = !state.crouchToggle;
    markCrouch();
    wake();
  };
  // Pieds (issue #48, catalogues/pieds.js) ; tick() fait la transformation. Un bouton par modèle
  // (un second appui rend ses jambes) ; P passe au suivant.
  const piedsChips = [...figure.querySelectorAll("[data-espace-pieds]")];
  const marquerPieds = () => piedsChips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.espacePieds === state.pieds)));
  marquerPieds();
  const changerPieds = (id) => {
    const p = piedsDe(id === state.pieds ? PIEDS[0].id : id);
    state.pieds = p.id;
    state.repos = 0;
    marquerPieds();
    tell(p.texte);
    state.oubli = false;
    enregistrer();
    wake();
  };
  // Hauteur dont le haut du corps descend : accroupi et jambes rétractées.
  const descendu = (accroupi) => robot.descente(accroupi, state.roues, state.jets, state.patins);
  // Suivi du regard (lot 2) : actif d'un clic sur le bouton ou de R, coupé au clic suivant ou par
  // Échap ; la curiosité (après l'immobilité) se décide dans tick().
  const regardChip = figure.querySelector("[data-espace-regard]");
  const setSuivi = (suivi) => {
    if (suivi === state.suivi) return;
    state.suivi = suivi;
    regardChip?.setAttribute("aria-pressed", String(suivi === ETATS.actif));
    tell(suivi === ETATS.actif ? "Lemegéton suit le pointeur du regard (R ou Échap pour arrêter)."
      : suivi === ETATS.curiosite ? "Lemegéton s’ennuie un peu : il suit le pointeur, par curiosité." : restingText);
    wake();
  };
  // Emotes (lot 8) : une à la fois ; marcher, sauter, s'accroupir ou cliquer le sol l'interrompt.
  const emoteChips = [];
  const marquerEmote = () => emoteChips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.emote === state.emote?.e.id)));
  const jouerEmote = (e) => {
    annulerGarde();
    state.target = null;
    state.emote = { e, t0: performance.now() };
    svg.dispatchEvent(new CustomEvent("lmg-humeur", { detail: { emotion: e.visage, duree: e.duree * 1000 } }));
    tell(e.texte);
    marquerEmote();
    wake();
  };
  // Pages volées : la double page qu'il lisait jaillit vers vous ; il se tourne vers l'écran.
  const volerPages = () => {
    const double = etatLecture((performance.now() - state.emote.t0) / 1000, LECTURE.duree).double;
    jouerEmote(PAGES_VOLEES);
    state.emote.double = double;
  };
  const arreterEmote = (fini = false) => {
    if (!state.emote) return;
    state.emote = null;
    if (!fini) svg.dispatchEvent(new CustomEvent("lmg-humeur", { detail: { emotion: "joy" } }));
    tell(restingText);
    marquerEmote();
  };
  const menu = figure.querySelector("[data-espace-emotes]");
  if (menu) {
    for (const e of EMOTES) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.dataset.emote = e.id;
      chip.textContent = e.label;
      chip.title = `Touche ${e.touche}`;
      chip.setAttribute("aria-pressed", "false");
      chip.addEventListener("click", () => {
        if (state.emote?.e.id === e.id) arreterEmote(); else jouerEmote(e);
        button.focus({ preventScroll: true });
      });
      menu.append(chip);
      emoteChips.push(chip);
    }
    menu.hidden = false;
  }
  const toggleRegard = () => setSuivi(state.suivi === ETATS.actif ? ETATS.libre : ETATS.actif);
  // Type d'écran (lot 6) : boutons ou E ; enregistré tout de suite.
  const ecranChips = [];
  const ecranDe = (id) => ECRANS.find((e) => e.id === id) ?? ECRANS.find((e) => e.id === ECRAN_DEFAUT);
  let ecran = ecranDe(etat.robot.ecran);
  const appliquerEcran = () => {
    if (ecran.id === ECRAN_DEFAUT) delete svg.dataset.ecran; else svg.dataset.ecran = ecran.id;
    ecranChips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.ecran === ecran.id)));
  };
  // Porter une tête : l'écran change tout de suite, et sa case de la garde-robe se vide.
  const porterEcran = (id, texte = null) => {
    ecran = ecranDe(id);
    appliquerEcran();
    if (texte !== null) tell(texte);
    etat = { ...etat, robot: { ...etat.robot, ecran: ecran.id } };
    state.oubli = false;
    enregistrer();
    appliquerDecor(false);
    wake();
  };
  // Garde-robe (lot 12) : choisir un écran envoie Leme au meuble (aller, tourner, échange, retour) ;
  // avec le mouvement réduit, il change de tête sur place. Bouger, cliquer le sol ou jouer une
  // emote annule le changement tant que la tête n'est pas changée.
  const choisirEcran = (id) => {
    const voulu = ecranDe(id);
    if (reduced.matches) { porterEcran(voulu.id, voulu.texte); return; }
    if (state.garde) {
      if (state.garde.porte) return; // la tête est déjà changée : il finit son geste
      state.garde.id = voulu.id;
      tell(`Lemegéton prendra plutôt la tête « ${voulu.label} ».`);
      return;
    }
    if (voulu.id === ecran.id) { tell(`Lemegéton porte déjà la tête « ${voulu.label} ».`); return; }
    arreterEmote();
    setSuivi(ETATS.libre);
    state.crouchToggle = false;
    markCrouch();
    state.garde = { id: voulu.id, phase: "aller", porte: false, t0: 0 };
    state.target = { ...GARDE_ROBE.devant };
    tell(`Lemegéton va chercher la tête « ${voulu.label} » à la garde-robe.`);
    wake();
  };
  function annulerGarde(texte = "Changement de tête abandonné.") {
    if (!state.garde) return;
    const avant = state.garde;
    state.garde = null;
    if (avant.phase === "aller") state.target = null;
    if (!avant.porte) tell(texte);
  }
  const menuEcrans = figure.querySelector("[data-espace-ecrans]");
  if (menuEcrans) {
    for (const e of ECRANS) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.dataset.ecran = e.id;
      chip.textContent = e.label;
      chip.title = "Lemegéton va changer de tête à la garde-robe";
      chip.addEventListener("click", () => { choisirEcran(e.id); button.focus({ preventScroll: true }); });
      menuEcrans.append(chip);
      ecranChips.push(chip);
    }
    menuEcrans.hidden = false;
  }
  appliquerEcran();
  // Clavier du torse (lot 7) : un bouton par mode, et « Auto » (Leme choisit ; un choix de votre
  // part est respecté AUTO.respect secondes). Enregistré tout de suite.
  const modeDe = (id) => MODES.find((m) => m.id === id) ?? MODES.find((m) => m.id === CLAVIER_DEFAUT);
  const clavier = { mode: modeDe(etat.robot.clavier.mode).id, auto: etat.robot.clavier.auto, prochain: 0, respecte: 0 };
  const frappes = { lettres: new Map(), fonction: new Map() };
  const clavierChips = [];
  const marquerClavier = () => clavierChips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.clavier === "auto" ? clavier.auto : chip.dataset.clavier === clavier.mode)));
  const enregistrerClavier = () => {
    etat = { ...etat, robot: { ...etat.robot, clavier: { mode: clavier.mode, auto: clavier.auto } } };
    state.oubli = false;
    enregistrer();
  };
  const choisirClavier = (id) => {
    clavier.mode = modeDe(id).id;
    const t = performance.now() / 1000;
    if (clavier.auto) {
      clavier.respecte = t + AUTO.respect;
      tell(`${modeDe(id).texte} Lemegéton respecte votre choix pendant ${AUTO.respect} s, puis reprend la main.`);
    } else tell(modeDe(id).texte);
    frappes.lettres.clear();
    frappes.fonction.clear();
    marquerClavier();
    enregistrerClavier();
    wake();
  };
  const basculerAuto = () => {
    clavier.auto = !clavier.auto;
    clavier.prochain = performance.now() / 1000 + 2;
    clavier.respecte = 0;
    tell(clavier.auto ? "Clavier en mode auto : Lemegéton choisit lui-même." : "Mode auto coupé : le clavier garde son mode.");
    marquerClavier();
    enregistrerClavier();
    wake();
  };
  const menuClaviers = figure.querySelector("[data-espace-claviers]");
  if (menuClaviers) {
    for (const m of [...MODES, { id: "auto", label: "Auto" }]) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.dataset.clavier = m.id;
      chip.textContent = m.label;
      chip.addEventListener("click", () => { if (m.id === "auto") basculerAuto(); else choisirClavier(m.id); button.focus({ preventScroll: true }); });
      menuClaviers.append(chip);
      clavierChips.push(chip);
    }
    menuClaviers.hidden = false;
  }
  marquerClavier();
  // Simulation : les touches tapées sur la page (quand elle a le focus) enfoncent celles du
  // torse. Seuls l'indice de la touche et l'instant sont gardés, le temps de l'animation ; la
  // barre d'espace (qui fait sauter) et les touches de modification n'y sont pas.
  document.addEventListener("keydown", (event) => {
    if (modeDe(clavier.mode).type !== "simulation" || event.key === " " || ["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "Tab"].includes(event.key)) return;
    const t = performance.now() / 1000;
    const fonction = FONCTION[event.key];
    if (fonction) frappes.fonction.set(fonction.touche, t);
    else frappes.lettres.set(toucheDe(event.key, modeDe("lettres").texte_touches), t);
    wake();
  });
  // Antenne : la boule de verre, en mode, couleur et luminosité. Enregistrée comme le clavier.
  const antenneChips = [];
  let champsAntenne = null;
  const marquerAntenne = () => {
    const a = etat.robot.antenne;
    antenneChips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.antenne === modeAntenne(a.mode).id)));
    champsAntenne?.(a);
  };
  const changerAntenne = (antenne) => {
    etat = { ...etat, robot: { ...etat.robot, antenne } };
    state.oubli = false;
    marquerAntenne();
    enregistrer();
    wake();
  };
  const menuAntenne = figure.querySelector("[data-espace-antenne]");
  if (menuAntenne) {
    for (const m of ANTENNES) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.dataset.antenne = m.id;
      chip.textContent = m.type === "eteinte" ? "Antenne éteinte" : m.label;
      chip.addEventListener("click", () => { changerAntenne({ ...etat.robot.antenne, mode: m.id }); tell(m.texte); button.focus({ preventScroll: true }); });
      menuAntenne.append(chip);
      antenneChips.push(chip);
    }
    champsAntenne = reglagesAntenne(menuAntenne, () => etat.robot.antenne, changerAntenne);
    menuAntenne.hidden = false;
  }
  marquerAntenne();
  // Sans mouvement, rien ne redessine la pièce quand l'humeur change : l'antenne le demande.
  new MutationObserver(() => { if (etat.robot.antenne.mode === "humeur") wake(); }).observe(svg, { attributeFilter: ["data-emotion"] });
  // Décor (lot 9) : un bouton par choix, une graine à taper, le hasard, la pièce d'origine, et
  // « Leme décore » (coupé par défaut). Enregistré tout de suite.
  const decorChips = [];
  const zoneDecor = figure.querySelector("[data-espace-decor]");
  let champGraine = null;
  let decorateurChip = null;
  const decorateur = { prochain: 0 };
  const repousserDecorateur = () => {
    decorateur.prochain = performance.now() / 1000 + DECORATEUR.duree[0] + Math.random() * (DECORATEUR.duree[1] - DECORATEUR.duree[0]);
  };
  const appliquerDecor = (reveiller = true) => {
    const piece = scene(robot, etat.decor, ecran.id, CAM.yaw);
    base = dessinerBase(piece);
    fond.innerHTML = base;
    const meubles = dessinerObjets(piece);
    meublesFixes = meubles.map((o) => o.solid);
    objects = [...meubles, ...dessinerPoses()];
    decorChips.forEach((chip) => chip.setAttribute("aria-pressed", String(etat.decor[chip.dataset.famille] === chip.dataset.choix)));
    if (champGraine && document.activeElement !== champGraine) champGraine.value = etat.decor.graine ?? "";
    decorateurChip?.setAttribute("aria-pressed", String(etat.decorateur));
    if (reveiller) wake();
  };
  const changerDecor = (decor, texte) => {
    etat = { ...etat, decor };
    state.oubli = false;
    enregistrer();
    appliquerDecor();
    marquerDeCote();
    repousserDecorateur();
    tell(texte);
  };
  const semer = (graine, texte = `Pièce de la graine ${graine}.`) => changerDecor({ graine, ...decorDeGraine(FAMILLES, graine) }, texte);
  if (zoneDecor) {
    const rangee = () => {
      const div = document.createElement("div");
      div.className = "page-card__row";
      zoneDecor.append(div);
      return div;
    };
    const etiquette = (texte, rang) => {
      const span = document.createElement("span");
      span.className = "page-card__label";
      span.textContent = texte;
      rang.append(span);
    };
    const bouton = (texte, rang, action) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.textContent = texte;
      chip.addEventListener("click", action);
      rang.append(chip);
      return chip;
    };
    for (const famille of FAMILLES) {
      const rang = rangee();
      etiquette(famille.label, rang);
      for (const c of famille.choix) {
        const chip = bouton(c.label, rang, () => {
          changerDecor({ ...etat.decor, graine: null, [famille.cle]: c.id }, `${famille.label} : ${c.label.toLowerCase()}.`);
        });
        chip.dataset.famille = famille.cle;
        chip.dataset.choix = c.id;
        decorChips.push(chip);
      }
    }
    const rang = rangee();
    etiquette("Graine", rang);
    champGraine = document.createElement("input");
    champGraine.className = "page-card__graine";
    champGraine.type = "text";
    champGraine.maxLength = 16;
    champGraine.placeholder = "LMG-XXXX-XXXX";
    champGraine.spellcheck = false;
    champGraine.autocomplete = "off";
    champGraine.setAttribute("aria-label", "Graine de la pièce");
    const planter = () => {
      const graine = normaliserGraine(champGraine.value);
      if (graine) semer(graine);
      else tell("Une graine s’écrit LMG- puis deux fois quatre signes (chiffres de 2 à 9, lettres sans I, L, O ni U).");
    };
    champGraine.addEventListener("keydown", (event) => { if (event.key === "Enter") planter(); });
    rang.append(champGraine);
    bouton("Semer", rang, planter);
    bouton("Au hasard", rang, () => semer(nouvelleGraine()));
    bouton("Pièce d’origine", rang, () => changerDecor({ graine: null, ...DECOR_DEFAUT }, "La pièce d’origine."));
    decorateurChip = bouton("Leme décore", rang, () => {
      etat = { ...etat, decorateur: !etat.decorateur };
      state.oubli = false;
      enregistrer();
      repousserDecorateur();
      tell(etat.decorateur ? "Lemegéton redécorera la pièce de temps en temps, quand il ne bouge pas." : "Lemegéton ne touche plus au décor.");
      appliquerDecor();
    });
    zoneDecor.hidden = false;
  }
  // Leme décorateur : à l'arrêt seulement, et pas pendant une emote ; il fête son nouveau décor.
  repousserDecorateur();
  setInterval(() => {
    if (!etat.decorateur || document.hidden || !state.visible) return;
    if (state.keys.size || state.target || state.emote || state.garde || transport || state.y > 0 || state.walk > .01) return;
    if (performance.now() / 1000 < decorateur.prochain) return;
    const graine = nouvelleGraine();
    const tada = EMOTES.find((e) => e.id === "tada");
    if (tada) jouerEmote(tada);
    semer(graine, `Lemegéton redécore la pièce (graine ${graine}).`);
  }, 1000);
  appliquerDecor(false); // (la boucle d'animation n'existe pas encore)
  // Objets (lot 11) : inventaire (un bouton par objet du catalogue, verrouillé s'il reste à
  // gagner), pose sur la grille, objet choisi (déplacer, tourner, ranger). Enregistrés tout de suite.
  const zoneObjets = figure.querySelector("[data-espace-objets]");
  const zoneChoisi = figure.querySelector("[data-espace-objet]");
  const objetChips = [];
  let choisi = null; // rang dans etat.objets de l'objet choisi
  let possedes = gagnes();
  const RAISONS = { dehors: "il dépasse de la pièce", meuble: "la place est prise", passage: "il faut laisser de la place à Lemegéton (lui, le socle, la garde-robe et le centre)" };
  const rectPad = [PAD.x - 70, PAD.x + 70, PAD.z - 70, PAD.z + 70];
  // Une place est-elle libre ? (sauf le rang exclu : l'objet que l'on déplace ou tourne)
  const placeLibre = (objet, place, exclu = null) => {
    const autres = objects.filter((o) => o.index !== undefined && o.index !== exclu).map((o) => o.solid);
    return libre(emprise(objet, place, R), {
      R, occupes: [...meublesFixes, ...autres, rectPad],
      cercles: [{ x: state.x, z: state.z, r: BODY + 6 }, { ...GARDE_ROBE.devant, r: BODY }, { x: 0, z: 40, r: BODY }],
    });
  };
  const redessinerObjets = () => { appliquerDecor(); marquerObjets(); };
  const enregistrerObjets = (objets) => {
    etat = { ...etat, objets };
    state.oubli = false;
    enregistrer();
    redessinerObjets();
  };
  function marquerObjets() {
    objetChips.forEach((chip) => {
      const objet = OBJETS.find((o) => o.id === chip.dataset.objet);
      const a = possede(objet, possedes);
      chip.setAttribute("aria-pressed", String(pose.objet?.id === objet.id && pose.deplace === null));
      chip.setAttribute("aria-disabled", String(!a));
      chip.textContent = a ? objet.label : `${objet.label} · à gagner`;
      chip.title = a ? `Poser : ${objet.label}` : "Objet à gagner";
    });
    if (!zoneChoisi) return;
    zoneChoisi.replaceChildren();
    const objetDe = (i) => OBJETS.find((o) => o.id === etat.objets[i]?.id);
    const titre = pose.objet ? `Poser : ${pose.objet.label}` : choisi !== null && objetDe(choisi) ? objetDe(choisi).label : null;
    zoneChoisi.hidden = !titre;
    if (!titre) return;
    const span = document.createElement("span");
    span.className = "page-card__label";
    span.textContent = titre;
    zoneChoisi.append(span);
    const bouton = (texte, action) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.textContent = texte;
      chip.addEventListener("click", () => { action(); button.focus({ preventScroll: true }); });
      zoneChoisi.append(chip);
    };
    bouton("Tourner (T)", tourner);
    if (pose.objet) bouton("Annuler (Échap)", () => { finirPose(); tell(restingText); });
    else {
      bouton("Déplacer", () => commencerPose(objetDe(choisi), choisi));
      bouton("Lemegéton le porte", () => {
        const objet = objetDe(choisi);
        if (objet.taille[0] * objet.taille[1] > 1) { tell(`${objet.label} : trop lourd pour lui, il ne porte que les objets d’une case.`); return; }
        commencerPose(objet, choisi);
        pose.porteur = true;
        tell(`Cliquez où Lemegéton doit porter « ${objet.label} » ; T pour le tourner, Échap pour annuler.`);
      });
      bouton("Ranger", () => {
        const objet = objetDe(choisi);
        const i = choisi;
        choisi = null;
        enregistrerObjets(etat.objets.filter((_, n) => n !== i));
        tell(`Rangé dans l’inventaire : ${objet.label}.`);
      });
      bouton("Fermer", () => choisirObjet(null));
    }
  }
  function choisirObjet(i) {
    choisi = i;
    if (i !== null) {
      const objet = OBJETS.find((o) => o.id === etat.objets[i]?.id);
      tell(`${objet.label} : Déplacer, Tourner (T) ou Ranger.`);
    }
    marquerObjets();
  }
  function commencerPose(objet, deplace = null) {
    if (!objet) return;
    if (deplace === null && etat.objets.length >= MAX_OBJETS) { tell(`La pièce est pleine (${MAX_OBJETS} objets) : rangez-en un d’abord.`); return; }
    Object.assign(pose, { objet, deplace, porteur: false, r: deplace === null ? 0 : etat.objets[deplace].r, survol: null });
    choisi = null;
    tell(`Cliquez sur le sol pour poser « ${pose.objet.label} » ; T pour le tourner, Échap pour annuler.`);
    redessinerObjets();
  }
  function finirPose() {
    if (!pose.objet) return;
    Object.assign(pose, { objet: null, deplace: null, porteur: false, survol: null });
    redessinerObjets();
  }
  // Porter : { i (rang), objet, depart, arrivee (places), phase : aller, prendre, porter, poser ; t0,
  // cap0 (son cap quand il l'a soulevé), haut (0 à 1 : l'objet décollé du sol) }.
  const centreDe = (objet, place) => {
    const [x0, x1, z0, z1] = emprise(objet, place, R);
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  };
  const approche = (c) => {
    const dx = state.x - c.x, dz = state.z - c.z, d = Math.hypot(dx, dz) || 1;
    return { x: c.x + dx / d * PORTER.approche, z: c.z + dz / d * PORTER.approche };
  };
  function lancerPorte(i, arrivee) {
    const objet = pose.objet;
    Object.assign(pose, { objet: null, deplace: null, porteur: false, survol: null });
    annulerGarde();
    arreterEmote();
    transport = { i, objet, depart: etat.objets[i], arrivee, phase: "aller", t0: 0, cap0: 0, haut: 0 };
    state.target = approche(centreDe(objet, etat.objets[i]));
    redessinerObjets();
    tell(`Lemegéton va chercher « ${objet.label} ».`);
    wake();
  }
  function annulerPorte(texte = "Lemegéton repose l’objet là où il était.") {
    if (!transport) return;
    const { i, arrivee, phase } = transport;
    transport = null;
    if (phase === "poser") enregistrerObjets(etat.objets.map((o, n) => (n === i ? arrivee : o)));
    else redessinerObjets();
    tell(texte);
  }
  function poser(x, z) {
    const place = placeVers(pose.objet, x, z, pose.r, R);
    const verdict = placeLibre(pose.objet, place, pose.deplace);
    if (!verdict.ok) { tell(`Pas ici : ${RAISONS[verdict.raison]}.`); return; }
    if (pose.porteur) { lancerPorte(pose.deplace, place); return; }
    const { label } = pose.objet;
    const objets = pose.deplace === null ? [...etat.objets, place] : etat.objets.map((o, n) => (n === pose.deplace ? place : o));
    Object.assign(pose, { objet: null, deplace: null, survol: null });
    enregistrerObjets(objets);
    tell(`Posé : ${label}.`);
  }
  function tourner() {
    if (pose.objet) {
      pose.r = (pose.r + 1) % 4;
      if (pose.survol) pose.survol = { ...placeVers(pose.objet, pose.survol.cx, pose.survol.cz, pose.r, R), cx: pose.survol.cx, cz: pose.survol.cz };
      wake();
      return;
    }
    if (choisi === null) return;
    const place = etat.objets[choisi];
    const objet = OBJETS.find((o) => o.id === place.id);
    const tourne = { ...place, r: (place.r + 1) % 4 };
    const verdict = placeLibre(objet, tourne, choisi);
    if (!verdict.ok) { tell(`Il ne peut pas tourner ici : ${RAISONS[verdict.raison]}.`); return; }
    enregistrerObjets(etat.objets.map((o, n) => (n === choisi ? tourne : o)));
  }
  if (zoneObjets) {
    const etiquette = document.createElement("span");
    etiquette.className = "page-card__label";
    etiquette.textContent = "Objets";
    zoneObjets.append(etiquette);
    for (const objet of [...OBJETS].sort((a, b) => (a.origine === b.origine ? 0 : a.origine === "base" ? -1 : 1))) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.dataset.objet = objet.id;
      chip.addEventListener("click", () => {
        if (!possede(objet, possedes)) tell(`${objet.label} : un objet à gagner, pas encore dans votre inventaire.`);
        else if (pose.objet?.id === objet.id && pose.deplace === null) { finirPose(); tell(restingText); }
        else commencerPose(objet);
        button.focus({ preventScroll: true });
      });
      zoneObjets.append(chip);
      objetChips.push(chip);
    }
    const tout = document.createElement("button");
    tout.type = "button";
    tout.className = "robot-chip";
    tout.textContent = "Tout ranger";
    tout.addEventListener("click", () => {
      if (!etat.objets.length) { tell("Il n’y a aucun objet posé."); return; }
      finirPose();
      choisi = null;
      enregistrerObjets([]);
      tell("Tous les objets sont rangés dans l’inventaire.");
      button.focus({ preventScroll: true });
    });
    zoneObjets.append(tout);
    zoneObjets.hidden = false;
  }
  // Gagner un objet : une page ou un jeu envoie lmg-gagner { id } (sur window) ; voir le README.
  addEventListener("lmg-gagner", (event) => {
    const id = event.detail?.id;
    const verdict = gagner(id, OBJETS);
    possedes = gagnes();
    if (verdict === "gagne") {
      possedes = [...new Set([...possedes, id])];
      tell(`Nouvel objet gagné : ${OBJETS.find((o) => o.id === id).label} !`);
    }
    marquerObjets();
  });
  // T tourne, Échap annule la pose (pas pendant une saisie dans un champ).
  addEventListener("keydown", (event) => {
    if (event.target.closest?.("input, textarea")) return;
    if ((event.key === "t" || event.key === "T") && (pose.objet || choisi !== null)) { event.preventDefault(); tourner(); }
    else if (event.key === "Escape" && pose.objet) { finirPose(); tell(restingText); }
  });
  // Aperçu de la pose : la place sous le pointeur, en vert si elle est libre, en rouge sinon.
  addEventListener("pointermove", (event) => {
    if (!pose.objet || !svg.isConnected) return;
    const { x, z } = pointDuSol(event, svg, CAM.yaw, CAM.pitch, VIEW);
    if (Math.abs(x) > R + 60 || Math.abs(z) > R + 60) { pose.survol = null; wake(); return; }
    pose.survol = { ...placeVers(pose.objet, x, z, pose.r, R), cx: x, cz: z };
    wake();
  }, { passive: true });
  marquerObjets();
  // Lumière (lot 5) : bouton ou L ; enregistrée tout de suite.
  const lumiereChip = figure.querySelector("[data-espace-lumiere]");
  state.lumiere = etat.lumiere;
  const markLumiere = () => {
    if (lumiereChip) lumiereChip.textContent = state.lumiere ? "Éteindre la lumière" : "Allumer la lumière";
  };
  markLumiere();
  const toggleLumiere = () => {
    state.lumiere = !state.lumiere;
    markLumiere();
    tell(state.lumiere ? "Lumière ! L’atelier se rallume." : "Lumière éteinte : seuls l’écran de Lemegéton, son antenne, le socle, le hublot et le Minitel éclairent.");
    state.oubli = false;
    enregistrer();
    wake();
  };
  // Rotation de la pièce : la caméra tourne d'un quart de tour, en 0,7 s (aussitôt avec le
  // mouvement réduit) ; pendant le tour, sol, murs et meubles sont redessinés à chaque image.
  const tour = { depart: CAM.yaw, cible: CAM.yaw, debut: 0, raf: 0 };
  const poserCamera = (yaw) => {
    CAM.yaw = yaw;
    cam = robot.camera(CAM.yaw, CAM.pitch, VIEW);
    appliquerDecor(false);
    poserSourcesFixes();
  };
  const tournerPiece = (sens) => {
    tour.depart = CAM.yaw;
    tour.cible += sens * 90;
    tour.debut = performance.now();
    cancelAnimationFrame(tour.raf);
    const pas = (now) => {
      const k = reduced.matches ? 1 : Math.min(1, (now - tour.debut) / 700);
      const e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      poserCamera(tour.depart + (tour.cible - tour.depart) * e);
      if (k < 1) tour.raf = requestAnimationFrame(pas);
      else { tour.cible = ((tour.cible % 360) + 360) % 360; poserCamera(tour.cible); }
      wake();
    };
    tour.raf = requestAnimationFrame(pas);
    const vus = mursVisibles(tour.cible);
    tell(`La pièce tourne : on regarde maintenant ${vus.fond && vus.gauche ? "vers le hublot, comme au début" : vus.fond ? "vers le hublot et l’écoutille" : vus.gauche ? "vers la fiche technique et la consigne" : "vers l’écoutille et la consigne du pont"}.`);
  };
  figure.querySelectorAll("[data-espace-tourner]").forEach((chip) => chip.addEventListener("click", () => tournerPiece(Number(chip.dataset.espaceTourner))));
  button.addEventListener("keydown", (event) => {
    if ((event.key === "[" || event.key === "]") && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) tournerPiece(event.key === "]" ? 1 : -1);
    }
  });
  // Secousses du vaisseau (hublot.js) : de temps en temps, la pièce tremble et Leme sursaute.
  const trembler = (classe, duree) => {
    svg.classList.remove("esp-secousse", "esp-secousse-longue");
    void svg.getBoundingClientRect();
    svg.classList.add(classe);
    setTimeout(() => svg.classList.remove(classe), duree * 1000 + 50);
  };
  const humeur = (emotion, duree) => { if (!state.emote) svg.dispatchEvent(new CustomEvent("lmg-humeur", { detail: { emotion, duree } })); };
  // Secousse courte, ou longue suivie d'apesanteur (pas pendant un échange de tête).
  const secousse = (longue) => {
    if (reduced.matches || state.apesanteur) return;
    if (!longue || state.garde || transport) {
      trembler("esp-secousse", SECOUSSES.duree);
      humeur("surprise", 1600);
      tell("Secousse ! Le vaisseau tangue… Lemegéton se rattrape.");
      setTimeout(() => tell(restingText), 2600);
      return;
    }
    trembler("esp-secousse-longue", APESANTEUR.longue);
    humeur("fear", 2000);
    tell("Grosse secousse ! Le vaisseau vibre de partout…");
    setTimeout(() => {
      state.apesanteur = performance.now() / 1000;
      state.elan = 0;
      humeur("joy", APESANTEUR.duree * 1000);
      tell("Plus de gravité ! Lemegéton flotte, et les objets avec lui.");
      wake();
      setTimeout(() => {
        state.apesanteur = 0;
        state.vy = Math.min(state.vy, 0);
        trembler("esp-secousse", SECOUSSES.duree);
        humeur("surprise", 1400);
        tell("La gravité revient : tout retombe !");
        setTimeout(() => tell(restingText), 2600);
        wake();
      }, APESANTEUR.duree * 1000);
    }, APESANTEUR.longue * 600);
  };
  const secouer = () => {
    if (state.visible && !document.hidden && svg.isConnected) secousse(Math.random() < APESANTEUR.chance);
    if (svg.isConnected) setTimeout(secouer, (SECOUSSES.min + Math.random() * (SECOUSSES.max - SECOUSSES.min)) * 1000);
  };
  setTimeout(secouer, (SECOUSSES.min + Math.random() * (SECOUSSES.max - SECOUSSES.min)) * 1000);
  svg.addEventListener("lmg-secousse", (event) => secousse(Boolean(event.detail?.longue)));
  // lmg-emote { id } : joue un geste du catalogue par son nom (lecture comprise), pour l'atelier.
  svg.addEventListener("lmg-emote", (event) => {
    const e = [...EMOTES, LECTURE, PAGES_VOLEES].find((x) => x.id === event.detail?.id);
    if (!e) return;
    if (e === PAGES_VOLEES) { if (state.emote?.e.id === LECTURE.id) volerPages(); return; }
    jouerEmote(e);
  });
  brancherClavier(button, state.keys, {
    surAppui: () => { annulerGarde(); annulerPorte(); state.target = null; arreterEmote(); wake(); },
    surSaut: () => { annulerGarde(); arreterEmote(); jump(); },
    surAccroupi: () => { annulerGarde(); arreterEmote(); toggleCrouch(); },
    surChangement: () => { markCrouch(); wake(); },
    surRegard: toggleRegard,
    surEchap: () => { if (state.suivi === ETATS.actif) setSuivi(ETATS.libre); },
    surLumiere: toggleLumiere,
    surEcran: () => choisirEcran(ECRANS[(ECRANS.indexOf(ecranDe(state.garde?.id ?? ecran.id)) + 1) % ECRANS.length].id),
    surPieds: () => changerPieds(PIEDS[(PIEDS.indexOf(piedsDe(state.pieds)) + 1) % PIEDS.length].id),
    surEmote: (touche) => { const e = EMOTES.find((item) => item.touche === touche); if (e) jouerEmote(e); },
  });
  lumiereChip?.addEventListener("click", () => { toggleLumiere(); button.focus({ preventScroll: true }); });
  regardChip?.addEventListener("click", () => { toggleRegard(); button.focus({ preventScroll: true }); });
  addEventListener("keydown", (event) => { if (event.key === "Escape" && state.suivi === ETATS.actif) setSuivi(ETATS.libre); });
  // Le pointeur : sa dernière place, et s'il est sur la pièce (la curiosité ne vise que là).
  addEventListener("pointermove", (event) => {
    if (!svg.isConnected) return;
    const box = svg.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    state.pointer = { x: event.clientX, y: event.clientY, inside };
    if (state.suivi !== ETATS.libre || inside) wake();
  }, { passive: true });
  // Les yeux sont pilotés d'ici : robot.js laisse le pointeur et écoute lmg-regard.
  svg.dataset.regard = "piece";
  const tete = () => [state.x, (290 + state.y - descendu(state.crouch)) * SIZE, state.z];
  // Point visé sous le pointeur : le sol ou un mur, le plus proche de la caméra ; sur Leme
  // lui-même (ou hors de la pièce), un point devant lui, vers la caméra : il vous regarde.
  const visee = () => {
    if (!state.pointer) return null;
    const { a, dir } = rayonDuPointeur(state.pointer.x, state.pointer.y, svg, CAM.yaw, CAM.pitch, VIEW);
    const at = (d) => [a[0] + d * dir[0], a[1] + d * dir[1], a[2] + d * dir[2]];
    const h = tete();
    const dTete = (h[0] - a[0]) * dir[0] + (h[1] - a[1]) * dir[1] + (h[2] - a[2]) * dir[2];
    const proche = at(dTete);
    if (Math.hypot(proche[0] - h[0], proche[1] - h[1], proche[2] - h[2]) < 130) return at(dTete + 600);
    let best = -Infinity;
    const essai = (d, ok) => { if (Number.isFinite(d) && d > best && ok(at(d))) best = d; };
    essai(-a[1] / dir[1], ([x, , z]) => Math.abs(x) <= R && Math.abs(z) <= R);
    essai((-R - a[2]) / dir[2], ([x, y]) => y >= 0 && y <= WALL && x >= -R && x <= R);
    essai((-R - a[0]) / dir[0], ([, y, z]) => y >= 0 && y <= WALL && z >= -R && z <= R);
    return best > -Infinity ? at(best) : at(dTete + 600);
  };
  figure.querySelector("[data-espace-sauter]")?.addEventListener("click", () => { jump(); button.focus({ preventScroll: true }); });
  piedsChips.forEach((chip) => chip.addEventListener("click", () => { changerPieds(chip.dataset.espacePieds); button.focus({ preventScroll: true }); }));
  crouchChip?.addEventListener("click", () => { toggleCrouch(); button.focus({ preventScroll: true }); });
  button.setAttribute("aria-label", "Lemegéton dans son atelier : flèches ou ZQSD pour le déplacer, Maj pour courir, C pour s’accroupir, Espace pour sauter, R pour qu’il suive le pointeur du regard, L pour la lumière, E pour changer de tête (il va à la garde-robe), P pour changer de pieds (jambes, roulettes, rétroréacteurs), T pour tourner un objet, 1 à 7 pour les emotes, clic sur le sol pour l’y envoyer, clic sur lui pour changer son humeur");

  for (const chip of figure.querySelectorAll("[data-espace-go]")) {
    chip.addEventListener("click", () => {
      annulerGarde();
      state.target = chip.dataset.espaceGo === "recharge" ? { ...PAD } : { x: 0, z: 40 };
      arreterEmote();
      button.focus({ preventScroll: true });
      wake();
    });
  }
  // Oublier la sauvegarde : le robot revient à sa place de départ, et rien n'est réécrit
  // tant qu'il ne bouge pas.
  // Remet toute la pièce dans un état donné (place, lumière, écran, clavier, décor).
  const remettre = (nouveau, oubli) => {
    annulerGarde();
    finirPose();
    choisirObjet(null);
    etat = nouveau;
    if (blocked(etat.robot.x, etat.robot.z)) {
      const { x, z, cap } = etatParDefaut().robot;
      etat = { ...etat, robot: { ...etat.robot, x, z, cap } };
    }
    Object.assign(state, { x: etat.robot.x, z: etat.robot.z, heading: etat.robot.cap, target: null, oubli, onPad: false, lumiere: etat.lumiere });
    markLumiere();
    ecran = ecranDe(etat.robot.ecran);
    appliquerEcran();
    Object.assign(clavier, { mode: etat.robot.clavier.mode, auto: etat.robot.clavier.auto, respecte: 0 });
    marquerClavier();
    marquerAntenne();
    appliquerDecor();
    wake();
  };
  figure.querySelector("[data-espace-oublier]")?.addEventListener("click", () => {
    if (ecriture) effacer();
    oublierDeCote();
    remettre(etatParDefaut(), true);
    marquerDeCote();
    tell("Sauvegarde oubliée : Lemegéton repart du centre.");
  });

  // Partage (lot 10) : copier le lien ou un code, coller un code (ou un lien) pour ouvrir une pièce.
  // Avant d'ouvrir une pièce reçue, la vôtre est mise de côté : « Revenir à ma pièce » la rend,
  // « Garder cette pièce » l'oublie. Le lien porte la pièce dans son ancre (#piece=…), qui ne part
  // jamais sur un serveur.
  const zonePartage = figure.querySelector("[data-espace-partage]");
  let champCode = null;
  let chipGraine = null;
  const chipsDeCote = [];
  function marquerDeCote() {
    const montrer = aDeCote();
    chipsDeCote.forEach((chip) => { chip.hidden = !montrer; });
    if (chipGraine) chipGraine.hidden = !etat.decor.graine;
  }
  const ouvrirCode = (texte, origine = "") => {
    const lu = lireCode(texte);
    if (lu.type === "erreur") { tell(lu.raison); return false; }
    // Sa propre pièce n'est mise de côté que s'il y en a une enregistrée (pas pour un nouveau visiteur).
    if (ecriture && charger().statut !== "vide") {
      enregistrer();
      mettreDeCote();
    }
    if (lu.type === "graine") semer(lu.graine, `Pièce de la graine ${lu.graine}${origine}.`);
    else {
      remettre(lu.etat, false);
      enregistrer();
      tell(`Pièce ouverte${origine} : son décor, ses objets, sa lumière, l’écran, le clavier et l’antenne de Lemegéton, et sa place.`);
    }
    marquerDeCote();
    return true;
  };
  const copier = async (texte, quoi) => {
    if (champCode) { champCode.value = texte; champCode.select(); }
    try {
      await navigator.clipboard.writeText(texte);
      tell(`${quoi} copié.`);
    } catch {
      tell(`${quoi} est dans le champ, déjà sélectionné : copiez-le (Ctrl+C).`);
    }
  };
  if (zonePartage) {
    const bouton = (texte, action) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "robot-chip";
      chip.textContent = texte;
      chip.addEventListener("click", action);
      zonePartage.append(chip);
      return chip;
    };
    const etiquette = document.createElement("span");
    etiquette.className = "page-card__label";
    etiquette.textContent = "Partage";
    zonePartage.append(etiquette);
    champCode = document.createElement("input");
    champCode.className = "page-card__code";
    champCode.type = "text";
    champCode.placeholder = "Coller un code ou un lien";
    champCode.spellcheck = false;
    champCode.autocomplete = "off";
    champCode.setAttribute("aria-label", "Coller un code ou un lien de l’atelier");
    const ouvrirChamp = () => { if (ouvrirCode(champCode.value)) champCode.value = ""; };
    champCode.addEventListener("keydown", (event) => { if (event.key === "Enter") ouvrirChamp(); });
    zonePartage.append(champCode);
    bouton("Ouvrir", ouvrirChamp);
    bouton("Copier le lien", () => copier(`${location.origin}${location.pathname}${ancre(codePiece(etatCourant()))}`, "Lien de la pièce"));
    bouton("Copier le code pièce", () => copier(codePiece(etatCourant()), "Code pièce"));
    chipGraine = bouton("Copier la graine", () => copier(etat.decor.graine, "Graine"));
    chipsDeCote.push(bouton("Revenir à ma pièce", () => {
      if (!reprendreDeCote()) return;
      remettre(charger().etat, false);
      marquerDeCote();
      tell("Votre pièce est revenue.");
    }));
    chipsDeCote.push(bouton("Garder cette pièce", () => {
      oublierDeCote();
      marquerDeCote();
      tell("Cette pièce est maintenant la vôtre.");
    }));
    zonePartage.hidden = false;
  }
  marquerDeCote();

  const route = { but: null, objects: null, rects: [], points: [] };
  function direction() {
    const clavier = directionClavier(state.keys, CAM.yaw);
    if (clavier) return { ...clavier, dist: Infinity, pas: Infinity };
    if (!state.target) return null;
    // Trajet (trajet.js) : recalculé pour une nouvelle destination, si un objet a bougé ou si
    // l'élan l'a écarté de sa route. Une destination hors d'atteinte devient la plus proche possible.
    const ici = { x: state.x, z: state.z };
    if (route.objects !== objects) Object.assign(route, { objects, but: null, rects: objects.map((o) => elargir(o.solid, BODY)) });
    if (route.but !== state.target || !voieLibre(ici, route.points[0], route.rects)) {
      const memeBut = route.but === state.target;
      route.points = trajet(ici, state.target, route.rects, [-R + BODY, R - BODY + 30]);
      if (!route.points.length) { state.target = null; route.but = null; return null; }
      const nouveau = { ...route.points.at(-1) };
      if (!memeBut && !state.garde && !transport && Math.hypot(nouveau.x - state.target.x, nouveau.z - state.target.z) > 2 * BODY) tell("Pas de passage jusque-là : Lemegéton s’approche au plus près.");
      // Même destination recalculée : le compteur d'abandon (visait) continue.
      if (memeBut && state.visait === state.target) state.visait = nouveau;
      state.target = route.but = nouveau;
    }
    // Il coupe dès qu'il voit le point suivant.
    const { points } = route;
    while (points.length > 1 && (voieLibre(ici, points[1], route.rects) || Math.hypot(points[0].x - ici.x, points[0].z - ici.z) < 2)) points.shift();
    const dx = points[0].x - state.x, dz = points[0].z - state.z;
    const dist = Math.hypot(dx, dz);
    if (points.length === 1 && dist < 6) { state.target = null; return null; }
    // Pour freiner : jusqu'au bout si la route est droite, au prochain coin s'il faut y tourner.
    let suite = 0;
    if (points.length > 1) {
      const ex = points[1].x - points[0].x, ez = points[1].z - points[0].z;
      suite = Math.max(0, (dx * ex + dz * ez) / ((dist * Math.hypot(ex, ez)) || 1)) * longueur(points[0], points.slice(1)) + 12;
    }
    return { dx: dx / (dist || 1), dz: dz / (dist || 1), dist: dist + suite, pas: dist };
  }

  let raf = 0;
  let wasMoving = false;
  function tick(now) {
    raf = 0;
    if (!svg.isConnected) return;
    const dt = Math.min(.05, (now - (state.last || now)) / 1000);
    state.last = now;
    const dir = direction();
    let moving = false;
    let lead = 0; // sans cible, la tête devance les virages
    // Pieds : devant la garde-robe, il se remet sur ses jambes pour être à la hauteur des cases.
    const pieds = piedsDe(state.pieds);
    const aLaGarde = Boolean(state.garde && state.garde.phase !== "aller");
    const rouesVoulues = pieds.roues && !aLaGarde ? 1 : 0;
    if (!pieds.vol) state.panne = false;
    const jetsVoulus = pieds.vol && !aLaGarde && !state.panne ? 1 : 0;
    const patinsVoulus = pieds.patins && !aLaGarde ? 1 : 0;
    const pasRoues = reduced.matches ? 1 : dt / .6;
    state.roues += Math.max(-pasRoues, Math.min(pasRoues, (state.jets > 0 || state.patins > 0 ? 0 : rouesVoulues) - state.roues));
    state.patins += Math.max(-pasRoues, Math.min(pasRoues, (state.roues > 0 || state.jets > 0 ? 0 : patinsVoulus) - state.patins));
    // Les tuyères sortent une fois les roulettes ou les patins rentrés, et ne rentrent qu'une fois posé (sauf panne).
    if (jetsVoulus || state.y === 0 || state.panne) state.jets += Math.max(-pasRoues, Math.min(pasRoues, (state.roues > 0 || state.patins > 0 ? 0 : jetsVoulus) - state.jets));
    // Vol bas : dès qu'on le sollicite ; il se pose s'il n'a rien à faire, sur le socle, ou pour saisir un objet.
    if (dir || state.keys.size || state.gaz > 0 || transport) state.repos = 0;
    else if (!state.emote) state.repos += dt;
    const saisit = transport?.phase === "prendre" || transport?.phase === "poser";
    const vole = Boolean(jetsVoulus) && state.jets >= 1 && !saisit && state.repos < pieds.vol.pose && (Boolean(dir) || state.gaz > 0 || !state.onPad);
    const enVol = vole || (state.jets >= 1 && state.y > 0 && !state.panne);
    const vAvant = state.v;
    const glisse = state.roues > .5 || state.jets > .5 || state.patins > .5;
    let pousse = false; // sur patins : il pousse, ou se laisse glisser
    if (glisse && pieds.glisse) {
      // Sur roulettes, sur patins ou en vol : il prend de l'élan, tourne en roulant et glisse un peu avant de s'arrêter.
      const { vitesse, accel, frein, virage } = pieds.glisse;
      let voulue = 0;
      if (dir) {
        const want = Math.atan2(dir.dx, dir.dz) * 180 / Math.PI;
        const gap = ((want - state.heading) % 360 + 540) % 360 - 180;
        lead = Math.max(-40, Math.min(40, gap * .6));
        state.heading += Math.sign(gap) * Math.min(Math.abs(gap), dt * virage);
        if (Math.abs(gap) > 20) state.stall = 0; // un demi-tour n'est pas un blocage
        const allure = SPEED * vitesse * (crouching() ? SNEAK : 1 + (RUN - 1) * state.run) * vitesseEnergie(state.energie);
        // Freiner à temps pour s'arrêter sur le point visé, et avant de tourner fort.
        voulue = Math.min(allure, Math.sqrt(2 * frein * .8 * dir.dist), dir.dist * 6) * Math.max(0, Math.cos(gap * Math.PI / 180));
      }
      pousse = Boolean(dir) && voulue > 30 && voulue >= state.v * .97;
      state.v += Math.max(-frein * dt, Math.min(accel * dt, voulue - state.v));
      if (state.v > 0) {
        const cap = state.heading * Math.PI / 180, pas = state.v * dt;
        const nx = state.x + Math.sin(cap) * pas, nz = state.z + Math.cos(cap) * pas;
        const x0 = state.x, z0 = state.z;
        if (!blocked(nx, nz)) { state.x = nx; state.z = nz; }
        else if (!blocked(nx, state.z)) state.x = nx;
        else if (!blocked(state.x, nz)) state.z = nz;
        const fait = Math.hypot(state.x - x0, state.z - z0);
        moving = fait > 0;
        state.roule = (state.roule + fait / (robot.RAYON_ROUE * SIZE)) % (2 * Math.PI);
        // Contre un meuble ou un mur, il perd de la vitesse mais garde de quoi glisser le long.
        if (fait < pas * .98) state.v = fait > 0 ? Math.max(fait / Math.max(dt, .001), Math.min(state.v, SPEED)) : 0;
      }
    } else if (dir) {
      // Se tourner d'abord, puis avancer : le cap suit la direction en douceur.
      const want = Math.atan2(dir.dx, dir.dz) * 180 / Math.PI;
      const gap = ((want - state.heading) % 360 + 540) % 360 - 180;
      lead = Math.max(-40, Math.min(40, gap * .6));
      state.heading += Math.sign(gap) * Math.min(Math.abs(gap), dt * 420);
      if (Math.abs(gap) < 70) {
        const pace = (crouching() ? SNEAK : 1 + (RUN - 1) * state.run) * vitesseEnergie(state.energie);
        const stepLength = Math.min(dir.pas, SPEED * pace * dt * (1 - Math.abs(gap) / 140));
        const nx = state.x + dir.dx * stepLength, nz = state.z + dir.dz * stepLength;
        if (!blocked(nx, nz)) { state.x = nx; state.z = nz; moving = true; }
        else if (!blocked(nx, state.z)) { state.x = nx; moving = true; }
        else if (!blocked(state.x, nz)) { state.z = nz; moving = true; }
        else state.target = null;
      }
    }
    if (!glisse) state.v = 0;
    // Sur roulettes, le buste part en arrière au démarrage, en avant au freinage ; en vol, il se
    // penche dans le sens de la marche et se redresse pour freiner.
    let elanRoues = 0;
    if (dt > 0 && !reduced.matches) {
      if (state.jets > .5) elanRoues = enVol ? Math.max(-9, Math.min(15, 9 * state.v / (SPEED * (pieds.glisse?.vitesse ?? 1)) + (state.v - vAvant) / dt / 45)) : 0;
      else if (state.patins > .5) elanRoues = Math.max(-7, Math.min(9, 6 * state.v / (SPEED * (pieds.glisse?.vitesse ?? 1)) + (state.v - vAvant) / dt / 40)); // penché en avant pour pousser, en arrière pour freiner
      else elanRoues = Math.max(-6, Math.min(6, (vAvant - state.v) / dt / 70));
    }
    state.penche += (elanRoues - state.penche) * Math.min(1, dt * 7);
    if (Math.abs(state.penche) < .02) state.penche = 0;
    // Sécurité : s'il n'avance plus sur son trajet, on abandonne après un moment.
    // Une nouvelle destination repart de zéro (elle peut être plus loin que la précédente).
    if (state.target !== state.visait) { state.visait = state.target; state.best = Infinity; state.stall = 0; }
    if (state.target && !state.keys.size) {
      const left = longueur(state, route.points);
      if (left < (state.best ?? Infinity) - 1) { state.best = left; state.stall = 0; } else state.stall = (state.stall ?? 0) + dt;
      if (state.stall > .5) state.target = null;
    }
    if (!state.target) { state.best = Infinity; state.stall = 0; }
    // Garde-robe (lot 12) : arrivé devant le meuble, il s'y tourne, change de tête, se retourne.
    const garde = state.garde;
    if (garde?.phase === "aller" && !state.target) {
      if (Math.hypot(GARDE_ROBE.devant.x - state.x, GARDE_ROBE.devant.z - state.z) < 12) garde.phase = "tourner";
      else annulerGarde("Lemegéton n’arrive pas jusqu’à la garde-robe.");
    }
    if (garde?.phase === "tourner" || garde?.phase === "retour") {
      const cap = garde.phase === "tourner" ? GARDE_ROBE.cap : GARDE_ROBE.retour;
      const gap = ((cap - state.heading) % 360 + 540) % 360 - 180;
      state.heading += Math.sign(gap) * Math.min(Math.abs(gap), dt * 240);
      if (Math.abs(gap) < 1) {
        if (garde.phase === "tourner") {
          // Posé, tuyères ou patins rentrés d'abord.
          if (state.jets === 0 && state.patins === 0) Object.assign(garde, { phase: "echange", t0: now });
        } else {
          state.garde = null;
          tell(`Lemegéton a changé de tête. ${ecran.texte}`);
          enregistrer();
        }
      }
    }
    // Pages volées : il se tourne vers vous pour les rattraper.
    if (state.emote?.e.id === PAGES_VOLEES.id) {
      const gap = ((CAM.yaw - state.heading) % 360 + 540) % 360 - 180;
      state.heading += Math.sign(gap) * Math.min(Math.abs(gap), dt * 300);
    }
    // Porter un objet : aller, se tourner vers lui et le prendre, le porter, se tourner et le poser.
    const porte = transport;
    const faceA = (c) => {
      const cap = Math.atan2(c.x - state.x, c.z - state.z) * 180 / Math.PI;
      const gap = ((cap - state.heading) % 360 + 540) % 360 - 180;
      state.heading += Math.sign(gap) * Math.min(Math.abs(gap), dt * 240);
      return Math.abs(gap) < 2;
    };
    if (porte && (porte.phase === "aller" || porte.phase === "porter") && !state.target) {
      const c = centreDe(porte.objet, porte.phase === "aller" ? porte.depart : porte.arrivee);
      if (Math.hypot(c.x - state.x, c.z - state.z) > PORTER.approche + 40) annulerPorte("Lemegéton n’arrive pas jusque-là.");
      else if (faceA(c)) Object.assign(porte, { phase: porte.phase === "aller" ? "prendre" : "poser", t0: now });
    }
    if (porte?.phase === "prendre") {
      const k = (now - porte.t0) / 1000 / PORTER.prendre;
      if (k > .5 && !porte.cap0) porte.cap0 = state.heading || 1e-6;
      porte.haut = Math.max(0, Math.min(1, (k - .5) * 2));
      if (k >= 1) {
        porte.phase = "porter";
        state.target = approche(centreDe(porte.objet, porte.arrivee));
        tell(`Lemegéton porte « ${porte.objet.label} »…`);
      }
    }
    if (porte?.phase === "poser") {
      const k = (now - porte.t0) / 1000 / PORTER.poser;
      porte.haut = Math.max(0, 1 - k * 2);
      if (k >= 1) {
        transport = null;
        enregistrerObjets(etat.objets.map((o, n) => (n === porte.i ? porte.arrivee : o)));
        tell(`Posé : ${porte.objet.label}. Lemegéton est content de lui.`);
      }
    }
    let tGarde = null;
    if (garde?.phase === "echange") {
      tGarde = (now - garde.t0) / 1000;
      // La tête posée devient la nouvelle : l'écran change, et la case de l'ancienne se remplit.
      if (!garde.porte && tGarde >= GARDE_ROBE.geste.echange) {
        garde.porte = true;
        porterEcran(garde.id);
      }
      if (tGarde >= GARDE_ROBE.geste.duree) garde.phase = "retour";
    }
    // Énergie : un saut coûte au décollage (voir jump) ; le reste au fil du temps.
    if (state.elan > 0 && state.elan - dt <= 0) state.energie = Math.max(0, state.energie - ENERGIE.saut);
    const avantEnergie = state.energie;
    state.energie = niveauApres(state.energie, dt, { marche: Math.max(state.walk, Math.min(1, state.v / SPEED) * (pieds.glisse?.energie ?? 0)), course: state.run, emote: state.emote ? 1 : 0, vol: enVol ? 1 : 0, socle: state.onPad });
    if (pieds.vol && !state.panne && state.energie <= ENERGIE.vide) {
      state.panne = true;
      tell("Panne sèche ! Les rétroréacteurs s’éteignent : il finira à pied, jusqu’au socle.");
    } else if (state.panne && state.energie >= pieds.vol.relance) {
      state.panne = false;
      tell("Assez d’énergie : les rétroréacteurs repartent.");
    }
    if (avantEnergie > ENERGIE.bas && state.energie <= ENERGIE.bas) tell("Batterie faible : Lemegéton ralentit. Le socle RECHARGE l’attend.");
    if (avantEnergie < 100 && state.energie >= 100 && state.onPad) tell("Batterie pleine ! Lemegéton est prêt.");
    if (now - (state.energieEcrite ?? 0) > 5000) { ecrireEnergie(state.energie); state.energieEcrite = now; }
    // Il vient de s'arrêter : on enregistre sa place (sauf juste après un oubli).
    if (moving) state.oubli = false;
    if (wasMoving && !moving && !dir && !state.oubli) enregistrer();
    wasMoving = moving || Boolean(dir);
    state.walk += ((moving && !glisse ? 1 : 0) - state.walk) * Math.min(1, dt * 8);
    // Course (Maj, pas accroupi) et accroupi s'installent en douceur.
    const ease = (value, goal, rate) => value + (goal - value) * Math.min(1, dt * rate);
    state.run = ease(state.run, state.keys.has("run") && !crouching() && state.energie > ENERGIE.vide ? 1 : 0, 8);
    // Foulée du patineur : ample tant qu'il pousse, puis il glisse sur ses deux pieds, genoux souples.
    state.foulee = ease(state.foulee, state.patins > .5 && pousse && state.y === 0 ? 1 - .4 * state.crouch : 0, 5);
    if (state.foulee < .005) state.foulee = 0;
    state.crouch = ease(state.crouch, crouching() ? 1 : .3 * state.foulee, 12);
    state.phase += dt * 5.2 * state.foulee * (1 + .35 * state.run);
    state.phase += dt * 11 * state.walk * (1 + .4 * state.run) * (1 - .25 * state.crouch);
    // Saut : vitesse verticale, gravité, et un tassement à l'atterrissage.
    if (state.elan > 0) {
      // Accroupi d'élan, de plus en plus marqué, puis le décollage.
      state.elan = Math.max(0, state.elan - dt);
      state.squash = Math.max(state.squash, .75 * Math.sin(Math.PI / 2 * (1 - state.elan / ELAN)));
      if (state.elan === 0) state.vy = JUMP_SPEED;
    }
    // Apesanteur : il monte doucement et flotte (la gravité reprend à la fin) ; les objets suivent (lev).
    state.lev = ease(state.lev, state.apesanteur ? 1 : 0, state.apesanteur ? 1.2 : 3);
    if (state.apesanteur) {
      const depuis = now / 1000 - state.apesanteur;
      const voulu = APESANTEUR.hauteur * Math.min(1, depuis / APESANTEUR.monte) + Math.sin(depuis * 1.4) * 10;
      state.y = Math.max(0, state.y + (voulu - state.y) * Math.min(1, dt * 2));
      state.vy = 0;
    } else if (enVol) {
      const { hauteur, coup } = pieds.vol ?? { hauteur: 0, coup: 0 };
      if (vole) {
        // Comme au bout d'un ressort : il monte, dépasse un peu, puis flotte sur place.
        const voulu = hauteur * (1 - .6 * state.crouch) + coup * Math.sin(Math.PI / 2 * state.gaz) + (reduced.matches ? 0 : Math.sin(now / 1000 * 2.3) * 4);
        if (reduced.matches) { state.y = voulu; state.vy = 0; } else {
          state.vy += ((voulu - state.y) * 26 - state.vy * 7) * dt;
          state.y = Math.max(0, state.y + state.vy * dt);
        }
      } else {
        // Atterrissage : de plus en plus doucement, puis un petit tassement.
        state.vy = 0;
        state.y = reduced.matches ? 0 : Math.max(0, state.y - (14 + 2.2 * state.y) * dt);
        if (state.y === 0) state.squash = .35;
      }
    } else if (state.y > 0 || state.vy > 0) {
      state.vy -= GRAVITY * dt;
      state.y += state.vy * dt;
      if (state.y <= 0) { state.y = 0; state.vy = 0; state.squash = 1; }
    }
    state.gaz = Math.max(0, state.gaz - dt / .6);
    const puissance = !enVol ? 0 : state.apesanteur ? .15 : !vole ? .35 : Math.max(.3, Math.min(1, .5 + .25 * Math.min(1, state.v / (2 * SPEED)) + .3 * state.gaz + state.vy / 500));
    state.poussee = ease(state.poussee, puissance, 10);
    if (state.poussee < .01) state.poussee = 0;
    state.squash = Math.max(0, state.squash - dt * 7);
    // Regard : l'état du suivi, puis la cascade yeux → tête → corps (regard.js).
    const settled = !dir && !moving && !state.garde && state.y === 0 && state.vy === 0 && !state.elan && state.v === 0 && state.roues === rouesVoulues && state.jets === jetsVoulus && state.patins === patinsVoulus && Math.abs(state.crouch - (crouching() ? 1 : 0)) < .01;
    if (!settled || !state.stillSince) state.stillSince = now;
    state.suivi !== ETATS.actif && setSuivi(etatSuivi(state.suivi, { immobile: (now - state.stillSince) / 1000, pointeur: Boolean(state.pointer?.inside) }));
    // Ennui (lot 11) : après LECTURE.attente secondes sans rien faire, il sort son livre « +18 ».
    const occupe = !settled || state.emote || state.garde || transport || pose.objet || state.suivi === ETATS.actif;
    if (occupe || !state.prochaineLecture) state.prochaineLecture = Math.max(state.prochaineLecture ?? 0, now + LECTURE.attente * 1000);
    else if (now >= state.prochaineLecture && state.visible && !document.hidden) {
      state.prochaineLecture = now + LECTURE.reprise * 1000;
      jouerEmote(LECTURE);
    }
    const cible = state.suivi !== ETATS.libre ? visee() : null;
    const avant = { ...state.regard.tete, cap: state.heading };
    state.heading = suivre(state.regard, {
      cap: state.heading, vise: cible && directionDe(tete(), cible), devant: lead, dt,
      peutPivoter: settled, immediat: reduced.matches,
    });
    const turning = Math.abs(avant.lacet - state.regard.tete.lacet) + Math.abs(avant.tangage - state.regard.tete.tangage) + Math.abs(avant.cap - state.heading) > .02;
    const yeux = state.regard.yeux;
    if (!state.yeux || Math.abs(yeux.x - state.yeux.x) > .01 || Math.abs(yeux.y - state.yeux.y) > .01) {
      state.yeux = { ...yeux };
      svg.dispatchEvent(new CustomEvent("lmg-regard", { detail: { x: yeux.x, y: yeux.y } }));
    }
    // Clavier (lot 7) : le mode auto décide, puis l'état des touches (figé sans mouvement).
    const tc = now / 1000;
    if (clavier.auto) {
      const avantMode = clavier.mode;
      Object.assign(clavier, clavierAuto(AUTO, clavier, tc, Math.random()));
      if (clavier.mode !== avantMode) { marquerClavier(); enregistrerClavier(); }
    }
    const modeClavier = modeDe(clavier.mode);
    const tAnim = reduced.matches && modeClavier.type !== "simulation" ? 0 : tc;
    const keys = touches(modeClavier, tAnim, frappes);
    const frappeRecente = [...frappes.lettres.values(), ...frappes.fonction.values()].some((instant) => tc - instant < .5);
    // Emote : la pose du moment (rien si elle est finie ou s'il marche), adoucie pour revenir.
    let voulu = reposEmote();
    if (state.emote) {
      const t = (now - state.emote.t0) / 1000;
      if (t >= state.emote.e.duree) arreterEmote(true); else voulu = poseEmote(state.emote.e, t);
    } else if (tGarde !== null) voulu = { ...poseEmote(GARDE_ROBE.geste, tGarde), lift: leveeTete(GARDE_ROBE.geste, tGarde) };
    else if (transport && transport.phase !== "aller") {
      // Bras tendus devant lui ; baissé pour prendre ou poser (accroupi, bras plus bas).
      const p = transport;
      const k = p.phase === "prendre" || p.phase === "poser" ? Math.sin(Math.min(1, (now - p.t0) / 1000 / (p.phase === "prendre" ? PORTER.prendre : PORTER.poser)) * Math.PI) : 0;
      const bras = { pitch: 78 - 20 * k, roll: -12, stretch: .1 + .25 * k };
      voulu = { ...reposEmote(), armPoses: [{ ...bras }, { ...bras }], crouch: .85 * k, headPitch: -12 };
    }
    // Geste « bouton » : le temps où le doigt appuie, le bouton rouge s'enfonce et sa LED s'allume.
    const appui = state.emote?.e.appui;
    const tEmote = state.emote ? (now - state.emote.t0) / 1000 : 0;
    svg.classList.toggle("lmg3-appui", Boolean(appui && tEmote >= appui[0] && tEmote < appui[1]));
    const lisse = reduced.matches ? 1 : Math.min(1, dt * 14);
    const g = state.geste;
    g.armPoses.forEach((bras, i) => { for (const k of ["pitch", "roll", "stretch", "coude"]) bras[k] = (bras[k] ?? 0) + ((voulu.armPoses[i][k] ?? 0) - (bras[k] ?? 0)) * lisse; });
    for (const k of ["headYaw", "headPitch", "crouch", "jump"]) g[k] += (voulu[k] - g[k]) * lisse;
    g.lift = (g.lift ?? [0, 0, 0]).map((v, n) => v + ((voulu.lift?.[n] ?? 0) - v) * lisse);
    const leve = Math.abs(g.lift[0]) + Math.abs(g.lift[1]) + Math.abs(g.lift[2]) > .01;
    const gesteActif = g.armPoses.some((bras) => Math.abs(bras.pitch) + Math.abs(bras.roll) + Math.abs(bras.stretch) + Math.abs(bras.coude) > .01)
      || Math.abs(g.headYaw) + Math.abs(g.headPitch) + g.crouch + g.jump > .01 || leve;
    const onPad = Math.hypot(state.x - PAD.x, state.z - PAD.z) < 50 && !moving;
    if (onPad !== state.onPad) {
      state.onPad = onPad;
      tell(onPad ? "Recharge… Lemegéton reprend des forces." : restingText);
    }

    const boule = lumiereAntenne(etat.robot.antenne, reduced.matches ? 0 : tc, svg.dataset.emotion);
    const frameOut = robot.render({
      yaw: CAM.yaw, pitch: CAM.pitch, view: VIEW, t: now / 1000, still: reduced.matches,
      pose: { x: state.x, z: state.z, heading: state.heading, scale: SIZE }, motion: {
        walk: reduced.matches ? 0 : state.walk, phase: state.phase, run: state.run,
        crouch: Math.min(1, Math.max(state.crouch, state.squash * .6) + (gesteActif ? g.crouch : 0)),
        jump: state.y + (gesteActif ? g.jump : 0), air: Math.min(1, state.y / 40) * (1 - .85 * state.jets),
        headYaw: Math.max(-60, Math.min(60, state.regard.tete.lacet + (gesteActif ? g.headYaw : 0))),
        headPitch: Math.max(-20, Math.min(25, state.regard.tete.tangage + (gesteActif ? g.headPitch : 0))),
        armPoses: gesteActif ? g.armPoses : null,
        headLift: leve ? g.lift : null,
        keys, roues: state.roues, roule: state.roule, penche: state.penche,
        jets: state.jets, poussee: state.poussee, patins: state.patins, foulee: reduced.matches ? 0 : state.foulee, antenne: boule,
      },
    });
    let marker = "";
    let ghost = "";
    if (state.target) {
      const [mx, my] = cam.proj([state.target.x, 1, state.target.z]);
      marker = `<ellipse class="esp-target" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" rx="34" ry="17" fill="none" stroke="#00e5ff" stroke-width="4"/>`;
    }
    if (pose.objet && pose.survol) {
      const ok = placeLibre(pose.objet, pose.survol, pose.deplace).ok;
      const [x0, x1, z0, z1] = emprise(pose.objet, pose.survol, R);
      const pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([px, pz]) => cam.proj([px, 2, pz]).slice(0, 2).map((v) => v.toFixed(1)).join(",")).join(" ");
      const teinte = ok ? "#7dfc9a" : "#ff4d4d";
      const fantome = piecesObjet(pose.objet, pose.survol, R, outils);
      marker += `<polygon points="${pts}" fill="${teinte}" fill-opacity=".25" stroke="${teinte}" stroke-width="3"/>`;
      ghost = `<g opacity=".55" pointer-events="none">${draw(fantome)}</g>`;
    }
    // Apesanteur : chaque objet lévite à sa hauteur et à son rythme (unités de la pièce → écran).
    const unite = cam.proj([0, 0, 0])[1] - cam.proj([0, 1, 0])[1];
    const levee = (i) => state.lev * (20 + (i * 37) % 30 + Math.sin(now / 1000 * (.8 + (i % 3) * .2) + i * 1.7) * 8);
    const flotte = (o, i) => (state.lev > .005 ? `<g transform="translate(0 ${(-levee(i) * unite).toFixed(1)})">${o.svg}</g>` : o.svg);
    const rangs = new Map(objects.map((o, i) => [o, i]));
    // L'objet porté : entre ses mains, il tourne avec lui ; posé, il se dessine à sa place.
    let tenu = null;
    if (transport && transport.phase !== "aller") {
      const p = transport;
      const place = p.phase === "poser" ? p.arrivee : p.depart;
      const c = centreDe(p.objet, place);
      const cap = state.heading * Math.PI / 180;
      const tourne = p.cap0 ? (state.heading - p.cap0) * Math.PI / 180 : 0;
      const bas = (state.y - descendu(Math.max(state.crouch, g.crouch))) * SIZE;
      const mains = [state.x + Math.sin(cap) * PORTER.devant * SIZE, bas + PORTER.mains * SIZE * (1 - .35 * (1 - p.haut)), state.z + Math.cos(cap) * PORTER.devant * SIZE];
      const k = p.haut * p.haut * (3 - 2 * p.haut);
      const placer = (q) => {
        const dx = q[0] - c.x, dz = q[2] - c.z;
        const rx = dx * Math.cos(tourne) + dz * Math.sin(tourne), rz = -dx * Math.sin(tourne) + dz * Math.cos(tourne);
        // Du sol (sa place) aux mains, en douceur.
        return [c.x + rx + (mains[0] - c.x) * k, q[1] + mains[1] * k, c.z + rz + (mains[2] - c.z) * k];
      };
      const parts = piecesObjet(p.objet, { ...place, r: p.phase === "poser" ? p.arrivee.r : p.depart.r }, R, outils).map((part) => transform(part, placer));
      tenu = { parts, svg: `<g class="esp-porte">${draw(parts)}</g>`, depth: groupDepth(parts, cam) };
    }
    // Le livre en volume entre ses mains pendant la lecture : devant ou derrière Leme selon la vue.
    let livre = null;
    if (state.emote?.e.id === LECTURE.id) {
      const te = (now - state.emote.t0) / 1000;
      const montre = Math.min(te / .5, (LECTURE.duree - te) / .4);
      if (montre > 0) {
        const cap = state.heading * Math.PI / 180;
        const bas = (state.y - descendu(Math.max(state.crouch, g.crouch))) * SIZE;
        const k = SIZE * Math.min(1, montre);
        const placer = (p) => {
          const x = p[0] * k, y = p[1] * k + 190 * SIZE, z = p[2] * k + 122 * SIZE;
          return [state.x + x * Math.cos(cap) + z * Math.sin(cap), bas + y, state.z - x * Math.sin(cap) + z * Math.cos(cap)];
        };
        const parts = piecesLivre(etatLecture(te, LECTURE.duree), LIVRE_18, robot.K).map((part) => transform(part, placer));
        const ordre = parts.map((part) => [groupDepth([part], cam), part]).sort((a, b) => a[0] - b[0]).map(([, part]) => part);
        livre = { parts, svg: `<g class="esp-livre">${draw(ordre)}</g>`, depth: groupDepth(parts, cam) };
      }
    }
    const tenus = [livre, tenu].filter(Boolean);
    const derriere = tenus.filter((o) => o.depth < frameOut.depth).map((o) => o.svg).join("");
    const devant = tenus.filter((o) => o.depth >= frameOut.depth).map((o) => o.svg).join("");
    back.innerHTML = marker + objects.filter((o) => o.depth < frameOut.depth).map((o) => flotte(o, rangs.get(o))).join("") + derriere;
    front.innerHTML = devant + objects.filter((o) => o.depth >= frameOut.depth).map((o) => flotte(o, rangs.get(o))).join("") + ghost;
    svg.querySelector(".lmg3-under").innerHTML = frameOut.under;
    svg.querySelector(".lmg3-over").innerHTML = frameOut.over;
    const screen = svg.querySelector(".lmg3-screen");
    if (frameOut.screen) { screen.setAttribute("transform", frameOut.screen); screen.removeAttribute("display"); } else screen.setAttribute("display", "none");
    // Ombres : au plafonnier le jour, à l'écran de Leme et au clair de lune la nuit.
    if (ombresFixes?.cam !== cam || ombresFixes.objects !== objects) {
      const vus = mursVisibles(CAM.yaw);
      const plans = surfaces(vus, { R, WALL });
      ombres.firstChild.innerHTML = decoupes(plans, cam);
      ombresFixes = { cam, objects, vus, plans, jour: plans.map((plan) => traceOmbre(objects.flatMap((o) => o.parts), PLAFONNIER, plan, cam)) };
    }
    const m = frameOut.model;
    const corps = [...m.legs.flat(), ...m.arms.flat(), ...m.body, ...m.head, ...m.antenna, ...tenus.flatMap((o) => o.parts)];
    const enAir = state.lev > .005;
    const poses = enAir ? objects.map((o, i) => ({ ...o, parts: o.parts.map((part) => transform(part, ([x, y, z]) => [x, y + levee(i), z])) })) : objects;
    let ombre = "";
    if (state.nuit < 1) {
      ombresFixes.plans.forEach((plan, i) => {
        const meubles = enAir ? traceOmbre(poses.flatMap((o) => o.parts), PLAFONNIER, plan, cam) : ombresFixes.jour[i];
        ombre += dessinerOmbre(plan, meubles + traceOmbre(corps, PLAFONNIER, plan, cam), FORCE.plafonnier * (1 - state.nuit));
      });
    }
    if (state.nuit > 0) {
      const lum = lumiereDe(ecran);
      const lacet = state.heading + state.regard.tete.lacet;
      const a = lacet * Math.PI / 180;
      const source = { x: state.x, z: state.z, lacet, portee: lum.portee };
      const vitreY = (290 + state.y - descendu(Math.max(state.crouch, state.squash * .6))) * SIZE;
      const lampe = [state.x + Math.sin(a) * 60 * SIZE, vitreY, state.z + Math.cos(a) * 60 * SIZE];
      for (const o of poses) {
        const centre = [(o.solid[0] + o.solid[1]) / 2, (o.solid[2] + o.solid[3]) / 2];
        const parEcran = eclaireParEcran(source, centre) * FORCE.ecran * Math.min(1, lum.force) * state.nuit;
        const parLune = ombresFixes.vus.fond ? eclaireParLune(centre) * FORCE.lune * state.nuit : 0;
        for (const plan of ombresFixes.plans) {
          if (parEcran > .005) ombre += dessinerOmbre(plan, traceOmbre(o.parts, lampe, plan, cam), parEcran);
          if (parLune > .005 && plan.id === "sol") ombre += dessinerOmbre(plan, traceOmbre(o.parts, LUNE, plan, cam), parLune);
        }
      }
      const lune = ombresFixes.vus.fond ? eclaireParLune([state.x, state.z]) * FORCE.lune * state.nuit : 0;
      if (lune > .005) ombre += dessinerOmbre(ombresFixes.plans[0], traceOmbre(corps, LUNE, ombresFixes.plans[0], cam), lune);
    }
    ombres.lastChild.innerHTML = ombre;
    // Nuit : le voile s'installe ou s'en va en douceur ; les sources du robot le suivent.
    const nuitAvant = state.nuit;
    state.nuit = reduced.matches ? (state.lumiere ? 0 : 1) : Math.max(0, Math.min(1, state.nuit + (state.lumiere ? -1 : 1) * dt * 2.5));
    if (state.nuit > 0) {
      const lacet = state.heading + state.regard.tete.lacet;
      const lacetCorps = state.heading * Math.PI / 180;
      const crouchNow = Math.max(state.crouch, state.squash * .6);
      const sources = sourcesRobot(cam, {
        x: state.x, z: state.z, lacet, taille: SIZE, pitch: CAM.pitch, ecran: frameOut.screen,
        hauteur: (300 + state.y - descendu(crouchNow)) * SIZE,
        antenne: frameOut.model.antenna[2].c, boule,
        face: Math.max(0, Math.cos((lacet - CAM.yaw) * Math.PI / 180)),
        lumiere: lumiereDe(ecran),
        flammes: frameOut.model.flammes,
        clavier: lueurClavier(modeClavier, tAnim) && {
          couleur: lueurClavier(modeClavier, tAnim),
          point: [state.x + Math.sin(lacetCorps) * 40 * SIZE, (150 + state.y - descendu(crouchNow)) * SIZE, state.z + Math.cos(lacetCorps) * 40 * SIZE],
        },
      });
      // Mode lampe : l'écran lève une part du noir dans toute la pièce.
      voile.setAttribute("fill-opacity", (NUIT.opacite * (1 - lumiereDe(ecran).ambiance)).toFixed(3));
      trousRobot.innerHTML = sources.trous;
      lueursRobot.innerHTML = sources.lueurs;
      nuit.setAttribute("opacity", state.nuit.toFixed(3));
      nuit.removeAttribute("display");
    } else nuit.setAttribute("display", "none");
    if (state.emote) {
      const crouchNow = Math.max(state.crouch, g.crouch);
      const sommet = cam.proj([state.x, (430 + state.y + g.jump - descendu(crouchNow)) * SIZE, state.z]);
      const te = (now - state.emote.t0) / 1000;
      let livre = "";
      if (state.emote.e.id === PAGES_VOLEES.id) {
        // Les pages en grand au milieu de l'image, puis rattrapées par ses mains tendues vers vous.
        const cap = state.heading * Math.PI / 180;
        const bas = (state.y - descendu(crouchNow)) * SIZE;
        const [lx, ly] = cam.proj([state.x + Math.sin(cap) * 110 * SIZE, bas + 200 * SIZE, state.z + Math.cos(cap) * 110 * SIZE]);
        const [mx, my] = cam.proj([state.x + Math.sin(cap) * 120 * SIZE, bas + 300 * SIZE, state.z + Math.cos(cap) * 120 * SIZE]);
        livre = pagesEnGrand(te, { double: state.emote.double ?? 0, lx, ly, mx, my, cx: VIEW.width / 2, cy: VIEW.height * .3, largeur: VIEW.width, hauteur: VIEW.height });
      } else if (state.emote.e.id === LECTURE.id || state.emote.e.id === GENE.id) {
        // Gêné : les pages s'envolent (le livre lui-même est dessiné avec la pièce, en volume).
        const cap = state.heading * Math.PI / 180;
        const [lx, ly] = cam.proj([state.x + Math.sin(cap) * 90 * SIZE, (215 + state.y - descendu(crouchNow)) * SIZE, state.z + Math.cos(cap) * 90 * SIZE]);
        if (state.emote.e.id === GENE.id) livre = pagesEnvol(lx + 90, ly - 80, te / GENE.duree);
      }
      effetsLayer.innerHTML = effetsEmote(state.emote.e, te, sommet, 4.5) + livre;
    } else if (effetsLayer.firstChild) effetsLayer.replaceChildren();
    const cleJauge = `${Math.round(state.energie)}:${state.onPad}`;
    if (cleJauge !== state.cleJauge) {
      if (!jaugeLayer.isConnected) svg.append(jaugeLayer);
      jaugeLayer.innerHTML = jauge(state.energie, 24, 22, state.onPad);
      state.cleJauge = cleJauge;
    }

    const busy = state.keys.size || state.target || state.walk > .01 || state.y > 0 || state.vy > 0 || state.elan > 0 || state.squash > 0 || state.apesanteur || state.lev > .005 || state.v > 0 || state.penche || state.roues !== rouesVoulues || state.jets !== jetsVoulus || state.patins !== patinsVoulus || state.foulee || state.poussee || state.gaz
      || Math.abs(state.crouch - (crouching() ? 1 : 0)) > .01 || state.run > .01 || turning || state.nuit !== nuitAvant || state.emote || state.garde || transport || gesteActif || frappeRecente || (clavier.auto && !reduced.matches);
    if (state.visible && (busy || !reduced.matches)) wake(); // (déjà demandé si l'état du suivi a changé)
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      if (state.visible) wake();
    }).observe(svg);
  }
  // Un lien reçu (#piece=… ou #graine=…) : la pièce s'ouvre, puis l'ancre est retirée de l'adresse
  // pour qu'un rechargement ne l'ouvre pas une seconde fois.
  const ouvrirAncre = () => {
    if (!/^#(piece|graine)=/.test(location.hash)) return;
    ouvrirCode(location.hash, " (reçue par un lien)");
    history.replaceState(null, "", location.pathname + location.search);
  };
  ouvrirAncre();
  addEventListener("hashchange", ouvrirAncre);
  wake();
}
