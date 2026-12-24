// Lemegéton, vrai robot : programme du corps (ESP32-S3-DevKitC-1).
// Servos, roues, capteurs de bord, touches, lumières, son. Aucune connexion à Internet, aucun micro.
// Le visage (l'autre carte) donne des nouvelles par ESP-NOW ; sans elles pendant 1 s, tout s'arrête.
#include <Arduino.h>
#include <Preferences.h>
#include <WiFi.h>
#include <Wire.h>
#include <driver/i2s.h>
#include <driver/pcnt.h>
#include <esp_adc_cal.h>
#include <esp_now.h>
#include <esp_task_wdt.h>
#include <mbedtls/md.h>
#include "../../commun/lmg_lumieres.h"
#include "../../commun/lmg_regles.h"
#if __has_include("../../commun/cle.h")
#include "../../commun/cle.h"
#else
#error "Copier commun/cle.exemple.h en commun/cle.h et y mettre 16 octets tirés au hasard."
#endif
using namespace lmg;

// ── Broches : celles des étapes de câblage ──
constexpr int B_CAPT[NB_CAPT] = {1, 2, 4, 5}, B_VOLUME = 6, B_BOUTONS = 7, B_TOUCHES = 10;
constexpr adc1_channel_t CANAL_CAPT[NB_CAPT] = {ADC1_CHANNEL_0, ADC1_CHANNEL_1, ADC1_CHANNEL_3, ADC1_CHANNEL_4};  // les mêmes broches
esp_adc_cal_characteristics_t etalon;
constexpr int B_SDA = 8, B_SCL = 9, B_OE = 47;
constexpr int B_MOT[4] = {11, 12, 13, 14}, B_SLP = 21, B_CODEUR[4] = {15, 16, 17, 18};
constexpr int B_BCLK = 39, B_LRC = 40, B_DIN = 41, B_LUM = 42, B_ANT = 48;  // 48 : sur une DevKitC-1 v1.0, la LED de la carte suit l'antenne
constexpr uint8_t PCA = 0x40;
constexpr bool ANTENNE_RVB = false;  // true si le rouge et le vert de l'antenne sont échangés : cela dépend du fabricant
constexpr uint8_t LUM_MAX = 40;  // sur 255, soit moins de 20 %

Gestes gestes;
Roues roues;
Clavier clavier, boutons;
Ecoute visage;
Preferences memoire;
portMUX_TYPE verrou = portMUX_INITIALIZER_UNLOCKED;

// ── Réglages propres à ce robot, gardés en mémoire ──
struct Reglage { float us0; int8_t sens; uint8_t fait; };  // us0 : impulsion à la position de repos
Reglage reg[NB_ART];
int8_t sensRoue[2] = {1, 1}, sensCodeur[2] = {1, 1};
uint16_t seuilVide = 1600;  // mV : au-dessus, le capteur ne voit plus la table
float usParDegre(int i) { return ARTS[i].grand ? 2000.f / 180 : 10.5f; }

enum Etat : uint8_t { DORT, EVEIL, EVEILLE, ARRET };
volatile Etat etat = DORT;
uint8_t emotion = SOMMEIL, volume = 0;
volatile uint8_t bouche = 0;
volatile uint16_t capteurMv[NB_CAPT];
uint32_t seance, numero;
volatile int essaiRoue = -1; volatile uint32_t essaiFin = 0; volatile int32_t essaiTops = 0;  // « tourne g », roues en l'air
bool console = false;  // réglage par USB : les gestes automatiques se taisent

bool regle() { for (auto& r : reg) if (!r.fait) return false; return true; }

