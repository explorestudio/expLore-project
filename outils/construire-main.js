// ══════════════════════════════════════════════════════════════════════
// Génère app/main.html (+ app/main/) à partir de app/test.html.
//
//   cd outils && npm install && node construire-main.js
//
// Ce que fait la génération, sans toucher à la logique du jeu :
//   1. Le CSS part dans app/main/style.css (mis en cache par le navigateur).
//   2. Le code du jeu part dans app/main/jeu.js.
//   3. Le CONTENU (POI, cartes, récits, quêtes, traduction anglaise) sort du
//      code vers app/main/contenu/*.jsonc : du JSON avec commentaires, que
//      lisent aussi bien le navigateur (chargeur de main.html) que Unity
//      (Newtonsoft.Json ignore les commentaires). Dans jeu.js, chaque
//      déclaration devient `const POIS = CONTENU.POIS;`.
//   4. L'image base64 de la Voûte V2 (≈ 550 Ko) devient un fichier .jpg, et les
//      icônes et images pointent vers leurs versions allégées (optimiser-icones.js,
//      optimiser-medias.js).
//   5. Sauvegarde isolée : préfixe localStorage `main_v1__`.
//   6. Les réglages de la version (const CONFIG : codes d'accès, journal…)
//      partent dans app/main/config/test.jsonc.
//   7. Autres versions (VERSIONS, ex. la démo → app/main-demo.html) : même jeu,
//      leur config = CONFIG de test.html + outils/versions/<nom>.jsonc.
//
// Tant que test.html reste la version de référence, ne pas éditer main.html
// ni app/main/ à la main : relancer ce script. Le contrôle final vérifie que
// chaque donnée extraite relue depuis le .jsonc est identique à l'originale.
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const util = require('util');
const acorn = require('acorn');

const APP = path.join(__dirname, '..', 'app');
const SRC = path.join(APP, 'test.html');
const OUT = path.join(APP, 'main');

// Contenu extrait, par fichier. Clés = noms des constantes dans le code.
const CONTENU = {
    carte:  ['POIS', 'DUST_POINTS', 'ORB_POINTS', 'ECHO_POINTS', 'SCROLL_POINTS', 'LOOT_POINTS',
             'CARNET_RESOURCE_POINTS', 'INFO_POINTS', 'PANNEAU_POINTS', 'GEO_ZONES', 'TEST_ZONES'],
    cartes: ['COLLECTIONS', 'COLLECTION_DEFS', 'RARITY_CONFIG', 'OB_TUTORIAL_CARD', 'CARD_FLAVOR_TEXTS', 'V2_CARD_META'],
    recits: ['CARD_DIALOGUES', 'ECHO_TEXTS', 'INTRO_BD_STEPS', 'JSB_ENTRIES', 'VF_CONTEMPLATIONS', 'VN_MOTS_CLES'],
    quetes: ['GRAPPE_QUESTS', 'LOCAL_QUESTS', 'PLAYER_RANKS'],
    en:     ['I18N_EN'],
    // Réglages de la version (codes d'accès, journal…) : un fichier par version,
    // main/config/<version>.jsonc, lu par la page d'entrée de cette version.
    config: ['CONFIG'],
};
const VERSION_JEU = 'test';   // test.html → main/config/test.jsonc
// Chemin servi (depuis app/) du fichier qui reçoit un groupe de contenu.
const cheminContenu = (f) => f === 'config' ? './main/config/' + VERSION_JEU + '.jsonc' : './main/contenu/' + f + '.jsonc';
const PREFIXE_TEST = 'indextest_v2__';
const PREFIXE_MAIN = 'main_v1__';

let html = fs.readFileSync(SRC, 'utf8');
const NL = html.includes('\r\n') ? '\r\n' : '\n';
const rien = (msg) => { console.error('ÉCHEC : ' + msg); process.exit(1); };

