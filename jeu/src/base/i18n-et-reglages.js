// ExpLore — code du jeu. Source : jeu/src/, assemblé par jeu/outils/construire.js (ordre : src/ordre.txt).
// Le contenu (window.CONTENU) est chargé avant ce fichier par index.html.

        // ══════════════════════════════════════════════════════════════
        // I18N — FRANÇAIS / ANGLAIS
        // ══════════════════════════════════════════════════════════════
        // Principe : traduction par TABLE, appliquée au DOM.
        // Le français reste la source de vérité dans tout le code ; on ne
        // réécrit AUCUN des ~400 points d'affichage (textContent/innerHTML).
        // La table ci-dessous donne l'équivalent anglais de chaque chaîne,
        // appliqué au chargement puis à chaque injection dynamique via un
        // MutationObserver. Une chaîne absente de la table reste en français
        // (dégradation douce : jamais de crash, jamais de texte vide).
        //
        // ══════════════════════════════════════════════════════════════

        const LANG_KEY = 'lyon_cards_lang';   // clé localStorage dédiée (survit à saveProgress)
        let CURRENT_LANG = 'fr';

        // ── Réglages de la version (étape 4a, 04/12) ──
        // Ce qui change d'une version à l'autre (test, démo…) est regroupé ici.
        // main.html le lit dans main/config/<version>.jsonc (outils/construire-main.js).
        // Les anciens noms (TEST_CODES, JOURNAL_ENDPOINT…) restent, pris dans CONFIG.
        const CONFIG = CONTENU.CONFIG;
        const TEST_CODE_EQUIPE     = CONFIG.codeEquipe;
        const TEST_CODES           = [TEST_CODE_EQUIPE, ...CONFIG.codesTest].filter(Boolean);
        const GUEST_CODE           = CONFIG.codeInvite;
        const CODE_PUBLIC_COLLECTE = CONFIG.codePublicCollecte;
        const CODES_SERVEUR_ACTIF  = CONFIG.codesServeur;
        const JOURNAL_ENDPOINT     = CONFIG.journalUrl;
        const POSTTEST_FORM_URL    = CONFIG.formulairePostTest;

        // Table FR → EN. La clé est la chaîne française EXACTE (après trim).
        const I18N_EN = CONTENU.I18N_EN;

        // Attributs porteurs de texte visible.
        const I18N_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

        // Traduit une chaîne. Préserve les espaces autour (les nœuds DOM
        // valent souvent " Mon compte "). Retourne l'entrée si absente.
        function T(str) {
            if (CURRENT_LANG !== 'en' || typeof str !== 'string' || !str) return str;
            const key = str.trim();
            if (!key) return str;
            const hit = I18N_EN[key];
            if (hit === undefined) return str;
            return str.replace(key, hit);
        }

        // Traduit un message à trous. Un texte construit par concaténation ne
        // peut pas servir de clé : une fois les variables injectées, la chaîne
        // est unique et n'existe dans aucune table. On traduit donc le gabarit,
        // qui porte des marqueurs %1, %2…, puis on réinjecte les valeurs.
        // En français T() rend le gabarit inchangé : le rendu FR est identique.
        function TF(template, ...vals) {
            return T(template).replace(/%(\d+)/g, (_, i) => {
                const v = vals[i - 1];
                return (v === undefined || v === null) ? '' : String(v);
            });
        }

        // Traduit un nœud et toute sa descendance.
        function translateNode(node) {
            if (!node) return;
            if (node.nodeType === 3) {                       // nœud texte
                const out = T(node.nodeValue);
                if (out !== node.nodeValue) node.nodeValue = out;
                return;
            }
            if (node.nodeType !== 1) return;                 // ni élément ni texte
            const tag = node.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE') return; // ne jamais toucher au code
            if (node.id === 'langSelectOverlay') return;     // écran bilingue par nature
            for (const a of I18N_ATTRS) {
                if (node.hasAttribute && node.hasAttribute(a)) {
                    const cur = node.getAttribute(a);
                    const out = T(cur);
                    if (out !== cur) node.setAttribute(a, out);
                }
            }
            for (let c = node.firstChild; c; c = c.nextSibling) translateNode(c);
        }

        // Observe les injections dynamiques (innerHTML, createElement…) et
        // traduit à la volée. Pas de boucle possible : une fois traduite, la
        // chaîne n'est plus une clé de la table.
        let _i18nObserver = null;
        function startI18nObserver() {
            if (_i18nObserver || CURRENT_LANG !== 'en' || !window.MutationObserver) return;
            _i18nObserver = new MutationObserver(muts => {
                for (const m of muts) {
                    if (m.type === 'childList') {
                        for (const n of m.addedNodes) translateNode(n);
                    } else if (m.type === 'characterData') {
                        translateNode(m.target);
                    }
                }
            });
            _i18nObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
        }

        function applyLanguage(lang) {
            CURRENT_LANG = (lang === 'en') ? 'en' : 'fr';
            document.documentElement.lang = CURRENT_LANG;
            const lbl = document.getElementById('menuLangLabel');
            if (lbl) lbl.textContent = (CURRENT_LANG === 'en') ? 'Français' : 'English';
            if (CURRENT_LANG === 'en') {
                translateNode(document.body);
                startI18nObserver();
            }
            console.log('[expLore] Langue active :', CURRENT_LANG);
        }

        // Choix initial depuis l'overlay : mémorise puis reprend le démarrage.
        // Carte pas encore chargée : initApp() trouvera la langue au 'load'.
        let _langAttendInit = false;   // true si initApp() attend le choix
        function chooseLanguage(lang) {
            try { localStorage.setItem(LANG_KEY, lang); } catch(e) {}
            const ov = document.getElementById('langSelectOverlay');
            if (ov) ov.classList.remove('show');
            applyLanguage(lang);
            if (_langAttendInit) { _langAttendInit = false; _accesPuisDemarrer(); }
        }
        // Premier lancement : l'écran de langue s'affiche tout de suite, sans
        // attendre le 'load' de la carte (style, tuiles et sprites en 4G).
        try {
            if (!localStorage.getItem(LANG_KEY)) {
                const _ovLang = document.getElementById('langSelectOverlay');
                if (_ovLang) _ovLang.classList.add('show');
            }
        } catch(e) {}

        // Bascule en cours de partie (menu avatar). On recharge : le DOM a été
        // traduit en place, revenir au français exigerait de tout reconstruire.
        // La progression est en localStorage, rien n'est perdu.
        function toggleLanguage() {
            const next = (CURRENT_LANG === 'en') ? 'fr' : 'en';
            try { localStorage.setItem(LANG_KEY, next); } catch(e) {}
            location.reload();
        }

        // ==================== CODE D'ACCÈS (test Bellecour) ====================
        // Après le choix de langue, avant la partie. La première saisie valide
        // fixe t0 (jamais réécrit) ; la seconde saisie du même code, depuis le
        // menu test, clôt la session. Deux échéances partent de t0 :
        // +1 h la scène finale (sauf code équipe), +2 h l'arrêt du journal.
        // Vérifiées au lancement, toutes les 30 s et au retour au premier plan :
        // elles tiennent même si l'app a été fermée entre-temps.
        //
        // Expiration (brief sessions et codes, lot A) : 3 h après t0, la session
        // expire (dernier envoi du journal, accès fermé, retour à l'écran de saisie)
        // et le code rejoint la liste des codes consommés de l'appareil.
        // LIMITE ASSUMÉE : tout cela vit dans le navigateur. Vider le stockage du
        // site suffit à repartir. Le lot A protège contre la réutilisation
        // ordinaire, pas contre quelqu'un qui cherche à contourner ; le contrôle
        // réel passe par le Sheet (lot B, CODES_SERVEUR_ACTIF).
        // Code équipe : ni expiration ni consommation. Code invité (GUEST_CODE) :
        // ni expiration, ni consommation, ni t0, ni journal, ni scène finale.
        // Il a sa propre horloge (tInvite) : une heure après, la seule quête
        // Google Form entre au journal, sans scène ni quête de l'after (20/11).
        const ACCES_KEY             = 'explore_acces';
        const ACCES_CONSOMMES_KEY   = 'explore_codes_consommes';
        const ACCES_FINALE_MS       = 60 * 60 * 1000;
        const ACCES_FIN_JOURNAL_MS  = 2 * 60 * 60 * 1000;
        const ACCES_EXPIRATION_MS   = 3 * 60 * 60 * 1000;
        const ACCES_MSG_EXPIREE     = "Ta session de test est terminée. Merci d'avoir exploré avec nous !";
        let _acces = null;          // { code, t0, team, invite, sessionClosed, tEnd, finaleDeclenchee, expire }
        let _accesMode = 'entree';  // 'entree' (premier lancement) ou 'cloture' (menu test)
        let _accesSuite = null;
        let _accesVeille = null;

        function _accesNormaliser(s) { return String(s || '').toUpperCase().replace(/\s+/g, ''); }
        function codeAccesEstValide(code) {
            const c = _accesNormaliser(code);
            if (!c) return false;   // jamais de code vide (la démo n'a ni invité ni code public)
            return c === GUEST_CODE || c === CODE_PUBLIC_COLLECTE || TEST_CODES.includes(c);
        }
        function accesEstInvite() { const a = _acces || _accesLire(); return !!(a && a.invite); }
        // Codes des sessions expirées sur cet appareil (lot A).
        function _accesConsommes() {
            try { const l = JSON.parse(localStorage.getItem(ACCES_CONSOMMES_KEY) || '[]'); return Array.isArray(l) ? l : []; }
            catch (e) { return []; }
        }
        function _accesConsommer(code) {
            const l = _accesConsommes();
            if (!code || l.includes(code)) return;
            l.push(code);
            try { localStorage.setItem(ACCES_CONSOMMES_KEY, JSON.stringify(l)); } catch (e) {}
        }
        function _accesLire() {
            try { const raw = localStorage.getItem(ACCES_KEY); _acces = raw ? JSON.parse(raw) : null; }
            catch (e) { _acces = null; }
            return _acces;
        }
        function _accesEcrire() {
            try { localStorage.setItem(ACCES_KEY, JSON.stringify(_acces)); } catch (e) {}
        }
        // Événement de journal (lot 2) ; sans journal, rien.
        function _accesJournal(type, data) {
            if (typeof journalEvenement === 'function') journalEvenement(type, data);
        }

        // Appelé à la place de _initAppAfterLang : code déjà saisi → partie, sinon écran.
        function _accesPuisDemarrer() {
            _accesLire();
            // Sans chrono (démo) : pas de veille (ni scène finale, ni arrêt du journal).
            const demarrer = () => { _accesAppliquerInvite(); _initAppAfterLang(); if (CONFIG.chrono) _accesDemarrerVeille(); };
            // Appareil resté sur l'ancien TEST123 sans collecte : on redemande le code.
            if (_acces && _acces.invite && _acces.code !== GUEST_CODE) { _acces = null; try { localStorage.removeItem(ACCES_KEY); } catch (e) {} }
            const actif = !!(_acces && _acces.code && !_acces.expire);
            // Session expirée pendant que l'app était fermée : écran de saisie d'emblée.
            if (actif && _accesDureeDepassee()) { _accesExpirer(demarrer); return; }
            if (actif) { demarrer(); return; }
            _accesOuvrir(_acces && _acces.expire ? 'expiree' : 'entree', demarrer);
        }

        // 'expiree' se comporte comme 'entree', avec le message de fin de session.
        function _accesOuvrir(mode, suite) {
            _accesMode  = mode;
            _accesSuite = suite || null;
            document.getElementById('codeAccesSub').textContent = mode === 'cloture'
                ? T('Pour terminer ta session, saisis à nouveau ton code.')
                : mode === 'expiree' ? T(ACCES_MSG_EXPIREE)
                : T(CONFIG.accesSousTitre);
            document.getElementById('codeAccesAnnuler').style.display = mode === 'cloture' ? '' : 'none';
            const input = document.getElementById('codeAccesInput');
            input.value = '';
            input.classList.remove('erreur');
            document.getElementById('codeAccesMsg').textContent = '';
            document.getElementById('codeAccesOverlay').classList.add('show');
            setTimeout(() => { try { input.focus(); } catch (e) {} }, 150);
        }

        function codeAccesFermer() {
            document.getElementById('codeAccesOverlay').classList.remove('show');
        }

        function _accesRefus(message) {
            const input = document.getElementById('codeAccesInput');
            input.classList.add('erreur');
            document.getElementById('codeAccesMsg').textContent = T(message);
        }

        let _accesVerifEnCours = false;
        function codeAccesValider() {
            if (_accesVerifEnCours) return;
            const code = _accesNormaliser(document.getElementById('codeAccesInput').value);
            if (!codeAccesEstValide(code)) {
                if (_accesMode !== 'cloture') _accesJournal('code_refuse', { raison: 'inconnu' });
                _accesRefus('Code inconnu.');
                return;
            }
            _accesLire();

            if (_accesMode !== 'cloture') {
                if (code === GUEST_CODE) { _accesEntrerInvite(); return; }
                const team = (code === TEST_CODE_EQUIPE);
                // Codes réutilisables : jamais consommés, jamais soumis au Sheet.
                const libre = team || code === CODE_PUBLIC_COLLECTE;
                if (!libre && _accesConsommes().includes(code)) {
                    _accesJournal('code_refuse', { raison: 'expire_appareil' });
                    _accesRefus(ACCES_MSG_EXPIREE);
                    return;
                }
                // Lot B : le Sheet tranche, à la saisie seulement. Le code équipe passe toujours.
                const sid = _jrnIdAleatoire();
                if (CODES_SERVEUR_ACTIF && JOURNAL_ENDPOINT && !libre) {
                    _accesVerifierServeur(code, sid, ok => { if (ok) _accesEntrer(code, sid); });
                    return;
                }
                _accesEntrer(code, sid);
                return;
            }

            // Clôture : seul le code de la première saisie est accepté.
            if (!_acces || code !== _acces.code) { _accesRefus("Ce n'est pas le code saisi au départ."); return; }
            if (_acces.sessionClosed) { _accesRefus('Ta session est déjà close.'); return; }
            _accesCloturer();
            codeAccesFermer();
        }

        // Nouvelle session : premier lancement, ou saisie après une session expirée.
        function _accesEntrer(code, sid) {
            // Reste du journal de la session précédente : envoyé sous son propre code
            // avant de basculer, puis le journal repart pour la nouvelle session.
            if (_acces && _acces.code) _jrnRepartir();
            _jrnNouvelleSession(sid);
            _acces = { code, t0: Date.now(), team: (code === TEST_CODE_EQUIPE) };
            if (code === CODE_PUBLIC_COLLECTE) _acces.formSeul = true;
            _accesEcrire();
            _accesJournal('code_entered', { team: _acces.team });
            _accesTerminerSaisie();
        }

        // Lot D : aucune collecte. La file existante est vidée sans envoi (elle ne
        // contient que ce qui précède la saisie), et rien ne s'y ajoutera.
        function _accesEntrerInvite() {
            if (_acces && _acces.code && !_acces.invite) _jrnRepartir();
            _acces = { code: GUEST_CODE, invite: true, tInvite: Date.now() };
            _accesEcrire();
            _jrnQueue = [];
            _jrnPersister();
            try { localStorage.removeItem(JOURNAL_SENT_KEY); } catch (e) {}
            // Supabase non plus (David, 06/12) : la file d'avant la saisie est jetée.
            _evtFile = [];
            _evtPersister();
            _accesAppliquerInvite();
            _accesTerminerSaisie();
        }

        function _accesTerminerSaisie() {
            codeAccesFermer();
            const suite = _accesSuite; _accesSuite = null;
            if (suite) suite();
        }

        // Invité : le bouton d'envoi du journal GPS et les notes sur la collecte
        // disparaissent des Paramètres (classe collecte-test).
        function _accesAppliquerInvite() {
            const invite = accesEstInvite();
            document.querySelectorAll('.collecte-test').forEach(el => { el.style.display = invite ? 'none' : ''; });
        }

        // Clôture (seconde saisie du code au menu test, ou « Terminer ma session »).
        function _accesCloturer() {
            _acces.sessionClosed = true;
            _acces.tEnd = Date.now();
            _accesEcrire();
            _accesJournal('code_closed', { duree_min: Math.round((_acces.tEnd - _acces.t0) / 60000) });
            if (typeof journalArreter === 'function') journalArreter('session_close');
            showToast(T('Session terminée. Merci !'));
        }

        // Lot C : depuis les Paramètres (avant le 15/11 : quête du journal).
        function accesTerminerSession() {
            _accesLire();
            if (!_acces || !_acces.code || _acces.invite || _acces.sessionClosed) return;
            if (!confirm(T("Terminer ta session de test ?\nTes données de jeu ne nous seront plus envoyées, et la session ne pourra pas reprendre."))) return;
            _accesCloturer();
            if (typeof syncSettingsPanel === 'function') syncSettingsPanel();
        }

        // ── Lot A : expiration ──
        function _accesDureeDepassee() {
            return !!(CONFIG.chrono && _acces && _acces.t0 && !_acces.team && !_acces.invite && !_acces.formSeul && !_acces.expire
                && Date.now() - _acces.t0 >= ACCES_EXPIRATION_MS);
        }
        // Dernier envoi, code consommé, accès fermé. L'enregistrement garde code et
        // t0 (marqué expire) : ce qui reste en file part encore sous ce code.
        function _accesExpirer(suite) {
            journalEvenement('session_expiree', { duree_min: Math.round((Date.now() - _acces.t0) / 60000) }, true);
            if (typeof journalArreter === 'function') journalArreter('3h');
            journalEnvoyer();
            _accesConsommer(_acces.code);
            _acces.expire = true;
            _accesEcrire();
            _accesOuvrir('expiree', suite);
        }

        // ── Lot B : vérification au Sheet, en JSONP ──
        // Un fetch vers Apps Script bute sur le cross-origin : une balise <script>
        // charge `nom({...})`. Délai 10 s (réveil d'Apps Script). Sans réponse : refus (volontairement strict,
        // l'équipe est sur place pour débloquer). Une réponse arrivée après le délai
        // est ignorée, mais le Sheet a pu marquer le code « utilise » : à rouvrir.
        const ACCES_REFUS_SERVEUR = {
            utilise:   "Ce code a déjà servi. Demande à l'équipe de le réactiver.",
            desactive: "Ce code est désactivé. Adresse-toi à l'équipe.",
            inconnu:   'Code inconnu.',
        };
        function _accesVerifierServeur(code, sid, suite) {
            _accesVerifEnCours = true;
            const msg = document.getElementById('codeAccesMsg');
            document.getElementById('codeAccesInput').classList.remove('erreur');
            msg.textContent = T('Vérification du code…');
            const nom = '_accesCb' + Date.now();
            const s = document.createElement('script');
            let fini = false;
            const finir = rep => {
                if (fini) return;
                fini = true;
                clearTimeout(minuteur);
                window[nom] = function () {};   // réponse tardive : avalée sans erreur
                s.remove();
                _accesVerifEnCours = false;
                if (rep && rep.ok) { msg.textContent = ''; suite(true); return; }
                const raison = rep ? String(rep.raison || 'inconnu') : 'reseau';
                _accesJournal('code_refuse', { raison });
                _accesRefus(ACCES_REFUS_SERVEUR[raison] || 'Le serveur ne répond pas. Vérifie ta connexion, puis réessaie.');
                suite(false);
            };
            const minuteur = setTimeout(() => finir(null), 10000);
            window[nom] = rep => finir(rep || null);
            s.onerror = () => finir(null);
            s.src = JOURNAL_ENDPOINT + '?action=check&code=' + encodeURIComponent(code)
                + '&session=' + encodeURIComponent(sid) + '&callback=' + nom;
            document.head.appendChild(s);
        }

        function _accesDemarrerVeille() {
            _accesVerifierEcheances();
            if (_accesVeille) return;
            _accesVeille = setInterval(_accesVerifierEcheances, 30000);
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) _accesVerifierEcheances();
            });
        }

        function _accesVerifierEcheances() {
            if (_acces && _acces.invite) { _accesEcheanceInvite(); return; }
            if (!_acces || !_acces.t0 || _acces.invite || _acces.expire) return;
            if (_accesDureeDepassee()) { _accesExpirer(null); return; }
            const ecoule = Date.now() - _acces.t0;
            if (ecoule >= ACCES_FIN_JOURNAL_MS && typeof journalArreter === 'function') journalArreter('2h');
            // Scène finale (lot 3I) : elle répond false tant qu'elle ne peut pas
            // se jouer (dialogue ouvert, carte pas prête) ; on retente au tour suivant.
            if (!_acces.team && !_acces.invite && !_acces.sessionClosed && !_acces.finaleDeclenchee
                && ecoule >= ACCES_FINALE_MS && typeof declencherSceneFinaleTest === 'function') {
                // TEST123 : quête Google Form seule, ni scène ni after.
                if (_acces.formSeul ? _finaleQueteFormInvite() : declencherSceneFinaleTest()) {
                    _acces.finaleDeclenchee = true;
                    _accesEcrire();
                }
            }
        }

        // Invité (TEST124) : au bout d'une heure, quête Google Form seule.
        // Invité enregistré avant le 20/11 (sans tInvite) : l'heure part de maintenant.
        function _accesEcheanceInvite() {
            if (_acces.finaleDeclenchee) return;
            if (!_acces.tInvite) { _acces.tInvite = Date.now(); _accesEcrire(); return; }
            if (Date.now() - _acces.tInvite < ACCES_FINALE_MS) return;
            if (typeof _finaleQueteFormInvite !== 'function' || !_finaleQueteFormInvite()) return;
            _acces.finaleDeclenchee = true;
            _accesEcrire();
        }

        // ── Menu test ──
        function testSaisirCode() {
            closeTestPanel();
            _accesOuvrir('cloture');
        }
        // Simule le temps qui passe depuis la première saisie.
        function testReculerT0(minutes) {
            _accesLire();
            if (_acces && _acces.invite) {
                _acces.tInvite = (_acces.tInvite || Date.now()) - minutes * 60000;
                _accesEcrire();
                _accesVerifierEcheances();
                showToast('⏱️ invité : il y a ' + Math.round((Date.now() - _acces.tInvite) / 60000) + ' min');
                return;
            }
            if (!_acces || !_acces.t0) { showToast('Aucun code saisi'); return; }
            _acces.t0 -= minutes * 60000;
            _accesEcrire();
            _accesVerifierEcheances();
            const ecoule = Math.round((Date.now() - _acces.t0) / 60000);
            showToast('⏱️ t0 il y a ' + ecoule + ' min' + (_acces.team ? ' (code équipe)' : ''));
        }
        // Réactivation locale : oublie les codes expirés sur cet appareil.
        function testOublierCodesConsommes() {
            const n = _accesConsommes().length;
            try { localStorage.removeItem(ACCES_CONSOMMES_KEY); } catch (e) {}
            showToast('🔑 ' + n + ' code(s) réactivé(s) sur cet appareil');
        }

        // ==================== JOURNAL UTILISATEUR (test Bellecour) ====================
        // Événements { t (ISO), type, data } rattachés au CODE du joueur, jamais à
        // son pseudo, et sans aucune position GPS (le journal GPS, lui, reste local).
        // File en localStorage : un événement y reste jusqu'à envoi confirmé.
        // Envoi toutes les 5 min (fetch) + envoi de secours (sendBeacon) au passage
        // en arrière-plan : en poche, les minuteurs sont suspendus, c'est lui qui
        // garantit la remontée. Arrêt définitif à la clôture de session ou 2 h
        // après t0 : un dernier envoi, puis plus rien, même après réouverture.
        //
        // Requête « simple » (text/plain, no-cors) : la réponse d'Apps Script est
        // illisible côté app ; un fetch qui ne lève pas d'erreur vaut succès, et le
        // dernier lot parti reste dans journalSent par sécurité.
        const JOURNAL_QUEUE_KEY = 'journalQueue';
        const JOURNAL_SENT_KEY  = 'journalSent';
        const JOURNAL_STOP_KEY  = 'journalStopped';
        const JOURNAL_MAX       = 2000;            // événements en file (les plus anciens sautent)
        const JOURNAL_TXT_MAX   = 500;             // caractères par champ texte
        const JOURNAL_ENVOI_MS  = 5 * 60 * 1000;

        let _jrnQueue   = [];
        let _jrnStopped = false;
        let _jrnEnvoi   = false;    // un fetch est en vol
        try { _jrnQueue = JSON.parse(localStorage.getItem(JOURNAL_QUEUE_KEY) || '[]'); } catch (e) { _jrnQueue = []; }
        try { _jrnStopped = localStorage.getItem(JOURNAL_STOP_KEY) === '1'; } catch (e) {}
        if (!Array.isArray(_jrnQueue)) _jrnQueue = [];

        function _jrnPersister() {
            try { localStorage.setItem(JOURNAL_QUEUE_KEY, JSON.stringify(_jrnQueue)); } catch (e) {}
        }

        // ── Journal vers Supabase (étape 2a, 06/12/2026) ──
        // Les mêmes événements partent aussi vers la table « evenements »
        // (jeu/supabase/03-evenements.sql), pour TOUS les joueurs, code ou non,
        // invités compris (décision de David, 06/12). Jamais de position GPS :
        // aucun événement n'en porte. File à part, en localStorage, vidée par
        // EnLigne (src/base/en-ligne.js) une fois le compte connecté ; elle
        // attend le réseau aussi longtemps qu'il faut.
        const EVT_FILE_KEY = 'evenementsEnAttente';
        let _evtFile = [];
        try { _evtFile = JSON.parse(localStorage.getItem(EVT_FILE_KEY) || '[]'); } catch (e) { _evtFile = []; }
        if (!Array.isArray(_evtFile)) _evtFile = [];
        let _evtSession = null;     // un identifiant par lancement de l'appli
        function _evtPersister() {
            try { localStorage.setItem(EVT_FILE_KEY, JSON.stringify(_evtFile)); } catch (e) {}
        }
        function _evtAjouter(type, data) {
            if (!_evtSession) _evtSession = _jrnIdAleatoire();
            const a = _acces || _accesLire() || {};
            _evtFile.push({
                t: new Date().toISOString(), type: String(type).slice(0, 64),
                donnees: _jrnTronquer(data || {}), session: _evtSession,
                plateforme: _jrnPlateforme(), code: a.code || null
            });
            if (_evtFile.length > JOURNAL_MAX) _evtFile.splice(0, _evtFile.length - JOURNAL_MAX);
            _evtPersister();
        }
        // Journal des événements (mesures) : rien ne part avant la saisie d'un
        // code (on ne sait pas encore si le joueur est invité), ni jamais pour
        // l'invité. La sauvegarde de la partie, elle, part toujours (11/12).
        function collecteEnLigneAutorisee() {
            const a = _acces || _accesLire();
            return !!(a && a.code && !a.invite);
        }
        // Pour EnLigne : prendre un lot, puis le retirer une fois parti.
        function evenementsEnAttente(n) { return _evtFile.slice(0, n); }
        function evenementsPartis(lot) {
            const partis = new Set(lot);
            _evtFile = _evtFile.filter(ev => !partis.has(ev));
            _evtPersister();
        }
        // Tronque chaque chaîne à 500 caractères, à toute profondeur.
        function _jrnTronquer(v, prof) {
            if (typeof v === 'string') return v.length > JOURNAL_TXT_MAX ? v.slice(0, JOURNAL_TXT_MAX) : v;
            if (!v || typeof v !== 'object' || (prof || 0) > 4) return v;
            if (Array.isArray(v)) return v.slice(0, 50).map(x => _jrnTronquer(x, (prof || 0) + 1));
            const o = {};
            for (const k in v) o[k] = _jrnTronquer(v[k], (prof || 0) + 1);
            return o;
        }

        // Nom employé par les ajouts de la branche « expressions de Clara ».
        function journalLog(type, data) { journalEvenement(type, data); }

        // force : écrit même après l'arrêt (session_expiree, postérieure à l'arrêt des 2 h).
        // Invité : jamais rien en file, pas même avec force.
        function journalEvenement(type, data, force) {
            if (!CONFIG.journal) return;   // démo : ni file locale, ni envoi au Sheet
            // Supabase : tous les joueurs, sauf l'invité (TEST124), promis « sans
            // aucune collecte » (décision de David, 06/12).
            if (!accesEstInvite()) { try { _evtAjouter(type, data); } catch (e) {} }
            if ((_jrnStopped && !force) || accesEstInvite()) return;
            _jrnQueue.push({ t: new Date().toISOString(), type: String(type), data: _jrnTronquer(data || {}) });
            if (_jrnQueue.length > JOURNAL_MAX) _jrnQueue.splice(0, _jrnQueue.length - JOURNAL_MAX);
            _jrnPersister();
        }

        // ── Identifiant de session (brief « journal lisible », lot A) ──
        // 8 caractères aléatoires, en localStorage sous `sessionId`. Créé à chaque
        // saisie de code qui ouvre une session (cf. codeAccesValider), conservé tant
        // que l'app est seulement fermée puis rouverte. Effacé avec le reste par un reset.
        const JOURNAL_SESSION_KEY = 'sessionId';
        function journalSessionId() {
            try { return localStorage.getItem(JOURNAL_SESSION_KEY) || ''; } catch (e) { return ''; }
        }
        // L'identifiant est tiré avant la vérification du code (lot B, il part au
        // Sheet) et n'est enregistré qu'une fois le code accepté.
        function _jrnNouvelleSession(id) {
            id = id || _jrnIdAleatoire();
            try { localStorage.setItem(JOURNAL_SESSION_KEY, id); } catch (e) {}
            return id;
        }
        // Nouvelle session sur un appareil déjà servi : le reste de la file part
        // (balise) sous l'ancien code, puis file vidée et journal relancé.
        function _jrnRepartir() {
            if (_jrnQueue.length) _jrnBalise();
            _jrnQueue = [];
            _jrnPersister();
            _jrnStopped = false;
            try { localStorage.removeItem(JOURNAL_STOP_KEY); } catch (e) {}
        }
        function _jrnIdAleatoire() {
            const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
            let id = '';
            try {
                const r = new Uint32Array(8);
                crypto.getRandomValues(r);
                r.forEach(n => { id += abc[n % abc.length]; });
            } catch (e) {
                for (let i = 0; i < 8; i++) id += abc[Math.floor(Math.random() * abc.length)];
            }
            return id;
        }
        // Plateforme et navigateur, en clair et sans le user agent complet.
        function _jrnPlateforme() {
            const ua = navigator.userAgent || '';
            if (/Android/i.test(ua)) return 'Android';
            if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPhone';
            return 'Ordinateur';
        }
        function _jrnNavigateur() {
            const ua = navigator.userAgent || '';
            if (/Firefox|FxiOS/.test(ua)) return 'Firefox';
            if (/Edg\/|EdgiOS|EdgA|OPR\/|Opera|SamsungBrowser/.test(ua)) return 'Autre';
            if (/Chrome|CriOS/.test(ua)) return 'Chrome';
            if (/Safari/.test(ua)) return 'Safari';
            return 'Autre';
        }

        // Corps envoyé : le code est lu au moment de l'envoi, donc les événements
        // d'avant la saisie (app_open) partent avec lui.
        function _jrnCorps(events) {
            const a = _acces || _accesLire() || {};
            return JSON.stringify({
                session_id: journalSessionId(),
                code: a.code || '',
                team: !!a.team,
                t0: a.t0 ? new Date(a.t0).toISOString() : '',
                plateforme: _jrnPlateforme(),
                navigateur: _jrnNavigateur(),
                app_version: ((document.getElementById('hudVersion') || {}).textContent || '').trim(),
                user_agent: navigator.userAgent,
                events
            });
        }
        function _jrnPret() {
            const a = _acces || _accesLire();
            return !!(JOURNAL_ENDPOINT && a && a.code && !a.invite && _jrnQueue.length);
        }
        // Retire de la file le lot parti (des événements ont pu s'ajouter derrière).
        function _jrnLotParti(lot) {
            // Par identité et non « les N premiers » : deux envois peuvent se croiser
            // (arrière-plan pendant un envoi en vol) ; on ne retire que ce lot-ci.
            const partis = new Set(lot);
            _jrnQueue = _jrnQueue.filter(ev => !partis.has(ev));
            _jrnPersister();
            try { localStorage.setItem(JOURNAL_SENT_KEY, JSON.stringify(lot)); } catch (e) {}
        }

        function journalEnvoyer(finalEnvoi) {
            if (!_jrnPret() || (_jrnEnvoi && !finalEnvoi)) return Promise.resolve(false);
            // Playtest 15/11 : en no-cors, la réponse était illisible et le lot était
            // retiré de la file même quand le script le refusait (« error:busy » quand
            // plusieurs téléphones envoient ensemble) : données perdues. Désormais la
            // réponse est lue (le script autorise CORS) et seul « ok »/« empty » vide
            // la file. Lots de 250 au plus ; le reste suit aussitôt.
            const lot = _jrnQueue.slice(0, 250);
            const corps = _jrnCorps(lot);
            const opts = {
                method: 'POST',
                keepalive: corps.length < 60000,   // keepalive plafonne le corps à 64 Ko
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: corps
            };
            _jrnEnvoi = true;
            return fetch(JOURNAL_ENDPOINT, opts)
                .then(r => r.text())
                .then(rep => {
                    if (/^(ok|empty)/.test(rep)) { _jrnLotParti(lot); return 'ok'; }
                    console.warn('[journal] lot refusé par le script, nouvel essai bientôt :', String(rep).slice(0, 120));
                    return 'refus';
                }, () => {
                    // Réponse illisible (réseau, CORS bloqué) : repli sur l'envoi aveugle
                    // d'avant. Réseau coupé : il échoue aussi, la file reste intacte.
                    return fetch(JOURNAL_ENDPOINT, Object.assign({}, opts, { mode: 'no-cors' }))
                        .then(() => { _jrnLotParti(lot); return 'aveugle'; });
                })
                .then(res => {
                    _jrnEnvoi = false;
                    // Script occupé : nouvel essai dans 20 à 40 s (décalé d'un téléphone à l'autre).
                    if (res === 'refus') setTimeout(() => journalEnvoyer(), 20000 + Math.random() * 20000);
                    else if (_jrnQueue.length) setTimeout(() => journalEnvoyer(), 1500);
                    return res !== 'refus';
                })
                .catch(e => {
                    _jrnEnvoi = false;
                    console.warn('[journal] envoi en échec, nouvel essai au prochain tour', e);
                    return false;
                });
        }

        // Envoi de secours : la page passe en arrière-plan ou se ferme.
        function _jrnBalise() {
            // B7 : après l'arrêt, la balise vide encore ce qui reste en file.
            if (!_jrnPret() || !navigator.sendBeacon) return;
            const lot = _jrnQueue.slice();
            let ok = false;
            try { ok = navigator.sendBeacon(JOURNAL_ENDPOINT, _jrnCorps(lot)); } catch (e) {}
            if (ok) _jrnLotParti(lot);
        }

        function journalArreter(raison) {
            if (_jrnStopped) return;
            journalEvenement('journal_stop', { raison });
            // B7 (19/10) : un envoi déjà en vol n'est plus doublé (lignes en double
            // au Sheet) ; ce qui reste en file repart toutes les 30 s jusqu'à succès.
            journalEnvoyer();
            _jrnStopped = true;
            try { localStorage.setItem(JOURNAL_STOP_KEY, '1'); } catch (e) {}
            console.log('[journal] arrêt définitif :', raison);
        }

        setInterval(() => { if (!_jrnStopped) journalEnvoyer(); }, JOURNAL_ENVOI_MS);
        // Après l'arrêt : plus aucun événement, mais la file se vide (réessai 30 s).
        setInterval(() => { if (_jrnStopped && _jrnQueue.length) journalEnvoyer(); }, 30 * 1000);
        document.addEventListener('visibilitychange', () => {
            // Arrière-plan : envoi keepalive dont la réponse est lue (la balise ne
            // dit pas si le script a accepté). Si la page meurt avant la réponse, le
            // lot reste en file et repart à la réouverture (doublon possible, pas de perte).
            if (document.hidden) { journalEvenement('app_hide'); journalEnvoyer(true); }
            else journalEvenement('app_show');
        });
        window.addEventListener('pagehide', () => journalEnvoyer(true));

        // Erreurs JavaScript : message et pile tronqués.
        window.addEventListener('error', e => {
            journalEvenement('error', {
                message: e.message || String(e.error || ''),
                source: (e.filename || '').split('/').pop() + ':' + (e.lineno || 0),
                stack: (e.error && e.error.stack) || ''
            });
        });
        window.addEventListener('unhandledrejection', e => {
            const r = e.reason;
            journalEvenement('error', { message: 'promesse rejetée : ' + ((r && r.message) || String(r)), stack: (r && r.stack) || '' });
        });

        // GPS : erreurs et précision (en mètres, au plus une fois par minute), jamais la position.
        let _jrnGpsDernier = 0;
        function _jrnBrancherGPS() {
            if (typeof GeoEngine === 'undefined' || !GeoEngine.on) return;
            GeoEngine.on('error', err => journalEvenement('gps_error', { code: err && err.code, message: err && err.message }));
            GeoEngine.on('fix', () => {
                const now = Date.now();
                if (now - _jrnGpsDernier < 60000) return;
                const raw = GeoEngine.getRaw();
                if (!raw || typeof raw.acc !== 'number') return;
                _jrnGpsDernier = now;
                journalEvenement('gps_accuracy', { precision_m: Math.round(raw.acc) });
            });
        }
        // Après le chargement complet : GeoEngine est déclaré plus bas dans le script.
        window.addEventListener('load', () => {
            journalEvenement('app_open', { version: ((document.getElementById('hudVersion') || {}).textContent || '').trim(), lang: CURRENT_LANG });
            _jrnBrancherGPS();
        });

        // ── Menu test : journal brut, sélectionnable, copiable (filet si rien n'est parti) ──
        function testExporterJournal() {
            let envoyes = [];
            try { envoyes = JSON.parse(localStorage.getItem(JOURNAL_SENT_KEY) || '[]'); } catch (e) {}
            const contenu = JSON.parse(_jrnCorps(_jrnQueue));
            contenu.arrete = _jrnStopped;
            contenu.point_de_collecte = JOURNAL_ENDPOINT || '(aucun : journal local)';
            contenu.dernier_lot_envoye = envoyes;
            const json = JSON.stringify(contenu, null, 2);

            let ov = document.getElementById('journalExportOverlay');
            if (!ov) {
                ov = document.createElement('div');
                ov.id = 'journalExportOverlay';
                ov.style.cssText = 'position:fixed;inset:0;z-index:13000;background:rgba(10,8,20,0.96);display:flex;flex-direction:column;gap:10px;padding:16px;';
                ov.innerHTML = '<div style="display:flex;gap:8px;align-items:center;">'
                    + '<div style="flex:1;color:#EDE9FE;font-weight:700;font-size:14px;">Journal utilisateur</div>'
                    + '<button id="journalExportCopier" class="test-action-btn" style="width:auto;">📋 Copier</button>'
                    + '<button id="journalExportFermer" class="test-action-btn" style="width:auto;">✕</button></div>'
                    + '<textarea id="journalExportTexte" readonly style="flex:1;width:100%;background:#0d0619;color:#d1d5db;border:1px solid rgba(167,139,250,0.3);border-radius:10px;padding:10px;font:11px/1.4 ui-monospace,Menlo,Consolas,monospace;"></textarea>';
                document.body.appendChild(ov);
                document.getElementById('journalExportFermer').onclick = () => { ov.style.display = 'none'; };
                document.getElementById('journalExportCopier').onclick = () => {
                    const ta = document.getElementById('journalExportTexte');
                    ta.select();
                    const fini = () => showToast('📋 Journal copié');
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(ta.value).then(fini).catch(() => { try { document.execCommand('copy'); fini(); } catch (e) {} });
                    } else { try { document.execCommand('copy'); fini(); } catch (e) {} }
                };
            }
            document.getElementById('journalExportTexte').value = json;
            ov.style.display = 'flex';
        }

        // ==================== DATA ====================

        const COLLECTIONS = CONTENU.COLLECTIONS;

        // ── Cartes reportées au test 2 (parcours Bellecour / « ville du livre ») ──
        // Retirées de getAllCards() pendant le test 1, quand leurs POI étaient
        // désactivés. Test 2 (Bellecour) : parcours réactivé, tableau vidé. Le
        // mécanisme reste en place pour un prochain report.
        const CARTES_TEST_2_BELLECOUR = [];

        // ── Périmètre de test (informatif, NON restrictif) ──
        // Test 2 (Bellecour, 24 oct.) : Bellecour, rue Bellecordière, rue Mercière,
        // pont Bonaparte et passerelle du Palais de Justice, Vieux-Lyon, Saint-Jean.
        // Aucun POI/ressource/mécanique n'est bloqué à l'extérieur : c'est un cadre
        // de lecture, pas une clôture. Les objectifs hors périmètre restent visibles,
        // marqués « hors zone du jour » dans le journal. Le périmètre se lève une fois
        // les sept cartes collectées et la scène finale jouée (leverPerimetreTest).
        // Tracé à ajuster au joystick si besoin : [lng, lat].
        const TEST_PERIMETER = {
            type: "Feature",
            properties: { name: "test_perimeter_bellecour", area_km2: 1.1 },
            geometry: {
                type: "Polygon",
                coordinates: [[
                    // Coin nord-est élargi pour englober Louise Labé (45.7664 / 4.8344).
                    [4.8252, 45.7598], [4.8250, 45.7635], [4.8272, 45.7655], [4.8326, 45.7659],
                    [4.8334, 45.7670], [4.8356, 45.7670], [4.8360, 45.7645],
                    [4.8352, 45.7630], [4.8372, 45.7600], [4.8372, 45.7572], [4.8352, 45.7555],
                    [4.8286, 45.7558], [4.8262, 45.7574], [4.8252, 45.7598]
                ]]
            }
        };
        let _perimetreLeve = false;   // levé après la scène finale : sauvegardé

        // Point dans le périmètre (lancer de rayon sur le polygone)
        function dansPerimetreTest(lat, lng) {
            const pts = TEST_PERIMETER.geometry.coordinates[0];
            let dedans = false;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                const [xi, yi] = pts[i], [xj, yj] = pts[j];
                if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) dedans = !dedans;
            }
            return dedans;
        }
        // « Hors zone du jour » : seulement tant que le périmètre est affiché.
        function horsZoneDuJour(lat, lng) {
            return !_perimetreLeve && typeof lat === 'number' && !dansPerimetreTest(lat, lng);
        }

        // Libellé « Zone du test » posé sur le bord nord du périmètre
        let _perimetreLibelle = null;
        function _perimetreCreerLibelle() {
            if (_perimetreLibelle || typeof map === 'undefined' || !map) return;
            const el = document.createElement('div');
            el.className = 'perimetre-libelle';
            el.textContent = T('Zone du test');
            // Toucher le libellé ouvre le détail de la progression (cf. openPerimetreDetail).
            el.addEventListener('click', ev => { ev.stopPropagation(); openPerimetreDetail(); });
            _perimetreLibelle = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                .setLngLat([4.8306, 45.7658]).addTo(map);
        }

