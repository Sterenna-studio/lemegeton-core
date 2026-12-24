// Le visage qui vit tout seul, sans le corps : pour le premier essai, avec l'écran seulement.
// Il regarde autour de lui, change d'humeur, suit le doigt, aime les caresses et finit par s'endormir.
// Sans rien d'Arduino : les essais le font vivre des heures sur un PC.
#pragma once
#include "lmg_dessin.h"

namespace lmg {
/** Le doigt sur l'écran, en points ; pose : il touche. */
struct Doigt { bool pose = false; int x = 0, y = 0; };

class VieSeule {
 public:
  static constexpr uint32_t CARESSE = 700, DODO = 90000;
  explicit VieSeule(uint32_t graine = 1) : alea_(graine ? graine : 1) {}

  /** t : millisecondes depuis l'allumage (le retour à zéro au bout de 49 jours ne gêne pas). */
  Vue pas(uint32_t t, const Doigt& d) {
    if (!lance_) { lance_ = true; vu_ = humeurA_ = regardA_ = t; clinA_ = t + 2500; }
    if (d.pose && !pose_) {
      if (dort_) { dort_ = false; ressent(SURPRISE, t, 1300); }
      else {
        tapes_ = t - tapeA_ < 900 ? tapes_ + 1 : 1;
        if (tapes_ >= 8) ressent(COLERE, t, 5000);
        else if (tapes_ >= 4) ressent(EXCITATION, t, 2500);
      }
      tapeA_ = t; poseA_ = t;
    }
    if (d.pose) {
      vu_ = t;
      // Un doigt qui reste : une caresse. Pas quand il est fâché.
      if (t - poseA_ > CARESSE && !(emoi_ && senti_ == COLERE)) ressent(AMOUR, t, 1800);
      butX_ = borne((d.x - ECRAN_L / 2) * 100.f / (ECRAN_L / 2), -100, 100);
      butY_ = borne((d.y - ECRAN_H / 2) * 100.f / (ECRAN_H / 2), -100, 100);
      regardA_ = t + 1500;
    }
    pose_ = d.pose;
    if (emoi_ && static_cast<int32_t>(t - emoiA_) >= 0) emoi_ = false;
    if (!dort_ && t - vu_ > DODO) dort_ = true;
    if (!dort_ && static_cast<int32_t>(t - humeurA_) >= 0) {
      constexpr uint8_t H[] = {JOIE, JOIE, JOIE, CONFUSION, SURPRISE, EXCITATION};
      humeur_ = H[hasard(sizeof H)];
      humeurA_ = t + (humeur_ == JOIE ? 9000 : 2500) + hasard(6000);
    }
    if (!d.pose && static_cast<int32_t>(t - regardA_) >= 0) {
      const bool devant = hasard(3) == 0;
      butX_ = devant ? 0 : static_cast<float>(hasard(181)) - 90; butY_ = devant ? 0 : static_cast<float>(hasard(101)) - 50;
      regardA_ = t + 1200 + hasard(3800);
    }
    if (dort_) butX_ = butY_ = 0;
    x_ += (butX_ - x_) * .22f; y_ += (butY_ - y_) * .22f;
    if (static_cast<int32_t>(t - clinA_) > 140) clinA_ = t + 2500 + hasard(3500);
    Vue v;
    v.emotion = emoi_ ? senti_ : dort_ ? static_cast<uint8_t>(SOMMEIL) : humeur_;
    v.cligne = static_cast<int32_t>(t - clinA_) >= 0;
    v.regardX = static_cast<int8_t>(x_); v.regardY = static_cast<int8_t>(y_);
    return v;
  }
  bool dort() const { return dort_; }

 private:
  void ressent(uint8_t e, uint32_t t, uint32_t duree) { senti_ = e; emoiA_ = t + duree; emoi_ = true; }
  uint32_t hasard(uint32_t n) { alea_ ^= alea_ << 13; alea_ ^= alea_ >> 17; alea_ ^= alea_ << 5; return alea_ % n; }
  uint32_t alea_, vu_ = 0, humeurA_ = 0, regardA_ = 0, clinA_ = 0, emoiA_ = 0, tapeA_ = 0, poseA_ = 0;
  int tapes_ = 0;
  float x_ = 0, y_ = 0, butX_ = 0, butY_ = 0;
  uint8_t humeur_ = JOIE, senti_ = JOIE;
  bool lance_ = false, pose_ = false, dort_ = false, emoi_ = false;
};
} // namespace lmg
