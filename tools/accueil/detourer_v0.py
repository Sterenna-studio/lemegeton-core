"""Détoure « Salut, Minitel » (gallery/assets/concept-greeting.webp) pour la v0 de l'accueil.

Le fond de l'image est noir pur ; les articulations sont presque noires. On remplit donc le fond
depuis les bords avec un seuil très bas, on referme les petites brèches, puis on rogne le liseré.
Usage : python tools/accueil/detourer_v0.py   (demande numpy, scipy et Pillow)
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RACINE = Path(__file__).resolve().parents[2] / "gallery" / "assets"
rvb = np.asarray(Image.open(RACINE / "concept-greeting.webp").convert("RGB")).astype(float)
disque = lambda r: np.hypot(*np.ogrid[-r:r + 1, -r:r + 1]) <= r

plein = rvb.max(2) > 3
bord = 40
plein = np.pad(plein, bord)
plein = nd.binary_closing(plein, disque(11))
n, _ = nd.label(~plein)
fond = n == n[0, 0]
forme = ~fond
n, _ = nd.label(n == n[bord + 745, bord + 262]) if fond[bord + 745, bord + 262] == 0 else (n * 0, 0)
forme &= ~(n > 0)  # le jour entre le bras et la tête
forme = nd.binary_opening(forme, disque(7))
n, k = nd.label(forme)
tailles = nd.sum(forme, n, range(1, k + 1))
forme = np.isin(n, [i + 1 for i, t in enumerate(tailles) if t > 4000])
forme = nd.binary_erosion(forme, disque(3))[bord:-bord, bord:-bord]
# Contour adouci : les bords d'origine sont en escalier.
alpha = np.clip((nd.gaussian_filter(forme.astype(float), 3.2) - .42) / .3, 0, 1)
image = Image.fromarray(np.dstack([rvb, alpha * 255]).astype("uint8"), "RGBA").resize((900, 900), Image.LANCZOS)
image.save(RACINE / "lemegeton-v0.webp", quality=84, method=6)
print("lemegeton-v0.webp :", (RACINE / "lemegeton-v0.webp").stat().st_size, "octets")
