        // ══════════════════════════════════════════════════════════════
        // MISE À JOUR DE L'APPLI DE TEST (11/12/2026)
        // ══════════════════════════════════════════════════════════════
        // L'APK connaît son numéro (main/version-apk.json, écrit par
        // outils/construire.js depuis android/app/build.gradle). Au lancement,
        // puis au retour au premier plan (une fois par heure au plus), elle lit
        // la dernière version publiée sur GitHub (release « apk-test-N »). Si N
        // est plus grand : bannière « Mettre à jour », qui ouvre le
        // téléchargement dans le navigateur du téléphone ; Android propose
        // ensuite l'installation (par-dessus : la partie est gardée).
        // Appli seulement (pas la version web, qui se met à jour seule).
        // Pour le Play Store, ce sera le système de mise à jour du Store.
        (function () {
            const natif = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
            if (!natif) return;
            const DEPOT = 'explorestudio/expLore-project';
            let derniere = 0;
            async function verifier() {
                if (Date.now() - derniere < 3600 * 1000) return;
                derniere = Date.now();
                try {
                    const local = await (await fetch('./main/version-apk.json', { cache: 'no-store' })).json();
                    const r = await fetch('https://api.github.com/repos/' + DEPOT + '/releases/latest',
                        { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
                    if (!r.ok) return;
                    const rel = await r.json();
                    const n = Number((/^apk-test-(\d+)$/.exec(rel.tag_name || '') || [])[1]);
                    if (!n || !local.code || n <= local.code) return;
                    const apk = (rel.assets || []).find(a => /\.apk$/i.test(a.name));
                    const url = apk ? apk.browser_download_url
                        : 'https://github.com/' + DEPOT + '/releases/latest/download/ExpLore-test.apk';
                    console.log('[maj] test-' + local.code + ' installée, test-' + n + ' disponible');
                    afficherBanniereMaj({
                        texte: TF('Nouvelle version de l\'appli (test-%1).', n),
                        bouton: T('Mettre à jour'),
                        // Une adresse hors de l'appli : Capacitor l'ouvre dans le navigateur.
                        action: () => { location.href = url; }
                    });
                } catch (e) { console.warn('[maj] vérification impossible', e && e.message || e); }
            }
            window.addEventListener('load', () => setTimeout(verifier, 5000));
            document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier(); });
        })();
