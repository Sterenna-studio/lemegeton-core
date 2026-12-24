// Lemegéton, vrai robot : programme du visage (Waveshare ESP32-S3-Touch-LCD-7, 800 × 480).
// Il dessine ce que le corps lui dit, et lui répond dix fois par seconde qu'il l'entend.
// ESSAI_SEUL (pio run -e seul) : le premier essai, l'écran sans le corps. Ni radio ni clé ; une mire,
// puis le visage vit tout seul et réagit au doigt. Voir robot-reel/PREMIER_ESSAI.md.
#include <Arduino.h>
#include <WiFi.h>
#include <Wire.h>
#include <esp_lcd_panel_ops.h>
#include <esp_lcd_panel_rgb.h>
#include <esp_now.h>
#include <mbedtls/md.h>
#include "../../commun/lmg_dessin.h"
#ifdef ESSAI_SEUL
#include "../../commun/lmg_vie.h"
#elif __has_include("../../commun/cle.h")
#include "../../commun/cle.h"
#else
#error "Copier commun/cle.exemple.h en commun/cle.h et y mettre 16 octets tirés au hasard."
#endif
using namespace lmg;

esp_lcd_panel_handle_t ecran;
uint16_t* zone;
portMUX_TYPE verrou = portMUX_INITIALIZER_UNLOCKED;
#ifndef ESSAI_SEUL
Trame derniere = {}; uint32_t recuA = 0, numero = 0; bool entendu = false;
#endif

bool ecrit(uint8_t adresse, uint8_t v) { Wire.beginTransmission(adresse); Wire.write(v); return Wire.endTransmission() == 0; }

bool allume() {
  esp_lcd_rgb_panel_config_t c = {};
  c.clk_src = LCD_CLK_SRC_PLL160M;
  c.timings.pclk_hz = 16000000; c.timings.h_res = ECRAN_L; c.timings.v_res = ECRAN_H;
  c.timings.hsync_pulse_width = 4; c.timings.hsync_back_porch = 8; c.timings.hsync_front_porch = 8;
  c.timings.vsync_pulse_width = 4; c.timings.vsync_back_porch = 8; c.timings.vsync_front_porch = 8;
  c.timings.flags.pclk_active_neg = 1;
  c.data_width = 16; c.psram_trans_align = 64;
  c.hsync_gpio_num = 46; c.vsync_gpio_num = 3; c.de_gpio_num = 5; c.pclk_gpio_num = 7; c.disp_gpio_num = -1;
  const int d[16] = {14, 38, 18, 17, 10, 39, 0, 45, 48, 47, 21, 1, 2, 42, 41, 40};  // B3-7, G2-7, R3-7
  for (int i = 0; i < 16; i++) c.data_gpio_nums[i] = d[i];
  c.flags.fb_in_psram = 1;
  return esp_lcd_new_rgb_panel(&c, &ecran) == ESP_OK && esp_lcd_panel_reset(ecran) == ESP_OK && esp_lcd_panel_init(ecran) == ESP_OK;
}

#ifdef ESSAI_SEUL
// --- tactile GT911 : adresse 0x5D ou 0x14 selon la carte, premier doigt seulement ---
uint8_t tactile = 0;
bool lis(uint16_t registre, uint8_t* d, uint8_t n) {
  Wire.beginTransmission(tactile); Wire.write(registre >> 8); Wire.write(registre & 255);
  if (Wire.endTransmission(false) != 0 || Wire.requestFrom(tactile, n) != n) return false;
  for (uint8_t i = 0; i < n; i++) d[i] = Wire.read();
  return true;
}
void chercheTactile() {
  for (uint8_t a : {0x5D, 0x14}) {
    Wire.beginTransmission(a);
    if (Wire.endTransmission() != 0) continue;
    tactile = a;
    char id[5] = {};
    if (lis(0x8140, reinterpret_cast<uint8_t*>(id), 4)) { Serial.printf("Tactile : GT%s à l'adresse 0x%02X.\n", id, a); return; }
  }
  tactile = 0; Serial.println("Tactile : pas de réponse. Le visage vivra quand même.");
}
void lisDoigt(Doigt& d) {
  uint8_t etat, p[4];
  if (!tactile || !lis(0x814E, &etat, 1) || !(etat & 0x80)) return;  // rien de neuf : on garde le dernier
  if ((etat & 15) == 0) d.pose = false;
  else if (lis(0x8150, p, 4)) {
    if (!d.pose) Serial.printf("Doigt en %d, %d.\n", p[0] | p[1] << 8, p[2] | p[3] << 8);
    d.pose = true; d.x = p[0] | p[1] << 8; d.y = p[2] | p[3] << 8;
  }
  Wire.beginTransmission(tactile); Wire.write(0x81); Wire.write(0x4E); Wire.write(0); Wire.endTransmission();
}
/** La mire : rouge, vert, bleu, blanc, noir, de gauche à droite. D'autres couleurs : un fil de données inversé. */
void mire() {
  const uint16_t c[5] = {rgb(255, 0, 0), rgb(0, 255, 0), rgb(0, 0, 255), rgb(255, 255, 255), 0};
  for (int x = 0; x < ECRAN_L; x++) zone[x] = c[x * 5 / ECRAN_L];
  for (int y = 0; y < ECRAN_H; y++) esp_lcd_panel_draw_bitmap(ecran, 0, y, ECRAN_L, y + 1, zone);
}
#else
void sceau(const uint8_t* cle, const uint8_t* d, size_t n, uint8_t s[8]) {
  uint8_t h[32];
  mbedtls_md_hmac(mbedtls_md_info_from_type(MBEDTLS_MD_SHA256), cle, 16, d, n, h);
  memcpy(s, h, 8);
}
const uint8_t TOUS[6] = {255, 255, 255, 255, 255, 255};
void recu(const uint8_t*, const uint8_t* d, int n) {
  Trame t;
  if (!lisTrame(d, n, 1, CLE, sceau, t)) return;
  portENTER_CRITICAL(&verrou);
  // Même séance : numéro toujours plus grand. Nouvelle séance : le corps a redémarré.
  if (!entendu || t.seance != derniere.seance || t.numero > derniere.numero) { derniere = t; recuA = millis(); entendu = true; }
  portEXIT_CRITICAL(&verrou);
}
#endif

