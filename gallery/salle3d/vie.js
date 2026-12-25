// La vie de Lemegéton dans la salle 3D : ses besoins, ses envies, et comment il réagit à la pièce et
// au visiteur. Ici, seulement des décisions ; monde.js les exécute avec les mêmes gestes que les
// boutons. Sans DOM ni three.js : tools/check-espace.mjs lui fait vivre des heures en un instant.
//
// Trois besoins baissent tout seuls (100 : comblé), à côté de sa batterie. Quand il n'a rien à faire,
// il choisit l'envie la plus forte, avec un peu de hasard, et la mène étape par étape. Le visiteur
// passe toujours avant : à la moindre commande il laisse tout, attend, puis reprend sa vie.
// Il ne déplace jamais les objets et ne change ni la tête, ni le décor, ni la lumière de la pièce :
// c'est au visiteur. Ce qu'il fait de lui-même : bouger, jouer au ballon, allumer le lampadaire, régler la table holographique,
// chausser autre chose le temps d'un tour.

export const BESOINS = [
  { id: "decouverte", label: "Découverte", duree: 260 },
  { id: "jeu", label: "Jeu", duree: 330 },
  { id: "compagnie", label: "Compagnie", duree: 420 },
];
/** Secondes laissées au visiteur après sa dernière commande ; batterie où il pense au socle. */
export const REGLES = { attente: 14, faim: 32, plein: 96, absent: 45 };

const lieu = (id, reste) => [{ faire: "lieu", id }, { attendre: reste }];
/**
 * Ses envies. besoin et gain : ce qu'elles comblent ; poids : leur force ; si(m) : quand elles sont
 * possibles ; pensees : ce qu'il se dit ; plan(m) : les étapes ({ faire, id } ou { attendre } en s).
 */
export const ENVIES = [
  { id: "hublot", besoin: "decouverte", gain: 45, poids: 1, pensees: ["Et dehors, il se passe quoi ?", "Je vais regarder passer les étoiles."], plan: () => lieu("hublot", 11) },
  { id: "pont", besoin: "decouverte", gain: 60, poids: 1, pensees: ["J’ai envie de voir la planète.", "Le pont… il est toujours si calme."], plan: () => lieu("pont", 14) },
  { id: "holo", besoin: "decouverte", gain: 50, poids: .8, pensees: ["Où sommes-nous, au juste ?"], plan: () => lieu("holo", 10) },
  { id: "pupitre", besoin: "decouverte", gain: 45, poids: .6, pensees: ["Et si la table montrait autre chose ?"], plan: () => lieu("pupitre", 9) },
  { id: "telescope", besoin: "decouverte", gain: 60, poids: .8, pensees: ["Je voudrais voir de plus près."], plan: () => lieu("telescope", 11) },
  { id: "minitel", besoin: "compagnie", gain: 25, poids: .7, pensees: ["Quelqu’un m’a peut-être écrit.", "3615… il y a du monde ?"], plan: () => lieu("minitel", 13) },
  { id: "ballon", besoin: "jeu", gain: 55, poids: 1, si: (m) => m.complet, pensees: ["Où est passé mon ballon ?", "Une petite partie ?"], plan: () => [{ faire: "ballon" }, { attendre: 1.2 }, { faire: "lancer" }, { attendre: 1.6 }, { faire: "geste", id: "bravo" }] },
  { id: "danse", besoin: "jeu", gain: 30, poids: .8, pensees: ["J’ai une chanson en tête."], plan: () => [{ faire: "geste", id: "danse" }] },
  { id: "patins", besoin: "jeu", gain: 60, poids: .9, si: (m) => m.complet && m.batterie > 55, pensees: ["Et si je patinais un peu ?"], plan: () => tour("patins") },
  { id: "vol", besoin: "jeu", gain: 60, poids: .95, si: (m) => m.complet && m.batterie > 60, pensees: ["Un petit vol, juste au-dessus du tapis."], plan: () => tour("reacteurs") },
  { id: "venir", besoin: "compagnie", gain: 45, poids: 1, si: (m) => m.present, pensees: ["Tiens, vous êtes encore là !", "Je viens vous voir."], plan: () => [{ faire: "venir" }, { attendre: .7 }, { faire: "geste", id: "salut" }, { attendre: 4 }] },
  { id: "demander", besoin: "compagnie", gain: 20, poids: 1, si: (m) => m.present && Boolean(m.demande), pensees: (m) => [m.demande], plan: () => [{ faire: "venir" }, { attendre: .7 }, { faire: "geste", id: "haussement" }, { attendre: 5 }] },
  { id: "coeur", besoin: "compagnie", gain: 35, poids: .7, si: (m) => m.present, pensees: ["Je suis content que vous soyez là."], plan: () => [{ faire: "venir" }, { attendre: .7 }, { faire: "geste", id: "coeur" }, { attendre: 3 }] },
  { id: "lampe", poids: .9, si: (m) => m.complet && !m.lumiere && m.lampe, pensees: ["On n’y voit rien, j’allume la lampe."], plan: () => [{ faire: "lampe" }, { attendre: 3 }] },
  { id: "livre", poids: .3, si: (m) => !m.present, pensees: ["Personne ne regarde ? Un peu de lecture…"], plan: () => [{ faire: "livre" }] },
  { id: "sieste", poids: .45, si: (m) => !m.lumiere, pensees: ["Il fait nuit… je vais dormir un peu."], plan: () => lieu("socle", 32) },
  { id: "etirement", poids: .22, pensees: ["Je me dérouille un peu."], plan: () => [{ faire: "geste", id: "etirement" }] },
  { id: "flaner", poids: .4, pensees: ["Je fais un petit tour.", "Hmm… par là ?"], plan: () => [{ faire: "flaner" }, { attendre: 2.5 }, { faire: "flaner" }] },
];
const tour = (pieds) => [{ faire: "pieds", id: pieds }, { attendre: 1 }, { faire: "flaner" }, { faire: "flaner" }, { faire: "flaner" }, { faire: "flaner" }, { faire: "pieds", id: null }];

const borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));

/**
 * m, à chaque image : { pret (rien en cours), batterie, lumiere, lampe (un lampadaire éteint existe),
 * demande (la mission dont il a envie de parler), present (le visiteur a bougé la souris ou touché il y a peu), complet (LMG-A02), tenu, balle }.
 * agir(etape) : fait une étape ({ faire, id }) ; hasard : tiré entre 0 et 1.
 */
export function creerVie({ libre = true, besoins = {}, hasard = Math.random } = {}) {
  const n = Object.fromEntries(BESOINS.map((b) => [b.id, borne(Number.isFinite(besoins[b.id]) ? besoins[b.id] : 70)]));
  let plan = [], envie = null, attente = 3, bloque = 0, derniere = [], caresses = [], t = 0;
  let pensee = "", emoi = null, choix = null, soufflee = false;
  const penser = (x) => { pensee = x; };
  const tirer = (l) => l[Math.min(l.length - 1, Math.floor(hasard() * l.length))];
  const sentir = (humeur, duree) => { emoi = { humeur, fin: t + duree }; };
  const dites = (e, m) => (typeof e.pensees === "function" ? e.pensees(m) : e.pensees);
  const suivre = (etapes, dans = .6) => { soufflee = false; plan = [...etapes]; envie = null; attente = dans; bloque = 0; };

  function choisir(m) {
    // Les mains prises par le visiteur : il finit par poser, ou par lancer.
    if (m.tenu) { penser("C’est lourd… je le pose là."); return suivre([{ faire: "poser" }], 0); }
    if (m.balle) { penser("Attrapez !"); return suivre([{ faire: "lancer" }], 0); }
    if (m.batterie < REGLES.faim) { penser("Mes batteries sont à plat : direction le socle."); return suivre([{ faire: "pieds", id: null }, { faire: "lieu", id: "socle" }, { recharge: true }], 0); }
    const notes = ENVIES.filter((e) => !e.si || e.si(m)).map((e) => {
      const manque = e.besoin ? (100 - n[e.besoin]) / 100 : .6, rang = derniere.indexOf(e.id);
      return { e, note: e.poids * (.15 + manque) * (.65 + .7 * hasard()) * (rang < 0 ? 1 : .15 + .15 * rang) };
    }).sort((a, b) => b.note - a.note);
    const e = notes[0].e;
    derniere = [e.id, ...derniere.filter((x) => x !== e.id)].slice(0, 5);
    penser(tirer(dites(e, m)));
    suivre([{ faire: "pieds", id: null }, ...e.plan(m)], 0);
    envie = e;
  }

  return {
    get libre() { return libre; },
    set libre(v) { libre = v; plan = []; envie = null; attente = 1; emoi = choix = null; penser(v ? "À moi de jouer !" : ""); },
    get pensee() { return pensee; },
    get envie() { return envie?.id ?? null; },
    /** Ce qu'il fait lui a été demandé depuis le panneau. */
    get soufflee() { return soufflee; },
    besoins: n,
    /** Le temps passe sans qu'il décide de rien : pendant une partie. */
    patienter(dt) { t += dt; },

    /** Une image de sa vie. */
    vivre(dt, m, agir) {
      t += dt;
      if (!libre) return;
      for (const b of BESOINS) n[b.id] = borne(n[b.id] - dt * 100 / b.duree);
      if (!m.pret) {
        // Une étape qui ne finit pas (coincé) : il passe à autre chose.
        bloque += dt;
        if (bloque > 45) { plan = []; envie = null; bloque = 0; attente = 1; agir({ faire: "arret" }); }
        return;
      }
      bloque = 0;
      if ((attente -= dt) > 0) return;
      const e = plan[0];
      if (!e) {
        if (envie) { if (envie.besoin) n[envie.besoin] = borne(n[envie.besoin] + envie.gain); envie = null; penser(""); attente = 2 + 4 * hasard(); return; }
        choisir(m); return;
      }
      if (e.recharge) { if (m.batterie >= REGLES.plein) { plan.shift(); penser("Me voilà en pleine forme !"); } return; }
      plan.shift();
      if (e.attendre) attente = e.attendre; else { agir(e); attente = .25; }
    },

    /** Son humeur du moment : une émotion, le choix du visiteur, puis ses besoins ; null : ne rien changer. */
    humeur(m) {
      if (emoi && t < emoi.fin) return emoi.humeur;
      emoi = null;
      if (choix && t < choix.fin) return choix.humeur;
      choix = null;
      if (!libre) return null;
      if (m.batterie < 20) return "sleepy";
      if (n.compagnie < 18) return "sadness";
      if (n.jeu < 18) return "confusion"; // il s'ennuie
      return envie?.besoin === "jeu" ? "excitement" : envie?.id === "coeur" ? "love" : "joy";
    },
    /** Le visiteur lui souffle une envie : il la suit tout de suite. */
    souffler(id, m) { const e = ENVIES.find((x) => x.id === id); suivre(e.plan(m), .2); envie = e; soufflee = true; penser(tirer(dites(e, m))); },
    /** Le visiteur choisit une humeur : elle tient une minute, puis la sienne revient. */
    imposerHumeur(id) { emoi = null; if (libre) choix = { humeur: id, fin: t + 60 }; },

    /** Le visiteur commande : il laisse ce qu'il faisait, et attend. */
    commande() {
      n.compagnie = borne(n.compagnie + 3);
      plan = []; envie = null; bloque = 0; attente = REGLES.attente; penser("");
    },

    /** Ce qui arrive autour de lui ; rend ce qu'il en dit (ou null s'il ne vit pas sa vie). */
    evenement(nom) {
      if (!libre) return null;
      if (nom === "caresse") {
        n.compagnie = borne(n.compagnie + 9);
        caresses = [...caresses.filter((x) => t - x < 6), t];
        if (caresses.length >= 8) { sentir("anger", 7); suivre([{ faire: "flaner" }]); penser("Bon, ça suffit !"); }
        else if (caresses.length >= 4) { sentir("excitement", 4); attente = Math.max(attente, 3); penser("Hi hi, ça chatouille !"); }
        else { sentir("love", 4); attente = Math.max(attente, 4); penser(tirer(["Oh, c’est doux.", "Encore ?", "Je vous aime bien."])); }
      } else if (nom === "nuit") {
        sentir("surprise", 3); penser("Hé ! Qui a éteint ?"); suivre([{ faire: "geste", id: "haussement" }], .8); derniere = derniere.filter((x) => x !== "lampe" && x !== "sieste");
      } else if (nom === "jour") { sentir("excitement", 3); penser("Ah, la lumière !"); suivre([], 4); }
      else if (nom === "retour") { sentir("joy", 6); penser("Vous revoilà !"); n.compagnie = borne(n.compagnie + 15); suivre([{ faire: "venir" }, { attendre: .7 }, { faire: "geste", id: "salut" }], .4); }
      else if (nom === "decor") { sentir("surprise", 4); penser("Oh, c’est tout neuf ici !"); n.decouverte = borne(n.decouverte - 30); suivre([{ attendre: 1 }, { faire: "flaner" }, { attendre: 1.5 }, { faire: "geste", id: "tada" }], .8); }
      else if (nom === "pesanteur") { sentir("confusion", 5); penser("Ouf… tout le monde va bien ?"); n.jeu = borne(n.jeu + 40); suivre([{ attendre: 1 }, { faire: "flaner" }], 1); }
      else if (nom === "fete") { sentir("excitement", 5); penser(tirer(["On l’a fait !", "Vous êtes formidable !", "Quelle équipe !"])); suivre([{ faire: "geste", id: "tada" }], .5); }
      else return null;
      return pensee;
    },
  };
}
