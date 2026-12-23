// Le visage du vrai robot, dessiné dans une image RGB565 : deux yeux en pixels, et une bouche seulement
// quand il parle. Sans rien d'Arduino : les essais en tirent des images sur un PC.
#pragma once
#include "lmg_regles.h"
#include "lmg_visages.h"

namespace lmg {
constexpr int ECRAN_L = 800, ECRAN_H = 480;
constexpr int PIXEL = 26;                       // côté d'un pixel de visage
constexpr int YEUX_X = (ECRAN_L - 20 * PIXEL) / 2, YEUX_Y = 90;
// Zone à redessiner : les yeux, leur course et la bouche.
constexpr int ZONE_X = YEUX_X - PIXEL, ZONE_Y = YEUX_Y - 2 * PIXEL, ZONE_L = 22 * PIXEL, ZONE_H = 15 * PIXEL;
static_assert(ZONE_X >= 0 && ZONE_Y >= 0 && ZONE_X + ZONE_L <= ECRAN_L && ZONE_Y + ZONE_H <= ECRAN_H, "zone hors de l'écran");

inline uint16_t rgb(int r, int v, int b) { return static_cast<uint16_t>((r >> 3) << 11 | (v >> 2) << 5 | b >> 3); }

struct Vue { uint8_t emotion = JOIE; bool cligne = false; int8_t regardX = 0, regardY = 0; uint8_t bouche = 0; };

/** Peint la zone des yeux dans `p` (ZONE_L × ZONE_H). */
inline void dessine(uint16_t* p, const Vue& v) {
  const uint8_t e = v.emotion < NB_EMOTIONS ? v.emotion : static_cast<uint8_t>(JOIE);
  const uint32_t* g = VISAGES[v.cligne && e != SOMMEIL ? static_cast<int>(NB_EMOTIONS) : e];
  int r = 0, ve = 229, b = 255;
  if (e == AMOUR) { r = 255; ve = 61; } else if (e == COLERE) { r = 255; ve = 74; b = 61; }
  else if (e == EXCITATION) { r = 255; ve = 212; b = 0; } else if (e == TRISTESSE) { r = 90; ve = 168; }
  const int ox = PIXEL + static_cast<int>(borne(v.regardX, -100, 100)) * PIXEL / 100;
  const int bouche = v.bouche > 100 ? 100 : v.bouche;
  const int oy = 2 * PIXEL + static_cast<int>(borne(v.regardY, -100, 100)) * PIXEL / 100 - (bouche ? PIXEL : 0);
  const int by = 12 * PIXEL, bh = bouche * PIXEL * 2 / 100, bx = (ZONE_L - 5 * PIXEL) / 2;
  for (int y = 0; y < ZONE_H; y++) {
    const float ombre = (y + ZONE_Y) % 6 < 2 ? .62f : 1; // lignes du tube
    const uint16_t plein = rgb(static_cast<int>(r * ombre), static_cast<int>(ve * ombre), static_cast<int>(b * ombre));
    const uint16_t fond = rgb(static_cast<int>(8 * ombre), static_cast<int>(30 * ombre), static_cast<int>(34 * ombre));
    const int rang = y >= oy ? (y - oy) / PIXEL : -1;
    const uint32_t bits = rang >= 0 && rang < 9 ? g[rang] : 0;
    for (int x = 0; x < ZONE_L; x++) {
      const int c = x >= ox ? (x - ox) / PIXEL : -1;
      const bool oeil = c >= 0 && c < 20 && (bits >> (19 - c) & 1);
      const bool levre = y >= by && y < by + bh && x >= bx && x < bx + 5 * PIXEL;
      *p++ = oeil || levre ? plein : fond;
    }
  }
}
} // namespace lmg
