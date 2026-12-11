        // ══════════════════════════════════════════════════════════════
        // BRUITAGES (11/12/2026)
        // ══════════════════════════════════════════════════════════════
        // Le CODE dit quand un son part (un « moment ») ; le CONTENU dit quel
        // son et à quel volume : CONTENU.BRUITAGES[moment] = { url, volume },
        // réglé dans l'éditeur (onglet Sons). Un moment sans son reste muet.
        // Les fichiers sont dans l'espace public « images » de Supabase ; la
        // construction de l'APK les embarque (marche hors ligne).
        // Web Audio : sons décodés une fois, rejoués sans latence, plusieurs à
        // la fois. Rien ne sort avant un premier geste du joueur (politique
        // des navigateurs) ; Paramètres › Son : interrupteur et volume.
        //
        // La liste des moments est recopiée dans tableau-de-bord/modeles.js
        // (BRUITAGES_MOMENTS) : outils/construire.js vérifie qu'elles concordent.
        const BRUITAGES_MOMENTS = [
            { id: 'cristallisation',  titre: 'Carte cristallisée' },
            { id: 'niveau',           titre: 'Montée de niveau d\'une carte' },
            { id: 'poussiere',        titre: 'Ramasser : poussière' },
            { id: 'orbe',             titre: 'Ramasser : orbe' },
            { id: 'parchemin',        titre: 'Ramasser : parchemin' },
            { id: 'butin',            titre: 'Ramasser : butin' },
            { id: 'ressource',        titre: 'Ramasser : encre, pellicule, cassette' },
            { id: 'poussiere_gain',   titre: 'Poussière gagnée' },
            { id: 'poussiere_verser', titre: 'Verser la poussière' },
            { id: 'recompense',       titre: 'Récompense (quête terminée)' },
            { id: 'ouvrir',           titre: 'Ouvrir un panneau' },
            { id: 'fermer',           titre: 'Fermer un panneau' },
            { id: 'bouton',           titre: 'Bouton' },
            { id: 'carnet',           titre: 'Carnet : page ouverte' },
            { id: 'erreur',           titre: 'Impossible / erreur' },
        ];

        const Bruitages = (function () {
            const KEY_ACTIFS = 'explore_bruitages_actifs';
            const KEY_VOLUME = 'explore_bruitages_volume';
            const VOL_DEFAUT = 0.7;
            let ctx = null;
            const tampons = {};          // moment → { url, promesse du son décodé }
            const derniers = {};         // moment → instant du dernier départ
            let dernierDepart = 0;       // instant du dernier son, tous moments confondus

            const lire = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
            const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
            const reglages = () => (window.CONTENU && CONTENU.BRUITAGES) || {};
            function actifs() { return lire(KEY_ACTIFS) !== 'false'; }
            function volume() {
                const v = parseFloat(lire(KEY_VOLUME));
                return (isFinite(v) && v >= 0 && v <= 1) ? v : VOL_DEFAUT;
            }

            function contexte() {
                if (!ctx) {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return null;
                    ctx = new AC();
                }
                if (ctx.state === 'suspended') ctx.resume().catch(() => {});
                return ctx;
            }
            function charger(id) {
                const r = reglages()[id];
                if (!r || !r.url || !contexte()) return Promise.resolve(null);
                if (tampons[id] && tampons[id].url === r.url) return tampons[id].p;
                const p = fetch(r.url)
                    .then(x => { if (!x.ok) throw new Error('HTTP ' + x.status); return x.arrayBuffer(); })
                    .then(b => new Promise((ok, ko) => ctx.decodeAudioData(b, ok, ko)))
                    .catch(e => { console.warn('[bruitages] ' + id + ' illisible', e); return null; });
                tampons[id] = { url: r.url, p };
                return p;
            }

            // jouer(moment, { espacement }) : espacement = délai minimal (ms) entre
            // deux départs du même moment (verser la poussière : 90 dons/s).
            function jouer(id, opts) {
                const r = reglages()[id];
                if (!r || !r.url || !actifs()) return;
                const maintenant = performance.now();
                const esp = (opts && opts.espacement) || 60;
                if (derniers[id] && maintenant - derniers[id] < esp) return;
                derniers[id] = maintenant;
                dernierDepart = maintenant;
                const ac = contexte();
                if (!ac) return;
                charger(id).then(son => {
                    if (!son || !actifs()) return;
                    const src = ac.createBufferSource();
                    src.buffer = son;
                    const g = ac.createGain();
                    g.gain.value = volume() * (r.volume == null ? 1 : Math.max(0, Math.min(1, Number(r.volume))));
                    src.connect(g); g.connect(ac.destination);
                    src.start();
                });
            }

            // Branche un son sur une fonction globale existante (panneaux).
            function brancher(noms, id) {
                noms.forEach(nom => {
                    const f = window[nom];
                    if (typeof f !== 'function' || f._bruitage) return;
                    const g = function () { jouer(id); return f.apply(this, arguments); };
                    g._bruitage = id;
                    window[nom] = g;
                });
            }

            function init() {
                // Premier geste : le navigateur autorise le son, on prépare tout.
                const armer = () => {
                    if (!contexte()) return;
                    BRUITAGES_MOMENTS.forEach(m => charger(m.id));
                    document.removeEventListener('pointerdown', armer, true);
                };
                document.addEventListener('pointerdown', armer, true);
                // Bouton : seulement si l'action du bouton n'a pas lancé son propre son.
                let debutClic = 0;
                document.addEventListener('click', () => { debutClic = dernierDepart; }, true);
                document.addEventListener('click', (e) => {
                    const b = e.target && e.target.closest && e.target.closest('button, [role="button"], .settings-switch');
                    if (!b || b.disabled || b.closest('[data-sans-bruitage]')) return;
                    if (dernierDepart !== debutClic) return;
                    jouer('bouton');
                });
                // Panneaux : ouverture et fermeture (le carnet a son propre son).
                brancher(['openBagScreen', 'openCollections', 'openCardDetail', 'openSettings', 'openProgressionScreen',
                    'openProfilScreen', 'openQuestJournal', 'openStudioScreen', 'openBazarScreen', 'openPanneauScreen',
                    'openInfoScreen', 'openMindmap', 'ouvrirVerriere', 'openVoutV', 'openQuestScreen', 'openZoneDetail',
                    'openGrappeQuestModal', 'openPhotoViewer', 'openFresqueModal'], 'ouvrir');
                brancher(['closeBagScreen', 'closeCollections', 'closeCardDetail', 'closeSettings', 'closeProgressionScreen',
                    'closeProfilScreen', 'closeQuestJournal', 'closeStudioScreen', 'closeBazarScreen', 'closePanneauScreen',
                    'closeInfoScreen', 'closeMindmap', 'fermerVerriere', 'closeVoutV', 'closeQuestScreen', 'closeZoneDetail',
                    'closeGrappeQuestModal', 'closePhotoViewer', 'closeFresqueModal', 'closeJournalScreen', 'closeJsbDossier'], 'fermer');
                brancher(['openJournalScreen', 'openJsbDossier'], 'carnet');
                majReglages();
            }

            // ── Paramètres › Son ──
            function majReglages() {
                const sw = document.getElementById('bruitagesToggle');
                if (sw) { sw.classList.toggle('on', actifs()); sw.setAttribute('aria-pressed', actifs() ? 'true' : 'false'); }
                const row = document.getElementById('bruitagesVolumeRow');
                if (row) row.style.display = actifs() ? '' : 'none';
                const sl = document.getElementById('bruitagesVolumeSlider');
                const val = document.getElementById('bruitagesVolumeVal');
                if (sl) sl.value = Math.round(volume() * 100);
                if (val) val.textContent = Math.round(volume() * 100) + ' %';
            }
            function basculer() { ecrire(KEY_ACTIFS, actifs() ? 'false' : 'true'); majReglages(); if (actifs()) jouer('bouton'); }
            function reglerVolume(v) {
                ecrire(KEY_VOLUME, String(Math.max(0, Math.min(1, Number(v) / 100))));
                majReglages();
                jouer('poussiere', { espacement: 250 });   // aperçu du volume
            }

            return { jouer, init, basculer, reglerVolume, majReglages };
        })();
        if (document.readyState === 'complete') Bruitages.init();
        else window.addEventListener('load', () => Bruitages.init());
