// Essais sur PC des règles communes, sans robot. Voir README.md pour la commande.
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <vector>
#include "../commun/lmg_dessin.h"
#include "../commun/lmg_vie.h"
#include "../commun/lmg_lumieres.h"
using namespace lmg;

static int faits = 0;
#define VERIFIE(c, ...) do { faits++; if (!(c)) { printf("ECHEC ligne %d : %s\n  ", __LINE__, #c); printf(__VA_ARGS__); printf("\n"); exit(1); } } while (0)

static void sceau(const uint8_t* cle, const uint8_t* d, size_t n, uint8_t s[8]) { // faux sceau, pour l'essai
  uint64_t h = 1469598103934665603ull;
  for (int i = 0; i < 16; i++) h = (h ^ cle[i]) * 1099511628211ull;
  for (size_t i = 0; i < n; i++) h = (h ^ d[i]) * 1099511628211ull;
  memcpy(s, &h, 8);
}

static void gestes() {
  std::mt19937 h(7);
  auto entre = [&](float a, float b) { return std::uniform_real_distribution<float>(a, b)(h); };
  for (int partie = 0; partie < 300; partie++) {
    Gestes g;
    float avant[NB_ART]; for (int i = 0; i < NB_ART; i++) avant[i] = g.angle(i);
    for (int pas = 0; pas < 4000; pas++) {
      if (h() % 40 == 0) {
        Geste x{static_cast<Art>(h() % NB_ART), entre(-200, 200)};
        if (h() % 2) { x.b = static_cast<Art>(h() % NB_ART); x.cb = entre(-200, 200); }
        const bool permis = x.b == AUCUNE || (x.a != x.b && !ARTS[x.a].grand && !ARTS[x.b].grand);
        const bool pris = g.ajoute(x);
        VERIFIE(!pris || permis, "deux gros servos acceptés");
      }
      if (h() % 900 == 0) g.arrete();
      const bool roues = h() % 500 != 0;
      g.avance(.01f, roues);
      int gros = 0, petits = 0;
      for (int i = 0; i < NB_ART; i++) {
        const float a = g.angle(i);
        VERIFIE(a >= ARTS[i].min - .01f && a <= ARTS[i].max + .01f, "%s à %.1f", ARTS[i].nom, a);
        VERIFIE(fabsf(a - avant[i]) <= ARTS[i].vitesse * .01f * 1.05f, "%s trop vite", ARTS[i].nom);
        VERIFIE(g.impulsion(i) || a == avant[i], "%s bouge sans impulsion", ARTS[i].nom);
        VERIFIE(g.courant(i) < COURANT_MAX + 7, "%s sous courant %.1f s", ARTS[i].nom, g.courant(i));
        avant[i] = a;
        if (g.impulsion(i)) (ARTS[i].grand ? gros : petits)++;
      }
      VERIFIE((gros == 0 && petits <= 2) || (gros == 1 && petits == 0), "%d gros, %d petits", gros, petits);
      VERIFIE(roues || !g.bouge(), "un servo pendant que les roues tournent");
      VERIFIE(g.angle(EPAULE_G) + g.angle(COUDE_G) <= SOMME_MAX + .01f, "main gauche contre la tête");
      VERIFIE(g.angle(EPAULE_D) + g.angle(COUDE_D) <= SOMME_MAX + .01f, "main droite contre la tête");
    }
  }
  Gestes g; VERIFIE(!g.ajoute({TETE, NAN}), "NaN accepté");
}

struct Monde { // table le long de y ; moteur du premier ordre ; capteurs lus avec un retard
  double y = 0, v = 0, bord = 1e9, reste[2] = {0, 0};
  double tau = .06, gain = 200; int retard = 1;
  bool leve = false, codeurs = true, moteurs = true;
  std::vector<std::vector<bool>> file;
  void pas(Roues& r, double dt) {
    const double duty = moteurs ? (r.duty[0] + r.duty[1]) / 2 : 0;
    if (r.frein) v -= v * dt / .015; else v += (duty * gain - v) * dt / tau;
    const double dy = v * dt; y += dy;
    int32_t t[2];
    for (int k = 0; k < 2; k++) { reste[k] += codeurs ? dy / MM_PAR_TOP : 0; t[k] = static_cast<int32_t>(reste[k]); reste[k] -= t[k]; }
    // Pointes à 0, talons 80 mm derrière.
    const bool p = leve || y > bord || y < -1e8, q = leve || y - 80 > bord || y - 80 < -400;
    file.push_back({p, q, p, q});
    const auto& c = file[file.size() > size_t(retard) ? file.size() - 1 - retard : 0];
    const bool vide[4] = {c[0], c[1], c[2], c[3]};
    r.avance(static_cast<float>(dt), t, vide);
    for (int i = 0; i < 4; i++) dernier[i] = vide[i];
  }
  bool dernier[4] = {};
};