// ── Servos ──
bool ecritPca(uint8_t r, const uint8_t* d, size_t n) {
  Wire.beginTransmission(PCA); Wire.write(r); Wire.write(d, n);
  return Wire.endTransmission() == 0;
}
bool ecritPca(uint8_t r, uint8_t v) { return ecritPca(r, &v, 1); }
bool impulsion(int i, float us) {  // us = 0 : plus de signal
  uint16_t fin = us > 0 ? static_cast<uint16_t>(lroundf(borne(us, 500, 2500) * 4096 / 20000)) : 4096;
  const uint8_t d[4] = {0, 0, static_cast<uint8_t>(fin), static_cast<uint8_t>(fin >> 8)};
  return ecritPca(0x06 + 4 * i, d, 4);
}
void servosCoupes() { digitalWrite(B_OE, HIGH); }
bool demarrePca() {
  bool ok = ecritPca(0x00, 0x10) && ecritPca(0xFE, 121) && ecritPca(0x00, 0x20);  // 50 Hz
  delay(1);
  ok &= ecritPca(0x01, 0x04);
  for (int i = 0; i < 16; i++) ok &= impulsion(i, 0);
  return ok;
}
float usDe(int i, float angle) { return reg[i].us0 + (angle - ARTS[i].repos) * usParDegre(i) * reg[i].sens; }

// ── Arrêt : le même pour tout le monde ──
void arretGeneral(bool panne) {
  servosCoupes();
  for (int i = 0; i < NB_ART; i++) impulsion(i, 0);  // sinon un ancien signal repartirait avec OE
  portENTER_CRITICAL(&verrou); gestes.arrete(); roues.freine(); portEXIT_CRITICAL(&verrou);
  if (panne) etat = ARRET;
}

// ── Roues et capteurs : 250 fois par seconde, dans leur propre tâche ──
void moteur(int k, float d, bool frein) {
  const int a = 2 * k, b = a + 1;
  d *= sensRoue[k];
  const int p = static_cast<int>(1023 * (1 - fminf(fabsf(d), 1)));
  if (frein) { ledcWrite(a, 1023); ledcWrite(b, 1023); }
  else if (d == 0) { ledcWrite(a, 0); ledcWrite(b, 0); }
  else { ledcWrite(a, d > 0 ? 1023 : p); ledcWrite(b, d > 0 ? p : 1023); }  // freinage entre les impulsions
}
void tacheRoues(void*) {
  esp_task_wdt_add(nullptr);
  TickType_t rdv = xTaskGetTickCount();
  bool vide[NB_CAPT] = {true, true, true, true};
  uint32_t avant = micros();
  for (;;) {
    vTaskDelayUntil(&rdv, pdMS_TO_TICKS(4));
    esp_task_wdt_reset();
    for (int i = 0; i < NB_CAPT; i++) {
      const uint32_t mv = esp_adc_cal_raw_to_voltage(max(0, adc1_get_raw(CANAL_CAPT[i])), &etalon);
      capteurMv[i] = mv;
      if (mv > seuilVide) vide[i] = true; else if (mv < seuilVide * 4 / 5) vide[i] = false;
    }
    int32_t tops[2];
    for (int k = 0; k < 2; k++) {
      int16_t n = 0;
      pcnt_get_counter_value(static_cast<pcnt_unit_t>(k), &n);
      pcnt_counter_clear(static_cast<pcnt_unit_t>(k));
      tops[k] = n * sensCodeur[k];
    }
    const uint32_t t = micros(); const float dt = (t - avant) * 1e-6f; avant = t;
    portENTER_CRITICAL(&verrou);
    if (!visage.present() || etat != EVEILLE) roues.freine();
    roues.avance(dt, tops, vide);
    const float d0 = roues.duty[0], d1 = roues.duty[1]; const bool f = roues.frein, a = roues.actif();
    portEXIT_CRITICAL(&verrou);
    const int e = essaiRoue;
    if (e >= 0) {  // réglage : une roue à la fois, brièvement, et seulement en l'air
      if (etat == DORT && vide[0] && vide[1] && vide[2] && vide[3] && static_cast<int32_t>(millis() - essaiFin) < 0) {
        essaiTops += tops[e]; digitalWrite(B_SLP, HIGH); moteur(e, .3f, false); moteur(1 - e, 0, false); continue;
      }
      essaiRoue = -1;
    }
    digitalWrite(B_SLP, a || f);
    moteur(0, d0, f); moteur(1, d1, f);
  }
}
void codeur(int k) {
  const int a = B_CODEUR[2 * k], b = B_CODEUR[2 * k + 1];
  const auto u = static_cast<pcnt_unit_t>(k);
  pcnt_config_t c = {};
  c.unit = u; c.counter_h_lim = 30000; c.counter_l_lim = -30000;
  c.channel = PCNT_CHANNEL_0; c.pulse_gpio_num = a; c.ctrl_gpio_num = b;
  c.pos_mode = PCNT_COUNT_DEC; c.neg_mode = PCNT_COUNT_INC; c.lctrl_mode = PCNT_MODE_REVERSE; c.hctrl_mode = PCNT_MODE_KEEP;
  pcnt_unit_config(&c);
  c.channel = PCNT_CHANNEL_1; c.pulse_gpio_num = b; c.ctrl_gpio_num = a;
  c.pos_mode = PCNT_COUNT_INC; c.neg_mode = PCNT_COUNT_DEC;
  pcnt_unit_config(&c);
  pcnt_set_filter_value(u, 100); pcnt_filter_enable(u);
  pcnt_counter_pause(u); pcnt_counter_clear(u); pcnt_counter_resume(u);
}

