// Lemegéton, vrai robot : les couleurs du clavier et de l'antenne, sans rien d'Arduino.
// Mêmes modes que la salle 3D du site (gallery/catalogues/claviers.js et antennes.js).
#pragma once
#include <math.h>
#include <stdint.h>
#include <string.h>

namespace lmg {

struct Rvb { uint8_t r, v, b; };
constexpr int NB_LETTRES = 27, NB_LUM = 34; // 6 + 4 × 7 ; les 27 premières sont sous les lettres, 7 sous la rangée du bas

/** Teinte en tours (0 à 1), pleine couleur. */
inline Rvb teinte(float h) {
  h = (h - floorf(h)) * 6;
  const int i = static_cast<int>(h) % 6; const uint8_t m = static_cast<uint8_t>((h - floorf(h)) * 255), d = 255 - m;
  switch (i) { case 0: return {255, m, 0}; case 1: return {d, 255, 0}; case 2: return {0, 255, m}; case 3: return {0, d, 255}; case 4: return {m, 0, 255}; default: return {255, 0, d}; }
}
inline Rvb force(Rvb c, float k) {
  k = k < 0 || k != k ? 0 : k > 1 ? 1 : k;
  return {static_cast<uint8_t>(c.r * k), static_cast<uint8_t>(c.v * k), static_cast<uint8_t>(c.b * k)};
}

// ───────────────────────── Clavier ─────────────────────────
enum ModeClavier : uint8_t { CLAVIER_ETAT, CLAVIER_LETTRES, CLAVIER_RVB, CLAVIER_COEUR, CLAVIER_VISAGE, NB_CLAVIER };
constexpr const char* NOMS_CLAVIER[NB_CLAVIER] = {"etat", "lettres", "rvb", "coeur", "visage"};
// 27 cases par image : 6, 7, 7, 7.
constexpr const char* COEUR[2] = {".XX.XX.XXXXX...XXX.....X...", "..X.X...XXX.....X.........."};
constexpr const char* VISAGE[2] = {".C...CC.C.C.C.........MMM..", "......CCC.CCC.........MMM.."};

/** Remplit les lumières du clavier à l'instant t (s). base : la couleur de l'humeur, déjà animée. */
inline void clavierCouleurs(uint8_t mode, float t, Rvb base, Rvb out[NB_LUM]) {
  for (int i = 0; i < NB_LUM; i++) out[i] = base;
  if (mode == CLAVIER_ETAT || mode >= NB_CLAVIER) return;
  for (int i = 0; i < NB_LETTRES; i++) {
    const int rang = i < 6 ? 0 : 1 + (i - 6) / 7, col = i < 6 ? i : (i - 6) % 7;
    Rvb c = {0, 0, 0};
    if (mode == CLAVIER_LETTRES) c = {0, 229, 255};
    else if (mode == CLAVIER_RVB) c = teinte(t * .35f + (col + rang) * 32.f / 360);
    else if (mode == CLAVIER_COEUR) { if (COEUR[static_cast<int>(t / .45f) % 2][i] == 'X') c = {105, 212, 0}; }
    else { const char p = VISAGE[fmodf(t, 3.2f) > 3.f][i]; if (p == 'C') c = {42, 255, 255}; else if (p == 'M') c = {255, 42, 255}; }
    out[i] = c;
  }
}

// ───────────────────────── Antenne ─────────────────────────
enum ModeAntenne : uint8_t { ANTENNE_ETEINTE, ANTENNE_FIXE, ANTENNE_SOUFFLE, ANTENNE_ARC, ANTENNE_HUMEUR, NB_ANTENNE };
constexpr const char* NOMS_ANTENNE[NB_ANTENNE] = {"eteinte", "fixe", "souffle", "arc", "humeur"};
struct Antenne { uint8_t mode = ANTENNE_FIXE; Rvb c = {255, 61, 255}; uint8_t lum = 60; }; // lum : 0 à 100

inline Rvb antenneCouleur(const Antenne& a, float t, Rvb humeur) {
  const float k = a.lum / 100.f;
  switch (a.mode) {
    case ANTENNE_FIXE: return force(a.c, k);
    case ANTENNE_SOUFFLE: return force(a.c, k * (.15f + .85f * (.5f + .5f * cosf(6.2831853f * t / 3.2f))));
    case ANTENNE_ARC: return force(teinte(t * .12f), k);
    case ANTENNE_HUMEUR: return force(humeur, k);
    default: return {0, 0, 0};
  }
}

/** « ff3dff » ou « #ff3dff ». Faux, et rien de changé, si ce n'est pas une couleur. */
inline bool lisCouleur(const char* s, Rvb& c) {
  if (*s == '#') s++;
  if (strlen(s) != 6) return false;
  uint32_t v = 0;
  for (int i = 0; i < 6; i++) {
    const char q = s[i];
    const int d = q >= '0' && q <= '9' ? q - '0' : q >= 'a' && q <= 'f' ? q - 'a' + 10 : q >= 'A' && q <= 'F' ? q - 'A' + 10 : -1;
    if (d < 0) return false;
    v = v << 4 | static_cast<uint32_t>(d);
  }
  c = {static_cast<uint8_t>(v >> 16), static_cast<uint8_t>(v >> 8), static_cast<uint8_t>(v)};
  return true;
}
template <int N> int rangDe(const char* const (&noms)[N], const char* s) { for (int i = 0; i < N; i++) if (!strcmp(noms[i], s)) return i; return -1; }

} // namespace lmg