void setup() {
  Serial.begin(115200);
#ifdef ESSAI_SEUL
  delay(1500);  // le temps d'ouvrir le moniteur
  Serial.printf("\nLemegéton, essai de l'écran seul. Mémoire PSRAM : %u Ko.\n", static_cast<unsigned>(ESP.getPsramSize() / 1024));
#endif
  Wire.begin(8, 9, 400000);
  // CH422G : sorties, puis tout à 1 (écran sorti de veille et rétroéclairage), sauf EXIO5 qui garde l'USB.
  ecrit(0x24, 0x01); ecrit(0x38, 0x00); delay(20); ecrit(0x38, 0x0A); delay(120);
  zone = static_cast<uint16_t*>(heap_caps_malloc(ZONE_L * ZONE_H * 2, MALLOC_CAP_SPIRAM));
  if (!zone || !allume()) { Serial.println("Écran ou mémoire en panne."); return; }  // sans réponse, le corps ne bouge pas
#ifdef ESSAI_SEUL
  mire(); ecrit(0x38, 0x0E);
  Serial.println("Mire : rouge, vert, bleu, blanc, noir, de gauche à droite.");
  chercheTactile(); delay(4000);
#endif
  for (int y = 0; y < ECRAN_H; y++) {
    const float o = y % 6 < 2 ? .62f : 1;
    for (int x = 0; x < ECRAN_L; x++) zone[x] = rgb(static_cast<int>(8 * o), static_cast<int>(30 * o), static_cast<int>(34 * o));
    esp_lcd_panel_draw_bitmap(ecran, 0, y, ECRAN_L, y + 1, zone);
  }
  ecrit(0x38, 0x0E);
#ifdef ESSAI_SEUL
  Serial.println("Il vit. Touchez-le, caressez-le, tapotez ; sans personne 90 s, il s'endort.");
#else
  WiFi.mode(WIFI_STA); WiFi.disconnect();
  esp_now_peer_info_t p = {}; memcpy(p.peer_addr, TOUS, 6);
  if (esp_now_init() != ESP_OK || esp_now_add_peer(&p) != ESP_OK || esp_now_register_recv_cb(recu) != ESP_OK) Serial.println("Radio en panne.");
#endif
}

void loop() {
  static Vue vue, peinte; static bool premiere = true;
  if (!ecran || !zone) { delay(1000); return; }
  const uint32_t t = millis();
#ifdef ESSAI_SEUL
  static VieSeule vie(esp_random()); static Doigt doigt; static uint8_t dite = NB_EMOTIONS;
  lisDoigt(doigt);
  vue = vie.pas(t, doigt);
  if (vue.emotion != dite) { dite = vue.emotion; Serial.printf("Humeur %u.\n", dite); }
#else
  static uint32_t reponse = 0, clin = 3000;
  Trame d; uint32_t age; bool la;
  portENTER_CRITICAL(&verrou); d = derniere; age = t - recuA; la = entendu; portEXIT_CRITICAL(&verrou);
  la = la && static_cast<int32_t>(age) < 1000;
  if (la && t - reponse >= 100) {
    reponse = t;
    Trame r = {}; r.genre = 2; r.seance = d.seance; r.numero = ++numero;
    scelle(r, CLE, sceau); esp_now_send(TOUS, reinterpret_cast<uint8_t*>(&r), sizeof r);
  }
  if (static_cast<int32_t>(t - clin) > 140) clin = t + 2500 + esp_random() % 3500;
  vue.cligne = static_cast<int32_t>(t - clin) >= 0;
  vue.emotion = la ? d.emotion : SOMMEIL;
  vue.regardX = la ? d.regardX : 0; vue.regardY = la ? d.regardY : 0; vue.bouche = la ? d.bouche : 0;
#endif
  if (premiere || memcmp(&vue, &peinte, sizeof vue)) {
    premiere = false; peinte = vue;
    dessine(zone, vue);
    esp_lcd_panel_draw_bitmap(ecran, ZONE_X, ZONE_Y, ZONE_X + ZONE_L, ZONE_Y + ZONE_H, zone);
  }
  delay(15);
}