// ── Son : une petite voix de synthèse, sans enregistrement ──
struct Note { uint16_t hz, ms; };
QueueHandle_t notes;
void chante(std::initializer_list<Note> l) { for (const Note& n : l) xQueueSend(notes, &n, 0); }
void tacheSon(void*) {
  constexpr int F = 22050;
  i2s_config_t c = {};
  c.mode = static_cast<i2s_mode_t>(I2S_MODE_MASTER | I2S_MODE_TX); c.sample_rate = F;
  c.bits_per_sample = I2S_BITS_PER_SAMPLE_16BIT; c.channel_format = I2S_CHANNEL_FMT_RIGHT_LEFT;
  c.communication_format = I2S_COMM_FORMAT_STAND_I2S; c.dma_buf_count = 4; c.dma_buf_len = 256; c.tx_desc_auto_clear = true;
  i2s_pin_config_t p = {};
  p.mck_io_num = I2S_PIN_NO_CHANGE; p.bck_io_num = B_BCLK; p.ws_io_num = B_LRC; p.data_out_num = B_DIN; p.data_in_num = I2S_PIN_NO_CHANGE;
  if (i2s_driver_install(I2S_NUM_0, &c, 0, nullptr) != ESP_OK || i2s_set_pin(I2S_NUM_0, &p) != ESP_OK) vTaskDelete(nullptr);
  static int16_t bloc[256]; float ph = 0; Note n;
  for (;;) {
    if (xQueueReceive(notes, &n, portMAX_DELAY) != pdTRUE) continue;
    const int total = F * n.ms / 1000;
    bouche = n.hz ? 70 : 0;
    for (int i = 0; i < total;) {
      int k = 0;
      for (; k < 128 && i < total; k++, i++) {
        const float env = fminf(1, fminf(i, total - i) / 200.f);
        ph += 6.2831853f * n.hz / F; if (ph > 6.2831853f) ph -= 6.2831853f;
        const float s = n.hz ? (sinf(ph) + .3f * sinf(2 * ph)) * env * volume * 60 : 0;  // au plus un quart de la pleine échelle
        bloc[2 * k] = bloc[2 * k + 1] = static_cast<int16_t>(s);
      }
      size_t ecrit; i2s_write(I2S_NUM_0, bloc, k * 4, &ecrit, portMAX_DELAY);
    }
    bouche = 0;
  }
}

uint32_t finApercu = 0;  // endormi, un réglage de lumière se montre 20 s
bool apercu(uint32_t t) { return finApercu && static_cast<int32_t>(finApercu - t) > 0; }

