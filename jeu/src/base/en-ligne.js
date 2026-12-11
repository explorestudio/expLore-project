
        // ══════════════════════════════════════════════════════════════
        // SAUVEGARDE EN LIGNE (Supabase) — lots S2 et S3, 05-06/12/2026
        // ══════════════════════════════════════════════════════════════
        // Si CONFIG.supabase est renseigné :
        //   1. connexion anonyme silencieuse (le compte est retenu sur
        //      l'appareil, comme le reste de la partie) ;
        //   2. copie de la sauvegarde (lyon_cards_progress) dans la table
        //      « parties », au plus toutes les 30 s si elle a changé, et
        //      quand l'appli passe en arrière-plan ;
        //   3. (S3) Paramètres › Ma partie : « Protéger ma partie » lie le
        //      compte à un e-mail (code à 6 chiffres) ; « Retrouver une
        //      partie » se connecte au compte d'un e-mail et, après
        //      confirmation, remplace la partie du téléphone par la sienne.
        // Le téléphone reste la référence : on ne relit le serveur que sur
        // « Retrouver ». Sans réseau, le jeu ne voit aucune différence.
        // Le client Supabase (main/supabase.js) est chargé à la demande.
        const EnLigne = (function () {
            const CLE_PARTIE = 'lyon_cards_progress';
            const INTERVALLE_MS = 30000;
            let client = null, userId = null, emailProtege = null;
            let dernierEnvoi = null, envoiEnCours = false, enPause = false;
            // Fenêtre Protéger / Retrouver
            let mode = null, email = '', occupe = false, sessionAvant = null, partieTrouvee = null;

            function journal(msg, extra) { console.log('[enLigne] ' + msg, extra !== undefined ? extra : ''); }
            const $ = (id) => document.getElementById(id);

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

            function retenirUtilisateur(user) {
                userId = user ? user.id : null;
                emailProtege = (user && !user.is_anonymous && user.email) ? user.email : null;
            }

            async function connecter() {
                const { data } = await client.auth.getSession();
                if (data && data.session) { retenirUtilisateur(data.session.user); return; }
                const r = await client.auth.signInAnonymously();
                if (r.error) throw r.error;
                retenirUtilisateur(r.data.user);
                journal('compte anonyme créé', userId);
            }

            async function envoyer() {
                // La sauvegarde de la partie part pour TOUS les joueurs, avec ou sans
                // code, invité compris (décision de David, 11/12) : c'est un service
                // rendu au joueur, pas une mesure. Seul le journal des événements
                // reste réservé aux codes qui collectent (collecteEnLigneAutorisee).
                if (!client || !userId || envoiEnCours || enPause) return;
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

            // Journal des événements (étape 2a, 06/12) : la file tenue par
            // journalEvenement (i18n-et-reglages.js) part par lots de 500 dans
            // la table « evenements ». En échec (réseau, table absente), le lot
            // reste en file pour le tour suivant.
            let evtEnCours = false;
            async function envoyerEvenements() {
                if (!client || !userId || evtEnCours || enPause || !collecteEnLigneAutorisee()) return;
                const lot = evenementsEnAttente(500);
                if (!lot.length) return;
                evtEnCours = true;
                try {
                    const version = versionJeu();
                    const { error } = await client.from('evenements').insert(lot.map(ev => ({
                        user_id: userId, t: ev.t, type: ev.type, donnees: ev.donnees,
                        session: ev.session, plateforme: ev.plateforme, code: ev.code, version_jeu: version
                    })));
                    if (error) throw error;
                    evenementsPartis(lot);
                    journal(lot.length + ' événement(s) envoyé(s)');
                } catch (e) {
                    journal('événements reportés : ' + (e && e.message || e));
                } finally {
                    evtEnCours = false;
                }
            }

            // ── Contenu publié en ligne (étape 3a, 07/12/2026) ──
            // Une fois par lancement : si une version plus récente que celle de
            // l'appli (et que celle déjà téléchargée) est publiée dans la table
            // « contenu », pour le format de ce code, on la télécharge. index.html
            // l'applique au lancement SUIVANT : rien ne change en pleine partie.
            // Lecture publique (clé publiable), sans compte : marche aussi pour l'invité.
            let contenuVerifie = false, contenuEnCours = false;
            async function verifierContenu() {
                const info = window.CONTENU_INFO, cfg = CONFIG.supabase;
                if (contenuVerifie || contenuEnCours || !info || !info.format || !cfg || !cfg.url || !cfg.cle) return;
                contenuEnCours = true;
                try {
                    const h = { apikey: cfg.cle, Authorization: 'Bearer ' + cfg.cle };
                    const url = cfg.url + '/rest/v1/contenu?format=eq.' + info.format;
                    let r = await fetch(url + '&select=version&order=version.desc&limit=1', { headers: h, cache: 'no-store' });
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    const dernier = (await r.json())[0];
                    contenuVerifie = true;
                    if (!dernier) return;
                    const v = Number(dernier.version);
                    let enCache = 0;
                    try { enCache = Number(localStorage.getItem('contenuEnLigneVersion')) || 0; } catch (e) {}
                    const refuse = Number(localStorage.getItem('contenuRefuse')) || 0;
                    if (v <= info.embarque || v <= enCache || v === refuse) return;
                    r = await fetch(url + '&version=eq.' + v + '&select=version,format,donnees', { headers: h, cache: 'no-store' });
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    const c = (await r.json())[0];
                    if (!c || !c.donnees || typeof c.donnees !== 'object') return;
                    localStorage.setItem('contenuEnLigne', JSON.stringify(c));
                    localStorage.setItem('contenuEnLigneVersion', String(v));
                    journal('contenu v' + v + ' téléchargé, appliqué au prochain lancement');
                } catch (e) {
                    contenuVerifie = false;   // hors ligne : on retentera au prochain tour
                    journal('contenu : vérification reportée (' + (e && e.message || e) + ')');
                } finally {
                    contenuEnCours = false;
                }
            }

            // ── Essai « Contenu : brouillon » (11/12/2026, src/base/essais.js) ──
            // Télécharge le brouillon de l'éditeur (table « brouillon », lisible par
            // les seuls admins) ; index.html l'applique au lancement suivant, à la
            // place de la version publiée. Ne retélécharge que si la révision a
            // changé (sauf « force », bouton du menu test).
            // Connexion ADMINISTRATEUR séparée (11/12/2026) : un second client
            // Supabase, avec sa propre session (clé « explore_admin »), ouvert
            // depuis le menu test. Il ne sert qu'à lire le brouillon : le compte
            // du joueur et sa partie ne changent pas, et l'adresse admin n'a pas
            // besoin d'avoir une partie (« Retrouver » l'exigerait).
            let adminClient = null, adminEmail = null;
            async function adminPreparer() {
                if (adminClient) return adminClient;
                const cfg = CONFIG.supabase;
                if (!cfg || !cfg.url || !cfg.cle) throw new Error('Supabase non configuré');
                await chargerClient();
                adminClient = window.supabase.createClient(cfg.url, cfg.cle, {
                    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'explore_admin' }
                });
                const { data } = await adminClient.auth.getSession();
                adminEmail = (data && data.session && data.session.user && data.session.user.email) || null;
                return adminClient;
            }
            async function adminEnvoyerCode(adr) {
                try {
                    const c = await adminPreparer();
                    const r = await c.auth.signInWithOtp({ email: adr, options: { shouldCreateUser: false } });
                    if (r.error) return { ok: false, raison: messageErreur(r.error, r.error.message) };
                    return { ok: true };
                } catch (e) { return { ok: false, raison: messageErreur(e, e && e.message) }; }
            }
            async function adminValiderCode(adr, code) {
                try {
                    const c = await adminPreparer();
                    const r = await c.auth.verifyOtp({ email: adr, token: String(code).replace(/\D/g, ''), type: 'email' });
                    if (r.error) return { ok: false, raison: messageErreur(r.error, 'code incorrect ou expiré') };
                    adminEmail = r.data.user.email;
                    journal('connexion admin', adminEmail);
                    return { ok: true };
                } catch (e) { return { ok: false, raison: messageErreur(e, e && e.message) }; }
            }
            async function adminDeconnecter() {
                try { if (adminClient) await adminClient.auth.signOut({ scope: 'local' }); } catch (e) {}
                adminEmail = null;
            }

            let brouillonEnCours = false;
            async function chargerBrouillon(force) {
                if (brouillonEnCours) return { ok: false, raison: 'chargement déjà en cours' };
                try { await adminPreparer(); } catch (e) { return { ok: false, raison: 'pas de connexion à Supabase (réseau ?)' }; }
                if (!adminEmail) return { ok: false, raison: 'connecte-toi d\'abord comme administrateur (ci-dessus)' };
                const client = adminClient;
                brouillonEnCours = true;
                try {
                    let enCache = null;
                    try { enCache = JSON.parse(localStorage.getItem('contenuBrouillon') || 'null'); } catch (e) {}
                    const r = await client.from('brouillon').select('revision').eq('id', 1).maybeSingle();
                    if (r.error) throw r.error;
                    if (!r.data) return { ok: false, raison: 'brouillon illisible (cette adresse n\'est pas administratrice) ou inexistant' };
                    if (!force && enCache && enCache.revision === r.data.revision) return { ok: true, revision: r.data.revision };
                    const c = await client.from('brouillon').select('donnees,revision,modifie_le').eq('id', 1).single();
                    if (c.error) throw c.error;
                    localStorage.setItem('contenuBrouillon', JSON.stringify(c.data));
                    // Un nouveau téléchargement efface l'éventuel refus d'une révision précédente.
                    localStorage.removeItem('brouillonRefuse');
                    journal('brouillon r' + c.data.revision + ' téléchargé, appliqué au prochain lancement');
                    return { ok: true, revision: c.data.revision };
                } catch (e) {
                    journal('brouillon non chargé', e);
                    return { ok: false, raison: (e && e.message) || String(e) };
                } finally {
                    brouillonEnCours = false;
                }
            }

            async function demarrer() {
                const cfg = CONFIG.supabase;
                if (!cfg || !cfg.url || !cfg.cle) return;
                const info = window.CONTENU_INFO;
                if (info && info.refuse) journalEvenement('contenu_refuse', { version: info.refuse });
                setTimeout(verifierContenu, 8000);
                try {
                    await chargerClient();
                    client = window.supabase.createClient(cfg.url, cfg.cle, {
                        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'explore_compte' }
                    });
                    await connecter();
                    if (essaiActif('contenuBrouillon')) chargerBrouillon();
                } catch (e) {
                    // Hors ligne au lancement : on retentera au prochain tour.
                    journal('connexion reportée : ' + (e && e.message || e));
                }
                setInterval(async () => {
                    try { if (client && !userId && !enPause) await connecter(); } catch (e) {}
                    envoyer();
                    envoyerEvenements();
                    verifierContenu();
                    if (essaiActif('contenuBrouillon')) chargerBrouillon();
                }, INTERVALLE_MS);
                document.addEventListener('visibilitychange', () => { if (document.hidden) { envoyer(); envoyerEvenements(); } });
                window.addEventListener('pagehide', () => { envoyer(); envoyerEvenements(); });
                setTimeout(() => { envoyer(); envoyerEvenements(); }, 5000);
            }

            // ── Paramètres › Ma partie ──
            function masquer(adr) {
                const [nom, dom] = String(adr || '').split('@');
                return nom ? nom[0] + '•••••@' + (dom || '') : '';
            }

            function syncReglages() {
                const actif = !!(CONFIG.supabase && CONFIG.supabase.url);
                const ligne = $('settingsPartieRow'), note = $('settingsPartieNote');
                if (ligne) ligne.style.display = actif ? '' : 'none';
                if (!actif) { if (note) note.style.display = 'none'; return; }
                const etat = $('settingsPartieEtat'), prot = $('settingsPartieProteger');
                if (etat) {
                    etat.style.display = emailProtege ? '' : 'none';
                    etat.textContent = emailProtege ? TF('✓ Protégée · %1', masquer(emailProtege)) : '';
                }
                if (prot) prot.style.display = emailProtege ? 'none' : '';
                if (note) note.style.display = emailProtege ? 'none' : '';
            }

            function message(texte, ok) {
                const m = $('partieMsg');
                if (!m) return;
                m.textContent = texte ? T(texte) : '';
                m.classList.toggle('ok', !!ok);
            }

            function etape(nom) {
                ['Email', 'Code', 'Confirmer', 'Fin'].forEach(e => {
                    const el = $('partieEtape' + e);
                    if (el) el.style.display = (e === nom) ? '' : 'none';
                });
                $('partieAnnuler').style.display = (nom === 'Fin') ? 'none' : '';
            }

            function ouvrir(m) {
                mode = m; email = ''; partieTrouvee = null; sessionAvant = null; occupe = false;
                $('partieTitre').textContent = T(m === 'proteger' ? 'Protéger ma partie' : 'Retrouver une partie');
                $('partieEmail').value = '';
                $('partieCode').value = '';
                message('');
                etape('Email');
                $('partieOverlay').classList.add('show');
                setTimeout(() => { try { $('partieEmail').focus(); } catch (e) {} }, 150);
            }

            // Erreur Supabase → message pour le joueur.
            function messageErreur(err, sinon) {
                const code = (err && err.code) || '';
                const txt = ((err && err.message) || '').toLowerCase();
                // Le client Supabase range aussi les erreurs 5xx du serveur en
                // « AuthRetryableFetchError » : seul le statut 0 (aucune réponse)
                // veut dire « pas de réseau ».
                const sansReponse = err && err.name === 'AuthRetryableFetchError' && !err.status;
                if (sansReponse || !navigator.onLine || txt.includes('failed to fetch'))
                    return 'Pas de connexion. Réessaie quand tu auras du réseau.';
                if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || txt.includes('rate limit') || txt.includes('security purposes'))
                    return 'Trop de codes demandés. Réessaie dans quelques minutes.';
                return sinon || 'Une erreur est survenue. Réessaie dans un instant.';
            }

            async function envoyerCode(renvoi) {
                if (occupe) return;
                if (!client) { message('Pas de connexion. Réessaie quand tu auras du réseau.'); return; }
                if (!renvoi) email = ($('partieEmail').value || '').trim().toLowerCase();
                if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { message('Adresse e-mail invalide.'); return; }
                occupe = true; message('');
                try {
                    if (!userId) await connecter();
                    let r;
                    if (mode === 'proteger') {
                        r = await client.auth.updateUser({ email });
                        if (r.error && (r.error.code === 'email_exists' || /already/i.test(r.error.message || ''))) {
                            message('Cet e-mail protège déjà une autre partie. Pour la récupérer sur ce téléphone, choisis « Retrouver une partie ».');
                            return;
                        }
                    } else {
                        r = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
                        if (r.error && (r.error.code === 'otp_disabled' || /signups not allowed|not found/i.test(r.error.message || ''))) {
                            message('Aucune partie n\'est liée à cet e-mail.');
                            return;
                        }
                    }
                    if (r.error) { journal('code non envoyé', r.error); message(messageErreur(r.error)); return; }
                    $('partieCodeEnvoye').textContent = TF('Code reçu à %1', masquer(email));
                    $('partieCode').value = '';
                    etape('Code');
                    if (renvoi) message('Nouveau code envoyé.', true);
                    setTimeout(() => { try { $('partieCode').focus(); } catch (e) {} }, 150);
                } catch (e) {
                    journal('code non envoyé', e); message(messageErreur(e));
                } finally {
                    occupe = false;
                }
            }

            function dateCourte(iso) {
                const d = new Date(iso);
                const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
                return CURRENT_LANG === 'en'
                    ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' at ' + hh + ':' + mm
                    : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' à ' + hh + ' h ' + mm;
            }

            async function validerCode() {
                if (occupe) return;
                const token = ($('partieCode').value || '').replace(/\D/g, '');
                if (token.length < 6) { message('Code incorrect ou expiré. Tu peux en demander un nouveau.'); return; }
                occupe = true; message('');
                try {
                    if (mode === 'proteger') {
                        const { data, error } = await client.auth.verifyOtp({ email, token, type: 'email_change' });
                        if (error) { journal('code refusé', error); message(messageErreur(error, 'Code incorrect ou expiré. Tu peux en demander un nouveau.')); return; }
                        retenirUtilisateur(data.user || (data.session && data.session.user));
                        if (!emailProtege) emailProtege = email;
                        journal('partie protégée');
                        etape('Fin');
                        syncReglages();
                        return;
                    }
                    // Retrouver : on garde la session d'avant pour pouvoir annuler.
                    sessionAvant = (await client.auth.getSession()).data.session;
                    enPause = true;   // plus aucun envoi tant que le joueur n'a pas choisi
                    const { data, error } = await client.auth.verifyOtp({ email, token, type: 'email' });
                    if (error) {
                        enPause = false; sessionAvant = null;
                        journal('code refusé', error);
                        message(messageErreur(error, 'Code incorrect ou expiré. Tu peux en demander un nouveau.'));
                        return;
                    }
                    const idTrouve = data.user.id;
                    const r = await client.from('parties').select('donnees, maj_le').eq('user_id', idTrouve).maybeSingle();
                    if (r.error || !r.data) {
                        await revenirSessionAvant();
                        message(r.error ? messageErreur(r.error) : 'Aucune partie n\'est liée à cet e-mail.');
                        etape('Email');
                        return;
                    }
                    partieTrouvee = { user: data.user, donnees: r.data.donnees };
                    const n = (r.data.donnees.collectedCards || []).length;
                    const p = r.data.donnees.memorialDust || 0;
                    $('partieTitre').textContent = T('Partie trouvée');
                    $('partieResume').textContent = TF(n === 1 ? '%1 carte · %2 poussière · sauvegardée le %3'
                                                               : '%1 cartes · %2 poussière · sauvegardée le %3', n, p, dateCourte(r.data.maj_le));
                    etape('Confirmer');
                } catch (e) {
                    journal('code non vérifié', e); message(messageErreur(e));
                } finally {
                    occupe = false;
                }
            }

            async function revenirSessionAvant() {
                if (sessionAvant) {
                    try {
                        await client.auth.setSession({ access_token: sessionAvant.access_token, refresh_token: sessionAvant.refresh_token });
                        retenirUtilisateur(sessionAvant.user);
                    } catch (e) { journal('retour à la session précédente impossible', e); }
                }
                sessionAvant = null; partieTrouvee = null; enPause = false;
            }

            // La partie retrouvée remplace celle du téléphone, puis le jeu redémarre.
            function remplacer() {
                if (!partieTrouvee) return;
                // Bloque saveProgress (toutes les 3 s), qui réécrirait la partie en mémoire.
                try { _resetting = true; } catch (e) {}
                const texte = JSON.stringify(partieTrouvee.donnees);
                try { localStorage.setItem(CLE_PARTIE, texte); } catch (e) {}
                retenirUtilisateur(partieTrouvee.user);
                dernierEnvoi = texte;
                journal('partie retrouvée, redémarrage');
                location.reload();
            }

            async function annuler() {
                if (mode === 'retrouver' && sessionAvant) await revenirSessionAvant();
                fermer();
            }

            function fermer() {
                $('partieOverlay').classList.remove('show');
                message('');
                syncReglages();
            }

            return { demarrer, envoyer, syncReglages, ouvrir, envoyerCode, validerCode, remplacer, annuler, fermer,
                     chargerBrouillon, adminPreparer, adminEnvoyerCode, adminValiderCode, adminDeconnecter,
                     get userId() { return userId; }, get adminEmail() { return adminEmail; } };
        })();
        window.EnLigne = EnLigne;
        if (document.readyState === 'complete') EnLigne.demarrer();
        else window.addEventListener('load', () => EnLigne.demarrer());
