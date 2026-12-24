"""Tire des enregistrements de sources/ une boucle par type de moteur, pour gallery/reel/fabrication/sons/.

    python -X utf8 tools/sons/fabriquer_sons.py     (il faut ffmpeg et numpy)

Dans le passage stable choisi, on cherche les deux instants qui se ressemblent le plus, on fond l'un dans
l'autre, puis on déborde de MARGE de chaque côté : le MP3 ajoute un silence au début et à la fin, et la page
boucle à l'intérieur, sans l'entendre. Affiche les durées de boucle à reporter dans sons.js.
"""
import subprocess
from pathlib import Path
import numpy as np

ICI = Path(__file__).parent
SORTIE = ICI.parents[1] / "gallery" / "reel" / "fabrication" / "sons"
SR, MARGE, FONDU = 44100, .15, .06
# source, début et fin du passage stable (s), durée minimale de la boucle, coupe-bas (Hz)
SONS = {
    "petit": ("petit-723999.mp3", .7, 8.8, 4.0, 90),
    "gros": ("gros-204801.mp3", 11.6, 13.35, 1.2, 80),
    "roue": ("roue-749882.mp3", 4.75, 6.3, 1.1, 90),
}


def lire(fichier, coupe):
    cmd = ["ffmpeg", "-v", "error", "-i", str(fichier), "-ac", "1", "-ar", str(SR), "-af", f"highpass=f={coupe},highpass=f={coupe}", "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, check=True, capture_output=True).stdout, np.float32).astype(float)


for nom, (source, debut, fin, mini, coupe) in SONS.items():
    x = lire(ICI / "sources" / source, coupe)[int(debut * SR):int(fin * SR)]
    f = int(FONDU * SR)
    meilleur = (-2, 0, 0)
    for a in range(f, int(len(x) - mini * SR - f), max(1, SR // 40)):  # plusieurs départs, toutes les fins possibles
        motif = x[a - f:a]
        zone = x[a - f + int(mini * SR):]
        c = np.fft.irfft(np.fft.rfft(zone, 2 * len(zone)) * np.conj(np.fft.rfft(motif, 2 * len(zone))))[:len(zone) - f + 1]
        cumul = np.concatenate([[0], np.cumsum(zone ** 2)])
        c /= np.sqrt((cumul[f:] - cumul[:-f]) * (motif ** 2).sum()) + 1e-9
        k = int(c.argmax())
        if c[k] > meilleur[0]:
            meilleur = (float(c[k]), a, a + int(mini * SR) + k)
    r, a, b = meilleur
    boucle = x[a:b].copy()
    u = np.linspace(0, 1, f)
    # Fondu à puissance constante, corrigé de la ressemblance : le niveau ne creuse pas au raccord.
    p, q = np.cos(u * np.pi / 2), np.sin(u * np.pi / 2)
    boucle[-f:] = (x[b - f:b] * p + x[a - f:a] * q) / np.sqrt(1 + 2 * max(r, 0) * p * q)
    boucle *= .12 / np.sqrt((boucle ** 2).mean())
    boucle = np.tanh(boucle / .8) * .8
    m = int(MARGE * SR)
    large = np.concatenate([boucle[-m:], boucle, boucle[:m]])
    SORTIE.mkdir(exist_ok=True)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "112k", str(SORTIE / f"{nom}.mp3")]
    subprocess.run(cmd, input=large.astype(np.float32).tobytes(), check=True)
    print(f"{nom} : boucle {len(boucle) / SR:.5f} s, ressemblance {r:.2f}, crête {abs(boucle).max():.2f}, {(SORTIE / f'{nom}.mp3').stat().st_size // 1024} Kio")