// ── Lumières : 34 sous le clavier, une dans la boule de l'antenne ──
struct Bande { rmt_obj_t* rmt = nullptr; rmt_data_t* bits; int n; };
rmt_data_t bitsClavier[NB_LUM * 24], bitsAntenne[24];
Bande bandeClavier{nullptr, bitsClavier, NB_LUM}, bandeAntenne{nullptr, bitsAntenne, 1};
uint8_t modeClavier = CLAVIER_ETAT; Antenne antenne;
void montre(Bande& l, const Rvb* c) {  // LUM_MAX borne tout, quel que soit le mode
  if (!l.rmt) return;
  auto k = [](uint8_t v) { return static_cast<uint32_t>(v) * LUM_MAX / 255; };
  for (int j = 0; j < l.n; j++) {
    const uint32_t mot = k(c[j].v) << 16 | k(c[j].r) << 8 | k(c[j].b);
    for (int i = 0; i < 24; i++) {
      const bool un = mot >> (23 - i) & 1;
      rmt_data_t& q = l.bits[j * 24 + i];
      q.level0 = 1; q.duration0 = un ? 8 : 4; q.level1 = 0; q.duration1 = un ? 4 : 8;
    }
  }
  rmtWrite(l.rmt, l.bits, l.n * 24);
}
void montreAntenne(Rvb c) { if (ANTENNE_RVB) c = {c.v, c.r, c.b}; montre(bandeAntenne, &c); }
void unies(Rvb c) { Rvb t[NB_LUM]; for (auto& x : t) x = c; montre(bandeClavier, t); montreAntenne(c); }
Rvb couleurHumeur() {
  switch (emotion) {
    case AMOUR: return {255, 61, 255}; case COLERE: return {255, 42, 26}; case TRISTESSE: return {47, 123, 255};
    case EXCITATION: return {255, 212, 0}; default: return {0, 229, 255};
  }
}
void lumieresEtat() {
  const uint32_t t = millis();
  // L'arrêt et le réveil passent avant tout réglage : ils préviennent.
  if (etat == ARRET) { unies({static_cast<uint8_t>(t / 400 % 2 ? 255 : 30), 0, 0}); return; }
  if (etat == EVEIL) { const uint8_t c = t / 200 % 2 ? 255 : 40; unies({c, static_cast<uint8_t>(c / 2), 0}); return; }  // prudence : il va bouger
  Rvb l[NB_LUM], a = {0, 0, 0};
  if (etat == DORT && !apercu(t)) clavierCouleurs(CLAVIER_ETAT, 0, {12, 10, 6}, l);
  else {
    const uint8_t c = 170 + 60 * sinf(t / 900.f), d = c / 4, e = c * 3 / 4;
    const float s = (t % 3600000) * .001f;
    clavierCouleurs(modeClavier, s, emotion == AMOUR ? Rvb{c, d, c} : Rvb{c, c, e}, l);
    a = antenneCouleur(antenne, s, couleurHumeur());
  }
  montre(bandeClavier, l); montreAntenne(a);
}

// ── Radio ──
void sceau(const uint8_t* cle, const uint8_t* d, size_t n, uint8_t s[8]) {
  uint8_t h[32];
  mbedtls_md_hmac(mbedtls_md_info_from_type(MBEDTLS_MD_SHA256), cle, 16, d, n, h);
  memcpy(s, h, 8);
}
const uint8_t TOUS[6] = {255, 255, 255, 255, 255, 255};
void recu(const uint8_t*, const uint8_t* d, int n) {
  Trame t;
  if (!lisTrame(d, n, 2, CLE, sceau, t)) return;
  portENTER_CRITICAL(&verrou); visage.accepte(t, seance); portEXIT_CRITICAL(&verrou);
}
void envoie() {
  Trame t = {};
  t.genre = 1; t.seance = seance; t.numero = ++numero;
  t.emotion = emotion; t.bouche = bouche; t.etat = etat;
  t.regardX = static_cast<int8_t>(borne(gestes.angle(TETE) * 2, -100, 100));
  t.regardY = static_cast<int8_t>(borne(-gestes.angle(HOCHE) * 6, -100, 100));
  scelle(t, CLE, sceau);
  esp_now_send(TOUS, reinterpret_cast<uint8_t*>(&t), sizeof t);
}

