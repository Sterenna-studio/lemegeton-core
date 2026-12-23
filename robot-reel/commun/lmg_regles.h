// Lemegéton, vrai robot : les règles communes, sans rien d'Arduino, pour pouvoir les essayer sur un PC
// (robot-reel/essais). Les deux programmes et les essais incluent ce même fichier.
//
// Rien ici ne mesure un effort : ces servos ne savent pas dire qu'ils sont bloqués. Les limites sont
// donc tenues par le calcul, le temps de courant est compté, et les impulsions s'arrêtent entre deux gestes.
#pragma once
#include <math.h>
#include <stdint.h>
#include <string.h>

namespace lmg {

inline float borne(float v, float a, float b) { return v < a ? a : v > b ? b : v; }

// ───────────────────────── Articulations ─────────────────────────
// Le numéro est celui de la sortie du PCA9685 et de la carte à fusibles.
enum Art : uint8_t { TETE, HOCHE, EPAULE_G, EPAULE_D, ECART_G, COUDE_G, ECART_D, COUDE_D, NB_ART, AUCUNE = 255 };

struct FicheArt { const char* nom; float min, max, repos, vitesse; bool grand; };
// Degrés et degrés par seconde. L'écart ne descend pas sous 6° : le bras toucherait le corps.
constexpr FicheArt ARTS[NB_ART] = {
  {"tete",     -45,  45, 0, 40, true},  {"hoche",    -9,  14, 0, 25, true},
  {"epaule_g", -45,  80, 0, 40, true},  {"epaule_d", -45, 80, 0, 40, true},
  {"ecart_g",    6, 110, 6, 90, false}, {"coude_g",   0, 100, 0, 90, false},
  {"ecart_d",    6, 110, 6, 90, false}, {"coude_d",   0, 100, 0, 90, false},
};
constexpr float SOMME_MAX = 108; // épaule + coude : au-delà de 110°, la main touche la tête
constexpr float TENUE = 0.25f;   // s d'impulsions après l'arrivée, puis plus rien
constexpr float COURANT_MAX = 12, COURANT_REPRISE = 6; // s de courant cumulé par servo

inline Art coudeDe(Art epaule) { return epaule == EPAULE_G ? COUDE_G : COUDE_D; }
inline Art epauleDe(Art coude) { return coude == COUDE_G ? EPAULE_G : EPAULE_D; }

struct Geste {
  Art a; float ca;
  Art b = AUCUNE; float cb = 0;
  float pause = 0; // s, après le mouvement, sans impulsion
};

/** Fait passer les gestes un par un : un seul gros servo, ou deux petits, et jamais avec les roues. */
class Gestes {
 public:
  Gestes() { for (int i = 0; i < NB_ART; i++) { angle_[i] = ARTS[i].repos; chauffe_[i] = 0; } }

  float angle(int i) const { return angle_[i]; }
  float courant(int i) const { return chauffe_[i]; }
  bool impulsion(int i) const { return bouge_ && (g_.a == i || g_.b == i); }
  bool occupe() const { return bouge_ || pause_ > 0 || n_ > 0; }
  bool bouge() const { return bouge_; }
  /** Position supposée au démarrage (la dernière enregistrée). Refusée pendant un geste. */
  void suppose(int i, float v) { if (!bouge_ && v == v) angle_[i] = borne(v, ARTS[i].min, ARTS[i].max); }

  /** Vrai si le geste entre dans la file. Une cible hors limites est ramenée à la limite au départ du geste. */
  bool ajoute(const Geste& g) {
    if (g.a >= NB_ART || g.ca != g.ca || g.cb != g.cb) return false;
    if (g.b != AUCUNE && (g.b >= NB_ART || g.b == g.a || ARTS[g.a].grand || ARTS[g.b].grand)) return false;
    if (n_ >= FILE) return false;
    file_[(tete_ + n_++) % FILE] = g;
    return true;
  }
  /** Coupe tout, tout de suite : plus d'impulsion, file vidée. */
  void arrete() { bouge_ = false; pause_ = 0; n_ = 0; }

