        // ══════════════════════════════════════════════════════════════
        // PERSONNAGES EN VILLE (11/12/2026)
        // ══════════════════════════════════════════════════════════════
        // CONTENU.PNJ[id].presence (éditeur › Personnages › Fiche) :
        //   ville      : { actif, point: { lat, lng, rayon, nom }, conditions } —
        //                un point fixe, visible tant que ses conditions sont remplies ;
        //   apparition : { actif, conditions, distance, uneFois } — le personnage
        //                surgit à « distance » mètres du joueur quand ses conditions
        //                deviennent vraies (une fois par session ; « uneFois » : plus
        //                jamais après lui avoir parlé) ; il repart au bout de 15 min.
        // Le toucher d'assez près joue son dialogue « routine » en ville
        // (dialogueRoutine('ville', id)). Les places au QG restent dans le code.
        const PnjVille = (function () {
            const CLE_VUS = 'explore_pnj_vus';
            const DUREE_APPARITION = 15 * 60 * 1000;
            const marqueurs = {};               // id → { marker, pos, sorte, t0 }
            const apparusSession = new Set();
            const vus = () => { try { return JSON.parse(localStorage.getItem(CLE_VUS) || '[]'); } catch (e) { return []; } };
            function marquerVu(id) {
                const v = vus(); if (v.includes(id)) return;
                v.push(id); try { localStorage.setItem(CLE_VUS, JSON.stringify(v)); } catch (e) {}
            }
            function retirer(id) {
                const m = marqueurs[id]; if (!m) return;
                try { m.marker.remove(); } catch (e) {}
                delete marqueurs[id];
            }
            function creer(id, p, pos, sorte) {
                const el = document.createElement('div');
                el.className = 'pnj-ville';
                el.style.setProperty('--pnj-couleur', p.couleur || '#c9a45c');
                const tete = document.createElement('div');
                tete.className = 'pnj-ville-tete';
                if (p.portrait) { const img = document.createElement('img'); img.src = p.portrait; img.alt = ''; img.draggable = false; tete.appendChild(img); }
                else tete.textContent = (nomPnj(id) || '?').trim().charAt(0).toUpperCase();
                const nom = document.createElement('div');
                nom.className = 'pnj-ville-nom';
                nom.textContent = nomPnj(id);
                el.append(tete, nom);
                el.addEventListener('click', (e) => { e.stopPropagation(); parler(id); });
                const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([pos.lng, pos.lat]).addTo(map);
                marqueurs[id] = { marker, pos, sorte, t0: Date.now() };
            }
            function parler(id) {
                const m = marqueurs[id], p = (CONTENU.PNJ || {})[id];
                if (!m || !p) return;
                const rayon = m.sorte === 'ville' ? ((p.presence.ville.point || {}).rayon || 40) : 40;
                const d = getDistance(playerPos.lat, playerPos.lng, m.pos.lat, m.pos.lng);
                if (d > rayon) { showToast(TF('Approche-toi pour parler à %1.', nomPnj(id))); return; }
                const lignes = dialogueRoutine('ville', id);
                if (!lignes.length) { showToast(TF('%1 n’a rien à te dire pour l’instant.', nomPnj(id))); return; }
                vnShow(lignes, () => {
                    if (m.sorte !== 'apparition') return;
                    if (p.presence.apparition.uneFois) marquerVu(id);
                    retirer(id);
                });
            }
            const conditionsOk = (liste) => (liste || []).every(conditionVraie);
            function tick() {
                // isStyleLoaded et non loaded() : loaded() reste faux tant que des tuiles se chargent.
                if (typeof map === 'undefined' || !map || !map.isStyleLoaded || !map.isStyleLoaded() || !playerPos) return;
                for (const [id, p] of Object.entries(CONTENU.PNJ || {})) {
                    const pr = p.presence || {}, m = marqueurs[id];
                    // Point fixe en ville
                    const v = pr.ville || {};
                    const villeOk = v.actif && v.point && typeof v.point.lat === 'number' && conditionsOk(v.conditions);
                    if (m && m.sorte === 'ville' && !villeOk) retirer(id);
                    if (villeOk && !marqueurs[id]) creer(id, p, { lat: v.point.lat, lng: v.point.lng }, 'ville');
                    if (villeOk) continue;
                    // Apparition près du joueur
                    const a = pr.apparition || {};
                    if (m && m.sorte === 'apparition' && Date.now() - m.t0 > DUREE_APPARITION) retirer(id);
                    if (!a.actif || marqueurs[id] || apparusSession.has(id)) continue;
                    if (a.uneFois && vus().includes(id)) continue;
                    if (!conditionsOk(a.conditions)) continue;
                    const dist = Math.max(15, Number(a.distance) || 40) * (0.8 + Math.random() * 0.4), ang = Math.random() * 2 * Math.PI;
                    const pos = { lat: playerPos.lat + dist * Math.cos(ang) / 111320,
                                  lng: playerPos.lng + dist * Math.sin(ang) / (111320 * Math.cos(playerPos.lat * Math.PI / 180)) };
                    apparusSession.add(id);
                    creer(id, p, pos, 'apparition');
                    showToast(TF('%1 est dans les parages…', nomPnj(id)));
                }
            }
            setInterval(tick, 5000);
            return { tick, retirer };
        })();