// ── Mémoire ──
void gardePose() { float p[NB_ART]; for (int i = 0; i < NB_ART; i++) p[i] = gestes.angle(i); memoire.putBytes("pose", p, sizeof p); }
void gardeReglages() {
  memoire.putBytes("reg", reg, sizeof reg); memoire.putBytes("roue", sensRoue, 2); memoire.putBytes("codeur", sensCodeur, 2);
  memoire.putUShort("seuil", seuilVide);
}
void gardeLumieres() {
  memoire.putUChar("clavier", modeClavier); memoire.putBytes("antenne", &antenne, sizeof antenne);
}
void chargeReglages() {
  for (int i = 0; i < NB_ART; i++) reg[i] = {ARTS[i].grand ? 1500.f : 710.f, 1, 0};
  Reglage l[NB_ART];
  if (memoire.getBytes("reg", l, sizeof l) == sizeof l) memcpy(reg, l, sizeof l);
  memoire.getBytes("roue", sensRoue, 2); memoire.getBytes("codeur", sensCodeur, 2);
  seuilVide = memoire.getUShort("seuil", seuilVide);
  modeClavier = memoire.getUChar("clavier", CLAVIER_ETAT); if (modeClavier >= NB_CLAVIER) modeClavier = CLAVIER_ETAT;
  Antenne n;
  if (memoire.getBytes("antenne", &n, sizeof n) == sizeof n && n.mode < NB_ANTENNE && n.lum <= 100) antenne = n;
  float p[NB_ART];
  if (memoire.getBytes("pose", p, sizeof p) == sizeof p) for (int i = 0; i < NB_ART; i++) gestes.suppose(i, p[i]);
}

// ── Comportements ──
void joue(std::initializer_list<Geste> l) { portENTER_CRITICAL(&verrou); for (const Geste& g : l) gestes.ajoute(g); portEXIT_CRITICAL(&verrou); }
void auRepos() {
  joue({{COUDE_G, 0, COUDE_D, 0}, {ECART_G, 6, ECART_D, 6}, {EPAULE_G, 0}, {EPAULE_D, 0}, {HOCHE, 0}, {TETE, 0}});
}
uint32_t prochainEveil = 0; int rangEveil = -1;
void reveille() {
  if (!regle()) { chante({{200, 250}}); Serial.println("Servos pas encore réglés : voir README, « Réglage »."); return; }
  if (!visage.present()) { chante({{200, 250}}); Serial.println("Pas de nouvelles du visage."); return; }
  // La vraie position des servos est inconnue : ils sont réveillés un par un, après 3 s de lumière orange.
  etat = EVEIL; emotion = SURPRISE; rangEveil = -1; prochainEveil = millis() + 3000;
  chante({{520, 90}, {0, 60}, {660, 90}});
}
void eveilPasAPas() {
  if (static_cast<int32_t>(millis() - prochainEveil) < 0) return;
  if (rangEveil >= 0) impulsion(rangEveil, 0);
  if (++rangEveil >= NB_ART) { etat = EVEILLE; emotion = JOIE; auRepos(); return; }
  impulsion(rangEveil, usDe(rangEveil, gestes.angle(rangEveil)));
  digitalWrite(B_OE, LOW);
  prochainEveil = millis() + 700;
}
void appui(int k) {
  portENTER_CRITICAL(&verrou); const bool bouge = gestes.occupe() || roues.actif(); portEXIT_CRITICAL(&verrou);
  // N'importe quelle touche arrête ce qui bouge.
  if (bouge || etat == EVEIL) { arretGeneral(false); if (etat == EVEIL) { etat = DORT; emotion = SOMMEIL; } chante({{330, 120}}); gardePose(); return; }
  if (etat == ARRET) { if (k == 0) { portENTER_CRITICAL(&verrou); roues.acquitte(); portEXIT_CRITICAL(&verrou); etat = DORT; emotion = SOMMEIL; } return; }
  if (k == 0) { if (etat == DORT) reveille(); else { gardePose(); servosCoupes(); etat = DORT; emotion = SOMMEIL; chante({{520, 90}, {390, 160}}); } return; }
  if (etat != EVEILLE) return;
  digitalWrite(B_OE, LOW);
  switch (k) {
    case 1:  // salut de la main gauche
      emotion = JOIE; chante({{620, 90}, {780, 120}});
      joue({{ECART_G, 100}, {COUDE_G, 75}, {COUDE_G, 30}, {COUDE_G, 75}, {COUDE_G, 30}, {COUDE_G, 75}, {COUDE_G, 0, ECART_G, 6}});
      break;
    case 2:  // regarde autour de lui
      emotion = CONFUSION; joue({{TETE, 35, AUCUNE, 0, .6f}, {HOCHE, 8, AUCUNE, 0, .5f}, {TETE, -35, AUCUNE, 0, .6f}, {HOCHE, 0}, {TETE, 0}});
      break;
    case 3:  // danse sur place
      emotion = EXCITATION; chante({{520, 120}, {620, 120}, {780, 120}, {620, 120}, {520, 200}});
      joue({{ECART_G, 60, ECART_D, 60}, {COUDE_G, 80, COUDE_D, 10}, {COUDE_G, 10, COUDE_D, 80}, {COUDE_G, 80, COUDE_D, 10}, {HOCHE, 10}, {HOCHE, 0}, {COUDE_G, 0, COUDE_D, 0}, {ECART_G, 6, ECART_D, 6}});
      break;
    case 4: case 5: {
      bool vide[NB_CAPT]; for (int i = 0; i < NB_CAPT; i++) vide[i] = capteurMv[i] > seuilVide * 4 / 5;
      portENTER_CRITICAL(&verrou);
      const float mm = roues.ordre(k == 4 ? 150 : -60, vide, !gestes.occupe());
      const bool pretes = roues.pretes();
      portEXIT_CRITICAL(&verrou);
      if (mm == 0) { chante({{200, 250}}); Serial.println(pretes ? "Déplacement refusé." : "Le soulever un instant pour vérifier les capteurs de bord."); }
      break;
    }
  }
}
void bouton(int k) {
  constexpr uint8_t humeurs[6] = {JOIE, SURPRISE, AMOUR, TRISTESSE, COLERE, PEUR};
  if (etat == EVEILLE) { emotion = humeurs[k]; chante({{static_cast<uint16_t>(440 + 70 * k), 90}}); }
}

