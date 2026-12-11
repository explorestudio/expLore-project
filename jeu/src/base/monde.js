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
            col.poudreMin = nombre(cl.poudreMin, d.collecte.poudreMin, 0, 10000);
            col.poudreMax = nombre(cl.poudreMax, d.collecte.poudreMax, 0, 10000);
            if (col.poudreMax < col.poudreMin) { col.poudreMin = d.collecte.poudreMin; col.poudreMax = d.collecte.poudreMax; }
            const rea = {}, cr = c.reapparition || {};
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
            return { camera: cam, collecte: col, reapparition: rea };
        })();
