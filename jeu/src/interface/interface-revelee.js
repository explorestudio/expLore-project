        // ══════════════════════════════════════════════════════════════
        // TEST BELLECOUR — INTERFACE RÉVÉLÉE PAS À PAS
        // ══════════════════════════════════════════════════════════════
        // Au départ du tutoriel, l'interface est réduite : menu avatar, compteur
        // de poussière, journal de quête et jumelles sont cachés ; dans la barre
        // du bas, Explorium et QG sont grisés (Collection et Sac restent actifs).
        // Le tutoriel les révèle un à un par uiReveler(clé).
        //
        // Clés : 'avatar', 'poussiere', 'journal_quetes', 'jumelles',
        //        'parametres' (visible d'emblée), 'explorium', 'qg',
        //        'barre_bas' (= explorium + qg).
        // Un joueur dont le tutoriel est terminé (_obDone) voit tout.
        // État sauvegardé avec la progression (_uiEtat dans saveProgress), remis à
        // zéro par « Relancer le tutoriel » (resetOnboarding).
        // 'carnet' (16/10) : bouton du carnet de la fiche carte, révélé quand la
        // jeune fille le mentionne (section 6).
        // 'collection' (19/10) : bouton Collection de la barre du bas, caché jusqu'au
        // dialogue de sortie de l'échoppe (section 10), qui ouvre son tunnel.
        // 'sac' (19/10) : bouton Sac, caché jusqu'au même dialogue ; il éclot le premier,
        // son tunnel passe avant celui de la Collection.
        // 'explorium_btn' (19/10) : le BOUTON Explorium de la barre. L'accès (clé
        // 'explorium') s'ouvre en section 17 ; le bouton n'éclot qu'au retour sur la
        // mappe, après la synthèse de Clara (section 18).
        // Barre du bas (19/10) : absente au départ ; ses boutons éclosent dans l'ordre
        // de découverte (sac, collection, QG, Explorium) mais gardent leur place :
        // Collection, Explorium, QG, Sac.
        const UI_CLES = ['avatar', 'poussiere', 'journal_quetes', 'jumelles', 'parametres', 'explorium', 'qg', 'barre_bas', 'carnet', 'collection', 'sac', 'explorium_btn'];
        const UI_REVELE_DEFAUT = { parametres: true };
        const UI_CIBLES = {
            avatar:         ['#avatarBtn'],
            poussiere:      ['.hud-dust'],
            journal_quetes: ['#hudQuestJournal'],
            jumelles:       ['#viewToggleBtn'],
            parametres:     ['#settingsToggleBtn'],
            explorium:      ['#btnMemorial'],
            qg:             ['#btnStudio'],
            barre_bas:      ['#btnMemorial', '#btnStudio'],
            carnet:         ['#journalTabBtn'],
            collection:     ['#btnCollections'],
            sac:            ['#btnBag'],
            explorium_btn:  ['#btnMemorial'],
        };
        let _uiRevele = {};              // { clé: true } — révélées pendant le tutoriel
        let _sacVus = {};                // objets du sac déjà possédés une fois (id → true)
        let _sacPulseFait = false;       // la pulsation du « premier objet » a eu lieu
        let _echoppeTutoPrise = null;    // null (pas encore quittée) | 'rien' | 'partiel' | 'tout'
        let _echoppeTutoDetail = null;   // { pris: {…}, range: {…} } à la sortie de l'échoppe du tuto

        function _uiEtatExporter() {
            return { revele: _uiRevele, sacVus: _sacVus, sacPulse: _sacPulseFait,
                     echoppeTutoPrise: _echoppeTutoPrise, echoppeTutoDetail: _echoppeTutoDetail };
        }
        function _uiEtatCharger(e) {
            if (!e || typeof e !== 'object') return;
            if (e.revele && typeof e.revele === 'object') _uiRevele = e.revele;
            if (e.sacVus && typeof e.sacVus === 'object') _sacVus = e.sacVus;
            _sacPulseFait = !!e.sacPulse;
            _echoppeTutoPrise  = e.echoppeTutoPrise || null;
            _echoppeTutoDetail = e.echoppeTutoDetail || null;
            setTimeout(_uiAppliquer, 0);
        }

        // Vrai si l'élément de cette clé est visible / actif pour le joueur.
        function uiEstRevele(cle) {
            if (_obDone) return true;
            if (cle === 'explorium' || cle === 'qg') return !!(_uiRevele[cle] || _uiRevele.barre_bas);
            // Carnet : une partie sauvegardée au-delà de la section 6 l'a déjà vu
            if (cle === 'carnet') return !!_uiRevele.carnet || (typeof _tutoSection === 'number' && _tutoSection > 6);
            // Collection : une partie sauvegardée au-delà du dialogue de la section 10 l'a déjà vue
            if (cle === 'collection') {
                if (_uiRevele.collection) return true;
                try { return _tutoSection > 10 || (_tutoSection === 10 && !!_tutoEtat.s10 && _tutoEtat.s10 !== 'dialogue' && _tutoEtat.s10 !== 'sac'); }
                catch (e) { return false; }
            }
            // Bouton Explorium : après la section 18 (le tutoriel est alors fini)
            if (cle === 'explorium_btn') return !!_uiRevele.explorium_btn;
            // Sac : idem, il paraît juste avant (état « sac » de la section 10)
            if (cle === 'sac') {
                if (_uiRevele.sac) return true;
                try { return _tutoSection > 10 || (_tutoSection === 10 && !!_tutoEtat.s10 && _tutoEtat.s10 !== 'dialogue'); }
                catch (e) { return false; }
            }
            return !!(_uiRevele[cle] || UI_REVELE_DEFAUT[cle]);
        }

        // Pose / retire les classes ui-masque-<clé> sur <body> (cf. CSS).
        function _uiAppliquer() {
            const b = document.body;
            if (!b) return;
            UI_CLES.forEach(c => {
                if (c === 'barre_bas') return;   // portée par explorium + qg
                b.classList.toggle('ui-masque-' + c, !uiEstRevele(c));
            });
        }

        function _uiElements(cle) {
            return (UI_CIBLES[cle] || []).map(s => document.querySelector(s)).filter(Boolean);
        }

        // Révèle l'élément de la clé. opts.pulse : le fait pulser ensuite
        // (jusqu'au premier toucher, ou opts.pulseMs). opts.anime === false :
        // pas d'animation d'apparition. Renvoie true si la clé était encore cachée.
        // opts.apres : appelé une fois l'élément apparu (après son animation).
        // Apparition (David, 19/10) : jamais sous une bulle de dialogue. Elle attend
        // que le dialogue soit fermé, marque un temps, puis l'élément éclot plus
        // lentement — « tiens, un truc nouveau » —, avant de pulser.
        const UI_APPARITION_PAUSE = 450;   // ms entre la fermeture du dialogue et l'apparition
        const UI_APPARITION_MS    = 1100;  // durée de l'éclosion (cf. .ui-apparait)
        const _uiEnAttente = {};
        function uiReveler(cle, opts) {
            opts = opts || {};
            if (UI_CLES.indexOf(cle) < 0) { console.warn('[ui] clé inconnue :', cle); return false; }
            // opts.immediat : révélation synchrone (compteur visé par une animation,
            // Explorium ouvert par une cinématique qui le teste aussitôt).
            if (!uiEstRevele(cle) && opts.anime !== false && !opts._pret && !opts.immediat) {
                if (_uiEnAttente[cle]) return true;
                _uiEnAttente[cle] = true;
                const attendre = () => {
                    if (document.body.classList.contains('vn-ouvert')) { setTimeout(attendre, 150); return; }
                    setTimeout(() => {
                        if (document.body.classList.contains('vn-ouvert')) { attendre(); return; }
                        delete _uiEnAttente[cle];
                        uiReveler(cle, Object.assign({}, opts, { _pret: true }));
                    }, UI_APPARITION_PAUSE);
                };
                attendre();
                return true;
            }
            const dejaVisible = uiEstRevele(cle);
            _uiRevele[cle] = true;
            if (cle === 'barre_bas') { _uiRevele.explorium = true; _uiRevele.qg = true; }
            _uiAppliquer();
            const els = _uiElements(cle);
            if (!dejaVisible && opts.anime !== false) {
                els.forEach(el => {
                    el.classList.remove('ui-apparait');
                    void el.offsetWidth;   // relance l'animation
                    el.classList.add('ui-apparait');
                    setTimeout(() => el.classList.remove('ui-apparait'), UI_APPARITION_MS + 50);
                });
            }
            const apparu = (dejaVisible || opts.anime === false) ? 0 : UI_APPARITION_MS + 60;
            // Touché pendant l'éclosion (longue-vue, David 19/10) : le geste est
            // déjà fait, la pulsation ne démarre pas après coup.
            if (opts.pulse) {
                const touches = new Set();
                els.forEach(el => el.addEventListener('pointerdown', () => touches.add(el), { once: true }));
                setTimeout(() => els.forEach(el => { if (!touches.has(el)) uiPulser(el, opts); }), apparu);
            }
            if (typeof opts.apres === 'function') setTimeout(opts.apres, apparu);
            try { saveProgress(); } catch (e) {}
            return !dejaVisible;
        }

        // Fait pulser un élément (élément ou sélecteur). S'arrête au premier
        // toucher de l'élément, sauf opts.garder ; ou après opts.pulseMs.
        // Ce qui pulse, c'est l'icône du jeu, jamais une zone : un bouton de la
        // barre du bas, de retour à la mappe ou du carnet pulse par son icône ;
        // une ligne de menu, par son pictogramme. Les autres cibles (vignette,
        // miniature, entrée du carnet, bouton rond…) pulsent elles-mêmes.
        function _uiPulseVisuel(el) {
            if (!el || !el.matches) return el;
            // Décision de David : c'est le BOUTON lui-même qui pulse (comme en vue
            // planification), pas une icône isolée à l'intérieur du bouton.
            return el;
        }
        function uiPulser(el, opts) {
            opts = opts || {};
            if (typeof el === 'string') el = document.querySelector(el);
            if (!el) return null;
            const v = _uiPulseVisuel(el);
            // David, 20/10 : un élément large (entrée du carnet) ne doit pas sortir
            // de l'écran en grossissant ; l'amplitude est bornée à ce qui tient
            // dans la largeur (le trou du guidage lit la même variable).
            if (!v.classList.contains('ui-pulse')) {
                const r = v.getBoundingClientRect();
                if (r.width > 0) {
                    const cx = (r.left + r.right) / 2, marge = 6;
                    const place = Math.min(cx, window.innerWidth - cx) - marge;
                    const s = Math.max(1.02, Math.min(1.14, place / (r.width / 2)));
                    if (s < 1.14) v.style.setProperty('--ob-pulse-scale', s.toFixed(3));
                    else v.style.removeProperty('--ob-pulse-scale');
                }
            }
            v.classList.add('ui-pulse');
            if (!opts.garder) el.addEventListener('pointerdown', () => uiArreterPulse(el), { once: true });
            if (opts.pulseMs > 0) setTimeout(() => uiArreterPulse(el), opts.pulseMs);
            return el;
        }
        // Arrête la pulsation d'un élément ; sans argument, de tous.
        function uiArreterPulse(el) {
            if (typeof el === 'string') el = document.querySelector(el);
            if (el) { el.classList.remove('ui-pulse'); _uiPulseVisuel(el).classList.remove('ui-pulse'); }
            else if (!arguments.length) document.querySelectorAll('.ui-pulse').forEach(e => e.classList.remove('ui-pulse'));
        }

        // Le passage de _obDone (fin ou saut du tutoriel, chargement) révèle tout :
        // vérification légère plutôt qu'un appel à chaque endroit qui le pose.
        setInterval(_uiAppliquer, 1000);
        setTimeout(() => { _uiAppliquer(); _jumellesMajIcone(); }, 0);

        // ── Sac : limité à ce que le joueur a déjà trouvé ──────────────────
        function _sacItemTrouve(item) {
            return !!item && !item.empty && item.id !== '_empty'
                && ((item.qty || 0) > 0 || !!_sacVus[item.id]);
        }
        function _sacCatVisible(cat) {
            // Lot 3.4 (playtest) : les échos ne sont pas collectables dans le test,
            // le sac n'en parle pas.
            if (cat.id === 'echos' && ECHOES_DISABLED) return false;
            try { return cat.getItems().some(_sacItemTrouve); } catch (e) { return true; }
        }
        function _sacPremiereCat() {
            const i = BAG_CATS.findIndex(_sacCatVisible);
            if (i >= 0) return i;
            // Sac vide : jamais retomber sur les échos (en-tête neutre, cf. _bagList).
            const j = BAG_CATS.findIndex(c => c.id !== 'echos');
            return j < 0 ? 0 : j;
        }
        function _sacFiltrerItems(items) {
            const f = (items || []).filter(_sacItemTrouve);
            return f.length ? f : [{ id: '_empty', icon: '🎒', name: 'Sac vide', sub: 'Ramasse des ressources en explorant la ville',
                qty: 0, empty: true, desc: "Ton sac ne contient encore rien. Ce que tu trouves en chemin s'y range." }];
        }
        // Appelée en tête de saveProgress : note les objets possédés et, chaque
        // fois qu'un type d'objet entre dans le sac pour la première fois, fait
        // pulser le bouton Sac (registre _sacVus, sauvegardé). Tutoriel fini ou non.
        // Les lumens ne sont plus dans le sac : seul un vrai objet (orbe,
        // fourniture, écho…) déclenche la pulsation.
        function _sacVerifierEntree() {
            if (typeof BAG_CATS === 'undefined') return;
            let nouveau = false;
            try {
                BAG_CATS.forEach(cat => cat.getItems().forEach(it => {
                    if (it.empty || it.id === '_empty' || !((it.qty || 0) > 0)) return;
                    // Plaques et boussoles : un identifiant par exemplaire, le type est la catégorie.
                    const type = (cat.id === 'plaques' || cat.id === 'boussoles') ? 'cat_' + cat.id : it.id;
                    if (!_sacVus[type]) nouveau = true;
                    _sacVus[type] = true;
                    _sacVus[it.id] = true;
                }));
            } catch (e) { return; }
            if (nouveau) {
                _sacPulseFait = true;
                _sacPulseEnAttente = true;
                setTimeout(_sacPulserSiPossible, 60);
            }
        }
        // David (19/10) : un sac qui pulse alors qu'un tunnel interdit de le toucher
        // est inacceptable. La pulsation attend : sac révélé, aucun mode guidé,
        // aucun dialogue, tunnel du tutoriel terminé.
        let _sacPulseEnAttente = false;
        function _sacPulserSiPossible() {
            if (!_sacPulseEnAttente) return;
            if (!uiEstRevele('sac') || document.body.classList.contains('vn-ouvert')) return;
            if ((typeof _gf !== 'undefined' && _gf) || (typeof _tutoTunnelActif === 'function' && _tutoTunnelActif())) return;
            _sacPulseEnAttente = false;
            uiPulser('#btnBag');
        }
        setInterval(_sacPulserSiPossible, 1000);

        // ── Échoppe ────────────────────────────────────────────────────────
        const ECHOPPE_TUTO_ID = 'bazar_tuto';
        const ECHOPPE_TUTO_STOCK = { pellicules: 3, encre: 3, cassettes: 3 };   // dotation (cf. _obSpawnTutorialBazar)

        // Console de proximité : « Échoppe vide » quand il n'y a plus rien à prendre.
        function _echoppeMajConsole(bazar) {
            const sub = document.getElementById('bazarNearbySub');
            if (!sub || !bazar) return;
            const s = bazar.stock || {};
            const reste = (s.pellicules || 0) + (s.encre || 0) + (s.cassettes || 0);
            sub.textContent = reste > 0 ? 'Fournitures disponibles' : 'Échoppe vide';
        }

        // Vide l'échoppe du tutoriel : ce qui reste est rangé dans le sac du joueur
        // (« Je range le reste dans ton sac »). Appelée d'office à la sortie de
        // cette échoppe (closeBazarScreen) ; sans effet si elle est déjà vidée.
        // Renvoie ce que le joueur avait pris : 'rien' | 'partiel' | 'tout'
        // (null si l'échoppe du tuto n'existe pas encore).
        function echoppeTutoVider() {
            if (_echoppeTutoPrise) return _echoppeTutoPrise;
            const b = BAZAR_POINTS.find(x => x.id === ECHOPPE_TUTO_ID);
            if (!b || !b.stock) return null;
            const pris = {}, range = {};
            let nPris = 0, nReste = 0;
            ['pellicules', 'encre', 'cassettes'].forEach(k => {
                const r = Math.max(0, b.stock[k] || 0);
                const p = Math.max(0, (ECHOPPE_TUTO_STOCK[k] || 0) - r);
                pris[k] = p; range[k] = r; nPris += p; nReste += r;
                bagInv[k] = (bagInv[k] || 0) + r;
                b.stock[k] = 0;
            });
            _echoppeTutoPrise  = nPris === 0 ? 'rien' : (nReste === 0 ? 'tout' : 'partiel');
            _echoppeTutoDetail = { pris, range };
            if (range.pellicules && typeof updateCameraHUD === 'function') { try { updateCameraHUD(); } catch (e) {} }
            try { saveProgress(); } catch (e) {}
            return _echoppeTutoPrise;
        }
        // Ce que le joueur a pris dans l'échoppe du tuto : 'rien' | 'partiel' | 'tout',
        // ou null tant qu'il n'en est pas sorti.
        function echoppeTutoPrise() { return _echoppeTutoPrise; }

        function _echoppeALaSortie(bazar) {
            if (!bazar) return;
            if (bazar.id === ECHOPPE_TUTO_ID) {
                echoppeTutoVider();
                // Section 10 : la jeune fille réagit à la sortie (cas A/B/C)
                if (typeof _tutoEvenement === 'function') setTimeout(() => _tutoEvenement('echoppe_sortie'), 450);
            }
            if (typeof journalLog === 'function') journalLog('shop_visited', {
                bazar: bazar.id,
                prise: bazar.id === ECHOPPE_TUTO_ID ? _echoppeTutoPrise : undefined,
                pris: bazar.id === ECHOPPE_TUTO_ID && _echoppeTutoDetail ? _echoppeTutoDetail.pris : undefined,
                stock_restant: Object.assign({}, bazar.stock || {})
            });
        }

        // ── Jumelles (ex-longue-vue) : deux vues ──────────────────────────
        // Vue proche → icône jumelles (passer à la vue d'ensemble) ;
        // vue d'ensemble → icône personnage (revenir au joueur).
        // TODO assets : icônes à produire par l'équipe. Renseigner les chemins
        // quand les fichiers existent (ex. './assets/jumelles.png',
        // './assets/vue_personnage.png') ; vides, le bouton garde le dessin SVG.
        const ICONE_JUMELLES   = '';
        const ICONE_PERSONNAGE = '';
        const _SVG_JUMELLES = '<svg class="jumelles-ico" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
            + '<rect x="8.6" y="6" width="8.8" height="5" rx="1.6" fill="#4F46E5"/>'
            + '<path d="M4.6 9.5 L8.4 7.4 L10.4 15.6 L3.4 16.4 Z" fill="#4F46E5"/>'
            + '<path d="M21.4 9.5 L17.6 7.4 L15.6 15.6 L22.6 16.4 Z" fill="#4F46E5"/>'
            + '<circle cx="7" cy="18.4" r="4.6" fill="#4F46E5"/><circle cx="19" cy="18.4" r="4.6" fill="#4F46E5"/>'
            + '<circle cx="7" cy="18.4" r="2.6" fill="#C7D2FE"/><circle cx="19" cy="18.4" r="2.6" fill="#C7D2FE"/>'
            + '<circle cx="6.1" cy="17.5" r="0.9" fill="#fff"/><circle cx="18.1" cy="17.5" r="0.9" fill="#fff"/>'
            + '</svg>';
        const _SVG_PERSONNAGE = '<svg class="jumelles-ico" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
            + '<circle cx="13" cy="7.4" r="4" fill="#4F46E5"/>'
            + '<path d="M6.4 23 C6.4 16.6 9.2 13 13 13 C16.8 13 19.6 16.6 19.6 23 Z" fill="#4F46E5"/>'
            + '<ellipse cx="13" cy="23.4" rx="8" ry="1.6" fill="#C7D2FE"/>'
            + '</svg>';
        function _jumellesMajIcone(btn) {
            btn = btn || document.getElementById('viewToggleBtn');
            if (!btn) return;
            let loin = false;
            try { loin = _mapViewMode === 'far'; } catch (e) {}
            const src = loin ? ICONE_PERSONNAGE : ICONE_JUMELLES;
            const svg = loin ? _SVG_PERSONNAGE : _SVG_JUMELLES;
            if (src) {
                btn.innerHTML = '<img class="jumelles-ico" alt="" draggable="false" src="' + src + '">';
                btn.firstChild.onerror = () => { btn.innerHTML = svg; };
            } else {
                btn.innerHTML = svg;
            }
            btn.title = loin ? 'Revenir à ton personnage' : 'Jumelles : vue d\'ensemble';
            btn.setAttribute('aria-label', btn.title);
        }

        // ── Poussière : animation de gain vers le compteur (section 3) ──────
        // animerGainPoussiere(depuisEl, quantite, onDone)
        //  - depuisEl : élément d'où part la poussière (main de la jeune fille,
        //    portrait du VN…) ou {x, y} en pixels écran ; sinon le bas de l'écran.
        //  - quantite : poussière CRÉDITÉE au joueur (memorialDust += quantite,
        //    sauvegardé). 0 ou absent : animation seule, sans crédit.
        //  - onDone : rappelé une fois le compteur mis à jour.
        // Les grains volent vers le compteur ; le premier arrivé révèle le compteur
        // (uiReveler('poussiere')), puis le nombre monte jusqu'au nouveau total.
        // À lancer VN fermé : sous le voile du VN, le compteur reste assombri.
        function animerGainPoussiere(depuisEl, quantite, onDone) {
            const n = Math.max(0, Math.round(Number(quantite) || 0));
            const compteur = document.getElementById('dustCounter');
            const pastille = document.querySelector('.hud-dust');
            const avant = memorialDust;
            if (n > 0) { memorialDust += n; Bruitages.jouer('poussiere_gain'); }
            if (compteur) compteur.textContent = avant;

            let ox = window.innerWidth / 2, oy = window.innerHeight * 0.62;
            if (depuisEl && typeof depuisEl.getBoundingClientRect === 'function') {
                const r = depuisEl.getBoundingClientRect();
                if (r.width || r.height) { ox = r.left + r.width / 2; oy = r.top + r.height / 2; }
            } else if (depuisEl && typeof depuisEl.x === 'number' && typeof depuisEl.y === 'number') {
                ox = depuisEl.x; oy = depuisEl.y;
            }
            let tx = window.innerWidth - 52, ty = 34;
            if (pastille) {
                const r = pastille.getBoundingClientRect();
                if (r.width) { tx = r.left + 22; ty = r.top + r.height / 2; }
            }

            let termine = false;
            const finir = () => {
                if (termine) return;
                termine = true;
                uiReveler('poussiere', { immediat: true });
                const fin = memorialDust, debut = avant, t0 = performance.now(), DUREE = 700;
                const monter = (t) => {
                    const k = Math.min(1, (t - t0) / DUREE);
                    if (compteur) compteur.textContent = Math.round(debut + (fin - debut) * k);
                    if (k < 1) requestAnimationFrame(monter);
                    else {
                        if (compteur) compteur.textContent = memorialDust;
                        try { saveProgress(); } catch (e) {}
                        if (typeof onDone === 'function') onDone();
                    }
                };
                requestAnimationFrame(monter);
            };

            const reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (reduit || !Element.prototype.animate || !document.body) { finir(); return; }

            const NB = Math.min(18, Math.max(8, Math.round(n / 20) || 8));
            let arrives = 0, revele = false;
            for (let i = 0; i < NB; i++) {
                const g = document.createElement('img');
                g.src = './main/img/icones/powder.webp';
                g.alt = '';
                g.className = 'ui-grain-poussiere';
                document.body.appendChild(g);
                const ex = (Math.random() - 0.5) * 110, ey = (Math.random() - 0.5) * 80;
                const mx = (ox + tx) / 2 + (Math.random() - 0.5) * 160;
                const my = Math.min(oy, ty) + Math.abs(oy - ty) * 0.25 - Math.random() * 60;
                const pos = (x, y, s) => 'translate(' + (x - 10) + 'px,' + (y - 10) + 'px) scale(' + s + ')';
                const anim = g.animate([
                    { transform: pos(ox, oy, 0.3), opacity: 0 },
                    { transform: pos(ox + ex, oy + ey, 1.1), opacity: 1, offset: 0.2 },
                    { transform: pos(mx, my, 0.9), opacity: 1, offset: 0.62 },
                    { transform: pos(tx, ty, 0.45), opacity: 0.3 }
                ], { duration: 1050 + Math.random() * 350, delay: i * 55, easing: 'ease-in-out', fill: 'forwards' });
                anim.onfinish = () => {
                    g.remove();
                    arrives++;
                    if (!revele) { revele = true; uiReveler('poussiere', { immediat: true }); }
                    if (pastille) { pastille.classList.remove('ui-gain'); void pastille.offsetWidth; pastille.classList.add('ui-gain'); }
                    if (arrives === NB) finir();
                };
            }
            // Filet : onglet en arrière-plan (animations suspendues) → on conclut quand même.
            setTimeout(finir, 4000);
        }

        // ── Cristallisation de la nébuleuse ────────────────────────────────
        // Moteur repris de l'artefact de référence (« Nébuleuse : capture et
        // stabilisation ») : spirale logarithmique à deux bras, cohésion = seul
        // état ; la focale (doigt posé) la fait monter, elle retombe sinon.
        // Adapté : moins de grains (mobile), pas de nom de carte avant la
        // cristallisation, états « Instable » / « En cours de cristallisation » /
        // « Cristallisée », jauge circulaire sans message dessous.
        let _ritualRevealDepuis = 0;
        function _ritualRevealTap(forcer) {
            if (!_ritualCard) return;
            // Garde : le doigt qui vient de cristalliser ne doit pas fermer l'écran.
            if (!forcer && Date.now() - _ritualRevealDepuis < 700) return;
            ritualClose();
        }

        function _ritualCristalInit() {
            const ecran  = document.getElementById('ritualEngrave');
            const canvas = document.getElementById('ritualCanvas');
            const etatEl = document.getElementById('ritualCristalEtat');
            if (!ecran || !canvas) return;
            const ctx  = canvas.getContext('2d');
            const card = _ritualCard;
            if (_ritualEngraveAnimId) { cancelAnimationFrame(_ritualEngraveAnimId); _ritualEngraveAnimId = null; }

            const COUNT = 1100, ARMS = 2, TURNS = 1.15;
            const DECAY = 0.17, GAIN = 0.52, HOLD_WIN = 0.55, COH0 = 0.12;
            const TAU = 6.2832;
            const rnd = (a, b) => a + Math.random() * (b - a);
            const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
            const smooth = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
            const lerp = (a, b, t) => a + (b - a) * t;
            const lerpAngle = (a, b, t) => {
                let d = (b - a) % TAU;
                if (d > 3.1416) d -= TAU;
                if (d < -3.1416) d += TAU;
                return a + d * t;
            };

            let W = 0, H = 0, cx = 0, cy = 0, R = 1, P = [], stars = [];
            function dimensionner() {
                W = canvas.offsetWidth || window.innerWidth;
                H = canvas.offsetHeight || window.innerHeight;
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                canvas.width = Math.round(W * dpr);
                canvas.height = Math.round(H * dpr);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                cx = W / 2; cy = H * 0.47;
                R = Math.min(W, H) * 0.34;
                const rMin = R * 0.07;
                P = new Array(COUNT);
                for (let i = 0; i < COUNT; i++) {
                    const t = Math.pow(Math.random(), 0.62);
                    const r = rMin * Math.pow(R / rMin, t);
                    const th = ((i % ARMS) / ARMS) * TAU + t * TURNS * TAU;
                    const spread = 0.10 + 0.26 * t;
                    P[i] = {
                        t,
                        r: r + r * (Math.random() + Math.random() - 1) * 0.11,
                        th: th + (Math.random() + Math.random() - 1) * spread,
                        gold: 0.18 + t * 0.74 + rnd(-0.05, 0.05),
                        size: rnd(0.5, 1.9) * (1 - t * 0.3),
                        bright: rnd(0.45, 1), wobP: rnd(0, TAU), wobA: rnd(0.4, 1.6),
                        esc: rnd(0, 1), drift: rnd(0.6, 1.5), x: 0, y: 0, lx: 0, ly: 0
                    };
                }
                stars = Array.from({ length: 90 }, () => ({
                    x: Math.random() * W, y: Math.random() * H, s: rnd(0.3, 1.1), a: rnd(0.08, 0.5), ph: rnd(0, TAU)
                }));
            }
            dimensionner();

            let cohesion = COH0, pattern = 0, shear = 0, plein = 0, flash = 0;
            let tenue = false, px = cx, py = cy, fini = false, last = 0;
            let tenueMs = 0;
            const t0 = Date.now();
            let etatAffiche = '';
            function majEtat() {
                const txt = fini ? 'Cristallisée' : (tenue ? 'En cours de cristallisation' : 'Instable');
                if (txt === etatAffiche || !etatEl) return;
                etatAffiche = txt;
                etatEl.textContent = txt;
                etatEl.classList.toggle('en-cours', txt === 'En cours de cristallisation');
                etatEl.classList.toggle('cristallisee', txt === 'Cristallisée');
            }
            majEtat();
            ecran.classList.remove('tenue');

            const pos = e => {
                const r = canvas.getBoundingClientRect();
                px = e.clientX - r.left; py = e.clientY - r.top;
            };
            // Propriétés on… (et non addEventListener) : un nouveau rituel remplace
            // les gestionnaires du précédent au lieu de les empiler.
            canvas.onpointerdown = e => {
                if (fini) return;
                tenue = true; pos(e); e.preventDefault();
                try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
                ecran.classList.add('tenue');
            };
            canvas.onpointermove = e => { if (tenue) { pos(e); e.preventDefault(); } };
            canvas.onpointerup = canvas.onpointercancel = () => { tenue = false; ecran.classList.remove('tenue'); };
            canvas.onmousedown = canvas.onmouseup = canvas.onmouseleave = null;
            canvas.ontouchstart = canvas.ontouchend = null;

            function cristalliser() {
                fini = true; tenue = false; flash = 1;
                Bruitages.jouer('cristallisation');
                ecran.classList.remove('tenue');
                majEtat();
                if (typeof journalLog === 'function') journalLog('nebula_crystallized', {
                    card: card ? card.id : null, hold_ms: Math.round(tenueMs), duree_ms: Date.now() - t0
                });
                setTimeout(_ritualGoReveal, 650);
            }

            function frame(now) {
                if (ecran.style.display === 'none') { _ritualEngraveAnimId = null; return; }
                if (!last) last = now;
                const dt = Math.min((now - last) / 1000, 0.05);
                // Playtest 15/11 : plafonnée à 0,05 s par image, la stabilisation
                // ralentissait avec la fluidité (téléphone chaud, économie d'énergie :
                // à 8 images/s, trois fois plus longue). Elle suit le temps réel,
                // avec un plafond large pour les retours d'arrière-plan.
                const dtReel = Math.min((now - last) / 1000, 0.25);
                last = now;

                if (!fini) {
                    if (tenue) {
                        tenueMs += dtReel * 1000;
                        const d = Math.hypot(px - cx, py - cy);
                        const portee = 1 - smooth(R * 0.35, R * 1.5, d) * 0.72;
                        cohesion += GAIN * portee * dtReel;
                    } else {
                        cohesion -= DECAY * dtReel;
                    }
                    cohesion = clamp01(cohesion);
                    if (cohesion >= 0.999) { plein += dtReel; if (plein >= HOLD_WIN) cristalliser(); }
                    else plein = 0;
                }
                majEtat();

                pattern += dt * 0.11;
                shear   += dt * (1 - cohesion) * 0.95;

                ctx.clearRect(0, 0, W, H);
                ctx.fillStyle = '#07050d';
                ctx.fillRect(0, 0, W, H);
                for (const s of stars) {
                    ctx.fillStyle = 'rgba(214,205,255,' + (s.a * (0.6 + 0.4 * Math.sin(now * 0.001 + s.ph))).toFixed(3) + ')';
                    ctx.fillRect(s.x, s.y, s.s, s.s);
                }

                ctx.globalCompositeOperation = 'lighter';
                const hr = R * (1.6 - cohesion * 0.45);
                const hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, hr);
                hg.addColorStop(0,    'rgba(196,181,253,' + (0.07 + cohesion * 0.16).toFixed(3) + ')');
                hg.addColorStop(0.42, 'rgba(139,92,246,'  + (0.05 + cohesion * 0.07).toFixed(3) + ')');
                hg.addColorStop(1,    'rgba(139,92,246,0)');
                ctx.fillStyle = hg;
                ctx.beginPath(); ctx.arc(cx, cy, hr, 0, TAU); ctx.fill();

                const disp = 1 - cohesion;
                for (const p of P) {
                    const thO = p.th + pattern;
                    const lag = shear * (0.25 + p.t * 1.5);
                    const thD = p.th + pattern - lag + Math.sin(now * 0.0004 * p.drift + p.wobP) * 0.22 * p.wobA;
                    const rD  = p.r * (1 + disp * (0.10 + p.esc * 0.55))
                              + Math.sin(now * 0.0006 * p.drift + p.wobP * 1.7) * R * 0.035 * disp;
                    const th = lerpAngle(thD, thO, cohesion);
                    const r  = lerp(rD, p.r, cohesion);
                    p.lx = p.x; p.ly = p.y;
                    p.x = cx + Math.cos(th) * r;
                    p.y = cy + Math.sin(th) * r * 0.9;
                    const a = p.bright * (0.42 + cohesion * 0.5);
                    if (disp > 0.45 && p.esc > 0.72 && p.t > 0.45) {
                        ctx.strokeStyle = 'rgba(167,139,250,' + (a * 0.34).toFixed(3) + ')';
                        ctx.lineWidth = p.size * 0.8;
                        ctx.beginPath(); ctx.moveTo(p.lx || p.x, p.ly || p.y); ctx.lineTo(p.x, p.y); ctx.stroke();
                        continue;
                    }
                    ctx.fillStyle = cohesion >= p.gold
                        ? 'rgba(253,230,138,' + (a * 0.95).toFixed(3) + ')'
                        : 'rgba(167,139,250,' + (a * 0.72).toFixed(3) + ')';
                    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
                }

                const coeur = smooth(0.55, 1, cohesion);
                if (coeur > 0) {
                    const cr = R * (0.1 + coeur * 0.13);
                    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
                    cg.addColorStop(0,   'rgba(255,250,232,' + (0.82 * coeur).toFixed(3) + ')');
                    cg.addColorStop(0.3, 'rgba(253,230,138,' + (0.38 * coeur).toFixed(3) + ')');
                    cg.addColorStop(1,   'rgba(251,191,36,0)');
                    ctx.fillStyle = cg;
                    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fill();
                }
                if (tenue && !fini) {
                    const fr = R * 0.58;
                    const fg = ctx.createRadialGradient(px, py, 0, px, py, fr);
                    fg.addColorStop(0,   'rgba(226,214,255,0.17)');
                    fg.addColorStop(0.5, 'rgba(167,139,250,0.06)');
                    fg.addColorStop(1,   'rgba(167,139,250,0)');
                    ctx.fillStyle = fg;
                    ctx.beginPath(); ctx.arc(px, py, fr, 0, TAU); ctx.fill();
                }
                ctx.globalCompositeOperation = 'source-over';

                // Jauge de cristallisation (cercle), rien dessous
                const gr = R * 1.25;
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'rgba(167,139,250,0.16)';
                ctx.beginPath(); ctx.arc(cx, cy, gr, 0, TAU); ctx.stroke();
                ctx.strokeStyle = cohesion > 0.55 ? 'rgba(253,230,138,0.78)' : 'rgba(196,181,253,0.6)';
                ctx.lineCap = 'round';
                ctx.beginPath(); ctx.arc(cx, cy, gr, -1.5708, -1.5708 + TAU * cohesion); ctx.stroke();
                ctx.lineCap = 'butt';

                if (flash > 0.01) {
                    ctx.fillStyle = 'rgba(253,230,138,' + (flash * 0.28).toFixed(3) + ')';
                    ctx.fillRect(0, 0, W, H);
                    flash *= 0.9;
                }
                _ritualEngraveAnimId = requestAnimationFrame(frame);
            }
            _ritualEngraveAnimId = requestAnimationFrame(frame);
        }
        let _obSpawnLat    = 0;
        let _obSpawnLng    = 0;

