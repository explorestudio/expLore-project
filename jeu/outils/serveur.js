// Serveur de développement : sert jeu/dist/ (le jeu ne marche pas en file://).
//
//   node jeu/outils/serveur.js [port]   → http://localhost:8090/
//
// Sans cache : on voit toujours la dernière construction. Le jeu ne lit plus
// rien dans app/assets : un chemin ./assets/… oublié sortira en 404.

// Reconstruit le jeu à chaque lancement : jeu/dist/ est toujours à jour.
require('./construire.js');

const http = require('http');
const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, '..', 'dist');
const PORT = Number(process.argv[2]) || 8090;
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.jsonc': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
    '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
    '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
};

http.createServer((req, res) => {
    let chemin = decodeURIComponent(req.url.split('?')[0]);
    if (chemin.endsWith('/')) chemin += 'index.html';
    const fichier = path.join(DIST, chemin);
    if (!fichier.startsWith(DIST)) { res.writeHead(403); return res.end(); }
    fs.readFile(fichier, (err, data) => {
        if (err) { res.writeHead(404); return res.end('Introuvable : ' + chemin); }
        res.writeHead(200, {
            'Content-Type': TYPES[path.extname(fichier).toLowerCase()] || 'application/octet-stream',
            'Cache-Control': 'no-store'
        });
        res.end(data);
    });
}).listen(PORT, () => console.log('Jeu servi sur http://localhost:' + PORT + '/'));
