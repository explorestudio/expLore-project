/* ─────────────────────────────────────────────────────────────
   ExpLore — Service Worker de main.html (app/sw-main.js)
   GÉNÉRÉ par outils/construire-main.js depuis outils/sw-main.modele.js :
   ne pas éditer app/sw-main.js à la main.

   Portée : './main' → main.html et app/main/… seulement.
   test.html et index.html gardent sw.js (portée './', moins précise).

   Deux caches :
   - « coque » (main.html, jeu.js, style.css, contenu) : servie depuis le
     cache, téléchargée d'un bloc à l'installation. VERSION = empreinte de
     ces fichiers, calculée par le générateur : toute modification produit
     un nouveau sw-main.js, donc une mise à jour (bannière dans main.html).
   - « médias » (images, icônes, sons, MapLibre) : rempli au fil de l'eau,
     jamais vidé par une nouvelle version. Un média modifié doit changer
     d'adresse (?v=N) ; en dernier recours, incrémenter MEDIAS_VERSION
     dans construire-main.js.

   Les noms de cache ne commencent PAS par « explore- » : sw.js efface
   tous les caches « explore-* » qui ne sont pas le sien.
   ───────────────────────────────────────────────────────────── */

const VERSION = 'a39fb3e51b';
const COQUE = 'main-coque-' + VERSION;
const MEDIAS = 'main-medias-v1';
const FICHIERS_COQUE = ["./main.html","./main/jeu.js","./main/style.css","./main/contenu/carte.jsonc","./main/contenu/cartes.jsonc","./main/contenu/recits.jsonc","./main/contenu/quetes.jsonc","./main/contenu/en.jsonc","./main/config/test.jsonc","./manifest-main.json","./main-demo.html","./main/config/demo.jsonc","./manifest-main-demo.json"];

const BASE = new URL('./', self.location).href;           // …/app/
const URLS_COQUE = new Set(FICHIERS_COQUE.map(f => new URL(f, BASE).href));
const URL_PAGE = new URL('./main.html', BASE).href;
const DOSSIERS_MEDIAS = ['./main/img/', './main/audio/', './assets/'].map(d => new URL(d, BASE).href);
// Bibliothèques externes à version figée dans l'adresse (…@4.4.1/…).
const EXTERNES_FIGES = /^https:\/\/cdn\.jsdelivr\.net\/npm\/[^/]+@\d[^/]*\//;

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// Installation : toute la coque ou rien. cache: 'no-cache' revalide chaque fichier
// auprès du serveur (304 si inchangé, donc pas de second téléchargement à la
// première visite) sans jamais reprendre une copie périmée du cache HTTP.
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(COQUE).then(cache =>
            cache.addAll(FICHIERS_COQUE.map(f => new Request(new URL(f, BASE).href, { cache: 'no-cache' }))))
    );
});

// Activation : ne retire que les anciennes coques ; les médias restent.
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(cles => Promise.all(cles
                .filter(c => c.startsWith('main-coque-') && c !== COQUE)
                .map(c => caches.delete(c))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET' || req.headers.has('range')) return;   // sons/vidéos par plages : réseau
    const url = req.url.split('#')[0];
    const sansParams = url.split('?')[0];

    // Coque : cache d'abord (la page elle-même, quels que soient ses paramètres).
    if (URLS_COQUE.has(url) || (req.mode === 'navigate' && sansParams === URL_PAGE)) {
        event.respondWith(
            caches.match(req.mode === 'navigate' ? URL_PAGE : req, { cacheName: COQUE, ignoreSearch: req.mode === 'navigate', ignoreVary: true })
                .then(r => r || fetch(req))
        );
        return;
    }

    // Médias : cache d'abord, sinon réseau puis mise en cache.
    if (DOSSIERS_MEDIAS.some(d => url.startsWith(d)) || EXTERNES_FIGES.test(url)) {
        event.respondWith(
            caches.open(MEDIAS).then(cache => cache.match(req, { ignoreVary: true }).then(trouve => {
                if (trouve) return trouve;
                return fetch(req).then(rep => {
                    if (rep && (rep.status === 200 || rep.type === 'opaque')) cache.put(req, rep.clone()).catch(() => {});
                    return rep;
                });
            }))
        );
    }
    // Le reste (tuiles de carte, Google Sheet…) : réseau, sans intervention.
});