// ── Réglage par USB ──
int article(const String& s) { for (int i = 0; i < NB_ART; i++) if (s == ARTS[i].nom) return i; return -1; }
int enReglage = -1; float usReglage = 0; uint32_t finReglage = 0;
void commande(String l) {
  l.trim(); if (!l.length()) return;
  const int e1 = l.indexOf(' '), e2 = e1 < 0 ? -1 : l.indexOf(' ', e1 + 1);
  const String m = e1 < 0 ? l : l.substring(0, e1), a = e1 < 0 ? "" : l.substring(e1 + 1, e2 < 0 ? l.length() : e2), b = e2 < 0 ? "" : l.substring(e2 + 1);
  if (m == "stop") { arretGeneral(false); enReglage = -1; console = false; etat = DORT; emotion = SOMMEIL; return; }
  if (m == "etat") {
    Serial.printf("etat %d, visage %s, panne %d, capteurs vus %d/15\n", etat, visage.present() ? "present" : "absent", roues.panne(), roues.verifies());
    for (int i = 0; i < NB_ART; i++) Serial.printf("  %-9s %6.1f deg  %.0f us  sens %+d  %s\n", ARTS[i].nom, gestes.angle(i), reg[i].us0, reg[i].sens, reg[i].fait ? "regle" : "A REGLER");
    Serial.printf("  capteurs (mV) pointe_g %u talon_g %u pointe_d %u talon_d %u, seuil %u\n", capteurMv[0], capteurMv[1], capteurMv[2], capteurMv[3], seuilVide);
    return;
  }
  // Lumières : elles se règlent aussi pendant qu'il est réveillé.
  if (m == "clavier") {
    const int r = rangDe(NOMS_CLAVIER, a.c_str()); if (r < 0) { Serial.println("clavier etat|lettres|rvb|coeur|visage"); return; }
    modeClavier = r; gardeLumieres(); finApercu = millis() + 20000; return;
  }
  if (m == "antenne") {
    const int r = rangDe(NOMS_ANTENNE, a.c_str()); Rvb c = antenne.c;
    if (r < 0 || (b.length() && !lisCouleur(b.c_str(), c))) { Serial.println("antenne eteinte|fixe|souffle|arc|humeur [ff3dff]"); return; }
    antenne.mode = r; antenne.c = c; gardeLumieres(); finApercu = millis() + 20000; return;
  }
  if (m == "lueur") {
    const int v = a.toInt(); if (!a.length() || !isDigit(a[0]) || v > 100) { Serial.println("lueur 0 à 100"); return; }
    antenne.lum = v; gardeLumieres(); finApercu = millis() + 20000; return;
  }
  if (etat != DORT) { Serial.println("D'abord l'endormir (touche verte) ou « stop »."); return; }
  if (m == "seuil") { const int v = a.toInt(); if (v >= 300 && v <= 2900) { seuilVide = v; gardeReglages(); } else Serial.println("Entre 300 et 2900 mV."); return; }
  if (m == "roue" || m == "codeur") {  // roue g : inverse le sens
    const int k = a == "g" ? 0 : a == "d" ? 1 : -1; if (k < 0) { Serial.println("g ou d ?"); return; }
    int8_t& s = m == "roue" ? sensRoue[k] : sensCodeur[k]; s = -s; gardeReglages(); return;
  }
  if (m == "tourne") {
    const int k = a == "g" ? 0 : a == "d" ? 1 : -1; if (k < 0) { Serial.println("g ou d ?"); return; }
    essaiTops = 0; essaiFin = millis() + 400; essaiRoue = k; delay(500);
    Serial.printf("%d tops. Elle doit tourner vers l'avant et compter en positif ; sinon « roue » ou « codeur ». 0 : pas en l'air, ou débranchée.\n", static_cast<int>(essaiTops));
    return;
  }
  const int i = article(a);
  if (i < 0) { Serial.println("Commandes : etat, stop, clavier <mode>, antenne <mode> [couleur], lueur 0-100, tourne g|d, cran <art> <us>, zero <art>, sens <art>, seuil <mV>, roue g|d, codeur g|d"); return; }
  if (m == "cran") {  // au plus 30 µs à la fois, soit environ 3°
    const float d = borne(b.toFloat(), -30, 30);
    if (enReglage != i) { if (enReglage >= 0) impulsion(enReglage, 0); enReglage = i; usReglage = reg[i].us0; }
    usReglage = borne(usReglage + d, 500, 2500);
    impulsion(i, usReglage); digitalWrite(B_OE, LOW); finReglage = millis() + 700; console = true;
    Serial.printf("%s : %.0f us\n", ARTS[i].nom, usReglage);
  } else if (m == "zero" && enReglage == i) {  // ici, l'articulation est à sa position de repos
    reg[i].us0 = usReglage; reg[i].fait = 1; gestes.suppose(i, ARTS[i].repos); gardeReglages(); gardePose(); Serial.println("Repos enregistré.");
  } else if (m == "sens") { reg[i].sens = -reg[i].sens; gardeReglages(); Serial.printf("sens %+d\n", reg[i].sens); }
  else Serial.println("Commande inconnue, ou « cran » d'abord.");
}

