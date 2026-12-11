        // ══════════════════════════════════════════════════════════════
        // MONDE — réglages du terrain (11/12/2026, lot M1)
        // ══════════════════════════════════════════════════════════════
        // Caméra, collecte et réapparition des ressources, réglés dans l'éditeur
        // (onglet Monde) : CONTENU.MONDE. Valeurs par défaut : config/monde-defaut.json,
        // injecté en tête du code par outils/construire.js (MONDE_DEFAUT) et lu
        // aussi par l'éditeur — une seule source. Une valeur absente ou incohérente
        // du contenu est remplacée par la valeur par défaut : un réglage raté ne
        // casse jamais le jeu.
        // Délais de réapparition en MINUTES ; distance en mètres (le point ne
        // revient que si le joueur s'en est éloigné d'au moins cette distance).
        const MONDE = (function () {
            const d = MONDE_DEFAUT, c = (window.CONTENU && CONTENU.MONDE) || {};
            const nombre = (v, def, min, max) => (typeof v === 'number' && isFinite(v) && v >= min && v <= max) ? v : def;
            const cam = Object.assign({}, d.camera), cc = c.camera || {};
            for (const k of Object.keys(cam)) cam[k] = nombre(cc[k], d.camera[k], k === 'joueurHauteur' ? 50 : (k.startsWith('zoom') ? 10 : 0), k === 'joueurHauteur' ? 90 : (k.startsWith('zoom') ? 22 : 85));
            // Cohérence : zoomMin < zoomMilieu < zoomMax, départ dans la plage.
            if (!(cam.zoomMin < cam.zoomMilieu && cam.zoomMilieu < cam.zoomMax)) Object.assign(cam, d.camera);
            cam.zoomDepart = Math.max(cam.zoomMin, Math.min(cam.zoomMax, cam.zoomDepart));
            const col = Object.assign({}, d.collecte), cl = c.collecte || {};
            col.rayonCarte = nombre(cl.rayonCarte, d.collecte.rayonCarte, 10, 300);
            // Anciens noms (« poudre », avant le 11/12) encore lus.
            col.poussiereMin = nombre(cl.poussiereMin != null ? cl.poussiereMin : cl.poudreMin, d.collecte.poussiereMin, 0, 10000);
            col.poussiereMax = nombre(cl.poussiereMax != null ? cl.poussiereMax : cl.poudreMax, d.collecte.poussiereMax, 0, 10000);
            if (col.poussiereMax < col.poussiereMin) { col.poussiereMin = d.collecte.poussiereMin; col.poussiereMax = d.collecte.poussiereMax; }
            const rea = {}, cr = Object.assign({}, c.reapparition || {});
            if (cr.poudre && !cr.poussiere) cr.poussiere = cr.poudre;
            for (const t of Object.keys(d.reapparition)) {
                const def = d.reapparition[t], v = cr[t] || {};
                const r = {
                    delaiMin: nombre(v.delaiMin, def.delaiMin, 0, 60 * 24 * 30),
                    delaiMax: nombre(v.delaiMax, def.delaiMax, 0, 60 * 24 * 30),
                    distance: nombre(v.distance, def.distance, 0, 5000)
                };
                if (r.delaiMax < r.delaiMin) r.delaiMax = r.delaiMin;
                rea[t] = r;
            }
            const anc = {}, ca = c.ancres || {};
            for (const t of Object.keys(d.ancres)) anc[t] = { rayon: nombre((ca[t] || {}).rayon, d.ancres[t].rayon, 0, 500) };
            const ech = { rechargeHeures: nombre((c.echoppes || {}).rechargeHeures, d.echoppes.rechargeHeures, 0, 24 * 30) };
            return { camera: cam, collecte: col, reapparition: rea, ancres: anc, echoppes: ech };
        })();

        // Position autour d'une ancre (lot M4) : le point garde sa position
        // d'origine dans p.ancre ; sa position de jeu (p.lat, p.lng) est tirée dans
        // un disque de rayon MONDE.ancres[type].rayon (m), à partir d'une graine :
        // un nouveau tirage à chaque lancement et à chaque réapparition.
        const _GRAINE_LANCEMENT = Math.floor(Math.random() * 1e9);
        function ancrerPoint(p, type, graine) {
            if (!p || typeof p.lat !== 'number') return;
            if (!p.ancre) p.ancre = { lat: p.lat, lng: p.lng };
            const r = (MONDE.ancres[type] || {}).rayon || 0;
            if (!r) { p.lat = p.ancre.lat; p.lng = p.ancre.lng; return; }
            let h = 2166136261; const cle = p.id + ':' + graine;
            for (let i = 0; i < cle.length; i++) { h ^= cle.charCodeAt(i); h = Math.imul(h, 16777619); }
            const u = ((h >>> 0) % 10007) / 10007, v = ((Math.imul(h, 2654435761) >>> 0) % 10009) / 10009;
            const dist = r * Math.sqrt(u), ang = 2 * Math.PI * v;   // uniforme dans le disque
            p.lat = p.ancre.lat + dist * Math.cos(ang) / 111320;
            p.lng = p.ancre.lng + dist * Math.sin(ang) / (111320 * Math.cos(p.ancre.lat * Math.PI / 180));
        }
