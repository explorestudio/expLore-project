// ══════════════════════════════════════════════════════════════════════
// Construit le jeu jouable dans jeu/dist/ à partir des sources de jeu/.
//
//   node jeu/outils/construire.js
//
// Ce que fait la construction :
//   1. Recolle les fichiers de src/ dans l'ordre de src/ordre.txt en un seul
//      script, dist/main/jeu.js (le code n'est pas encore en modules : tout
//      partage la même portée, d'où l'ordre).
//   2. Copie la page, le style, le contenu, les réglages et les médias.
//
// La disposition de dist/ (dossier main/, manifest-main.json) reprend celle
// de app/main.html : les chemins écrits dans le code restent valables.
// Tous les médias viennent de jeu/medias/ (importer-medias.js pour en ajouter).
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');

const JEU = path.join(__dirname, '..');
const SRC = path.join(JEU, 'src');
const DIST = path.join(JEU, 'dist');
const echec = (msg) => { console.error('ÉCHEC : ' + msg); process.exit(1); };

// ── 1. Code ──
const ordre = fs.readFileSync(path.join(SRC, 'ordre.txt'), 'utf8')
    .split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
const presents = [];
(function lister(dossier) {
    for (const e of fs.readdirSync(dossier, { withFileTypes: true })) {
        const p = path.join(dossier, e.name);
        if (e.isDirectory()) lister(p);
        else if (e.name.endsWith('.js')) presents.push(path.relative(SRC, p).split(path.sep).join('/'));
    }
})(SRC);
// Un fichier oublié dans ordre.txt, ou listé mais absent, est une erreur.
const oublies = presents.filter(f => !ordre.includes(f));
const absents = ordre.filter(f => !presents.includes(f));
if (oublies.length) echec('fichiers absents de src/ordre.txt : ' + oublies.join(', '));
if (absents.length) echec('fichiers introuvables dans src/ : ' + absents.join(', '));
if (new Set(ordre).size !== ordre.length) echec('un fichier figure deux fois dans src/ordre.txt');

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'main'), { recursive: true });
const code = ordre.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('');
fs.writeFileSync(path.join(DIST, 'main', 'jeu.js'), code);

// ── Garde-fou : chaque section du tutoriel a un titre au tableau de bord ──
// Les numéros journalisés (tuto_step) et les découvertes libres doivent
// figurer dans tableau-de-bord/tutoriel-sections.jsonc, au bloc de la version
// TUTO_VERSION. Sinon, le tutoriel a changé sans que ses titres suivent :
// augmenter TUTO_VERSION et ajouter un bloc (voir l'en-tête du fichier).
(function verifierTitresTutoriel() {
    const v = (code.match(/const TUTO_VERSION = (\d+);/) || [])[1];
    if (!v) echec('TUTO_VERSION introuvable (src/tutoriel/sections-01-11.js)');
    const numeros = new Set();
    for (const m of code.matchAll(/_tutoAtteindre\((\d+)/g)) numeros.add(Number(m[1]));
    for (const m of code.matchAll(/'tuto_step', \{ section: (\d+)/g)) numeros.add(Number(m[1]));
    const decs = Object.keys(JSON.parse(((code.match(/_OB_DECOUVERTE_SECTION = (\{[^}]*\})/) || [])[1] || '{}').replace(/(\w+):/g, '"$1":')));
    const texte = fs.readFileSync(path.join(JEU, 'tableau-de-bord', 'tutoriel-sections.jsonc'), 'utf8');
    let json = '', chaine = false;   // retire les commentaires hors des chaînes
    for (let i = 0; i < texte.length; i++) {
        const c = texte[i];
        if (chaine) { json += c; if (c === '\\') json += texte[++i]; else if (c === '"') chaine = false; continue; }
        if (c === '"') { chaine = true; json += c; continue; }
        if (c === '/' && texte[i + 1] === '/') { while (i < texte.length && texte[i] !== '\n') i++; json += '\n'; continue; }
        json += c;
    }
    const bloc = (JSON.parse(json).versions || {})[v];
    if (!bloc) echec('tableau-de-bord/tutoriel-sections.jsonc : aucun bloc pour la version ' + v + ' du tutoriel');
    const titres = new Set((bloc.sections || []).map(s => s.n));
    const sansTitre = [...numeros].filter(n => !titres.has(n)).sort((a, b) => a - b);
    const decSansTitre = decs.filter(d => !(bloc.decouvertes || {})[d]);
    if (sansTitre.length || decSansTitre.length) echec('tutoriel v' + v + ' : sans titre au tableau de bord → ' +
        [...sansTitre.map(n => 'section ' + n), ...decSansTitre.map(d => 'découverte « ' + d + ' »')].join(', ') +
        ' (tableau-de-bord/tutoriel-sections.jsonc)');
})();

// ── 2. Le reste ──
const copier = (de, vers) => fs.cpSync(path.join(JEU, de), path.join(DIST, vers), { recursive: true });
copier('index.html', 'index.html');
copier('manifest.json', 'manifest-main.json');
copier('style/style.css', 'main/style.css');
copier('contenu', 'main/contenu');
copier('config', 'main/config');
copier('medias/img', 'main/img');
copier('medias/audio', 'main/audio');
copier('medias/icones-app', 'icons');
// Client Supabase (sauvegarde en ligne), chargé à la demande par src/base/en-ligne.js.
copier('node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'main/supabase.js');
// Carte MapLibre embarquée (06/12/2026) : plus de dépendance au CDN jsdelivr,
// le jeu se charge sans réseau. Version figée dans package.json.
copier('node_modules/maplibre-gl/dist/maplibre-gl.js', 'main/maplibre-gl.js');
copier('node_modules/maplibre-gl/dist/maplibre-gl.css', 'main/maplibre-gl.css');

console.log('Construit : jeu/dist/ (' + ordre.length + ' fichiers de code, ' + Math.round(code.length / 1024) + ' Ko)');
