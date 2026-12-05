
        // ══════════════════════════════════════════════════════════════
        // SAUVEGARDE EN LIGNE (Supabase) — lot S2, 05/12/2026
        // ══════════════════════════════════════════════════════════════
        // Invisible pour le joueur. Si CONFIG.supabase est renseigné :
        //   1. connexion anonyme silencieuse (le compte est retenu sur
        //      l'appareil, comme le reste de la partie) ;
        //   2. copie de la sauvegarde (lyon_cards_progress) dans la table
        //      « parties », au plus toutes les 30 s si elle a changé, et
        //      quand l'appli passe en arrière-plan.
        // Le téléphone reste la référence : rien n'est relu du serveur à ce
        // stade, et sans réseau le jeu ne voit aucune différence (l'envoi
        // réessaie au tour suivant). Le client Supabase (main/supabase.js) est
        // chargé à la demande, seulement si la version l'active.
        const EnLigne = (function () {
            const CLE_PARTIE = 'lyon_cards_progress';
            const INTERVALLE_MS = 30000;
            let client = null, userId = null, dernierEnvoi = null, envoiEnCours = false;

            function journal(msg, extra) { console.log('[enLigne] ' + msg, extra !== undefined ? extra : ''); }

            function chargerClient() {
                return new Promise((ok, ko) => {
                    if (window.supabase) return ok();
                    const s = document.createElement('script');
                    s.src = './main/supabase.js';
                    s.onload = ok;
                    s.onerror = () => ko(new Error('main/supabase.js introuvable'));
                    document.head.appendChild(s);
                });
            }

            // Version qui écrit : application ou web, et numéro affiché en jeu.
            function versionJeu() {
                const appli = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
                const hud = ((document.getElementById('hudVersion') || {}).textContent || '').trim();
                return (appli ? 'appli ' : 'web ') + hud;
            }

            async function connecter() {
                const { data } = await client.auth.getSession();
                if (data && data.session) { userId = data.session.user.id; return; }
                const r = await client.auth.signInAnonymously();
                if (r.error) throw r.error;
                userId = r.data.user.id;
                journal('compte anonyme créé', userId);
            }

            async function envoyer() {
                if (!client || !userId || envoiEnCours) return;
                let texte = null;
                try { texte = localStorage.getItem(CLE_PARTIE); } catch (e) {}
                if (!texte || texte === dernierEnvoi) return;
                let donnees;
                try { donnees = JSON.parse(texte); } catch (e) { return; }
                envoiEnCours = true;
                try {
                    const { error } = await client.from('parties')
                        .upsert({ user_id: userId, donnees, version_jeu: versionJeu() });
                    if (error) throw error;
                    dernierEnvoi = texte;
                    journal('partie envoyée (' + Math.round(texte.length / 1024) + ' Ko)');
                } catch (e) {
                    journal('envoi reporté : ' + (e && e.message || e));
                } finally {
                    envoiEnCours = false;
                }
            }

            async function demarrer() {
                const cfg = CONFIG.supabase;
                if (!cfg || !cfg.url || !cfg.cle) return;
                try {
                    await chargerClient();
                    client = window.supabase.createClient(cfg.url, cfg.cle, {
                        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'explore_compte' }
                    });
                    await connecter();
                } catch (e) {
                    // Hors ligne au lancement : on retentera au prochain tour.
                    journal('connexion reportée : ' + (e && e.message || e));
                }
                setInterval(async () => {
                    try { if (client && !userId) await connecter(); } catch (e) {}
                    envoyer();
                }, INTERVALLE_MS);
                document.addEventListener('visibilitychange', () => { if (document.hidden) envoyer(); });
                window.addEventListener('pagehide', envoyer);
                setTimeout(envoyer, 5000);
            }

            return { demarrer, envoyer, get userId() { return userId; } };
        })();
        if (document.readyState === 'complete') EnLigne.demarrer();
        else window.addEventListener('load', () => EnLigne.demarrer());