static float pireArret = 0, pireVitesse = 0;
static void roues() {
  const double dt = .004;
  for (double tau : {.03, .06, .12}) for (double gain : {150., 200., 260.}) for (int retard : {0, 1, 2}) {
    Monde m; m.tau = tau; m.gain = gain; m.retard = retard; Roues r;
    m.pas(r, dt);
    VERIFIE(r.ordre(100, m.dernier, true) == 0, "avance sans que les capteurs aient vu le vide");
    m.leve = true; for (int i = 0; i < 20; i++) m.pas(r, dt); m.leve = false; for (int i = 0; i < 20; i++) m.pas(r, dt);
    VERIFIE(r.pretes(), "capteurs non vérifiés");
    VERIFIE(r.ordre(100, m.dernier, false) == 0, "avance pendant un geste");
    VERIFIE(r.ordre(-30, m.dernier, true) == 0, "recule sur un sol jamais parcouru");
    m.bord = 200;
    VERIFIE(r.ordre(900, m.dernier, true) == AVANCE_MAX, "distance non bornée");
    int n = 0; double vmax = 0;
    while ((r.actif() || m.v > .5) && n++ < 5000) { m.pas(r, dt); vmax = fmax(vmax, m.v); }
    pireVitesse = fmaxf(pireVitesse, static_cast<float>(vmax));
    VERIFIE(r.panne() == BORD, "bord non vu (panne %d, y %.0f)", r.panne(), m.y);
    pireArret = fmaxf(pireArret, static_cast<float>(m.y - m.bord));
    for (int i = 0; i < 200; i++) m.pas(r, dt);
    VERIFIE(r.ordre(50, m.dernier, true) == 0, "repart vers le vide");
    const double y0 = m.y; const float rec = r.ordre(-500, m.dernier, true);
    VERIFIE(rec >= -RECUL_MAX && rec < 0, "recul %.0f", rec);
    n = 0; while ((r.actif() || fabs(m.v) > .5) && n++ < 5000) { m.pas(r, dt); VERIFIE(m.v > -V_ARRIERE * 1.35, "recule trop vite %.0f", m.v); }
    VERIFIE(y0 - m.y > 40 && y0 - m.y < RECUL_MAX + 8, "a reculé de %.1f", y0 - m.y);
    // Soulevé en roulant, puis moteur ou codeur mort.
    for (int cas = 0; cas < 3; cas++) {
      Monde w; w.tau = tau; w.gain = gain; Roues s;
      w.leve = true; for (int i = 0; i < 20; i++) w.pas(s, dt); w.leve = false; for (int i = 0; i < 20; i++) w.pas(s, dt);
      if (cas == 1) w.moteurs = false;
      if (cas == 2) w.codeurs = false;
      VERIFIE(s.ordre(300, w.dernier, true) > 0, "refus inattendu");
      n = 0; while (s.actif() && n++ < 5000) { w.pas(s, dt); if (cas == 0 && n == 200) w.leve = true; }
      VERIFIE(n < 500, "ne s'arrête pas (cas %d)", cas);
      VERIFIE(s.panne() == (cas ? ROUE_BLOQUEE : SOULEVE), "panne %d", s.panne());
      VERIFIE(s.duty[0] == 0 && s.duty[1] == 0, "moteur encore alimenté");
      w.leve = false; for (int i = 0; i < 20; i++) w.pas(s, dt);
      VERIFIE(s.ordre(50, w.dernier, true) == 0, "repart sans accord après une panne");
      s.acquitte(); VERIFIE(s.ordre(50, w.dernier, true) > 0, "ne repart plus");
    }
  }
}