  void avance(float dt, bool rouesArretees) {
    for (int i = 0; i < NB_ART; i++) chauffe_[i] = impulsion(i) ? chauffe_[i] + dt : fmaxf(0, chauffe_[i] - dt * .5f);
    if (bouge_) {
      if (!rouesArretees) { arrete(); return; }
      t_ += dt;
      const float u = duree_ > 0 ? borne(t_ / duree_, 0, 1) : 1, s = u * u * (3 - 2 * u);
      angle_[g_.a] = da_ + (g_.ca - da_) * s;
      if (g_.b != AUCUNE) angle_[g_.b] = db_ + (g_.cb - db_) * s;
      if (t_ >= duree_ + TENUE) { bouge_ = false; pause_ = g_.pause; }
      return;
    }
    if (pause_ > 0) { pause_ -= dt; return; }
    if (n_ == 0 || !rouesArretees) return;
    const Geste& s = file_[tete_];
    if (tropChaud(s.a) || (s.b != AUCUNE && tropChaud(s.b))) return; // on attend, sans impulsion
    g_ = s; tete_ = (tete_ + 1) % FILE; n_--;
    g_.ca = cible(g_.a, g_.ca); da_ = angle_[g_.a]; duree_ = duree(g_.a, da_, g_.ca);
    if (g_.b != AUCUNE) { g_.cb = cible(g_.b, g_.cb); db_ = angle_[g_.b]; duree_ = fmaxf(duree_, duree(g_.b, db_, g_.cb)); }
    t_ = 0; bouge_ = true;
  }

  /** La cible permise, compte tenu de l'autre articulation du même bras (qui ne bouge jamais en même temps). */
  float cible(Art i, float v) const {
    float haut = ARTS[i].max;
    if (i == EPAULE_G || i == EPAULE_D) haut = fminf(haut, SOMME_MAX - angle_[coudeDe(i)]);
    if (i == COUDE_G || i == COUDE_D) haut = fminf(haut, SOMME_MAX - angle_[epauleDe(i)]);
    return borne(v, ARTS[i].min, haut);
  }

 private:
  static constexpr int FILE = 40;
  // La courbe en S va 1,5 fois plus vite en son milieu que sa moyenne : la vitesse de pointe reste celle de la fiche.
  static float duree(Art i, float a, float b) { return 1.5f * fabsf(b - a) / ARTS[i].vitesse; }
  bool tropChaud(Art i) {
    if (chauffe_[i] >= COURANT_MAX) attend_[i] = true;
    if (chauffe_[i] <= COURANT_REPRISE) attend_[i] = false;
    return attend_[i];
  }
  float angle_[NB_ART], chauffe_[NB_ART];
  bool attend_[NB_ART] = {};
  Geste file_[FILE], g_{TETE, 0};
  int tete_ = 0, n_ = 0;
  bool bouge_ = false;
  float t_ = 0, duree_ = 0, da_ = 0, db_ = 0, pause_ = 0;
};

// ───────────────────────── Roues ─────────────────────────
constexpr float MM_PAR_TOP = 3.14159265f * 32 / (12 * 100.37f); // roue 32 mm, codeur 12 tops, réducteur 100:1
constexpr float V_AVANT = 80, V_ARRIERE = 50, ACCEL = 500, FREIN = 800; // mm/s, mm/s²
constexpr float RECUL_MAX = 60, AVANCE_MAX = 300;                       // mm par ordre
constexpr float V_A_VIDE = 200; // mm/s à pleine tension : à mesurer sur le vrai robot
constexpr float DUTY_MAX = .6f;

enum Capteur : uint8_t { POINTE_G, TALON_G, POINTE_D, TALON_D, NB_CAPT };
enum Panne : uint8_t { AUCUNE_PANNE, BORD, ROUE_BLOQUEE, SOULEVE };

/** Tout droit seulement. Le vide est vu quand un capteur renvoie peu de lumière (tension haute). */
class Roues {
 public:
  float duty[2] = {0, 0}; // −1 à 1, gauche et droite
  bool frein = false;     // les deux fils du moteur au même niveau
  bool actif() const { return sens_ != 0; }
  bool pretes() const { return verifie_ == 15; }
  uint8_t verifies() const { return verifie_; }
  Panne panne() const { return panne_; }
  float vitesse() const { return v_; }
  float parcouru() const { return sur_; }
  void acquitte() { if (!actif()) panne_ = AUCUNE_PANNE; }

