// Copier ce fichier en cle.h (ignoré par Git) et remplacer les 16 octets par les siens, tirés au hasard :
//   python -c "import secrets; print(', '.join(hex(b) for b in secrets.token_bytes(16)))"
// La même clé va dans les deux cartes. Elle évite qu'un autre appareil se fasse passer pour le visage.
#pragma once
#include <stdint.h>
#error "Remplacer la clé, puis supprimer cette ligne."
static const uint8_t CLE[16] = {0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0};
