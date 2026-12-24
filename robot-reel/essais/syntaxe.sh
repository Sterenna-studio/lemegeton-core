#!/usr/bin/env bash
# Contrôle de types des deux programmes avec les en-têtes ESP32-S3 déjà installés par PlatformIO.
# Ce n'est pas une compilation : pour elle, « pio run » dans corps/ puis dans visage/.
set -u
cd "$(dirname "$0")/.."
F=${PIO_ARDUINO:-~/.platformio/packages/framework-arduinoespressif32}
X=${PIO_XTENSA:-~/.platformio/packages/toolchain-xtensa-esp32/bin/xtensa-esp32-elf-g++}
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
python - "$F" > "$T/inc" <<'P'
import os, re, sys
f = os.path.expanduser(sys.argv[1]).replace("\\", "/")
if re.match(r"^/[a-z]/", f): f = f[1] + ":" + f[2:]
s = open(f + "/tools/platformio-build-esp32s3.py").read()
b = s[s.index("CPPPATH=["):]; b = b[:b.index("\n    ]")]
for m in re.finditer(r"join\(FRAMEWORK_DIR, ([^)]*?)\)", b):
    if "env." not in m[1]: print("-I" + f + "/" + "/".join(x.strip().strip('"') for x in m[1].split(",")))
for d in ("tools/sdk/esp32s3/qio_opi/include", "variants/esp32s3", "cores/esp32", "libraries/WiFi/src", "libraries/Wire/src", "libraries/Preferences/src"): print("-I" + f + "/" + d)
P
mkdir "$T/robot" && cp -r commun corps visage "$T/robot/"
printf '#pragma once\n#include <stdint.h>\nstatic const uint8_t CLE[16] = {1};\n' > "$T/robot/commun/cle.h"
R=$T; command -v cygpath > /dev/null && R=$(cygpath -m "$T")
verifie() { local p=$1; shift; "$X" "$@" "@$R/inc" -std=gnu++17 -fsyntax-only -Wall -Werror=return-type -mlongcalls -DHAVE_CONFIG_H '-DMBEDTLS_CONFIG_FILE="mbedtls/esp_config.h"' -D_GNU_SOURCE -DESP_PLATFORM -DARDUINO_ARCH_ESP32 -DESP32 -DF_CPU=240000000L -DARDUINO=10812 '-DARDUINO_VARIANT="esp32s3"' '-DARDUINO_BOARD="s3"' -DARDUINO_USB_MODE=1 -DARDUINO_RUNNING_CORE=1 -DARDUINO_EVENT_RUNNING_CORE=1 "$R/robot/$p/src/main.cpp"; }
verifie corps & a=$!; verifie visage & b=$!; verifie visage -DESSAI_SEUL & c=$!
e=0; wait $a || e=1; wait $b || e=1; wait $c || e=1
[ $e = 0 ] && echo "Types vérifiés : corps, visage et écran seul." || echo "ERREURS de types."
exit $e
