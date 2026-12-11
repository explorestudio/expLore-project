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
// Réglages par défaut du Monde (11/12/2026) : une seule source, config/monde-defaut.json,
// aussi lue par l'éditeur. Injectée en tête du code (MONDE_DEFAUT, src/base/monde.js).
const MONDE_DEFAUT = JSON.parse(fs.readFileSync(path.join(JEU, 'config', 'monde-defaut.json'), 'utf8'));
const code = '        const MONDE_DEFAUT = ' + JSON.stringify(MONDE_DEFAUT) + ';\n' + ordre.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('');
fs.writeFileSync(path.join(DIST, 'main', 'jeu.js'), code);

// Numéro de l'APK (11/12/2026) : l'appli le compare à la dernière version
// publiée sur GitHub pour proposer la mise à jour (src/base/mise-a-jour-appli.js).
{
    const g = path.join(JEU, 'android', 'app', 'build.gradle');
    const code = fs.existsSync(g) ? Number((fs.readFileSync(g, 'utf8').match(/versionCode (\d+)/) || [])[1]) || 0 : 0;
    fs.writeFileSync(path.join(DIST, 'main', 'version-apk.json'), JSON.stringify({ code }));
}

// ── Garde-fou : les moments des bruitages concordent jeu / éditeur (11/12/2026) ──
{
    const extraire = (texte, nom) => {
        const i = texte.indexOf('const ' + nom + ' = [');
        if (i < 0) echec(nom + ' introuvable');
        return [...texte.slice(i, texte.indexOf('];', i)).matchAll(/id: '([a-z_]+)'/g)].map(m => m[1]).join(',');
    };
    const jeu = extraire(fs.readFileSync(path.join(SRC, 'base', 'bruitages.js'), 'utf8'), 'BRUITAGES_MOMENTS');
    const editeur = extraire(fs.readFileSync(path.join(JEU, 'tableau-de-bord', 'modeles.js'), 'utf8'), 'bruitagesMoments');
    if (jeu !== editeur) echec('moments des bruitages différents entre src/base/bruitages.js (' + jeu + ') et tableau-de-bord/modeles.js (' + editeur + ')');
    const mJeu = extraire(fs.readFileSync(path.join(SRC, 'base', 'musique.js'), 'utf8'), 'MUSIQUES_MOMENTS');
    const mEd = extraire(fs.readFileSync(path.join(JEU, 'tableau-de-bord', 'modeles.js'), 'utf8'), 'musiquesMoments');
    if (mJeu !== mEd) echec('moments des musiques différents entre src/base/musique.js (' + mJeu + ') et tableau-de-bord/modeles.js (' + mEd + ')');
    const dl = fs.readFileSync(path.join(SRC, 'base', 'dialogues.js'), 'utf8'), md = fs.readFileSync(path.join(JEU, 'tableau-de-bord', 'modeles.js'), 'utf8');
    for (const [j, e] of [['CONDITIONS_DIALOGUE', 'conditionsDialogue'], ['EVENEMENTS_DIALOGUE', 'evenementsDialogue']])
        if (extraire(dl, j) !== extraire(md, e)) echec(j + ' (src/base/dialogues.js) et ' + e + ' (tableau-de-bord/modeles.js) diffèrent');
}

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
// La musique d'ambiance n'est plus livrée avec l'appli (11/12/2026) : elle est dans
// le contenu (MUSIQUES.mappe, éditeur › Sons et musiques).
copier('medias/icones-app', 'icons');
// Client Supabase (sauvegarde en ligne), chargé à la demande par src/base/en-ligne.js.
copier('node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'main/supabase.js');
// Carte MapLibre embarquée (06/12/2026) : plus de dépendance au CDN jsdelivr,
// le jeu se charge sans réseau. Version figée dans package.json.
copier('node_modules/maplibre-gl/dist/maplibre-gl.js', 'main/maplibre-gl.js');
copier('node_modules/maplibre-gl/dist/maplibre-gl.css', 'main/maplibre-gl.css');

// ── 3. Contenu embarqué (étapes 3a et 3b, 07/12/2026) ──
// L'appli embarque la DERNIÈRE VERSION PUBLIÉE du contenu (table « contenu »
// de Supabase, pour le format du code) : ce que l'éditeur a publié, et non
// le dépôt. Les images de l'éditeur (espace « images » de Supabase) sont
// téléchargées dans main/img/en-ligne/ et leurs adresses réécrites : le jeu
// marche sans réseau. main/contenu/embarque.json note le format et la
// version, pour que le jeu ne retélécharge que du plus récent.
//   --depot : embarque le contenu du dépôt tel quel (essais de Claude).
// Sans réseau, ou rien de publié : le dépôt, version 0 (avec un avertissement).
function lireJsonc(fichier) {
    const t = fs.readFileSync(path.join(JEU, fichier), 'utf8');
    let o = '', chaine = false;
    for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (chaine) { o += c; if (c === '\\') o += t[++i]; else if (c === '"') chaine = false; continue; }
        if (c === '"') { chaine = true; o += c; continue; }
        if (c === '/' && t[i + 1] === '/') { while (i < t.length && t[i] !== '\n') i++; o += '\n'; continue; }
        o += c;
    }
    return JSON.parse(o);
}
async function ecrireEmbarque() {
    const format = lireJsonc('contenu/format.jsonc').format;
    if (!Number.isInteger(format) || format < 1) echec('contenu/format.jsonc : format invalide');
    const ecrire = (version) => fs.writeFileSync(path.join(DIST, 'main', 'contenu', 'embarque.json'), JSON.stringify({ format, version }));
    if (process.argv.includes('--depot')) { ecrire(0); return 'dépôt (--depot)'; }
    const cfg = lireJsonc('config/test.jsonc').CONFIG.supabase;
    const h = { apikey: cfg.cle, Authorization: 'Bearer ' + cfg.cle };
    let publie;
    try {
        const r = await fetch(cfg.url + '/rest/v1/contenu?format=eq.' + format + '&select=version,donnees&order=version.desc&limit=1',
            { headers: h, signal: AbortSignal.timeout(30000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        publie = (await r.json())[0];
        if (!publie) throw new Error('rien de publié au format ' + format);
    } catch (e) {
        console.warn('ATTENTION : contenu publié indisponible (' + (e.message || e) + ') ; l\'appli embarque le dépôt, version 0.');
        ecrire(0);
        return 'dépôt';
    }
    // Images de l'éditeur → main/img/en-ligne/
    const prefixe = cfg.url + '/storage/v1/object/public/images/';
    const images = new Set();
    JSON.stringify(publie.donnees, (k, v) => { if (typeof v === 'string' && v.startsWith(prefixe)) images.add(v); return v; });
    const remplacer = {};
    for (const url of images) {
        const relatif = url.slice(prefixe.length).split('?')[0];
        if (!/^[\w\-./]+$/.test(relatif) || relatif.includes('..')) { console.warn('ATTENTION : image ignorée (nom inattendu) ' + url); continue; }
        try {
            const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
            if (!r.ok) throw new Error('HTTP ' + r.status);
            const cible = path.join(DIST, 'main', 'img', 'en-ligne', relatif);
            fs.mkdirSync(path.dirname(cible), { recursive: true });
            fs.writeFileSync(cible, Buffer.from(await r.arrayBuffer()));
            remplacer[url] = './main/img/en-ligne/' + relatif;
        } catch (e) { console.warn('ATTENTION : image non embarquée, chargée en ligne par le jeu (' + (e.message || e) + ') ' + url); }
    }
    const donnees = JSON.parse(JSON.stringify(publie.donnees, (k, v) => (typeof v === 'string' && remplacer[v]) ? remplacer[v] : v));
    // Réécrit les fichiers de contenu de dist : chaque bloc dans le fichier où le
    // dépôt le range ; un bloc nouveau va dans cartes.jsonc ; un bloc du dépôt
    // absent de la publication garde la valeur du dépôt.
    const FICHIERS = ['carte', 'cartes', 'recits', 'quetes', 'en'];
    const sorties = {}, places = new Set();
    for (const f of FICHIERS) {
        const depot = lireJsonc('contenu/' + f + '.jsonc');
        sorties[f] = {};
        for (const k of Object.keys(depot)) { sorties[f][k] = k in donnees ? donnees[k] : depot[k]; places.add(k); }
    }
    for (const k of Object.keys(donnees)) if (!places.has(k) && k !== 'CONFIG') sorties.cartes[k] = donnees[k];
    for (const f of FICHIERS) fs.writeFileSync(path.join(DIST, 'main', 'contenu', f + '.jsonc'),
        '// ExpLore — contenu publié, version ' + publie.version + ' (écrit par outils/construire.js, ne pas modifier).\n' + JSON.stringify(sorties[f]));
    ecrire(Number(publie.version));
    return 'publication ' + publie.version + (images.size ? ', ' + Object.keys(remplacer).length + '/' + images.size + ' image(s) embarquée(s)' : '');
}

ecrireEmbarque().then(v => console.log('Construit : jeu/dist/ (' + ordre.length + ' fichiers de code, ' + Math.round(code.length / 1024) + ' Ko ; contenu format ' +
    lireJsonc('contenu/format.jsonc').format + ' : ' + v + ')'));
