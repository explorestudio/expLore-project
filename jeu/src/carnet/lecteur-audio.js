        // ══════════════════════════════════════════════════════════════
        // Lecteur audio du carnet
        // Aucun autoplay : la lecture ne part que sur tap explicite.
        // ══════════════════════════════════════════════════════════════
        function _jsbIconPlay() {
            return '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">'
                 + '<path d="M8 5v14l11-7z"/></svg>';
        }
        function _jsbIconPause() {
            return '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">'
                 + '<path d="M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z"/></svg>';
        }
        // Durée manquante ou pas encore lue → `--:--`
        function _jsbFmt(sec) {
            if (!isFinite(sec) || sec < 0) return '--:--';
            const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
            return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
        }

        // La classe voyage aussi sur la page : c'est elle qui porte la
        // pastille cassette à animer.
        function _jsbAudioMark(box, on) {
            if (!box) return;
            box.classList.toggle('playing', on);
            const page = box.closest('.jsb-page');
            if (page) page.classList.toggle('jrn-playing', on);
        }

        function _jsbAudioReset(box) {
            if (!box) return;
            _jsbAudioMark(box, false);
            const btn = box.querySelector('.jsb-audio-play');
            if (btn) btn.innerHTML = _jsbIconPlay();
        }

        function _jsbInitAudio(root) {
            (root || document).querySelectorAll('.jsb-audio').forEach(function (box) {
                if (box.dataset.jsbReady) return;
                box.dataset.jsbReady = '1';

                const audio = box.querySelector('audio');
                const btn   = box.querySelector('.jsb-audio-play');
                const time  = box.querySelector('.jsb-audio-time');
                if (!audio || !btn) return;
                const dur = function () { return _jsbFmt(audio.duration); };

                // Galettes de bande : leur rayon suit la progression réelle de la
                // lecture — la bobine gauche se vide pendant que la droite se
                // remplit, comme sur une vraie K7. Pas d'animation en boucle : ce
                // qu'on voit correspond à où on en est.
                const packL = box.querySelector('.jsb-cass-pack--l');
                const packR = box.querySelector('.jsb-cass-pack--r');
                const spools = function (p) {
                    if (!packL || !packR) return;
                    // RMAX plafonné pour que la galette reste dans la fenêtre
                    // sombre de la cassette (rect y=30..58, centre 44)
                    const RMIN = 7.5, RMAX = 13.5;
                    const q = Math.min(1, Math.max(0, isFinite(p) ? p : 0));
                    packL.setAttribute('r', (RMAX - (RMAX - RMIN) * q).toFixed(2));
                    packR.setAttribute('r', (RMIN + (RMAX - RMIN) * q).toFixed(2));
                };
                const progress = function () {
                    return audio.duration > 0 ? audio.currentTime / audio.duration : 0;
                };

                // Fichier absent (404) : bouton désactivé, l'entrée reste lisible.
                // On trace l'URL réellement demandée : un chemin cassé est
                // indiscernable d'un codec refusé sans ça.
                audio.addEventListener('error', function () {
                    btn.disabled = true;
                    _jsbAudioReset(box);
                    if (time) time.textContent = '[audio indisponible]';
                    console.error('[carnet] audio illisible :', audio.currentSrc || audio.src,
                        '— code', audio.error ? audio.error.code : '?');
                });
                audio.addEventListener('loadedmetadata', function () {
                    if (time) time.textContent = '00:00 / ' + dur();
                    spools(0);
                });
                audio.addEventListener('timeupdate', function () {
                    if (time) time.textContent = _jsbFmt(audio.currentTime) + ' / ' + dur();
                    spools(progress());
                });
                audio.addEventListener('ended', function () {
                    audio.currentTime = 0;
                    _jsbAudioReset(box);
                    if (time) time.textContent = '00:00 / ' + dur();
                    spools(0);
                });

                function toggle(e) {
                    if (e) e.stopPropagation();
                    if (!audio.paused) { audio.pause(); _jsbAudioReset(box); return; }
                    // Une seule piste à la fois
                    document.querySelectorAll('.jsb-audio audio').forEach(function (other) {
                        if (other !== audio && !other.paused) {
                            other.pause();
                            _jsbAudioReset(other.closest('.jsb-audio'));
                        }
                    });
                    const p = audio.play();
                    if (p && p.then) {
                        p.then(function () {
                            _jsbAudioMark(box, true);
                            btn.innerHTML = _jsbIconPause();
                        }).catch(function (err) {
                            btn.disabled = true;
                            if (time) time.textContent = '[audio indisponible]';
                            console.error('[carnet] lecture refusée :', audio.currentSrc || audio.src, err);
                        });
                    } else {
                        _jsbAudioMark(box, true);
                        btn.innerHTML = _jsbIconPause();
                    }
                }

                btn.addEventListener('click', toggle);
                // La cassette est le premier objet que l'œil vise dans l'encart :
                // la laisser inerte oblige à viser le petit bouton rond à côté.
                const cass = box.querySelector('.jsb-cassette');
                if (cass) cass.addEventListener('click', toggle);
            });
        }

