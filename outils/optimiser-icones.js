// ══════════════════════════════════════════════════════════════════════
// Icônes de la mappe → versions légères pour main.html.
//
//   cd outils && npm install && node optimiser-icones.js
//
// app/assets/Icons/*.png (jusqu'à 2 Mo pièce, affichées entre 22 et 60 px)
// → app/main/img/icones/<nom>.webp, 192 px max (≥ 3× la taille affichée,
// net sur écran haute densité). Les originaux ne sont pas touchés.
// construire-main.js remplace ensuite les chemins dans main.html et main/.
// L'encodage passe par Chrome (déjà installé) : pas d'outil image à ajouter.
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const SOURCE = path.join(__dirname, '..', 'app', 'assets', 'Icons');
const CIBLE = path.join(__dirname, '..', 'app', 'main', 'img', 'icones');
const COTE_MAX = 192;
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

// « Icon Cassette.png » → « icon-cassette.webp »
const nomWeb = (f) => f.replace(/\.png$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.webp';

(async () => {
    fs.mkdirSync(CIBLE, { recursive: true });
    const nav = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
    const page = await nav.newPage();
    for (const f of fs.readdirSync(SOURCE).filter(x => /\.png$/i.test(x))) {
        const b64 = fs.readFileSync(path.join(SOURCE, f)).toString('base64');
        const sortie = await page.evaluate(async (b64, cote) => {
            const blob = await (await fetch('data:image/png;base64,' + b64)).blob();
            const src = await createImageBitmap(blob);
            const k = Math.min(1, cote / Math.max(src.width, src.height));
            const w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
            const bmp = await createImageBitmap(src, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
            const cv = new OffscreenCanvas(w, h);
            cv.getContext('2d').drawImage(bmp, 0, 0);
            const out = await cv.convertToBlob({ type: 'image/webp', quality: 0.9 });
            const tab = new Uint8Array(await out.arrayBuffer());
            let s = ''; for (let i = 0; i < tab.length; i += 0x8000) s += String.fromCharCode.apply(null, tab.subarray(i, i + 0x8000));
            return { b64: btoa(s), w, h, ow: src.width, oh: src.height };
        }, b64, COTE_MAX);
        const dest = path.join(CIBLE, nomWeb(f));
        fs.writeFileSync(dest, Buffer.from(sortie.b64, 'base64'));
        console.log(f.padEnd(20), (fs.statSync(path.join(SOURCE, f)).size / 1024).toFixed(0).padStart(5) + ' Ko ' + sortie.ow + '×' + sortie.oh,
            '→', nomWeb(f).padEnd(20), (fs.statSync(dest).size / 1024).toFixed(1).padStart(5) + ' Ko ' + sortie.w + '×' + sortie.h);
    }
    await nav.close();
})().catch(e => { console.error(e); process.exit(1); });
