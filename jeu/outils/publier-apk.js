// ══════════════════════════════════════════════════════════════════════
// Publie une APK de test sur GitHub (Releases), téléchargeable du téléphone.
//
//   node jeu/outils/publier-apk.js "Ce qui change, en une phrase"
//
// 1. Numéro de version +1 (versionCode et versionName « test-N » dans
//    android/app/build.gradle) : Android accepte la mise à jour par-dessus.
// 2. Construit l'APK (apk.js).
// 3. Crée la release « apk-test-N », marquée « dernière », avec le fichier
//    ExpLore-test.apk. Le lien fixe vers la dernière version :
//    https://github.com/explorestudio/expLore-project/releases/latest/download/ExpLore-test.apk
//
// Nécessite gh (GitHub CLI), connecté une fois : gh auth login.
// Le changement de numéro est à commiter avec le reste.
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const { execFileSync, execSync } = require('child_process');

const JEU = path.join(__dirname, '..');
const GRADLE = path.join(JEU, 'android', 'app', 'build.gradle');
const DEPOT = 'explorestudio/expLore-project';
const echec = (msg) => { console.error('ÉCHEC : ' + msg); process.exit(1); };

const note = process.argv.slice(2).join(' ').trim();
if (!note) echec('donner une phrase qui décrit la version : node jeu/outils/publier-apk.js "…"');

// gh : dans le PATH, sinon à son emplacement d'installation par winget.
const gh = (() => {
    try { execFileSync('gh', ['--version'], { stdio: 'ignore' }); return 'gh'; } catch (e) {}
    const p = 'C:/Program Files/GitHub CLI/gh.exe';
    if (fs.existsSync(p)) return p;
    echec('gh introuvable (winget install GitHub.cli)');
})();
try { execFileSync(gh, ['auth', 'status'], { stdio: 'ignore' }); }
catch (e) { echec('gh n\'est pas connecté : lancer « gh auth login » une fois'); }

// ── 1. Numéro de version ──
let g = fs.readFileSync(GRADLE, 'utf8');
const n = Number((g.match(/versionCode (\d+)/) || [])[1]) + 1;
if (!n) echec('versionCode introuvable dans build.gradle');
g = g.replace(/versionCode \d+/, 'versionCode ' + n).replace(/versionName "[^"]*"/, 'versionName "test-' + n + '"');
fs.writeFileSync(GRADLE, g);
console.log('Version : test-' + n);

// ── 2. APK ──
execSync('node "' + path.join(__dirname, 'apk.js') + '"', { stdio: 'inherit' });
const apk = path.join(JEU, 'apk', 'ExpLore-test.apk');

// ── 3. Release ──
const commit = execSync('git rev-parse --short HEAD', { cwd: JEU }).toString().trim();
const texte = note + '\n\nConstruite depuis le commit ' + commit + ' (les modifications non commitées comprises).\n\n'
    + 'Installer : ouvrir ce lien sur le téléphone, télécharger ExpLore-test.apk, l\'ouvrir.';
execFileSync(gh, ['release', 'create', 'apk-test-' + n, apk, '--repo', DEPOT,
    '--title', 'ExpLore test-' + n, '--notes', texte, '--target', 'main', '--latest'], { stdio: 'inherit' });

console.log('\nPubliée. Lien fixe vers la dernière version :\nhttps://github.com/' + DEPOT + '/releases/latest/download/ExpLore-test.apk');