void setup() {
  // D'abord tout couper : OE haut (servos), SLP bas (roues).
  digitalWrite(B_OE, HIGH); pinMode(B_OE, OUTPUT); digitalWrite(B_OE, HIGH);
  pinMode(B_SLP, OUTPUT); digitalWrite(B_SLP, LOW);
  Serial.begin(115200);
  for (int i = 0; i < 4; i++) { ledcSetup(i, 20000, 10); ledcAttachPin(B_MOT[i], i); ledcWrite(i, 0); }
  // Un capteur débranché doit ressembler au vide, pas à une table : la résistance interne le tire vers le haut.
  // Lecture directe : analogRead couperait cette résistance à chaque mesure.
  analogReadMilliVolts(B_VOLUME);
  adc1_config_width(ADC_WIDTH_BIT_12);
  esp_adc_cal_characterize(ADC_UNIT_1, ADC_ATTEN_DB_12, ADC_WIDTH_BIT_12, 1100, &etalon);
  for (int i = 0; i < NB_CAPT; i++) { adc1_config_channel_atten(CANAL_CAPT[i], ADC_ATTEN_DB_12); gpio_pullup_en(static_cast<gpio_num_t>(B_CAPT[i])); }
  memoire.begin("lemegeton", false);
  chargeReglages();
  Wire.begin(B_SDA, B_SCL, 400000); Wire.setTimeOut(20);
  if (!demarrePca()) { etat = ARRET; Serial.println("Carte des servos absente."); }
  codeur(0); codeur(1);
  notes = xQueueCreate(24, sizeof(Note));
  bandeClavier.rmt = rmtInit(B_LUM, RMT_TX_MODE, RMT_MEM_128); bandeAntenne.rmt = rmtInit(B_ANT, RMT_TX_MODE, RMT_MEM_64);
  for (Bande* l : {&bandeClavier, &bandeAntenne}) if (l->rmt) rmtSetTick(l->rmt, 100); else Serial.println("Une bande de lumières ne répond pas.");
  seance = esp_random();
  WiFi.mode(WIFI_STA); WiFi.disconnect();  // radio allumée, aucun réseau
  esp_now_peer_info_t p = {}; memcpy(p.peer_addr, TOUS, 6);
  if (esp_now_init() != ESP_OK || esp_now_add_peer(&p) != ESP_OK || esp_now_register_recv_cb(recu) != ESP_OK) { etat = ARRET; Serial.println("Radio en panne."); }
  esp_task_wdt_init(1, true); esp_task_wdt_add(nullptr);  // un programme figé 1 s : redémarrage, donc tout coupé
  xTaskCreatePinnedToCore(tacheRoues, "roues", 4096, nullptr, 20, nullptr, 1);
  xTaskCreatePinnedToCore(tacheSon, "son", 4096, nullptr, 5, nullptr, 0);
}

