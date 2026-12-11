        // ══════════════════════════════════════════════════════════════
        // MUSIQUE D'AMBIANCE
        // Active par défaut, état persistant, ducking pendant la lecture
        // d'une entrée audio du carnet. Jamais de lecture sans geste du
        // joueur : le démarrage est le bouton « Commencer l'aventure » en
        // fin de cinématique (start()). Sur une partie déjà entamée, la
        // cinématique ne rejoue pas — on reprend au premier tap.
        // ══════════════════════════════════════════════════════════════
        // Musiques par écran (11/12/2026) : le CODE dit quel écran est à l'écran,
        // le CONTENU dit quelle musique et à quel volume : CONTENU.MUSIQUES[moment]
        // = { url, volume } (éditeur, « Sons et musiques du jeu »). Un écran sans
        // musique garde celle de la mappe ; sans musique de mappe, silence. La
        // musique d'origine n'est plus livrée avec l'appli (11/12, David : tout le
        // contenu passe par l'éditeur) ; l'éditeur la reprend en un clic.
        // Changement d'écran = fondu.
        // COPIE dans tableau-de-bord/modeles.js (musiquesMoments) : la construction
        // vérifie qu'elles concordent.
        const MUSIQUES_MOMENTS = [
            { id: 'mappe',      titre: 'Mappe (musique de base)' },
            { id: 'qg',         titre: 'QG' },
            { id: 'explorium',  titre: 'Explorium' },
            { id: 'collection', titre: 'Collection' },
            { id: 'carnet',     titre: 'Carnet' },
            { id: 'intro',      titre: 'Intro (cinématique)' },
        ];

        const BgMusic = (function () {
            const KEY_ENABLED = 'lyon_cards_music_enabled';
            const KEY_VOLUME  = 'lyon_cards_music_volume';
            const VOL_DEFAULT = 0.35;    // ambiance de fond, pas bande-son
            const DUCK_RATIO  = 0.1;     // 10 % du volume choisi pendant une entrée du carnet
            const FADE_DOWN   = 400;
            const FADE_UP     = 600;

            let audioEl = null, btn = null;
            let volume  = VOL_DEFAULT;   // volume réglé dans les paramètres
            let enabled = true;
            let pendingStart = false;   // ON, en attente d'un geste du joueur
            let _demarre = false;       // start() appelé : le déverrouillage silencieux ne coupe plus
            let ducked = false;
            let fadeTimer = null;

            function _read(key) {
                try { return localStorage.getItem(key); } catch (e) { return null; }
            }
            function _write(key, val) {
                try { localStorage.setItem(key, val); } catch (e) {}
            }

            // La cinématique d'intro est-elle à l'écran ? Tant qu'elle l'est, on
            // n'arme pas la reprise au premier tap : le démarrage appartient au
            // bouton de fin de cinématique.
            function _introPlaying() {
                // Les deux variantes d'intro : cinématique BD et intro animée.
                return ['introBDCinematic', 'intro2Overlay'].some(id => {
                    const el = document.getElementById(id);
                    if (!el || el.classList.contains('hidden')) return false;
                    const cs = getComputedStyle(el);
                    return cs.display !== 'none' && cs.visibility !== 'hidden'
                        && parseFloat(cs.opacity || '1') > 0.05;
                });
            }

            function init() {
                audioEl = document.getElementById('bgMusic');
                // Piste de la mappe réglée dans l'éditeur, s'il y en a une.
                if (audioEl && _url('mappe')) audioEl.src = _url('mappe');
                btn     = document.getElementById('bgMusicToggle');
                if (!audioEl || !btn) return;

                const v = parseFloat(_read(KEY_VOLUME));
                volume = (isFinite(v) && v >= 0 && v <= 1) ? v : VOL_DEFAULT;
                audioEl.volume = volume;
                enabled = (_read(KEY_ENABLED) !== 'false');   // ON par défaut
                updateUI();

                // Politique autoplay : rien ne démarre sans geste du joueur.
                if (enabled) {
                    pendingStart = true;
                    _armFirstTap();
                }

                document.addEventListener('visibilitychange', _visibility);
                _setupDucking();
            }

            // Volume cible du moment : atténué si une entrée du carnet joue.
            function _target() {
                if (suspendu) return 0;
                const v = volume * _facteur();
                return ducked ? v * DUCK_RATIO : v;
            }

            // Réglage depuis le panneau paramètres.
            function setVolume(v) {
                volume = Math.max(0, Math.min(1, parseFloat(v) || 0));
                _write(KEY_VOLUME, String(volume));
                if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
                if (audioEl) audioEl.volume = _target();
            }

            // Recale le curseur du panneau paramètres à son ouverture.
            function syncSettings() {
                const pct    = Math.round(volume * 100);
                const slider = document.getElementById('settingsVolumeSlider');
                const val    = document.getElementById('settingsVolumeVal');
                if (slider) slider.value = pct;
                if (val)    val.textContent = pct + ' %';
                if (btn)    updateUI();
            }

            // Démarrage explicite — appelé en fin de cinématique d'intro
            function start() {
                if (!audioEl || !enabled) return;
                _demarre = true;
                if (suspendu) return;
                audioEl.muted = false;
                audioEl.volume = _target();
                audioEl.play().then(function () { pendingStart = false; }).catch(function () {});
            }

            function _armFirstTap() {
                document.addEventListener('click',      _firstTap, { once: true, capture: true });
                document.addEventListener('touchstart', _firstTap, { once: true, capture: true });
            }

            // Reprise au premier geste — pour une partie déjà entamée, où la
            // cinématique ne rejoue pas. La vérification se fait ICI et non à
            // l'init : au démarrage, la cinématique n'est pas encore à l'écran
            // (elle est lancée après un délai), donc l'init ne peut pas savoir.
            // Un clic pendant la cinématique ne démarre rien et réarme l'écoute :
            // le démarrage appartient au bouton « Commencer l'aventure ».
            function _firstTap() {
                if (!pendingStart || !enabled) return;
                if (_introPlaying()) { _armFirstTap(); return; }
                // Nouvelle partie (intro pas encore vue) : la musique attend le
                // début de l'animation d'onboarding (startIntroBD). Ce premier
                // geste sert seulement à déverrouiller l'audio, en silence (iOS
                // refuse une lecture lancée hors geste).
                if (typeof _introBDSeen !== 'undefined' && !_introBDSeen) {
                    audioEl.muted = true;
                    audioEl.play().then(function () { if (!_demarre) audioEl.pause(); audioEl.muted = false; })
                        .catch(function () { audioEl.muted = false; });
                    return;
                }
                audioEl.volume = _target();
                audioEl.play().then(function () { pendingStart = false; }).catch(function () {});
            }

            function toggle() {
                enabled = !enabled;
                _write(KEY_ENABLED, String(enabled));
                updateUI();
                if (enabled) {
                    // Reprise déjà atténuée si une entrée du carnet joue
                    audioEl.volume = _target();
                    if (!suspendu) audioEl.play().catch(function () {});
                    pendingStart = false;
                } else {
                    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
                    audioEl.pause();   // pause, pas stop : la reprise se fait en place
                }
            }

            function updateUI() {
                btn.classList.toggle('on', enabled);
                btn.setAttribute('aria-label', enabled ? 'Désactiver la musique' : 'Activer la musique');
                // Curseur de volume grisé quand la musique est coupée
                const row = document.getElementById('settingsVolumeRow');
                if (row) row.classList.toggle('disabled', !enabled);
            }

            function _visibility() {
                if (!enabled) return;
                if (document.hidden) audioEl.pause();
                else if (!pendingStart && !suspendu) audioEl.play().catch(function () {});
            }

            function _fadeTo(target, ms) {
                if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
                if (!enabled) { audioEl.volume = target; return; }   // OFF : rien à entendre
                const from  = audioEl.volume;
                const delta = target - from;
                const steps = 20;
                let n = 0;
                fadeTimer = setInterval(function () {
                    n++;
                    audioEl.volume = Math.max(0, Math.min(1, from + delta * (n / steps)));
                    if (n >= steps) {
                        clearInterval(fadeTimer);
                        fadeTimer = null;
                        audioEl.volume = target;
                    }
                }, ms / steps);
            }

            // Écoute passive des entrées audio du carnet : on ne touche pas à
            // leur logique. `play`/`pause`/`ended` ne bouillonnent pas, d'où la
            // capture sur document. Sans entrée audio, ce hook ne fait rien.
            function _setupDucking() {
                function isJournalAudio(el) {
                    return el && el.tagName === 'AUDIO' && el.id !== 'vrLectAmbiance' && el.closest && el.closest('.jsb-audio, .vr-lecteur');
                }
                document.addEventListener('play', function (e) {
                    if (!isJournalAudio(e.target)) return;
                    ducked = true;
                    _fadeTo(_target(), FADE_DOWN);
                }, true);
                ['pause', 'ended'].forEach(function (evt) {
                    document.addEventListener(evt, function (e) {
                        if (!isJournalAudio(e.target)) return;
                        ducked = false;
                        _fadeTo(_target(), FADE_UP);
                    }, true);
                });
            }

            // Grappe (planche des médias) : la musique du jeu se tait en fondu, les
            // médias ont leur propre ambiance ; elle reprend à la sortie (David, 03/11).
            let suspendu = false;
            function suspendre(on) {
                on = !!on;
                if (on === suspendu) return;
                suspendu = on;
                if (!audioEl || !enabled) return;
                if (on) {
                    _fadeTo(0, FADE_DOWN);
                    setTimeout(function () { if (suspendu) audioEl.pause(); }, FADE_DOWN + 60);
                } else {
                    audioEl.volume = 0;
                    audioEl.play().then(function () { pendingStart = false; }).catch(function () {});
                    _fadeTo(_target(), FADE_UP);
                }
            }

            // ── Piste par écran ──
            let ecran = 'mappe';
            const _musiques = () => (window.CONTENU && CONTENU.MUSIQUES) || {};
            function _reglage(m) {
                const M = _musiques();
                return (M[m] && M[m].url) ? M[m] : (M.mappe && M.mappe.url ? M.mappe : null);
            }
            function _url(m) { const r = _reglage(m); return r ? r.url : null; }
            function _facteur() {
                const r = _reglage(ecran);
                return (r && r.volume != null) ? Math.max(0, Math.min(1, Number(r.volume))) : 1;
            }
            // Écran au premier plan, du plus prioritaire au moins prioritaire.
            function _ecranVisible() {
                if (_introPlaying()) return 'intro';
                const montre = (id) => { const el = document.getElementById(id); return !!(el && el.classList.contains('show')); };
                if (montre('journalScreen')) return 'carnet';
                if (montre('voutV2Screen')) return 'explorium';
                if (montre('collectionsPanel')) return 'collection';
                if (montre('studioScreen')) return 'qg';
                return 'mappe';
            }
            let changeEnCours = false;
            function _suivreEcran() {
                if (!audioEl || changeEnCours) return;
                const m = _ecranVisible();
                if (m === ecran) return;
                const avant = _url(ecran), apres = _url(m);
                ecran = m;
                if (avant === apres) { if (enabled && !suspendu) _fadeTo(_target(), FADE_UP); return; }
                const joue = enabled && !suspendu && !audioEl.paused;
                if (!apres) {                                   // écran (et mappe) sans musique : silence
                    if (joue) { _fadeTo(0, FADE_DOWN); setTimeout(function () { if (!_url(ecran)) audioEl.pause(); }, FADE_DOWN + 60); }
                    return;
                }
                if (!joue) { audioEl.src = apres; return; }     // reprendra sur la bonne piste
                changeEnCours = true;
                _fadeTo(0, FADE_DOWN);
                setTimeout(function () {
                    audioEl.src = apres;
                    audioEl.volume = 0;
                    audioEl.play().catch(function () {});
                    _fadeTo(_target(), FADE_UP * 1.5);
                    changeEnCours = false;
                }, FADE_DOWN + 60);
            }
            setInterval(_suivreEcran, 600);

            return { init: init, toggle: toggle, start: start,
                     setVolume: setVolume, syncSettings: syncSettings,
                     suspendre: suspendre,
                     isEnabled: function () { return enabled; },
                     volume: function () { return volume; } };
        })();