  /** mm > 0 avance, mm < 0 recule. Renvoie la distance acceptée, 0 si c'est refusé. */
  float ordre(float mm, const bool vide[NB_CAPT], bool servosArretes) {
    if (actif() || !servosArretes || !pretes() || mm != mm || mm == 0) return 0;
    if (panne_ == ROUE_BLOQUEE || panne_ == SOULEVE) return 0;
    if (mm > 0) {
      // Au bord, on ne repart pas en avant tant que les pointes voient le vide.
      if (vide[POINTE_G] || vide[POINTE_D] || vide[TALON_G] || vide[TALON_D]) return 0;
      mm = fminf(mm, AVANCE_MAX);
    } else {
      // En arrière : seulement sur ce qu'il vient de parcourir.
      if (vide[TALON_G] || vide[TALON_D]) return 0;
      mm = -fminf(fminf(-mm, RECUL_MAX), sur_);
      if (mm > -1) return 0;
    }
    panne_ = AUCUNE_PANNE;
    sens_ = mm > 0 ? 1 : -1; reste_ = fabsf(mm); v_ = 0; stop_ = false; bloque_ = 0;
    d_[0] = d_[1] = 0; i_[0] = i_[1] = 0;
    return mm;
  }
  /** Freine au plus vite de ce que la règle permet. */
  void freine() { stop_ = true; }
  /** Ce qu'il a parcouru ne compte plus (il a été déplacé). */
  void oublie() { sur_ = 0; }

  /** tops : avancée des codeurs depuis le dernier appel, positive en avant. */
  void avance(float dt, const int32_t tops[2], const bool vide[NB_CAPT]) {
    // Chaque capteur doit avoir vu le vide une fois depuis l'allumage : on le soulève un instant.
    for (int i = 0; i < NB_CAPT; i++) if (vide[i]) verifie_ |= 1 << i;
    const bool enLair = vide[0] && vide[1] && vide[2] && vide[3];
    if (enLair) sur_ = 0;
    if (!actif()) { duty[0] = duty[1] = 0; if (arret_ > 0) arret_ -= dt; frein = arret_ > 0; return; }

    const float av[2] = {tops[0] * MM_PAR_TOP, tops[1] * MM_PAR_TOP};
    const float pas = (av[0] + av[1]) * .5f * sens_;
    reste_ -= pas; sur_ = fmaxf(0, sur_ + pas * sens_);
    d_[0] += av[0]; d_[1] += av[1];

    if (enLair) { panne_ = SOULEVE; stop_ = true; }
    else if (sens_ > 0 ? (vide[POINTE_G] || vide[POINTE_D]) : (vide[TALON_G] || vide[TALON_D])) { panne_ = BORD; stop_ = true; }

    const float vmax = sens_ > 0 ? V_AVANT : V_ARRIERE;
    const float but = stop_ ? 0 : fminf(vmax, sqrtf(2 * FREIN * .7f * fmaxf(0, reste_)));
    v_ = but > v_ ? fminf(but, v_ + ACCEL * dt) : fmaxf(but, v_ - FREIN * dt);

    // Une roue demandée qui ne tourne pas : bloquée, ou codeur débranché.
    const float vu = dt > 0 ? fminf(fabsf(av[0]), fabsf(av[1])) / dt : 0;
    vuLisse_ += (vu - vuLisse_) * borne(dt / .05f, 0, 1);
    bloque_ = v_ > 25 && vuLisse_ < 5 ? bloque_ + dt : 0;
    if (bloque_ > .3f) { panne_ = ROUE_BLOQUEE; termine(); return; }

    if (v_ <= 0 || (!stop_ && reste_ <= .3f)) { termine(); return; }
    const float ecart = d_[0] - d_[1]; // il doit rester droit
    for (int k = 0; k < 2; k++) {
      const float cons = v_ * sens_ - (k ? -1 : 1) * borne(ecart * 4, -10, 10);
      lisse_[k] += (av[k] / fmaxf(dt, 1e-4f) - lisse_[k]) * borne(dt / .03f, 0, 1);
      const float e = cons - lisse_[k];
      i_[k] = borne(i_[k] + e * dt * .02f, -.25f, .25f);
      duty[k] = borne(cons / V_A_VIDE + e * .002f + i_[k], -DUTY_MAX, DUTY_MAX);
    }
    frein = false;
  }