void loop() {
  static uint32_t avant = millis(), t20 = 0, t50 = 0; static bool bougeait = false; static String ligne;
  esp_task_wdt_reset();
  const uint32_t t = millis(); const float dt = (t - avant) * .001f; avant = t;

  // Servos.
  bool imp[NB_ART]; float ang[NB_ART]; bool occupe, present; Panne panne;
  portENTER_CRITICAL(&verrou);
  visage.passe(dt); present = visage.present();
  if (etat == EVEILLE && present) gestes.avance(dt, !roues.actif());
  for (int i = 0; i < NB_ART; i++) { imp[i] = gestes.impulsion(i); ang[i] = gestes.angle(i); }
  occupe = gestes.occupe(); panne = roues.panne();
  portEXIT_CRITICAL(&verrou);

  if ((etat == EVEILLE || etat == EVEIL) && !present) { arretGeneral(true); emotion = PEUR; Serial.println("Plus de nouvelles du visage : arrêt."); }
  if (etat == EVEILLE && (panne == ROUE_BLOQUEE || panne == SOULEVE)) { arretGeneral(true); emotion = SURPRISE; }
  if (etat == EVEILLE && panne == BORD) emotion = PEUR;
  if (etat == EVEIL) eveilPasAPas();
  else if (etat == EVEILLE) {
    static bool avantImp[NB_ART];
    bool ok = true;
    for (int i = 0; i < NB_ART; i++) { if (imp[i]) ok &= impulsion(i, usDe(i, ang[i])); else if (avantImp[i]) ok &= impulsion(i, 0); avantImp[i] = imp[i]; }
    if (!ok) { arretGeneral(true); Serial.println("Carte des servos muette : arrêt."); }
    if (bougeait && !occupe) gardePose();
    bougeait = occupe;
  }
  if (console && static_cast<int32_t>(t - finReglage) > 0) { if (enReglage >= 0) impulsion(enReglage, 0); servosCoupes(); console = false; }

  if (t - t20 >= 20) {
    t20 = t;
    const int k = clavier.lit(analogReadMilliVolts(B_TOUCHES)), b = boutons.lit(analogReadMilliVolts(B_BOUTONS));
    if (k >= 0) appui(k); else if (b >= 0) bouton(b);
    while (Serial.available()) { const char c = Serial.read(); if (c == '\n') { commande(ligne); ligne = ""; } else if (c != '\r' && ligne.length() < 60) ligne += c; }
  }
  if (t - t50 >= 50) { t50 = t; volume = analogReadMilliVolts(B_VOLUME) * 100 / 3100; if (volume > 100) volume = 100; lumieresEtat(); envoie(); }
  delay(5);
}
