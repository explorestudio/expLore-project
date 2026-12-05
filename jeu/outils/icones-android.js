// ══════════════════════════════════════════════════════════════════════
// Icône et écran de démarrage de l'application Android, depuis les icônes
// de jeu/medias/icones-app/.
//
//   node jeu/outils/icones-android.js
//
//   - ic_launcher / ic_launcher_round (anciens Android) : icon-512.png (disque) ;
//   - icône adaptative (Android 8+) : icon-maskable-512.png en avant-plan,
//     à 90/108 du canevas : la zone visible (72/108) en montre alors les 80 %
//     centraux, la zone sûre des icônes maskable ; fond = couleur de l'icône ;
//   - splash.png : fond violet nuit, icône au centre, aux tailles existantes.
// Relancer ce script après tout changement des icônes. Dessin par Chrome.
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');

const JEU = path.join(__dirname, '..');
const ICONES = path.join(JEU, 'medias', 'icones-app');
const RES = path.join(JEU, 'android', 'app', 'src', 'main', 'res');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const puppeteer = require(path.join(JEU, '..', 'outils', 'node_modules', 'puppeteer-core'));
const FOND_SPLASH = '#1a0f2e';
const DENSITES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const lireDim = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

(async () => {
    const nav = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
    const page = await nav.newPage();
    const b64 = (f) => fs.readFileSync(path.join(ICONES, f)).toString('base64');
    await page.evaluate(async (disque, masque) => {
        const charger = async (b) => createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob());
        window._disque = await charger(disque);
        window._masque = await charger(masque);
    }, b64('icon-512.png'), b64('icon-maskable-512.png'));

    // Dessine dans un canevas w×h et rend un PNG en base64.
    const dessiner = (w, h, mode, fond, part) => page.evaluate(async (w, h, mode, fond, part) => {
        const cv = new OffscreenCanvas(w, h), cx = cv.getContext('2d');
        cx.imageSmoothingQuality = 'high';
        if (fond) { cx.fillStyle = fond; cx.fillRect(0, 0, w, h); }
        const img = mode === 'masque' ? window._masque : window._disque;
        const t = Math.round(Math.min(w, h) * part);
        cx.drawImage(img, Math.round((w - t) / 2), Math.round((h - t) / 2), t, t);
        const tab = new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer());
        let s = ''; for (let i = 0; i < tab.length; i += 0x8000) s += String.fromCharCode.apply(null, tab.subarray(i, i + 0x8000));
        return btoa(s);
    }, w, h, mode, fond, part);
    const ecrire = (f, b) => fs.writeFileSync(f, Buffer.from(b, 'base64'));

    // Couleur du fond de l'icône maskable (pixel du coin).
    const fondMasque = await page.evaluate(() => {
        const cv = new OffscreenCanvas(1, 1), cx = cv.getContext('2d');
        cx.drawImage(window._masque, 0, 0, 1, 1, 0, 0, 1, 1);
        const [r, g, b] = cx.getImageData(0, 0, 1, 1).data;
        return '#' + [r, g, b].map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
    });

    for (const [d, k] of Object.entries(DENSITES)) {
        const dos = path.join(RES, 'mipmap-' + d);
        const leg = Math.round(48 * k), av = Math.round(108 * k);
        ecrire(path.join(dos, 'ic_launcher.png'), await dessiner(leg, leg, 'disque', null, 1));
        ecrire(path.join(dos, 'ic_launcher_round.png'), await dessiner(leg, leg, 'disque', null, 1));
        ecrire(path.join(dos, 'ic_launcher_foreground.png'), await dessiner(av, av, 'masque', null, 90 / 108));
    }
    fs.writeFileSync(path.join(RES, 'values', 'ic_launcher_background.xml'),
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">' + fondMasque + '</color>\n</resources>\n');

    // Écrans de démarrage : on garde les tailles prévues par Capacitor.
    let n = 0;
    for (const dos of fs.readdirSync(RES).filter(x => x.startsWith('drawable'))) {
        const f = path.join(RES, dos, 'splash.png');
        if (!fs.existsSync(f)) continue;
        const [w, h] = lireDim(f);
        ecrire(f, await dessiner(w, h, 'disque', FOND_SPLASH, 0.28));
        n++;
    }
    await nav.close();
    console.log('Icônes Android écrites (5 densités), fond adaptatif ' + fondMasque + ', ' + n + ' écrans de démarrage.');
})().catch(e => { console.error(e); process.exit(1); });