 private:
  void termine() { sens_ = 0; v_ = 0; duty[0] = duty[1] = 0; frein = true; arret_ = .4f; vuLisse_ = lisse_[0] = lisse_[1] = 0; }
  int sens_ = 0;
  bool stop_ = false;
  uint8_t verifie_ = 0;
  Panne panne_ = AUCUNE_PANNE;
  float v_ = 0, reste_ = 0, sur_ = 0, bloque_ = 0, arret_ = 0, vuLisse_ = 0, d_[2] = {}, i_[2] = {}, lisse_[2] = {};
};

// ───────────────────────── Touches ─────────────────────────
/** Six touches sur un fil : 0, 2,2, 4,7, 10, 22 et 47 kΩ vers la masse, 10 kΩ vers 3,3 V. −1 : aucune. */
inline int touche(int mV) {
  constexpr int seuils[6] = {297, 825, 1352, 1959, 2495, 2920};
  for (int i = 0; i < 6; i++) if (mV < seuils[i]) return i;
  return -1;
}
/** Une touche ne compte qu'une fois, et seulement si trois lectures de suite sont d'accord. */
class Clavier {
 public:
  int lit(int mV) {
    const int k = touche(mV);
    n_ = k == vue_ ? n_ + 1 : 1; vue_ = k;
    if (n_ < 3 || k == tenue_) return -1;
    tenue_ = k;
    return k;
  }
 private:
  int vue_ = -1, tenue_ = -1, n_ = 0;
};

// ───────────────────────── Radio entre les deux cartes ─────────────────────────
constexpr uint8_t VERSION = 1;
constexpr float SILENCE_MAX = 1; // s sans nouvelles du visage : tout s'arrête
struct __attribute__((packed)) Trame {
  uint8_t magie[2]; uint8_t version, genre; // genre 1 : corps → visage, 2 : visage → corps
  uint32_t seance;                          // tirée au hasard par le corps à l'allumage
  uint32_t numero;
  uint8_t emotion, bouche, etat;
  int8_t regardX, regardY;
  uint8_t sceau[8];
};
typedef void (*Sceleur)(const uint8_t* cle, const uint8_t* donnees, size_t n, uint8_t sortie[8]);

inline void scelle(Trame& t, const uint8_t cle[16], Sceleur f) {
  t.magie[0] = 'L'; t.magie[1] = 'M'; t.version = VERSION;
  f(cle, reinterpret_cast<const uint8_t*>(&t), sizeof t - 8, t.sceau);
}
inline bool lisTrame(const uint8_t* d, int n, uint8_t genre, const uint8_t cle[16], Sceleur f, Trame& t) {
  if (n != static_cast<int>(sizeof t)) return false;
  memcpy(&t, d, sizeof t);
  if (t.magie[0] != 'L' || t.magie[1] != 'M' || t.version != VERSION || t.genre != genre) return false;
  uint8_t s[8]; f(cle, d, sizeof t - 8, s);
  uint8_t diff = 0;
  for (int i = 0; i < 8; i++) diff |= s[i] ^ t.sceau[i];
  return diff == 0;
}
/** Une trame rejouée plus tard ne compte pas : même séance, et numéro toujours plus grand. */
class Ecoute {
 public:
  bool accepte(const Trame& t, uint32_t seance) {
    if (t.seance != seance || (vu_ && t.numero <= dernier_)) return false;
    vu_ = true; dernier_ = t.numero; silence_ = 0;
    return true;
  }
  void passe(float dt) { silence_ += dt; }
  bool present() const { return vu_ && silence_ < SILENCE_MAX; }
 private:
  bool vu_ = false; uint32_t dernier_ = 0; float silence_ = 0;
};

// Dans l'ordre du canon (canon/emotions.json).
enum Emotion : uint8_t { JOIE, TRISTESSE, SURPRISE, COLERE, PEUR, DEGOUT, CONFUSION, AMOUR, SOMMEIL, EXCITATION, NB_EMOTIONS };

} // namespace lmg
