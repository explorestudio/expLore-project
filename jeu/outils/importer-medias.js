// ══════════════════════════════════════════════════════════════════════
// Importe des images ou des sons d'origine dans jeu/medias/, allégés.
//
//   node jeu/outils/importer-medias.js <fichier> [<fichier>…]
//
// Chaque <fichier> est un chemin relatif à app/assets/ (ex. :
// "visual novel/Clara/image.png") ou un chemin complet.
//   - Image PNG/JPEG → jeu/medias/img/<même chemin>.webp : 1600 px au plus
//     grand côté, qualité 0,82, transparence conservée (mêmes réglages que
//     pour main.html). Si le WebP ne gagne pas 20 %, l'original est copié.
//   - Son (chemin qui commence par audio/) → jeu/medias/audio/<suite>, copié
//     tel quel.
//   - Le reste → jeu/medias/img/<même chemin>, copié tel quel.
// Les originaux ne sont jamais modifiés. Le chemin à écrire dans le code ou
// le contenu est affiché : ./main/img/… ou ./main/audio/… (disposition de
// dist/, voir construire.js).
// L'encodage WebP passe par Chrome (déjà installé) : aucun outil à ajouter.
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');

const JEU = path.join(__dirname, '..');
const ASSETS = path.join(JEU, '..', 'app', 'assets');
const COTE_MAX = 1600, QUALITE = 0.82, GAIN_MIN = 0.2;
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// puppeteer-core est installé dans outils/ (racine du dépôt).
const puppeteer = require(path.join(JEU, '..', 'outils', 'node_modules', 'puppeteer-core'));

const fichiers = process.argv.slice(2);
if (!fichiers.length) { console.error('Usage : node jeu/outils/importer-medias.js <fichier> [<fichier>…]'); process.exit(1); }
const ko = (n) => Math.round(n / 1024) + ' Ko';
const url = (rel) => rel.split('/').map(encodeURIComponent).join('/');

async function versWebp(page, source) {
    const type = /\.png$/i.test(source) ? 'image/png' : 'image/jpeg';
    const b64 = await page.evaluate(async (b64, type, cote, q) => {
        const blob = await (await fetch('data:' + type + ';base64,' + b64)).blob();
        const src = await createImageBitmap(blob);
        const k = Math.min(1, cote / Math.max(src.width, src.height));
        const w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
        const bmp = k < 1 ? await createImageBitmap(src, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }) : src;
        const cv = new OffscreenCanvas(w, h);
        cv.getContext('2d').drawImage(bmp, 0, 0);
        const tab = new Uint8Array(await (await cv.convertToBlob({ type: 'image/webp', quality: q })).arrayBuffer());
        let s = ''; for (let i = 0; i < tab.length; i += 0x8000) s += String.fromCharCode.apply(null, tab.subarray(i, i + 0x8000));
        return btoa(s);
    }, fs.readFileSync(source).toString('base64'), type, COTE_MAX, QUALITE);
    return Buffer.from(b64, 'base64');
}

(async () => {
    let nav = null, page = null;
    for (const f of fichiers) {
        const source = path.isAbsolute(f) ? f : path.join(ASSETS, f);
        if (!fs.existsSync(source)) { console.log('ABSENT  ', f); process.exitCode = 1; continue; }
        const rel = path.relative(ASSETS, source).split(path.sep).join('/');
        const taille = fs.statSync(source).size;
        let dest, octets = null, chemin;
        if (rel.startsWith('audio/')) {
            dest = path.join(JEU, 'medias', 'audio', rel.slice('audio/'.length));
            chemin = './main/audio/' + url(rel.slice('audio/'.length));
        } else if (/\.(png|jpe?g)$/i.test(rel)) {
            if (!nav) { nav = await puppeteer.launch({ executablePath: CHROME, headless: 'new' }); page = await nav.newPage(); }
            const webp = await versWebp(page, source);
            if (webp.length <= taille * (1 - GAIN_MIN)) {
                const relWebp = rel.replace(/\.(png|jpe?g)$/i, '.webp');
                dest = path.join(JEU, 'medias', 'img', relWebp);
                chemin = './main/img/' + url(relWebp);
                octets = webp;
            }
        }
        if (!dest) { dest = path.join(JEU, 'medias', 'img', rel); chemin = './main/img/' + url(rel); }
        // Ne jamais écraser un autre fichier : deux originaux peuvent donner le
        // même nom (ex. cordier.jpg et cordier.webp, deux images différentes).
        if (fs.existsSync(dest)) {
            const neuf = octets || fs.readFileSync(source);
            if (!neuf.equals(fs.readFileSync(dest))) {
                console.log('REFUSÉ  ' + rel + ' : ' + path.relative(JEU, dest) + ' existe déjà (autre fichier) ; renommer l\'original');
                process.exitCode = 1;
                continue;
            }
        }
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (octets) fs.writeFileSync(dest, octets); else fs.copyFileSync(source, dest);
        console.log((octets ? 'WEBP  ' : 'COPIÉ ') + ' ' + rel + '  ' + ko(taille) + ' → ' + ko(octets ? octets.length : taille) + '   ' + chemin);
    }
    if (nav) await nav.close();
})().catch(e => { console.error(e); process.exit(1); });
