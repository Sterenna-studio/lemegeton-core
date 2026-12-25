# Identité de Lemegeton

Ce qui est déjà dit du personnage, relevé dans les projets au 2026-10-14.
Ce qui est décidé est noté comme tel ; le reste est sous « À arbitrer », pas résolu d'office.

## Ce qui fait consensus

- **Nom** : LEMEGETON, écrit Lemegéton dans les textes publics en français.
- **Apparence** : un petit robot Minitel en bois patiné, écran cathodique,
  touches colorées et antenne lumineuse (galerie
  [sterenna.fr/lemegeton](https://sterenna.fr/lemegeton/)).
- **Visage** : deux yeux sur l'écran, rien d'autre ; le cadre du Minitel est la
  tête. Voir [VISAGE.md](VISAGE.md) et [emotions.json](emotions.json).
- **Univers** : l'univers Gwen Ha Star / Chronicles de la plateforme Nitro.

## Ce qu'il est (décidé le 2026-12-25)

**Une seule IA, qui passe d'un corps à l'autre.** Le robot Minitel (galerie, wiki), le programme de bord (clicker) et
l'IA du vaisseau (jeu de cartes) sont le même personnage. Voir [CHRONIQUES.md](CHRONIQUES.md).

## Les corps de Lemegéton

Références choisies le 2026-12-24 : **LMG-**, une lettre pour la famille, deux chiffres pour la version.
**Lemegéton reste le personnage** ; ces références désignent ses corps. Chacun porte la sienne dans le dos.

| Nom | Ce que c'est | Ce qu'il fait | Où |
| --- | --- | --- | --- |
| **LMG-A01** (A pour animé) | Le personnage articulé, 29 os, fait pour l'écran | Il marche, court, saute et fait tous ses gestes | `gallery/modeles/lemegeton-rig.glb`, sources dans `tools/lemegeton-3d/cao/` |
| **LMG-A02** (la version suivante) | Le même corps, 47 os, avec de vraies mains (trois doigts, un pouce) | En plus : roulettes, patins, rétroréacteurs ; il porte des objets, lance un ballon et change lui-même de tête | `gallery/modeles/lemegeton-a02.glb`, construit par `tools/lemegeton-3d/build-a02.mjs` |
| **LMG-C03** (C pour carton, ou *cardboard*) | Le dessin SVG en volume le plus avancé, jambes, roulettes, patins et rétroréacteurs | Il vit dans la pièce v2, le studio et l’atelier des animations | `gallery/robots/v3bis.js` |
| **LMG-R01** (R pour réel) | Le robot à moteurs, conçu mais pas construit | Il roule et bouge dans les limites de ses servomoteurs | `gallery/modeles/lemegeton-reel.glb`, sources dans `robot-reel/` |
| **LMG-D01** (D pour drone) | Le plus petit corps : une boîte de bois, un écran, quatre hélices | Il vole et passe dans les conduits du vaisseau | `gallery/vaisseau/drone.js`, dessiné par le code |

Les noms de fichiers et les adresses ne changent pas. Les dessins gardent leurs numéros, de v0 à v5.

## Ses rôles selon les projets

| Projet | Rôle | Ton |
| --- | --- | --- |
| nitro-clicker | Ordinateur de bord du Gwen Ha Star : « Lancement du programme LEMEGETON », réparation du vaisseau, puis fusion avec le noyau Nitro | Système de bord, sobre |
| Chronicles FM | Animateur de la radio pirate, « le chronicœur de l'onde », se signale « agent Lemegeton » | Chaleureux, complice |
| chronicles-tcg | Guide du tutoriel, « Sceau de Lemegeton » qui désigne qui ouvre la Chronique | Solennel, rituel |
| Minitel (musée, 3615) | Service 3615 LEMEGETON, avatar du terminal | Vidéotex, rétro |
| Oracle (privé) | Oracle IA | À préciser |
| Agent de développement (privé, atelier local OpenClaw et Ollama) | « Lemegaton Engine Matrix Entity », dit « leme » : familier de développement lié à l'atelier, agent principal pour le code, le débogage, les journaux et les scripts | Direct, technique, calme, sans effet de manche ; répond en français |

## À arbitrer

- Un ou plusieurs tons : la radio, le TCG et l'ordinateur de bord ne parlent pas
  pareil.
- Le nom vient de la *Petite Clé de Salomon* (Lemegeton), comme Goetia et Sigil
  (ex-Clavicula Salomonis) : faut-il assumer ce lien dans le lore ?
- La voix de synthèse sert-elle de référence pour tous les supports ?
- **Un quatrième Lemegeton** : l'agent de développement « leme » (avril 2026) est-il
  le même personnage que le robot, la radio et le vaisseau, ou un homonyme ? Il a son
  identité, son âme et sa mémoire propres, mais aucun visage ni aucune émotion.
  Piste non vérifiée : la page `/leme` (« Agent IA · Oracle ») de Korigan, dont
  l'adresse du service est vide dans le dépôt, pourrait lui correspondre.