// Icônes allégées (optimiser-icones.js) : ./assets/Icons/X.png[?v=N] → <prefixe>x.webp
const ICONES = path.join(OUT, 'img', 'icones');
function remplacerIcones(texte, prefixe) {
    return texte.replace(/\.\/assets\/Icons\/([^'"?)]+?)\.png(\?v=\d+)?/g, (tout, nom) => {
        const web = nom.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.webp';
        return fs.existsSync(path.join(ICONES, web)) ? prefixe + web : tout;
    });
}
// Images allégées (optimiser-medias.js) : [./]assets/<chemin>.png|jpg[?v=N] → <prefixe><chemin>.webp
// (prefixe = dossier app/main/img vu depuis le fichier qui cite l'image).
const IMG = path.join(OUT, 'img');
function remplacerMedias(texte, prefixe) {
    return texte.replace(/(?:\.\/)?assets\/((?!Icons\/)[^'"?)`]+?)\.(?:png|jpe?g)(\?v=\d+)?/gi, (tout, chemin) => {
        const web = chemin + '.webp';
        return fs.existsSync(path.join(IMG, web)) ? prefixe + web : tout;
    });
}
// Sons allégés (optimiser-audio.js) : [./]assets/audio/<chemin>.mp3 → <prefixe audio><chemin>.m4a
const AUDIO = path.join(OUT, 'audio');
function remplacerSons(texte, prefixe) {
    return texte.replace(/(?:\.\/)?assets\/audio\/([^'"?)`]+?)\.mp3/gi, (tout, chemin) =>
        fs.existsSync(path.join(AUDIO, chemin + '.m4a')) ? prefixe + chemin + '.m4a' : tout);
}
// prefixe = dossier app/main/img vu depuis le fichier qui cite le média.
const alleger = (texte, prefixe) => remplacerSons(
    remplacerMedias(remplacerIcones(texte, prefixe + 'icones/'), prefixe), prefixe.replace(/img\/$/, 'audio/'));

// ── Scripts en ligne ───────────────────────────────────────────────────
const scripts = [];
const reScript = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
let m;
while ((m = reScript.exec(html))) scripts.push({ debut: m.index, fin: m.index + m[0].length, code: m[1] });
const jeuBloc = scripts.reduce((a, b) => (b.code.length > a.code.length ? b : a));
let code = jeuBloc.code;

// ── 1. Contenu : littéraux JS → JSONC (commentaires conservés) ─────────
const commentaires = [];
const ast = acorn.parse(code, { ecmaVersion: 'latest', onComment: (bloc, t, s, e) => commentaires.push({ s, e }) });
const voulus = new Map();
Object.entries(CONTENU).forEach(([f, noms]) => noms.forEach(n => voulus.set(n, f)));
const trouves = [];
for (const st of ast.body) {
    if (st.type !== 'VariableDeclaration') continue;
    for (const d of st.declarations) {
        if (d.id.type === 'Identifier' && voulus.has(d.id.name)) trouves.push({ nom: d.id.name, fichier: voulus.get(d.id.name), init: d.init });
    }
}
for (const n of voulus.keys()) if (!trouves.some(t => t.nom === n)) rien('déclaration introuvable : ' + n);

// Copie récursive vers des objets « normaux » (le contexte vm a ses propres prototypes).
const normalise = (v) => Array.isArray(v) ? Array.from(v, normalise)
    : (v && typeof v === 'object') ? Object.fromEntries(Object.keys(v).map(k => [k, normalise(v[k])])) : v;

// Réécrit le texte source d'un littéral en JSONC : guillemets doubles, clés
// citées, virgules finales retirées ; espaces et commentaires d'origine gardés.
// Expressions composées (concaténations…) : remplacées d'abord par leur valeur
// calculée ; leurs commentaires internes sont replacés juste devant.
function plierExpressions(noeud) {
    const remp = [];
    const simple = (n) => n.type === 'Literal' || (n.type === 'TemplateLiteral' && n.expressions.length === 0)
        || (n.type === 'UnaryExpression' && n.operator === '-' && n.argument.type === 'Literal');
    (function visite(n) {
        if (!n) return;
        if (n.type === 'ObjectExpression') return n.properties.forEach(p => visite(p.value));
        if (n.type === 'ArrayExpression') return n.elements.forEach(visite);
        if (simple(n)) return;
        const val = vm.runInNewContext('(' + code.slice(n.start, n.end) + ')', Object.create(null));
        const notes = commentaires.filter(c => c.s >= n.start && c.e <= n.end)
            .map(c => { const t = code.slice(c.s, c.e); return t.startsWith('//') ? '/*' + t.slice(2) + ' */ ' : t + ' '; }).join('');
        remp.push({ s: n.start, e: n.end, t: notes + JSON.stringify(val) });
    })(noeud);
    let src = code.slice(noeud.start, noeud.end);
    remp.sort((a, b) => b.s - a.s).forEach(r => { src = src.slice(0, r.s - noeud.start) + r.t + src.slice(r.e - noeud.start); });
    return src;
}
function versJsonc(noeud) {
    const src = plierExpressions(noeud);
    const jetons = [...acorn.tokenizer(src, { ecmaVersion: 'latest' })];
    let out = '', curseur = 0;
    for (let i = 0; i < jetons.length; i++) {
        const j = jetons[i], suivant = jetons[i + 1];
        out += src.slice(curseur, j.start);
        curseur = j.end;
        const lab = j.type.label;
        // Clé calculée ['texte']: … → "texte": …
        if (lab === '[' && suivant && suivant.type.label === 'string'
            && jetons[i + 2] && jetons[i + 2].type.label === ']' && jetons[i + 3] && jetons[i + 3].type.label === ':') {
            out += JSON.stringify(suivant.value);
            curseur = jetons[i + 2].end;
            i += 2;
            continue;
        }
        // Même chose avec un gabarit sans expression : [`texte`]: …
        if (lab === '[' && suivant && suivant.type.label === '`' && jetons[i + 2] && jetons[i + 2].type.label === 'template'
            && jetons[i + 3] && jetons[i + 3].type.label === '`' && jetons[i + 4] && jetons[i + 4].type.label === ']'
            && jetons[i + 5] && jetons[i + 5].type.label === ':') {
            out += JSON.stringify(jetons[i + 2].value);
            curseur = jetons[i + 4].end;
            i += 4;
            continue;
        }
        if (lab === ',' && suivant && (suivant.type.label === '}' || suivant.type.label === ']')) continue;
        if (lab === 'string') { out += JSON.stringify(j.value); continue; }
        if (lab === 'num') { out += (suivant && suivant.type.label === ':') ? JSON.stringify(String(j.value)) : JSON.stringify(j.value); continue; }   // clé numérique → texte
        if (lab === '`') continue;
        if (lab === 'template') { out += JSON.stringify(j.value); continue; }
        if (lab === 'name') { out += JSON.stringify(j.value); continue; }   // clé non citée
        if (lab === 'true' || lab === 'false' || lab === 'null') { out += lab; continue; }
        if (['{', '}', '[', ']', ',', ':', '+/-'].includes(lab)) { out += src.slice(j.start, j.end); continue; }
        rien('jeton inattendu « ' + src.slice(j.start, j.end) + ' » (' + lab + ')');
    }
    return out + src.slice(curseur);
}
// Même règle que le chargeur de main.html : on retire les commentaires hors chaînes.
function sansCommentaires(t) {
    let o = '', i = 0, chaine = false;
    while (i < t.length) {
        const c = t[i];
        if (chaine) { o += c; if (c === '\\') { o += t[i + 1]; i += 2; continue; } if (c === '"') chaine = false; i++; continue; }
        if (c === '"') { chaine = true; o += c; i++; continue; }
        if (c === '/' && t[i + 1] === '/') { while (i < t.length && t[i] !== '\n') i++; continue; }
        if (c === '/' && t[i + 1] === '*') { i = t.indexOf('*/', i + 2) + 2; continue; }
        o += c; i++;
    }
    return o;
}

const fichiers = {};
for (const t of trouves) {
    const valeur = normalise(vm.runInNewContext('(' + code.slice(t.init.start, t.init.end) + ')', Object.create(null)));
    const jsonc = versJsonc(t.init);
    const relu = JSON.parse(sansCommentaires(jsonc));
    if (!util.isDeepStrictEqual(relu, valeur)) rien(t.nom + ' : la version JSONC relue diffère de l\'originale');
    (fichiers[t.fichier] = fichiers[t.fichier] || []).push({ nom: t.nom, jsonc });
    t.valeur = valeur;
}

// Remplacements dans le code, de la fin vers le début (positions stables).
trouves.sort((a, b) => b.init.start - a.init.start).forEach(t => {
    code = code.slice(0, t.init.start) + 'CONTENU.' + t.nom + code.slice(t.init.end);
});

// ── 2. Image base64 de la Voûte V2 → fichier ───────────────────────────
const reB64 = /(const V2_LYON_MAP_DATA_URI = )'data:image\/jpeg;base64,([A-Za-z0-9+/=]+)'/;
const b64 = code.match(reB64);
if (!b64) rien('V2_LYON_MAP_DATA_URI introuvable');
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'img', 'carte-lyon-v2.jpg'), Buffer.from(b64[2], 'base64'));
code = code.replace(reB64, "$1'./main/img/carte-lyon-v2.jpg'");

// ── Écriture du contenu ────────────────────────────────────────────────
fs.mkdirSync(path.join(OUT, 'contenu'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'config'), { recursive: true });
const entete = (f) => '// ExpLore — ' + (f === 'config' ? 'réglages de la version « ' + VERSION_JEU : 'contenu « ' + f) + ' », généré depuis app/test.html par outils/construire-main.js.' + NL
    + '// JSON avec commentaires (JSONC). Clés = noms des constantes du code.' + NL;
Object.entries(fichiers).forEach(([f, blocs]) => {
    const corps = blocs.map(b => '    ' + JSON.stringify(b.nom) + ': ' + alleger(b.jsonc, './main/img/')).join(',' + NL + NL);
    fs.writeFileSync(path.join(APP, cheminContenu(f)), entete(f) + '{' + NL + corps + NL + '}' + NL);
});
const listeFichiers = Object.keys(CONTENU).map(cheminContenu);

// Autres versions (étape 4b) : même jeu, même contenu, autres réglages.
// Source = outils/versions/<nom>.jsonc, qui ne contient que les différences
// avec le CONFIG de test.html ; appliquées par-dessus, clé par clé.
const VERSIONS = [
    { nom: 'demo', page: 'main-demo.html', prefixe: 'demo_v3__', manifeste: 'manifest-main-demo.json',
      appli: 'ExpLore · Démo', appliCourt: 'ExpLore Démo', description: 'Explorateurs de la Mémoire — démo jouable' },
];
const configTest = trouves.find(t => t.nom === 'CONFIG').valeur;
VERSIONS.forEach(v => {
    const src = path.join(__dirname, 'versions', v.nom + '.jsonc');
    const surcharges = JSON.parse(sansCommentaires(fs.readFileSync(src, 'utf8')));
    Object.keys(surcharges).forEach(k => { if (!(k in configTest)) rien(v.nom + '.jsonc : réglage inconnu de test.html : ' + k); });
    v.config = './main/config/' + v.nom + '.jsonc';
    fs.writeFileSync(path.join(APP, v.config),
        '// ExpLore — réglages de la version « ' + v.nom + ' », généré par outils/construire-main.js :' + NL
        + '// CONFIG de app/test.html + outils/versions/' + v.nom + '.jsonc. Ne pas éditer ici.' + NL
        + JSON.stringify({ CONFIG: Object.assign({}, configTest, surcharges) }, null, 4).replace(/\n/g, NL) + NL);
});

// ── Code du jeu ────────────────────────────────────────────────────────
fs.writeFileSync(path.join(OUT, 'jeu.js'),
    '// ExpLore — code du jeu, généré depuis app/test.html par outils/construire-main.js.' + NL
    + '// Le contenu (window.CONTENU) est chargé avant ce fichier par main.html.' + NL + alleger(code, './main/img/'));

// ── 3. CSS → fichier ───────────────────────────────────────────────────
const reStyle = /<style[^>]*>([\s\S]*?)<\/style>/;
const css = html.match(reStyle);
if (!css) rien('bloc <style> introuvable');
fs.writeFileSync(path.join(OUT, 'style.css'), alleger(css[1], './img/').replace(/url\((['"]?)\.\/assets\//g, 'url($1../assets/'));

// ── main.html ──────────────────────────────────────────────────────────
const chargeur = `<script>
        // ── Démarrage de main.html ──────────────────────────────────────
        // 1. Charge le contenu (main/contenu/*.jsonc) en parallèle.
        // 2. Puis exécute le code du jeu (main/jeu.js, déjà préchargé).
        // Le jeu attend des événements 'load' / 'DOMContentLoaded' qui ont
        // pu passer pendant le chargement : leurs écouteurs posés après coup
        // sont exécutés aussitôt, dans l'ordre.
        (function () {
            const FICHIERS = ${JSON.stringify(listeFichiers)};
            function rattraper(cible, type, passe) {
                const ajouter = cible.addEventListener;
                cible.addEventListener = function (t, fn, opts) {
                    if (t === type && passe()) {
                        setTimeout(() => { typeof fn === 'function' ? fn.call(cible, new Event(t)) : fn.handleEvent(new Event(t)); }, 0);
                        return;
                    }
                    return ajouter.call(this, t, fn, opts);
                };
            }
            rattraper(window, 'load', () => document.readyState === 'complete');
            rattraper(document, 'DOMContentLoaded', () => document.readyState !== 'loading');
            // JSONC → JSON : retire les commentaires hors chaînes.
            function sansCommentaires(t) {
                let o = '', i = 0, chaine = false;
                while (i < t.length) {
                    const c = t[i];
                    if (chaine) { o += c; if (c === '\\\\') { o += t[i + 1]; i += 2; continue; } if (c === '"') chaine = false; i++; continue; }
                    if (c === '"') { chaine = true; o += c; i++; continue; }
                    if (c === '/' && t[i + 1] === '/') { while (i < t.length && t[i] !== '\\n') i++; continue; }
                    if (c === '/' && t[i + 1] === '*') { i = t.indexOf('*/', i + 2) + 2; continue; }
                    o += c; i++;
                }
                return o;
            }
            Promise.all(FICHIERS.map(f => fetch(f).then(r => {
                if (!r.ok) throw new Error(f + ' : ' + r.status);
                return r.text();
            }).then(t => JSON.parse(sansCommentaires(t)))))
                .then(parts => {
                    window.CONTENU = Object.assign({}, ...parts);
                    const s = document.createElement('script');
                    s.src = './main/jeu.js';
                    s.onerror = () => echec(new Error('jeu.js'));
                    // jeu.js exécuté : l'écran de langue (ou la carte) a pris le relais.
                    s.onload = () => { const a = document.getElementById('ecranAttente'); if (a) a.remove(); };
                    document.body.appendChild(s);
                })
                .catch(echec);
            function echec(e) {
                console.error('[main] démarrage impossible', e);
                // Ouvert en double-clic (file://) : le navigateur bloque la lecture du contenu.
                const a = document.getElementById('ecranAttente');
                if (a && location.protocol === 'file:') {
                    const m = document.createElement('div');
                    m.className = 'lang-select-sub';
                    m.textContent = 'Ouvrir main.html via un serveur local (http://localhost/…), pas en double-clic.';
                    a.appendChild(m);
                }
                const b = document.createElement('button');
                b.textContent = '↻';
                b.setAttribute('aria-label', 'Recharger');
                b.style.cssText = 'position:fixed;inset:auto 0 calc(24px + env(safe-area-inset-bottom)) 0;margin:auto;width:64px;height:64px;'
                    + 'border-radius:50%;border:1px solid rgba(201,164,92,.6);background:#1a0f2e;color:#f3e9d2;font-size:28px;z-index:100001;';
                b.onclick = () => location.reload();
                document.body.appendChild(b);
            }
        })();
    </script>`;

// Remplacements dans le HTML, de la fin vers le début.
const remplacements = [];
remplacements.push({ debut: jeuBloc.debut, fin: jeuBloc.fin, texte: chargeur });
const blocPrefixe = scripts.find(s => s.code.includes("'" + PREFIXE_TEST + "'"));
if (!blocPrefixe) rien('préfixe de sauvegarde introuvable');
remplacements.push({ debut: blocPrefixe.debut, fin: blocPrefixe.fin,
    texte: html.slice(blocPrefixe.debut, blocPrefixe.fin)
        .replace("'" + PREFIXE_TEST + "'", "'" + PREFIXE_MAIN + "'")
        .replace(/\/\/ indextest\.html[^\n]*\n(\s*\/\/[^\n]*\n)*/, '// main.html : sauvegarde isolée de test.html et index.html (même origine).' + NL + '        ') });
const st = html.match(reStyle);
const prechargements = ['<link rel="stylesheet" href="./main/style.css">',
    '<link rel="preload" href="./main/jeu.js" as="script">',
    ...listeFichiers.map(f => '<link rel="preload" href="' + f + '" as="fetch" crossorigin>')].join(NL + '    ');
remplacements.push({ debut: st.index, fin: st.index + st[0].length, texte: prechargements });
remplacements.sort((a, b) => b.debut - a.debut).forEach(r => { html = html.slice(0, r.debut) + r.texte + html.slice(r.fin); });
html = html.replace('./manifest-test.json', './manifest-main.json');
// Écran d'attente pendant le téléchargement de jeu.js : même mise en page que
// l'écran de langue (boutons présents mais invisibles), pour qu'il prenne le
// relais sans saut. Retiré par le chargeur une fois jeu.js exécuté.
const ecranAttente = '<div id="ecranAttente" class="lang-select-overlay show" style="position:fixed;z-index:100000" aria-hidden="true">' + NL
    + '        <div class="lang-select-logo">Exp<em>Lore</em></div>' + NL
    + '        <div class="lang-select-sub">Explorateurs de la Mémoire · Lyon</div>' + NL
    + '        <div class="lang-select-title" style="visibility:hidden">Langue · Language</div>' + NL
    + '        <div class="lang-select-btns" style="visibility:hidden"><button class="lang-select-btn" tabindex="-1"><span class="lang-select-flag">🇫🇷</span> Français</button><button class="lang-select-btn" tabindex="-1"><span class="lang-select-flag">🇬🇧</span> English</button></div>' + NL
    + '    </div>';
if (!/<body[^>]*>/.test(html)) rien('balise <body> introuvable');
html = html.replace(/<body[^>]*>/, t => t + NL + '    ' + ecranAttente);

// Service Worker propre à main.html (sw-main.js, portée './main'). Sur localhost,
// le SW reste coupé sauf avec ?sw=1 dans l'adresse (pour le tester).
const LOCAL = "if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {";
const debutPwa = html.indexOf('PWA — Enregistrement Service Worker');
if (debutPwa < 0) rien('bloc d\'enregistrement du Service Worker introuvable');
let pwa = html.slice(debutPwa);
if (pwa.split(LOCAL).length !== 3) rien('tests localhost du Service Worker introuvables (2 attendus)');
if (!pwa.includes("register('./sw.js')")) rien("register('./sw.js') introuvable");
pwa = pwa.split(LOCAL).join("if ((location.hostname === 'localhost' || location.hostname === '127.0.0.1') && !/[?&]sw=1\\b/.test(location.search)) {")
    .replace("register('./sw.js')", "register('./sw-main.js', { scope: './main' })")
    .replace(/\/\/ rechargement\. Le réseau passe en premier[^\n]*\n(\s*\/\/[^\n]*\n)*/,
        '// rechargement. Détection = nouveau sw-main.js, généré à chaque changement' + NL
        + '        // de la coque (main.html, jeu.js, style.css, contenu) : rien à incrémenter.' + NL);
html = html.slice(0, debutPwa) + pwa;
fs.writeFileSync(path.join(APP, 'main.html'), alleger(html, './main/img/'));

// Manifeste PWA propre à main.html (sinon l'icône installée ouvrirait test.html).
const man = JSON.parse(fs.readFileSync(path.join(APP, 'manifest-test.json'), 'utf8'));
Object.assign(man, { id: './main.html', start_url: './main.html', name: 'ExpLore', short_name: 'ExpLore',
    description: 'Explorateurs de la Mémoire' });
fs.writeFileSync(path.join(APP, 'manifest-main.json'), JSON.stringify(man, null, 2) + '\n');

// Pages des autres versions : main.html avec leur config, leur sauvegarde et
// leur manifeste. Chaque remplacement doit trouver exactement ce qu'il attend.
VERSIONS.forEach(v => {
    let page = html;
    const remplacer = (avant, apres, fois) => {
        const n = page.split(avant).length - 1;
        if (n !== fois) rien(v.page + ' : « ' + avant + ' » trouvé ' + n + ' fois au lieu de ' + fois);
        page = page.split(avant).join(apres);
    };
    remplacer(cheminContenu('config'), v.config, 2);                     // préchargement + chargeur
    remplacer("'" + PREFIXE_MAIN + "'", "'" + v.prefixe + "'", 1);       // sauvegarde
    remplacer('./manifest-main.json', './' + v.manifeste, 1);
    fs.writeFileSync(path.join(APP, v.page), alleger(page, './main/img/'));
    const m = Object.assign({}, man, { id: './' + v.page, start_url: './' + v.page,
        name: v.appli, short_name: v.appliCourt, description: v.description });
    fs.writeFileSync(path.join(APP, v.manifeste), JSON.stringify(m, null, 2) + '\n');
});

// ── 4. Service Worker de main.html ─────────────────────────────────────
// VERSION = empreinte de la coque : change dès qu'un de ces fichiers change.
// MEDIAS_VERSION : à incrémenter seulement pour forcer le retéléchargement
// de tous les médias (cas exceptionnel).
const MEDIAS_VERSION = 'v1';
const coque = ['./main.html', './main/jeu.js', './main/style.css', ...listeFichiers, './manifest-main.json',
    ...VERSIONS.flatMap(v => ['./' + v.page, v.config, './' + v.manifeste])];
const empreinte = require('crypto').createHash('sha1');
coque.forEach(f => empreinte.update(fs.readFileSync(path.join(APP, f))));
const VERSION_SW = empreinte.digest('hex').slice(0, 10);
const modeleSw = fs.readFileSync(path.join(__dirname, 'sw-main.modele.js'), 'utf8');
fs.writeFileSync(path.join(APP, 'sw-main.js'), modeleSw
    .replace('__VERSION__', VERSION_SW)
    .replace('__MEDIAS_VERSION__', MEDIAS_VERSION)
    .replace('__FICHIERS_COQUE__', JSON.stringify(coque)));

const ko = (p) => (fs.statSync(p).size / 1024).toFixed(0) + ' Ko';
console.log('main.html          ', ko(path.join(APP, 'main.html')));
console.log('main/jeu.js        ', ko(path.join(OUT, 'jeu.js')));
console.log('main/style.css     ', ko(path.join(OUT, 'style.css')));
Object.keys(fichiers).forEach(f => console.log(cheminContenu(f).slice(2).padEnd(20), ko(path.join(APP, cheminContenu(f)))));
VERSIONS.forEach(v => console.log(v.page.padEnd(20), ko(path.join(APP, v.page)), '·', v.config.slice(2)));
console.log('Contenu extrait et vérifié :', trouves.length, 'blocs');
console.log('sw-main.js          version', VERSION_SW, '· médias', MEDIAS_VERSION);