static void touches() {
  const float r[6] = {0, 2.2f, 4.7f, 10, 22, 47};
  for (int i = 0; i < 6; i++) for (float tol : {-.06f, 0.f, .06f}) {
    const float R = r[i] * (1 + tol); VERIFIE(touche(static_cast<int>(3300 * R / (R + 10))) == i, "touche %d", i);
  }
  VERIFIE(touche(3300) == -1 && touche(3100) == -1, "touche fantôme");
  Clavier c; int n = 0;
  for (int i = 0; i < 30; i++) if (c.lit(1650) == 3) n++;
  VERIFIE(n == 1, "%d appuis pour un", n);
  VERIFIE(c.lit(0) == -1, "un parasite compte");
}

static void radio() {
  const uint8_t cle[16] = {1, 2, 3}, autre[16] = {9};
  Trame t{}; t.genre = 2; t.seance = 42; t.numero = 5; scelle(t, cle, sceau);
  uint8_t d[sizeof t]; memcpy(d, &t, sizeof t); Trame lu;
  VERIFIE(lisTrame(d, sizeof t, 2, cle, sceau, lu), "trame refusée");
  VERIFIE(!lisTrame(d, sizeof t, 1, cle, sceau, lu) && !lisTrame(d, sizeof t, 2, autre, sceau, lu) && !lisTrame(d, sizeof t - 1, 2, cle, sceau, lu), "trame acceptée à tort");
  for (size_t i = 0; i < sizeof t; i++) { d[i] ^= 4; VERIFIE(!lisTrame(d, sizeof t, 2, cle, sceau, lu), "octet %zu changé et accepté", i); d[i] ^= 4; }
  Ecoute e; VERIFIE(!e.present(), "présent sans rien");
  VERIFIE(!e.accepte(t, 43) && e.accepte(t, 42) && !e.accepte(t, 42), "rejeu accepté");
  VERIFIE(e.present(), "absent"); e.passe(1.1f); VERIFIE(!e.present(), "silence non vu");
}

static void visages(const char* dossier) {
  static uint16_t z[ZONE_L * ZONE_H + 1];
  for (int e = 0; e < NB_EMOTIONS; e++) for (int b : {0, 100, 255}) for (int rx : {-128, 0, 127}) for (int cl : {0, 1}) {
    z[ZONE_L * ZONE_H] = 0xBEEF;
    Vue v; v.emotion = static_cast<uint8_t>(e); v.bouche = static_cast<uint8_t>(b); v.regardX = v.regardY = static_cast<int8_t>(rx); v.cligne = cl;
    dessine(z, v); VERIFIE(z[ZONE_L * ZONE_H] == 0xBEEF, "débordement");
    int clairs = 0; for (int i = 0; i < ZONE_L * ZONE_H; i++) if ((z[i] >> 11) + (z[i] >> 5 & 63) + (z[i] & 31) > 45) clairs++;
    VERIFIE(clairs > 5000, "visage %d presque vide : %d", e, clairs);
    if (dossier && b == 0 && rx == 0 && !cl) {
      char nom[600]; snprintf(nom, sizeof nom, "%s/visage-%d.ppm", dossier, e);
      FILE* f = fopen(nom, "wb"); if (!f) continue;
      fprintf(f, "P6 %d %d 255\n", ECRAN_L, ECRAN_H);
      for (int y = 0; y < ECRAN_H; y++) for (int x = 0; x < ECRAN_L; x++) {
        const bool in = x >= ZONE_X && x < ZONE_X + ZONE_L && y >= ZONE_Y && y < ZONE_Y + ZONE_H;
        const float o = y % 6 < 2 ? .62f : 1;
        const uint16_t c = in ? z[(y - ZONE_Y) * ZONE_L + x - ZONE_X] : rgb(int(8 * o), int(30 * o), int(34 * o));
        fputc((c >> 11) << 3, f); fputc((c >> 5 & 63) << 2, f); fputc((c & 31) << 3, f);
      }
      fclose(f);
    }
  }
}

