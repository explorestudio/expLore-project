# ExpLore — nouvelle base du jeu

Succède à `app/test.html` (gelé le 05/12/2026, repère git `test-v1.9.106`).
Les choix et leurs raisons : `docs/decisions.md`.

## Où est quoi

| Dossier | Contenu |
|---|---|
| `index.html` | La page : structure de l'interface et chargeur (contenu, puis code) |
| `src/` | Le code du jeu, rangé par thème. `src/ordre.txt` donne l'ordre d'assemblage |
| `style/` | La feuille de style |
| `contenu/` | Le contenu du jeu en JSONC : lieux et points (`carte`), cartes et collections (`cartes`), dialogues et carnets (`recits`), quêtes (`quetes`), traduction anglaise (`en`) |
| `config/` | Les réglages d'une version du jeu (codes, journal, GPS…) : `test`, `demo` |
| `medias/` | Images et sons allégés, icônes de l'application |
| `outils/` | Construction et serveur de développement |
| `dist/` | Le jeu construit (non versionné) |

## Construire et jouer en local

**Dans VS Code** : panneau « Exécuter et déboguer » (la flèche ▷ à gauche),
choisir **Jeu (nouvelle base)**, puis ▷ ou F5. Le jeu est reconstruit et
s'ouvre dans Chrome. Pour arrêter : le carré rouge ■ de la barre de débogage.

En ligne de commande :

```
node jeu/outils/construire.js
node jeu/outils/serveur.js        → http://localhost:8090/
```

Le jeu ne marche pas en double-clic (`file://`) : il charge son contenu par le réseau.
