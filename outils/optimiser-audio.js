// ══════════════════════════════════════════════════════════════════════
// Sons de test.html → versions allégées pour main.html.
//
//   cd outils && node optimiser-audio.js
//
// Prend chaque son cité en toutes lettres dans app/test.html
// (assets/…mp3) et écrit app/main/audio/<même chemin>.m4a :
// AAC 48 kb/s, mono, 44,1 kHz, sans pochette ni métadonnées, index en tête
// du fichier (faststart : la lecture démarre avant la fin du téléchargement).
// L'AAC sonne mieux que le MP3 à débit égal et se lit partout (iPhone compris).
// Si le résultat ne gagne pas au moins 20 %, il n'est pas écrit et main.html
// garde l'original. Les originaux ne sont pas touchés.
// construire-main.js remplace ensuite les chemins.
// Nécessite ffmpeg (winget install Gyan.FFmpeg) ; sinon FFMPEG=chemin\ffmpeg.exe.
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const APP = path.join(__dirname, '..', 'app');
const CIBLE = path.join(APP, 'main', 'audio');
const DEBIT = 48;      // kb/s
const GAIN_MIN = 0.2;

function trouverFfmpeg() {
    if (process.env.FFMPEG) return process.env.FFMPEG;
    try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return 'ffmpeg'; } catch (e) {}
    // Installation winget pas encore dans le PATH de ce terminal.
    const base = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');
    for (const d of fs.existsSync(base) ? fs.readdirSync(base) : []) {
        if (!d.startsWith('Gyan.FFmpeg')) continue;
        for (const s of fs.readdirSync(path.join(base, d))) {
            const exe = path.join(base, d, s, 'bin', 'ffmpeg.exe');
            if (fs.existsSync(exe)) return exe;
        }
    }
    console.error('ffmpeg introuvable : winget install Gyan.FFmpeg, ou FFMPEG=chemin\\ffmpeg.exe');
    process.exit(1);
}

const ffmpeg = trouverFfmpeg();
const html = fs.readFileSync(path.join(APP, 'test.html'), 'utf8');
const sons = [...new Set([...html.matchAll(/(?:\.\/)?assets\/(audio\/[^'"?)`]+?\.mp3)/gi)].map(m => m[1]))].sort();
const ko = (n) => (n / 1024).toFixed(0).padStart(6) + ' Ko';
let avant = 0, apres = 0;
for (const f of sons) {
    const source = path.join(APP, 'assets', f);
    if (!fs.existsSync(source)) { console.log('ABSENT  ', f); continue; }
    const dest = path.join(CIBLE, f.slice('audio/'.length).replace(/\.mp3$/i, '.m4a'));
    const taille = fs.statSync(source).size;
    avant += taille;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    execFileSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', source,
        '-map', '0:a', '-map_metadata', '-1', '-ac', '1', '-ar', '44100',
        '-codec:a', 'aac', '-b:a', DEBIT + 'k', '-movflags', '+faststart', dest]);
    const t = fs.statSync(dest).size;
    if (t > taille * (1 - GAIN_MIN)) {
        fs.unlinkSync(dest);
        console.log('GARDÉ   ', f.padEnd(48), ko(taille), '(AAC', ko(t).trim() + ')');
        apres += taille;
        continue;
    }
    apres += t;
    console.log('AAC ' + DEBIT + '  ', f.padEnd(48), ko(taille), '→', ko(t));
}
console.log('Total :', (avant / 1048576).toFixed(1), 'Mo →', (apres / 1048576).toFixed(1), 'Mo');