static void lumieres() {
  for (const char* const* im : {COEUR, VISAGE}) for (int k = 0; k < 2; k++) VERIFIE(strlen(im[k]) == NB_LETTRES, "image de %zu cases", strlen(im[k]));
  const Rvb base = {9, 8, 7};
  for (int m = 0; m <= NB_CLAVIER; m++) for (int k = 0; k < 4000; k++) {
    Rvb l[NB_LUM + 1]; l[NB_LUM] = {1, 2, 3};
    clavierCouleurs(static_cast<uint8_t>(m), k * .9f, base, l);
    VERIFIE(l[NB_LUM].r == 1 && l[NB_LUM].v == 2 && l[NB_LUM].b == 3, "débordement");
    for (int i = NB_LETTRES; i < NB_LUM; i++) VERIFIE(l[i].r == 9, "la rangée du bas a changé");
    int allumees = 0; for (int i = 0; i < NB_LETTRES; i++) allumees += (l[i].r | l[i].v | l[i].b) != 0;
    VERIFIE(allumees > 4, "mode %d : %d touches allumées", m, allumees);
  }
  for (int m = 0; m <= NB_ANTENNE; m++) for (int lum = 0; lum <= 100; lum++) for (int k = 0; k < 60; k++) {
    Antenne a; a.mode = static_cast<uint8_t>(m); a.c = {200, 100, 50}; a.lum = static_cast<uint8_t>(lum);
    const Rvb c = antenneCouleur(a, k * .37f, {0, 229, 255});
    const int plus = c.r > c.v ? (c.r > c.b ? c.r : c.b) : (c.v > c.b ? c.v : c.b);
    VERIFIE(plus <= 255 * lum / 100 + 1, "plus fort que demandé");
    if (m == ANTENNE_ETEINTE || lum == 0) VERIFIE(plus == 0, "allumée alors qu'elle est éteinte");
  }
  Rvb c = {1, 2, 3};
  VERIFIE(lisCouleur("#ff3dff", c) && c.r == 255 && c.v == 61 && c.b == 255, "couleur mal lue");
  for (const char* s : {"", "#", "ff3df", "ff3dfff", "gg0000", "rouge"}) VERIFIE(!lisCouleur(s, c) && c.v == 61, "« %s » acceptée", s);
  VERIFIE(rangDe(NOMS_ANTENNE, "arc") == ANTENNE_ARC && rangDe(NOMS_CLAVIER, "rvb") == CLAVIER_RVB && rangDe(NOMS_CLAVIER, "x") < 0, "noms");
}

/** Le visage seul : des heures avec un doigt au hasard, puis les réactions promises. */
static void vieSeule() {
  std::mt19937 h(7);
  for (uint32_t debut : {0u, 0xFFFFFFFFu - 600000u}) { // le second passe par le retour à zéro de millis()
    VieSeule vie(h()); Doigt d; bool vues[NB_EMOTIONS] = {}; int dodo = 0;
    for (uint32_t t = 0; t < 3600000; t += 15) {
      if (h() % 400 == 0) d = {!d.pose, static_cast<int>(h() % 1200) - 200, static_cast<int>(h() % 800) - 160};
      if (t % 600000 > 450000) d.pose = false;
      const Vue v = vie.pas(debut + t, d);
      VERIFIE(v.emotion < NB_EMOTIONS && abs(v.regardX) <= 100 && abs(v.regardY) <= 100 && v.bouche == 0, "visage impossible");
      vues[v.emotion] = true; dodo += vie.dort();
    }
    for (int e : {JOIE, SURPRISE, CONFUSION, AMOUR, SOMMEIL, EXCITATION}) VERIFIE(vues[e], "humeur %d jamais vue", e);
    VERIFIE(dodo > 1000, "il ne dort jamais");
  }
  VieSeule vie(3); Doigt d; uint32_t t = 0; Vue v;
  const auto vit = [&](uint32_t ms) { for (uint32_t f = t + ms; t < f; t += 15) v = vie.pas(t, d); };
  vit(3000); d = {true, 780, 240}; vit(1000);
  VERIFIE(v.emotion == AMOUR && v.regardX > 80, "caresse : humeur %d, regard %d", v.emotion, v.regardX);
  d.pose = false; vit(4000);
  for (int i = 0; i < 9; i++) { d.pose = true; vit(90); d.pose = false; vit(90); }
  VERIFIE(v.emotion == COLERE, "trop de tapes : humeur %d", v.emotion);
  vit(120000); VERIFIE(vie.dort() && v.emotion == SOMMEIL, "il devrait dormir");
  d.pose = true; vit(100); VERIFIE(!vie.dort() && v.emotion == SURPRISE, "il devrait s'éveiller surpris");
}

int main(int n, char** a) {
  vieSeule(); lumieres(); touches(); radio(); visages(n > 1 ? a[1] : nullptr); roues(); gestes();
  printf("Essais : %d vérifications passées. Bord : arrêt au plus %.1f mm après la pointe. Vitesse simulée au plus %.0f mm/s.\n", faits, pireArret, pireVitesse);
}
