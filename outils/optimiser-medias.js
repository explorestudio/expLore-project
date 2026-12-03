// ══════════════════════════════════════════════════════════════════════
// Images de test.html → versions WebP légères pour main.html.
//
//   cd outils && node optimiser-medias.js
//
// Prend chaque image citée en toutes lettres dans app/test.html
// (assets/…png|jpg, hors Icons/ : voir optimiser-icones.js) et écrit
// app/main/img/<même chemin>.webp : 1600 px au plus grand côté, qualité 0,82,
// transparence conservée. Les originaux ne sont pas touchés.
// Si le WebP ne gagne pas au moins 20 %, il n'est pas écrit et main.html
// garde l'original. construire-main.js remplace ensuite les chemins.
// Les images dont le chemin est construit par le code (portraits du visual
// novel…) ne sont pas concernées.
// L'encodage passe par Chrome (déjà installé) : pas d'outil image à ajouter.
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const APP = path.join(__dirname, '..', 'app');
const CIBLE = path.join(APP, 'main', 'img');
const COTE_MAX = 1600;
const QUALITE = 0.82;
const GAIN_MIN = 0.2;
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const html = fs.readFileSync(path.join(APP, 'test.html'), 'utf8');
const images = [...new Set([...html.matchAll(/(?:\.\/)?assets\/([^'"?)`]+?\.(?:png|jpe?g))/gi)].map(m => m[1]))]
    .filter(f => !f.startsWith('Icons/'))
    .sort();

(async () => {
    const nav = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
    const page = await nav.newPage();
    let avant = 0, apres = 0;
    for (const f of images) {
        const source = path.join(APP, 'assets', f);
        if (!fs.existsSync(source)) { console.log('ABSENT  ', f); continue; }
        const dest = path.join(CIBLE, f.replace(/\.(png|jpe?g)$/i, '.webp'));
        const type = /\.png$/i.test(f) ? 'image/png' : 'image/jpeg';
        const sortie = await page.evaluate(async (b64, type, cote, q) => {
            const blob = await (await fetch('data:' + type + ';base64,' + b64)).blob();
            const src = await createImageBitmap(blob);
            const k = Math.min(1, cote / Math.max(src.width, src.height));
            const w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
            const bmp = k < 1 ? await createImageBitmap(src, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }) : src;
            const cv = new OffscreenCanvas(w, h);
            cv.getContext('2d').drawImage(bmp, 0, 0);
            const out = await cv.convertToBlob({ type: 'image/webp', quality: q });
            const tab = new Uint8Array(await out.arrayBuffer());
            let s = ''; for (let i = 0; i < tab.length; i += 0x8000) s += String.fromCharCode.apply(null, tab.subarray(i, i + 0x8000));
            return { b64: btoa(s), w, h, ow: src.width, oh: src.height };
        }, fs.readFileSync(source).toString('base64'), type, COTE_MAX, QUALITE);
        const octets = Buffer.from(sortie.b64, 'base64');
        const taille = fs.statSync(source).size;
        const ko = (n) => (n / 1024).toFixed(0).padStart(5) + ' Ko';
        if (octets.length > taille * (1 - GAIN_MIN)) {
            if (fs.existsSync(dest)) fs.unlinkSync(dest);
            console.log('GARDÉ   ', f.padEnd(58), ko(taille), '(WebP', ko(octets.length).trim() + ')');
            avant += taille; apres += taille;
            continue;
        }
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, octets);
        avant += taille; apres += octets.length;
        console.log('WEBP    ', f.padEnd(58), ko(taille), sortie.ow + '×' + sortie.oh, '→', ko(octets.length), sortie.w + '×' + sortie.h);
    }
    await nav.close();
    console.log('Total :', (avant / 1048576).toFixed(1), 'Mo →', (apres / 1048576).toFixed(1), 'Mo');
})().catch(e => { console.error(e); process.exit(1); });
