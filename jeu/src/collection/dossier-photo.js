        // ══════════════════════════════════════════════════════════════
        // Dossier photo : consultation d'une entrée illustrée, une image
        // à la fois, navigation par swipe / flèches / pastilles.
        // ══════════════════════════════════════════════════════════════
        let _jsbDsrData = {};   // clé d'entrée → { title, sub, photos: [...] }
        let _jsbDsrKey  = '';
        let _jsbDsrIdx  = 0;

        // Profondeur visible de la pile : au-delà, les tirages sont éteints.
        const _JSB_PILE_DEPTH = 3;
        let _jsbDsrBusy = false;

        function _jsbDsrSlides() {
            const t = document.getElementById('jsbDsrTrack');
            return t ? Array.prototype.slice.call(t.children) : [];
        }

        function openJsbDossier(key, startIdx) {
            const data = _jsbDsrData[key];
            const ov   = document.getElementById('jsbDossier');
            if (!data || !ov) return;

            _jsbDsrKey  = key;
            _jsbDsrIdx  = Math.min(Math.max(0, startIdx || 0), data.photos.length - 1);
            _jsbDsrBusy = false;

            // Titre seul : le rappel de l'arc (« Arc I · … ») figure déjà sur la
            // page du carnet d'où l'on vient, il alourdissait la visionneuse.
            document.getElementById('jsbDsrTitle').innerHTML = _jsbEsc(data.title);

            const track = document.getElementById('jsbDsrTrack');
            track.innerHTML = data.photos.map(function (p) {
                return '<div class="jsb-dsr-slide' + (p.src ? '' : ' miss') + '">'
                     + (p.src
                        ? '<img src="' + _jsbEsc(p.src) + '" alt="" onerror="this.style.display=&#39;none&#39;;'
                          + 'this.parentNode.classList.add(&#39;miss&#39;);">'
                        : '')
                     + '<div class="jsb-dsr-missing">Image à venir</div>'
                     + _jsbDsrHotLayer(p)
                     + '</div>';
            }).join('');

            document.getElementById('jsbDsrDots').innerHTML = data.photos.map(function (p, i) {
                return '<span class="jsb-dsr-dot" onclick="jsbDossierAt(' + i + ')"></span>';
            }).join('');

            // La couche de cartouches ne peut se caler qu'une fois la photo
            // mesurée : au chargement du fichier, ou tout de suite s'il est
            // déjà en cache.
            Array.prototype.forEach.call(track.querySelectorAll('img'), function (im) {
                if (im.complete) _jsbDsrFitHot(im.parentNode);
                else im.addEventListener('load', function () { _jsbDsrFitHot(im.parentNode); }, { once: true });
            });

            _jsbDsrBind();
            _jsbDsrRender(true);
            ov.classList.add('open');
        }

        // Couche de cartouches d'une vue de la visionneuse : traits de rappel,
        // points de visée, plaques — exactement les trois couches de la page.
        function _jsbDsrHotLayer(p) {
            const hs = p.hotspots || [];
            if (!hs.length) return '';
            let h = '<div class="jsb-dsr-hot">';
            // Comme en page : ce que le tirage porte déjà (gabarit `w`/`h`) n'est
            // pas redessiné, seulement rendu touchable.
            const toDraw = hs.filter(function (s) { return !s.w; });
            if (toDraw.length) {
                h += '<svg class="jsb-hot-leads" viewBox="0 0 100 100" '
                   +   'preserveAspectRatio="none" aria-hidden="true">';
                toDraw.forEach(function (s) {
                    h += '<line x1="' + s.lx + '" y1="' + s.ly + '" '
                       +       'x2="' + s.x  + '" y2="' + s.y  + '" '
                       +       'vector-effect="non-scaling-stroke"/>';
                });
                h += '</svg>';
                toDraw.forEach(function (s) {
                    h += '<span class="jsb-hot-pin" aria-hidden="true" '
                       +   'style="--hx:' + (s.x / 100) + ';--hy:' + (s.y / 100) + ';"></span>';
                });
            }
            hs.forEach(function (s, i) {
                // `stopPropagation` : toucher une plaque ne doit pas fermer la
                // visionneuse ni faire tourner la pile.
                h += _jsbHotBtn(s, 'jsbDsrHotPick(this,' + i + ')');
            });
            return h + '</div>';
        }

        // Cale la couche sur la boîte réelle du tirage. `offsetLeft/Top` sont
        // relatifs au slide (seul ancêtre positionné) et ignorent la transformée
        // de la pile — ce sont bien des valeurs de mise en page.
        function _jsbDsrFitHot(slide) {
            if (!slide) return;
            const layer = slide.querySelector('.jsb-dsr-hot');
            const img   = slide.querySelector('img');
            if (!layer || !img || !img.offsetWidth) return;
            layer.style.left   = img.offsetLeft   + 'px';
            layer.style.top    = img.offsetTop    + 'px';
            layer.style.width  = img.offsetWidth  + 'px';
            layer.style.height = img.offsetHeight + 'px';
        }

        // Un cartouche touché : il devient le seul actif et sa légende remplace
        // celle de la vue. Retouché, on revient à la légende d'origine — on ne
        // reste pas coincé sur un détail après l'avoir lu.
        function jsbDsrHotPick(el, idx) {
            const layer = el.parentNode;
            const was   = el.classList.contains('on');
            Array.prototype.forEach.call(layer.querySelectorAll('.jsb-hot'),
                function (b) { b.classList.remove('on'); });
            if (!was) el.classList.add('on');
            layer.classList.add('touched');

            const cap  = document.getElementById('jsbDsrCaption');
            const data = _jsbDsrData[_jsbDsrKey];
            const p    = data && data.photos[_jsbDsrIdx];
            if (!cap || !p) return;
            const s = was ? null : (p.hotspots || [])[idx];
            if (!s) { cap.textContent = p.caption || ''; return; }
            // Libellé, tiret et texte dans trois nœuds distincts : la table I18N
            // indexe des chaînes entières, un « — » collé au texte en ferait une
            // clé introuvable.
            cap.innerHTML = '<b>' + _jsbEsc(s.label) + '</b>'
                          + '<i class="jsb-hot-sep">—</i>'
                          + '<span>' + _jsbEsc(s.text) + '</span>';
        }

        function closeJsbDossier(e) {
            if (e && e.target && e.target.id !== 'jsbDossier'
                && !e.target.classList.contains('jsb-dsr-close')) return;
            const ov = document.getElementById('jsbDossier');
            if (ov) ov.classList.remove('open');
        }

        function jsbDossierGo(delta) { _jsbDsrShift(delta > 0 ? 1 : -1); }

        // Saut direct depuis une pastille : pas d'envoi sous la pile, on
        // recompose simplement l'ordre.
        function jsbDossierAt(i) {
            const data = _jsbDsrData[_jsbDsrKey];
            if (!data || _jsbDsrBusy) return;
            const n = data.photos.length;
            _jsbDsrIdx = ((i % n) + n) % n;
            _jsbDsrRender();
        }

        // Place chaque tirage selon son rang dans la pile : 0 = dessus.
        // `instant` repositionne sans transition — c'est ce qui permet à la
        // photo qui vient de sortir de réapparaître au fond sans la voir voler
        // en travers de l'écran.
        function _jsbDsrRender(instant) {
            const data = _jsbDsrData[_jsbDsrKey];
            if (!data) return;
            const n = data.photos.length;
            _jsbDsrSlides().forEach(function (el, i) {
                const p = (i - _jsbDsrIdx + n) % n;
                if (instant) el.style.transition = 'none';
                el.style.zIndex    = String(n - p);
                el.style.opacity   = p > _JSB_PILE_DEPTH ? '0' : '1';
                el.style.transform = 'translate(' + (p * 7) + 'px,' + (p * 5) + 'px) '
                                   + 'rotate(' + (p * -1.7) + 'deg) '
                                   + 'scale(' + (1 - p * 0.035).toFixed(3) + ')';
                if (instant) { void el.offsetWidth; el.style.transition = ''; }
            });
            _jsbDsrSync(_jsbDsrIdx);
        }

        // Légende et pastilles — mises à jour dès le départ du geste, sans
        // attendre la fin de l'animation.
        function _jsbDsrSync(idx) {
            const data = _jsbDsrData[_jsbDsrKey];
            if (!data) return;
            // Changement de vue : les cartouches actifs se relâchent et la
            // légende repart de celle de la photo.
            document.querySelectorAll('#jsbDsrTrack .jsb-hot.on')
                .forEach(function (b) { b.classList.remove('on'); });
            const cap = document.getElementById('jsbDsrCaption');
            if (cap) cap.textContent = data.photos[idx].caption || '';
            const dots = document.querySelectorAll('#jsbDsrDots .jsb-dsr-dot');
            dots.forEach(function (d, i) { d.classList.toggle('on', i === idx); });
        }

        // Avancer : le tirage du dessus part sur le côté, puis revient au fond
        // de la pile. Reculer : celui du fond revient sur le dessus par le même
        // chemin, à l'envers. La pile boucle — pas de fin de course.
        function _jsbDsrShift(dir) {
            const data = _jsbDsrData[_jsbDsrKey];
            if (!data || _jsbDsrBusy) return;
            const n = data.photos.length;
            if (n < 2) { _jsbDsrRender(); return; }
            const slides = _jsbDsrSlides();
            const target = (_jsbDsrIdx + dir + n) % n;
            _jsbDsrSync(target);

            if (dir > 0) {
                const top = slides[_jsbDsrIdx];
                _jsbDsrBusy = true;
                top.classList.remove('dragging');
                top.style.transform = 'translateX(-125%) rotate(-9deg)';
                top.style.opacity   = '0.2';
                setTimeout(function () {
                    _jsbDsrIdx  = target;
                    _jsbDsrRender(true);
                    _jsbDsrBusy = false;
                }, 300);
            } else {
                // Le tirage visé est reposé hors champ sans transition, puis
                // ramené sur le dessus : l'inverse exact de la sortie.
                const back = slides[target];
                back.style.transition = 'none';
                back.style.zIndex     = String(n + 1);
                back.style.opacity    = '0.2';
                back.style.transform  = 'translateX(-125%) rotate(-9deg)';
                void back.offsetWidth;
                back.style.transition = '';
                _jsbDsrIdx = target;
                _jsbDsrRender();
            }
        }

        // Swipe horizontal — lié une seule fois à l'ouverture du premier dossier
        function _jsbDsrBind() {
            const stage = document.getElementById('jsbDsrStage');
            if (!stage || stage.dataset.jsbBound) return;
            stage.dataset.jsbBound = '1';

            let x0 = 0, dx = 0, active = false, top = null;

            stage.addEventListener('touchstart', function (e) {
                if (e.touches.length !== 1 || _jsbDsrBusy) return;
                top = _jsbDsrSlides()[_jsbDsrIdx];
                if (!top) return;
                active = true; x0 = e.touches[0].clientX; dx = 0;
                top.classList.add('dragging');
            }, { passive: true });

            stage.addEventListener('touchmove', function (e) {
                if (!active || !top) return;
                dx = e.touches[0].clientX - x0;
                // Le tirage suit le doigt et pivote un peu : on sent qu'on
                // déplace une feuille, pas qu'on fait défiler un rail.
                top.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 24).toFixed(2) + 'deg)';
            }, { passive: true });

            stage.addEventListener('touchend', function () {
                if (!active) return;
                active = false;
                if (top) top.classList.remove('dragging');
                const seuil = Math.min(60, (stage.offsetWidth || 300) * 0.22);
                if (Math.abs(dx) > seuil) _jsbDsrShift(dx < 0 ? 1 : -1);
                else _jsbDsrRender();
                top = null;
            });
        }

        // Rotation de l'écran ou fenêtre redimensionnée : la photo change de
        // taille, la couche de cartouches doit la suivre.
        window.addEventListener('resize', function () {
            const ov = document.getElementById('jsbDossier');
            if (!ov || !ov.classList.contains('open')) return;
            _jsbDsrSlides().forEach(_jsbDsrFitHot);
        });

        // Clavier (desktop) : Échap ferme, flèches naviguent
        document.addEventListener('keydown', function (e) {
            const ov = document.getElementById('jsbDossier');
            if (!ov || !ov.classList.contains('open')) return;
            if (e.key === 'Escape')          { closeJsbDossier(); e.stopPropagation(); }
            else if (e.key === 'ArrowRight') { jsbDossierGo(1); }
            else if (e.key === 'ArrowLeft')  { jsbDossierGo(-1); }
        });

        // ==================== JOURNAL ====================

        let journalOpenedFromCollections = false;
        let journalOpenedFromBag = false;
        let journalOpenedFromCardDetail = false;
        let cardDetailOpenedFromBag = false;
        let _cardDetailSource = null; // 'bag' | 'collections' | 'mindmap' | 'reveal' | null

        function openJournalScreen(maxLevel) {
            if (!selectedCard) return;
            _cacherConsoles();   // cf. _isAnyScreenOpen
            _obOnOpenJournal();
            journalOpenedFromCollections = document.getElementById('collectionsPanel')?.classList.contains('show') ?? false;
            journalOpenedFromBag = document.getElementById('bagScreen')?.classList.contains('show') ?? false;
            journalOpenedFromCardDetail = !journalOpenedFromCollections && !journalOpenedFromBag &&
                (document.getElementById('cardDetailView')?.classList.contains('show') ?? false);
            document.getElementById('journalScreenCardName').textContent = selectedCard.name;
            document.getElementById('journalScreenCardType').textContent = selectedCard.type;
            const bhn = document.getElementById('journalBioHeaderName');
            const bht = document.getElementById('journalBioHeaderType');
            if (bhn) bhn.textContent = selectedCard.name;
            if (bht) bht.textContent = selectedCard.type;
            document.getElementById('journalTabBtn').classList.remove('journal-tab-blink', 'has-new');
            window._journalSessionDelta = 0; // Reset delta de session
            restoreJournalState(selectedCard.id, maxLevel);
            document.getElementById('journalScreen').classList.add('show');
            renderEchoInventory();
            renderJournalBio();
            // Animer toutes les entrées non-vues accumulées
            const cardId = selectedCard.id;
            const entries = cardJournalEntries[cardId] || [];
            const hasNew = entries.some(e => e._isNew);
            if (hasNew) {
                setTimeout(() => {
                    animateLastJournalEntry();
                    // Marquer toutes comme vues
                    entries.forEach(e => { delete e._isNew; });
                    saveProgress();
                }, 300);
            }
        }

        const OVERLAY_COLORS = [
            'linear-gradient(180deg, #10B981 0%, #059669 100%)',
            'linear-gradient(180deg, #3B82F6 0%, #2563EB 100%)',
            'linear-gradient(180deg, #F59E0B 0%, #D97706 100%)'
        ];

        function resetJournalOverlays() {
            // Les overlays sont maintenant des wrappers dans renderJournalBio — rien à reset ici
            ['journalBtn1','journalBtn2','journalBtn3'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });
        }

        function restoreJournalState(cardId, maxLevel) {
            resetJournalOverlays();
            renderJournalBio(); // overlays déduits du niveau courant
        }

        function journalBackBtn() {
            closeJournalScreen();
        }

        function closeJournalScreen() {
            document.getElementById('journalScreen').classList.remove('show');
            if (typeof _obGuide === 'object' && _obGuide.active) {
                // Sortie faite : l'anneau n'a plus à montrer la vignette de la carte,
                // il peut reprendre l'arbitrage normal de l'étape courante.
                _obJournalBackSeen = true;
                try { saveProgress(); } catch (e) {}
                setTimeout(() => _obGuideRefresh(), 120);
                // Il a fini de lire : c'est maintenant qu'on peut l'envoyer à
                // l'échoppe, pas à l'ouverture (cf. _obJournalExitHint).
                if (typeof _obJournalExitHint === 'function') setTimeout(_obJournalExitHint, 320);
            }

            // Capturer le delta avant de réinitialiser
            const delta = window._journalSessionDelta || 0;
            const cardId = selectedCard ? selectedCard.id : null;
            window._journalSessionDelta = 0;
            window._pendingRevealDialogue = null;

            if (journalOpenedFromBag) {
                journalOpenedFromBag = false;
                document.getElementById('cardDetailView').classList.add('show');
            } else if (journalOpenedFromCardDetail) {
                journalOpenedFromCardDetail = false;
                document.getElementById('cardDetailView').classList.add('show');
            } else if (!journalOpenedFromCollections) {
                document.getElementById('cardDetailView').classList.remove('show');
                selectedCard = null;
            }

            // Couche 3 — bulle automatique selon delta, si on revient sur une fiche carte
            if (delta > 0 && cardId && selectedCard && selectedCard.id === cardId) {
                const entries  = cardJournalEntries[cardId] || [];
                const total    = entries.length;
                const revealed = entries.filter(e => e._revealed).length;
                _triggerLayer3(cardId, delta, revealed, total);
            }
            // Section 23 : retour sur la fiche, chapitre plein et tout dévoilé ?
            if (selectedCard) setTimeout(() => { try { updateCardLevelDisplay(); } catch (e) {} }, 400);
        }

        // ==================== STUDIO ====================

        const STUDIO_ITEMS = {
            window: {
                icon: '🖼️',
                name: 'Fenêtre magique',
                desc: 'Une fenêtre qui s\'ouvre sur des panoramas de Lyon à travers les âges. La lumière qui en filtre change selon l\'heure.'
            },
            bookshelf: {
                icon: '📚',
                name: 'Bibliothèque',
                desc: 'Remplie de volumes sur l\'histoire de Lyon. Chaque carte collectée y ajoute un nouveau chapitre.'
            },
            desk: {
                icon: '🗃️',
                name: 'Bureau de recherche',
                desc: 'Vos notes et cartes d\'exploration s\'y accumulent. Un endroit idéal pour organiser vos découvertes.'
            },
            chest: {
                icon: '💎',
                name: 'Coffre aux merveilles',
                desc: 'Un coffre mystérieux qui contient vos plus précieux artefacts. Il grandit à mesure que vous collectez.'
            },
            plant: {
                icon: '🌿',
                name: 'Plante mémorielle',
                desc: 'Une plante rare qui fleurit chaque fois que vous débloquez un nouveau contenu dans vos carnets.'
            },
            armchair: {
                icon: '💺',
                name: 'Fauteuil de lecture',
                desc: 'Un fauteuil confortable pour relire vos carnets et méditer sur vos découvertes lyonnaises.'
            },
            lamp: {
                icon: '🕯️',
                name: 'Lampe à mémoire',
                desc: 'Sa lumière s\'intensifie avec chaque poussière mémorielle collectée. Elle illumine vos souvenirs.'
            },
            frames: {
                icon: '🖼️',
                name: 'Cadres d\'exposition',
                desc: 'Trois cadres où accrocher l\'illustration des cartes que vous possédez. À vous de choisir ce qui vous représente.'
            },
            plaque: {
                icon: '🪧',
                name: 'Plaques de rue',
                desc: 'Les plaques relevées au fil de vos marches dans Lyon. Chaque nom de rue est une couche d\'histoire.'
            },
            season: {
                icon: '📗',
                name: 'Livre de Saison',
                desc: 'L\'archive de vos Cartes Mentales et des médias qui leur sont associés, saison après saison.'
            },
            sofa: {
                icon: '🛋️',
                name: 'Canapé',
                desc: 'De quoi s\'asseoir un moment. Les visiteurs de passage y prendront place, quand le studio s\'ouvrira aux autres.'
            },
            mirror: {
                icon: '🔮',
                name: 'Miroir de réflexion',
                desc: 'Reflète les échos que vous avez récoltés. Regardez-y pour voir les connexions entre vos cartes.'
            },
            globe: {
                icon: '🌍',
                name: 'Globe de Lyon',
                desc: 'Retourne à la carte d\'exploration. Tous vos points d\'intérêt y sont marqués en lumière.'
            },
            arch: {
                icon: '🌀',
                name: 'Arche de retour',
                desc: 'Un portail magique qui vous ramène à la carte d\'exploration de Lyon.'
            },
            harp: {
                icon: '🎵',
                name: 'Harpe lyonnaise',
                desc: 'Joue les mélodies associées à vos cartes de type Arts. Chaque note est un souvenir.'
            },
            cauldron: {
                icon: '💧',
                name: 'Chaudron alchimique',
                desc: 'Permet de fusionner des poussières mémorielles pour créer des échos rares. En cours de développement...'
            }
        };

        let studioOwnedItems = ['window', 'bookshelf', 'desk', 'chest', 'plant', 'armchair', 'lamp', 'globe'];

        // ── Avatar Studio — déplacement au tap ──
        // Position de départ, en coordonnées SVG de la pièce (cf. le
        // référentiel dimétrique noté dans #studioSvg) : devant le bureau.
        let _studioAvatarX = 128;
        let _studioAvatarY = 227;
        let _studioWalkAnim = null;

        function initStudioAvatar() {
            const svg = document.getElementById('studioSvg');
            if (!svg || svg._avatarListened) return;
            svg._avatarListened = true;
            svg.addEventListener('click', (e) => {
                // getScreenCTM tient compte du viewBox ET du letterboxing de
                // preserveAspectRatio. L'ancien calcul divisait par la hauteur
                // de l'élément (650 px) au lieu de celle du dessin (361 px) :
                // la cible verticale était fausse d'un facteur 1,8.
                const ctm = svg.getScreenCTM();
                if (!ctm) return;
                const pt = svg.createSVGPoint();
                pt.x = e.clientX; pt.y = e.clientY;
                const loc = pt.matrixTransform(ctm.inverse());
                const targetX = loc.x, targetY = loc.y;
                // Le clic est ramené dans le sol via le repère de la pièce :
                // on repasse en mètres (projection inverse), on borne, puis on
                // reprojette. Un rectangle d'écran ne collait pas au losange.
                const mx = (targetX - 200) / 40, my = (targetY - 147) / 20;
                let wx = (my + mx) / 2, wy = (my - mx) / 2;
                wx = Math.max(0.70, Math.min(4.00, wx));   // marge contre les murs
                wy = Math.max(0.70, Math.min(2.85, wy));   // s'arrête devant le canapé
                studioWalkTo(200 + 40 * (wx - wy), 147 + 20 * (wx + wy));
            });
        }

        function studioWalkTo(tx, ty) {
            const avatar = document.getElementById('studioPlayerAvatar');
            if (!avatar) return;
            if (_studioWalkAnim) cancelAnimationFrame(_studioWalkAnim);
            avatar.classList.add('studio-walking');

            const duration = Math.max(200, Math.hypot(tx - _studioAvatarX, ty - _studioAvatarY) * 6);
            const startX = _studioAvatarX, startY = _studioAvatarY;
            const startTime = performance.now();
            const goLeft = tx < startX;

            function step(now) {
                const t = Math.min(1, (now - startTime) / duration);
                const ease = t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
                _studioAvatarX = startX + (tx - startX) * ease;
                _studioAvatarY = startY + (ty - startY) * ease;
                // Tout dans l'attribut SVG — pas de style.transform
                const flip = goLeft ? `scale(-1,1) translate(${-_studioAvatarX * 2 - 0},0)` : '';
                avatar.setAttribute('transform',
                    goLeft
                        ? `translate(${_studioAvatarX},${_studioAvatarY}) scale(-1,1)`
                        : `translate(${_studioAvatarX},${_studioAvatarY})`
                );
                if (t < 1) {
                    _studioWalkAnim = requestAnimationFrame(step);
                } else {
                    avatar.classList.remove('studio-walking');
                    _studioWalkAnim = null;
                }
            }
            _studioWalkAnim = requestAnimationFrame(step);
        }

        // Dimensions de base de l'avatar
        const AVATAR_BASE_W = 36;
        const AVATAR_BASE_H = 48;

        function updateAvatarScale() {
            if (!map) return;
            const z = map.getZoom();
            // Vue proche (17/11, calée sur des captures de Pokémon GO) : hauteur en
            // part de l'écran, de 5 % au plus loin à 22 % au plus près (taille max,
            // David : 34 % était trop), en progression régulière avec le zoom.
            // Départ (17,5, milieu de la plage) : ≈ 10,5 %.
            // Vue d'ensemble : il suit la carte, comme avant.
            const H = (map.getCanvas() && map.getCanvas().clientHeight) || window.innerHeight;
            const tz = Math.max(0, Math.min(1, (z - CAM_ZOOM_MIN) / (CAM_ZOOM_MAX - CAM_ZOOM_MIN)));
            const scale = (typeof _mapViewMode !== 'undefined' && _mapViewMode === 'close')
                ? 0.05 * H * Math.pow(0.22 / 0.05, tz) / AVATAR_BASE_H
                : Math.pow(2, z - 17);
            const clamped = Math.max(0.3, Math.min(8, scale));
            // Scaler le SVG interne directement — pas le div conteneur
            const svg = document.querySelector('#playerAvatar svg');
            if (svg) {
                const w = Math.round(AVATAR_BASE_W * clamped);
                const h = Math.round(AVATAR_BASE_H * clamped);
                svg.setAttribute('width', w);
                svg.setAttribute('height', h);
            }
            // Ajuster le div conteneur aussi pour l'ancrage MapLibre
            const el = document.getElementById('playerAvatar');
            if (el) {
                const w = Math.round(AVATAR_BASE_W * clamped);
                const h = Math.round(AVATAR_BASE_H * clamped);
                el.style.width  = w + 'px';
                el.style.height = h + 'px';
                // Recalculer l'offset pour garder les pieds au bon endroit
                if (playerMarker) {
                    playerMarker.setOffset([0, -h / 2]);
                }
            }
        }

        function openStudioScreen() {
            if (!uiEstRevele('qg')) return;   // lot 1.1 : pas de QG avant la section 15
            _hideAllNearbyConsoles('studio');
            document.getElementById('studioCardName').textContent = selectedCard ? selectedCard.name : '';
            document.getElementById('studioDustCounter').textContent = memorialDust;
            applyStudioTheme();
            updateStudioLamp();
            document.getElementById('studioScreen').classList.add('show');
            initStudioAvatar();
            setTimeout(initStudioScroll, 60);
            _hubOnOpenQG();
        }

        function closeStudioScreen() {
            _showNearbyConsoles('studio');
            document.getElementById('studioScreen').classList.remove('show');
        }

        // ── Navigation zones studio : swipe + boutons ──
        const _STUDIO_ZONE_LABELS = ['Tes quartiers', "Hall de l'Organisation", "Salle de l'Explorium"];
        let _studioZone = 1;
        let _studioNextZone = null;   // zone d'arrivée imposée à la prochaine ouverture (« Aller au QG »)

        function studioNavTo(dir) {
            _studioZone = Math.max(0, Math.min(2, _studioZone + dir));
            _updateStudioZone(true);
        }

        function _updateStudioZone(animate) {
            const scene = document.querySelector('.studio-scene');
            if (!scene) return;
            if (!animate) scene.classList.add('no-transition');
            const pct = _studioZone * (100 / 3);
            scene.style.transform = `translateX(-${pct}%)`;
            if (!animate) requestAnimationFrame(() => scene.classList.remove('no-transition'));
            // Dots
            [0,1,2].forEach(i => {
                const d = document.getElementById('studioZoneDot' + i);
                if (!d) return;
                d.style.background = i === _studioZone ? 'rgba(255,200,80,0.9)' : 'rgba(255,200,80,0.3)';
                d.style.boxShadow  = i === _studioZone ? '0 0 6px rgba(255,200,80,0.5)' : 'none';
            });
            const lbl = document.getElementById('studioZoneLabel');
            if (lbl) lbl.textContent = _STUDIO_ZONE_LABELS[_studioZone] || '';
            const btnL = document.getElementById('studioNavLeft');
            const btnR = document.getElementById('studioNavRight');
            if (btnL) btnL.classList.toggle('hidden', _studioZone === 0);
            if (btnR) btnR.classList.toggle('hidden', _studioZone === 2);
            _hubRefreshNavHint();
            if (typeof _hubJfArrivee === 'function') _hubJfArrivee();
        }

        function initStudioScroll() {
            _studioZone = _studioNextZone != null ? _studioNextZone : 1;
            _studioNextZone = null;
            _updateStudioZone(false);
            _initStudioSwipe();
        }

        function _initStudioSwipe() {
            const wrapper = document.querySelector('.studio-room-wrapper');
            if (!wrapper || wrapper._swipeInit) return;
            wrapper._swipeInit = true;

            let _startX = 0, _startY = 0, _dragging = false, _moved = false;
            const THRESHOLD = 50; // px minimum pour changer de zone

            function onStart(e) {
                const pt = e.touches ? e.touches[0] : e;
                _startX = pt.clientX;
                _startY = pt.clientY;
                _dragging = true;
                _moved = false;
                wrapper.classList.add('swiping');
            }

            function onMove(e) {
                if (!_dragging) return;
                const pt = e.touches ? e.touches[0] : e;
                const dx = pt.clientX - _startX;
                const dy = pt.clientY - _startY;
                // Annuler si scroll vertical dominant
                if (!_moved && Math.abs(dy) > Math.abs(dx) * 1.5) {
                    _dragging = false;
                    wrapper.classList.remove('swiping');
                    return;
                }
                _moved = true;
                if (e.cancelable) e.preventDefault();
                // Feedback visuel pendant le drag
                const scene = document.querySelector('.studio-scene');
                if (scene) {
                    scene.classList.add('no-transition');
                    const base = _studioZone * (100 / 3);
                    const offset = (dx / wrapper.offsetWidth) * (100 / 3);
                    scene.style.transform = `translateX(calc(-${base}% + ${dx}px))`;
                }
            }

            function onEnd(e) {
                if (!_dragging) return;
                _dragging = false;
                wrapper.classList.remove('swiping');
                const pt = e.changedTouches ? e.changedTouches[0] : e;
                const dx = pt.clientX - _startX;
                const scene = document.querySelector('.studio-scene');
                if (scene) scene.classList.remove('no-transition');
                if (_moved && Math.abs(dx) > THRESHOLD) {
                    studioNavTo(dx < 0 ? 1 : -1);
                } else {
                    _updateStudioZone(true); // snap back
                }
            }

            wrapper.addEventListener('touchstart', onStart, { passive: true });
            wrapper.addEventListener('touchmove',  onMove,  { passive: false });
            wrapper.addEventListener('touchend',   onEnd);
            wrapper.addEventListener('mousedown',  onStart);
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup',   onEnd);
        }

