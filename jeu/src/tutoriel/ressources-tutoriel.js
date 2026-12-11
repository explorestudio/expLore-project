        // ════════════════════════════════════════════════════════════════
        // RESSOURCES DU TUTORIEL — posées près du joueur, toujours
        // ════════════════════════════════════════════════════════════════
        // Les points fixes de Lyon (échoppes, poussière, orbes) sont trop loin d'un
        // joueur qui démarre n'importe où, et le joystick le pose au centre-ville
        // sans rien à portée. Le tutoriel pose donc les siens — une échoppe, un
        // point de poussière, une orbe — au moment de la collecte de la carte, que
        // la géolocalisation soit active ou non. Sans eux, la dotation de départ
        // resserrée (180 poussières, aucune fourniture, aucune orbe) laisserait le
        // joueur en panne sèche au milieu du chapitre.
        //
        // Les trois repères s'écartent du marqueur tutoriel (nord-est) pour qu'on
        // ne les confonde pas : échoppe au sud-est, poussière au nord-ouest, orbe au
        // sud-ouest — tous hors du rayon de collecte, il faut marcher.
        //
        // Positions mémorisées dans la sauvegarde : un rechargement en plein
        // tutoriel ne doit pas les déplacer sous les pieds du joueur.
        let _obTutoSpawn = null;   // { bazar, dust, orb, orb2 : {lat,lng} }

        // Seconde orbe, à l'est : le joueur tient deux cartes pendant le tuto. Si
        // la première orbe part sur celle que le guide ne suit pas, l'autre n'a
        // plus assez d'énergie pour ses 13 doses (2 h d'attente par dose).
        function _obTutoSpawnPoints() {
            // Sauvegarde d'avant la seconde orbe : origine retrouvée par la poussière.
            if (_obTutoSpawn && !_obTutoSpawn.orb2 && _obTutoSpawn.dust) {
                const o = { lat: _obTutoSpawn.dust.lat - 0.00040, lng: _obTutoSpawn.dust.lng + 0.00060 };
                _obTutoSpawn.orb2 = { lat: o.lat + 0.00005, lng: o.lng + 0.00085 };
            }
            if (_obTutoSpawn && !_obTutoSpawn.dust2 && _obTutoSpawn.orb2) _obTutoSpawn.dust2 = _obTutoSpawn.orb2;
            if (_obTutoSpawn) return _obTutoSpawn;
            if (!playerPos) return null;
            _obTutoSpawn = {
                bazar: { lat: playerPos.lat - 0.00055, lng: playerPos.lng + 0.00070 },
                dust:  { lat: playerPos.lat + 0.00040, lng: playerPos.lng - 0.00060 },
                orb:   { lat: playerPos.lat - 0.00050, lng: playerPos.lng - 0.00045 },
                orb2:  { lat: playerPos.lat + 0.00005, lng: playerPos.lng + 0.00085 },
            };
            _obTutoSpawn.dust2 = _obTutoSpawn.orb2;   // second point de poussière (section 8)
            return _obTutoSpawn;
        }

        // Première orbe du tutoriel encore à ramasser (cible de l'anneau).
        function _obTutoOrbSelector() {
            const o = ORB_POINTS.find(o => o.tuto && !collectedOrbs.includes(o.id));
            return o ? (o.id === 'orb_tuto2' ? '#obTutoOrbMarker2' : '#obTutoOrbMarker') : null;
        }

        // Point d'entrée unique : appelé à la collecte de la carte tutoriel, et
        // rejoué au chargement si la partie reprend en plein tutoriel (les
        // marqueurs ne vivent qu'en mémoire).
        function _obSpawnTutorialResources() {
            if (typeof map === 'undefined' || !map) return;
            if (!_obTutoSpawnPoints()) return;
            _obSpawnTutorialBazar();
            // Section 8 (document de dialogues) : deux points de poussière, une
            // orbe, une échoppe. La seconde orbe (orb_tuto2) n'existait que pour
            // l'Office du Tourisme, retiré du tutoriel : sa place sert au second
            // point de poussière.
            _obSpawnTutorialDust('dust_tuto',  'dust',  'obTutoDustMarker',  TUTO_POUSSIERE_POINT);
            _obSpawnTutorialDust('dust_tuto2', 'dust2', 'obTutoDustMarker2', TUTO_POUSSIERE_POINT);
            _obSpawnTutorialOrb('orb_tuto',  'orb',  'obTutoOrbMarker');
            _obMontrerPoiTuto();
            // Aucun calque MapLibre à rallumer ici. Les zones de capture sont
            // dessinées par captureCanvas (cf. _capUpdate / _capDraw), dont la
            // boucle tourne dès _initAppAfterLang et qui connaît déjà la poussière
            // et l'orbe du tutoriel. Les calques 'dust-capture-circles' /
            // 'orb-circles' sont l'ancien rendu, laissé éteint : les rallumer
            // superposait une seconde zone à la première.
            try { updateDustVisibility(); } catch(e) {}
            try { updateOrbVisibility(); } catch(e) {}
            if (typeof _capUpdate === 'function') { try { _capUpdate(); } catch(e) {} }
            try { saveProgress(); } catch (e) {}
        }

        // Lot 2.2 : l'échoppe du tutoriel disparaît une fois le dialogue de
        // sortie (section 10) joué, et n'est plus reposée au rechargement.
        function _echoppeTutoRetirer() {
            if (!_tutoEtat.echoppeRetiree) { _tutoEtat.echoppeRetiree = true; _tutoSauver(); }
            const i = bazarMarkers.findIndex(m => m.bazar && m.bazar.id === 'bazar_tuto');
            if (i >= 0) { try { bazarMarkers[i].marker.remove(); } catch (e) {} bazarMarkers.splice(i, 1); }
            const j = BAZAR_POINTS.findIndex(b => b.id === 'bazar_tuto');
            if (j >= 0) BAZAR_POINTS.splice(j, 1);
            if (currentNearbyBazar && currentNearbyBazar.id === 'bazar_tuto') {
                currentNearbyBazar = null;
                const c = document.getElementById('nearbyBazar');
                if (c) c.classList.add('hidden');
            }
        }

        function _obSpawnTutorialBazar() {
            if (_tutoEtat.echoppeRetiree) return;   // lot 2.2 : déjà retirée
            if (BAZAR_POINTS.some(b => b.id === 'bazar_tuto')) return;   // déjà posée
            const p = _obTutoSpawnPoints();
            if (!p) return;
            const bazar = {
                id: 'bazar_tuto',
                name: 'Échoppe',
                lat: p.bazar.lat,
                lng: p.bazar.lng,
                icon: '🛖',
                // Vidée à la sortie du joueur (cf. echoppeTutoVider) : un rechargement
                // ne doit pas la remplir à nouveau.
                stock: _echoppeTutoPrise ? { pellicules: 0, encre: 0, cassettes: 0 } : { pellicules: 3, encre: 3, cassettes: 3 },
            };
            BAZAR_POINTS.push(bazar);
            // alwaysVisible : les échoppes ordinaires restent masquées jusqu'à la
            // fin du tutoriel, celle-ci doit être visible pendant.
            if (typeof map !== 'undefined' && map) _createBazarMarker(bazar, { alwaysVisible: true });
        }

        // Point de poussière du tutoriel. La marque « tuto » le fait échapper au
        // verrou du terrain (cf. updateDustVisibility, _capUpdate, checkNearbyPOI),
        // et « amount » fixe son rendement : un tirage aléatoire à 25 laisserait le
        // joueur incapable de finir le chapitre.
        // Budget : un chapitre I de carte rare = 13 doses de 20 = 260. Le joueur
        // tient deux cartes (clefs + Office du Tourisme) et peut en nourrir une avant
        // que le guide ne se fixe sur l'autre : jusqu'à 9 doses (180, son énergie
        // pleine). 180 de départ + 300 ici = 480 ≥ 180 + 260 — une carte au niveau 1
        // reste toujours atteignable.
        // Test Bellecour : deux points (section 8) qui se partagent les 300 de
        // l'ancien point unique (TUTO_POUSSIERE_POINT = 150 chacun) : le budget
        // ci-dessus est inchangé, sans plus de carte Office du Tourisme à nourrir.
        function _obSpawnTutorialDust(id, cle, markerId, quantite) {
            id = id || 'dust_tuto'; cle = cle || 'dust'; markerId = markerId || 'obTutoDustMarker';
            if (DUST_POINTS.some(d => d.id === id)) return;
            const p = _obTutoSpawnPoints();
            if (!p || !p[cle]) return;
            const dust = { id: id, lat: p[cle].lat, lng: p[cle].lng, tuto: true, amount: quantite || 300 };
            DUST_POINTS.push(dust);
            if (collectedDustPoints.includes(dust.id)) return;   // déjà ramassé avant rechargement
            const el = document.createElement('div');
            el.style.cssText = 'width:0;height:0;overflow:visible;cursor:default;';
            const inner = document.createElement('div');
            inner.id = markerId;
            inner.style.cssText = 'position:absolute;transform:translate(-50%,-62%);width:54px;pointer-events:all;cursor:pointer;display:flex;align-items:center;justify-content:center;';
            const icon = document.createElement('div');
            icon.style.cssText = 'flex-shrink:0;';
            icon.innerHTML = '<img src="./main/img/icones/powder.webp" style="width:38px;height:38px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 4px var(--poudre-particule));" draggable="false"/>';
            inner.appendChild(_buildPoiVisual('dust_dusttuto', {
                top:    'rgba(192,132,252,0.9)',
                mid:    'rgba(168,85,247,0.55)',
                bot:    'rgba(124,58,237,0.85)',
                glow:   'rgba(192,132,252,0.8)',
                disk:   'rgba(216,180,254,0.7)',
                stroke: 'rgba(233,213,255,0.9)'
            }, icon, 38, 30));
            el.appendChild(inner);
            const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                .setLngLat([dust.lng, dust.lat]).addTo(map);
            inner.addEventListener('click', () => {
                if (_zoneOk('dust:' + dust.id, dust, DUST_RADIUS)) {
                    currentNearbyDust = dust;
                    document.getElementById('nearbyDust').classList.add('hidden');
                    _animateCollect(inner, () => collectDust());
                } else {
                    _showPoiTapFeedback('too_far', false);
                }
            });
            dustMarkers.push({ marker, el, dust });
            (inner.querySelector('.poi-icon-float') || inner).style.animation = 'poiFloatSmall 3s ease-in-out 0.4s infinite';
        }

        // Orbe du tutoriel. Elle remplace le don de la jeune fille : une orbe
        // qu'on ramasse soi-même apprend où en trouver d'autres, un cadeau non.
        function _obSpawnTutorialOrb(id, cle, markerId) {
            if (ORB_POINTS.some(o => o.id === id)) return;
            const p = _obTutoSpawnPoints();
            if (!p || !p[cle]) return;
            const orb = { id: id, lat: p[cle].lat, lng: p[cle].lng, tuto: true };
            ORB_POINTS.push(orb);
            if (collectedOrbs.includes(orb.id)) return;
            const el = document.createElement('div');
            el.style.cssText = 'width:0;height:0;overflow:visible;cursor:default;';
            const inner = document.createElement('div');
            inner.id = markerId;
            inner.style.cssText = 'position:absolute;transform:translate(-50%,-62%);width:54px;pointer-events:all;cursor:pointer;display:flex;align-items:center;justify-content:center;';
            const icon = document.createElement('div');
            icon.style.cssText = 'flex-shrink:0;filter:drop-shadow(0 0 6px var(--poudre-particule));';
            icon.innerHTML = ORB_ICON_SVG_TUTO;
            inner.appendChild(_buildPoiVisual('orb_orbtuto', {
                top:    'rgba(103,232,249,0.9)',
                mid:    'rgba(6,182,212,0.55)',
                bot:    'rgba(8,145,178,0.85)',
                glow:   'rgba(34,211,238,0.85)',
                disk:   'rgba(103,232,249,0.7)',
                stroke: 'rgba(164,244,250,0.9)'
            }, icon, 28, 55));
            el.appendChild(inner);
            const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                .setLngLat([orb.lng, orb.lat]).addTo(map);
            inner.addEventListener('click', () => {
                if (_zoneOk('orb:' + orb.id, orb, ORB_RADIUS)) {
                    currentNearbyOrb = orb;
                    document.getElementById('nearbyOrb').classList.add('hidden');
                    _animateCollect(inner, () => collectOrb());
                } else {
                    _showPoiTapFeedback('too_far', false);
                }
            });
            orbMarkers.push({ marker, el, orb });
            (inner.querySelector('.poi-icon-float') || inner).style.animation = 'poiFloatMedium 2.8s ease-in-out 0.2s infinite';
        }

        // Visuel de l'orbe, identique à celui des orbes ordinaires (les ids de
        // gradient sont suffixés pour ne pas entrer en collision dans le DOM).
        const ORB_ICON_SVG_TUTO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none">'
            + '<circle cx="12" cy="13" r="10" fill="url(#di_o_tuto)"/>'
            + '<ellipse cx="12" cy="13" rx="10" ry="10" stroke="rgba(103,232,249,0.6)" stroke-width="1"/>'
            + '<ellipse cx="9" cy="9" rx="3.5" ry="2.5" fill="rgba(255,255,255,0.35)" transform="rotate(-20 9 9)"/>'
            + '<circle cx="15" cy="16" r="1.2" fill="rgba(255,255,255,0.2)"/>'
            + '<defs><radialGradient id="di_o_tuto" cx="38%" cy="35%" r="65%">'
            + '<stop offset="0%" stop-color="#cffafe"/><stop offset="55%" stop-color="#06b6d4"/>'
            + '<stop offset="100%" stop-color="#164e63"/></radialGradient></defs></svg>';

        // Ce qu'il reste réellement à ramasser / dépenser — les répliques du
        // parcours guidé s'appuient dessus plutôt que sur un scénario supposé.
        function _obSuppliesTotal() {
            return (bagInv.encre || 0) + (bagInv.pellicules || 0) + (bagInv.cassettes || 0);
        }
        function _obTutoBazarNear() {
            const b = BAZAR_POINTS.find(p => p.id === 'bazar_tuto');
            if (!b || !playerPos) return null;
            return { bazar: b, dist: Math.round(getDistance(playerPos.lat, playerPos.lng, b.lat, b.lng)) };
        }


        // ── Écho tutoriel — spawn près du joueur après le tutoriel mappe ──
        let _obTutorialEchoMarker = null;
        let _obTutorialEchoCollected = false;


        // ── Découverte contextuelle — la jeune fille réagit à la première ouverture de chaque écran ──
        const _obScreenSeen = {};

        function _obContextualHint(screenKey, lines) {
            // Si l'onboarding a été passé/terminé, on ne montre plus aucun hint contextuel
            if (_obDone) return;
            if (_obScreenSeen[screenKey]) return;
            _obScreenSeen[screenKey] = true;
            // Petit délai pour laisser l'écran s'ouvrir visuellement. S'il a été
            // refermé entre-temps, elle se tait : la réplique attend la prochaine
            // ouverture plutôt que de tomber sur un autre écran.
            setTimeout(() => {
                const vn = document.getElementById('vnOverlay');
                if (_obCurrentScreen() !== screenKey || (vn && vn.classList.contains('show'))) {
                    _obScreenSeen[screenKey] = false;
                    return;
                }
                vnShow(lines, null);
            }, 600);
        }

        // Appelé depuis openCollections()
        // Tutoriel Bellecour : pendant les sections du document de dialogues, ces
        // anciens commentaires d'écran se taisent — le tutoriel (_tutoTick) suit
        // lui-même l'écran ouvert et ne dit que les répliques du document.
        function _obOnOpenCollections() {
            if (_tutoActif()) return;
            if (_obGuide.active) { _obGuideEvent('collections'); _obGuideRefresh(); return; }
            _obContextualHint('collections', [
                { speaker: 'La jeune fille', line: 'Tes cartes s\'organisent ici. Des groupes se forment — des ensembles qui racontent quelque chose de plus grand que chaque fragment.' },
            ]);
        }

        // Appelé depuis openBagScreen()
        function _obOnOpenBag() {
            if (_tutoActif()) return;
            _obContextualHint('bag', [
                { speaker: 'La jeune fille', line: 'La poussière, les échos, les orbes. Tout ce que tu accumules en explorant.' },
            ]);
        }

        // Appelé depuis openJournalScreen()
        function _obOnOpenJournal() {
            // Le carnet se présente à sa TOUTE première ouverture, que le guide soit
            // actif ou non : le joueur peut y entrer par curiosité avant que le guide
            // l'y invite, et il ne faut pas qu'on lui présente un objet qu'il a déjà
            // dans les mains. _obJournalHint enchaîne ensuite sur l'étape du guide.
            if (_tutoActif()) return;   // section 7 : présentation du carnet par _tutoTick
            if (!_obJournalSeen) { _obJournalHint(); return; }
            if (_obGuide.active) { _obGuideEvent('journal'); _obGuideRefresh(); return; }
            _obContextualHint('journal', [
                { speaker: 'La jeune fille', expr: 'enjouee', line: 'Les fragments que tu réveilles laissent des traces. Certaines te surprendront.' },
            ]);
        }

        // Appelé depuis openMindmap()
        function _obOnOpenMindmap() {
            if (_tutoActif()) return;
            if (_obGuide.active) { _obGuideRefresh(); return; }
            _obContextualHint('mindmap', [
                { speaker: 'La jeune fille', line: 'L\'Explorium. Il est vide pour l\'instant.' },
                { speaker: 'La jeune fille', line: 'Certains fragments que tu collecteras s\'y inscriront — ceux qui appartiennent à quelque chose de plus grand.' },
            ]);
        }

        // Appelé depuis openCardDetail()
        function _obOnOpenCardDetail() {
            if (_tutoActif()) return;
            if (selectedCard && OB_GUIDE_CARD_IDS.includes(selectedCard.id)) _obGuideDerniere = selectedCard.id;
            if (_obGuide.active) { _obGuideEvent('carddetail'); _obGuideRefresh(); return; }
            _obContextualHint('carddetail', [
                { speaker: 'La jeune fille', expr: 'excitee', line: 'La poussière mémorielle réveille ce qui s\'était tu. Essaie.' },
            ]);
        }

