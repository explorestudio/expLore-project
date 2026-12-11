        // ══════════════════════════════════════════
        //  CONDITIONS VISUELLES (météo + cycle jour/nuit)
        // ══════════════════════════════════════════

        let _rainAnimFrame = null;

        const MAP_CONDITIONS = {
            night: { overlay: 'rgba(10,8,40,0.55)',   mapFilter: 'brightness(0.45) saturate(0.5) hue-rotate(200deg)', rain: false },
            dawn:  { overlay: 'rgba(255,100,20,0.15)', mapFilter: 'brightness(0.75) saturate(0.8) sepia(0.15)',        rain: false },
            day:   { overlay: 'transparent',           mapFilter: 'none',                                               rain: false },
            dusk:  { overlay: 'rgba(255,80,20,0.18)',  mapFilter: 'brightness(0.8) saturate(1.1) sepia(0.1)',          rain: false },
            rain:  { overlay: 'rgba(20,30,60,0.28)',   mapFilter: 'brightness(0.78) saturate(0.7)',                    rain: true  },
            clear: { overlay: 'rgba(255,240,180,0.06)',mapFilter: 'brightness(1.08) saturate(1.15)',                   rain: false },
            fog:   { overlay: 'rgba(200,210,220,0.32)',mapFilter: 'brightness(0.9) saturate(0.4)',                     rain: false }
        };

        function applyMapCondition() {
            const weather = getSimulatedWeather();
            const hour    = getSimulatedHour();
            const condKey = weather || (
                hour >= 22 || hour < 6  ? 'night' :
                hour >= 6  && hour < 9  ? 'dawn'  :
                hour >= 9  && hour < 19 ? 'day'   : 'dusk'
            );
            const cond  = MAP_CONDITIONS[condKey] || MAP_CONDITIONS.day;
            const overlayEl = document.getElementById('mapConditionOverlay');
            // Cibler le canvas MapLibre pour le filtre
            const mapCanvas = document.querySelector('.maplibregl-canvas');

            if (overlayEl) {
                overlayEl.style.background = cond.overlay;
                overlayEl.classList.toggle('active', cond.overlay !== 'transparent');
            }
            if (mapCanvas) mapCanvas.style.filter = cond.mapFilter || 'none';

            // Ré-appliquer les couleurs des zones de capture après le filtre carte
            // pour qu'elles restent distinctives quelle que soit la condition météo
            _applyCaptureLayers(condKey);

            if (cond.rain) startRain();
            else stopRain();
        }

        // Couleurs des zones de capture adaptées à la condition (résistent au filtre CSS)
        // Correspondance exacte cylindres ↔ zones :
        // Carte     : cylindre violet    #A78BFA / #B388FF nuit (couleur de la console, 19/10)
        // Poussière    : cylindre violet    #A855F7 / #D946EF nuit
        // Écho      : cylindre vert      #10B981 / #34D399 nuit
        // Orbe      : cylindre cyan      #06B6D4 / #22D3EE nuit
        // Parchemin : cylindre ambre     #F59E0B / #FBBF24 nuit
        // Loot "?"  : cylindre rose      #EC4899 / #F472B6 nuit
        const _CAPTURE_COLORS = {
            // [fill_color, fill_opacity, line_color, line_opacity, line_width]
            // Nuit : couleurs pre-compensées pour contrer brightness(0.45) saturate(0.5) hue-rotate(200deg)
            // On utilise des couleurs très saturées/lumineuses qui résistent au filtre
            night: {
                poi:    ['#B388FF', 0.45, '#B388FF', 1.0, 3.5],  // violet vif → reste violet nuit
                dust:   ['#CC00FF', 0.45, '#CC00FF', 1.0, 3.5],  // violet vif → reste violet
                echo:   ['#00FF88', 0.45, '#00FF88', 1.0, 3.5],  // vert vif → reste vert
                orb:    ['#00E5FF', 0.45, '#00E5FF', 1.0, 3.5],  // cyan vif → reste cyan
                scroll: ['#FFD700', 0.45, '#FFD700', 1.0, 3.5],  // or vif → reste ambre
                loot:   ['#FF1493', 0.45, '#FF1493', 1.0, 3.5],  // rose vif → reste rose
            },
            day: {
                poi:    ['#A78BFA', 0.10, '#A78BFA', 0.85, 2.0],
                dust:   ['#A855F7', 0.10, '#A855F7', 0.85, 2.0],
                echo:   ['#10B981', 0.10, '#10B981', 0.85, 2.0],
                orb:    ['#67E8F9', 0.10, '#67E8F9', 0.85, 2.0],
                scroll: ['#F59E0B', 0.10, '#F59E0B', 0.85, 2.0],
                loot:   ['#EC4899', 0.10, '#EC4899', 0.85, 2.0],
            },
        };
        // dawn/dusk/rain/fog/clear → proches du day mais légèrement plus forts
        _CAPTURE_COLORS.dawn  = _CAPTURE_COLORS.day;
        _CAPTURE_COLORS.dusk  = _CAPTURE_COLORS.day;
        _CAPTURE_COLORS.rain  = _CAPTURE_COLORS.night;
        _CAPTURE_COLORS.fog   = _CAPTURE_COLORS.night;
        _CAPTURE_COLORS.clear = _CAPTURE_COLORS.day;


        // ── Canvas DOM pour zones de capture — non affecté par le filtre CSS nuit ──
        let _capCtx = null, _capAnim = null, _capZones = [];

        const _CAP_COLORS = {
            poi_local:        '#A78BFA',   // zones = couleur de leur console (19/10)
            poi_thematic:     '#F59E0B',
            poi_cooldown:     '#9CA3AF',
            dust:             '#A855F7',
            echo:             '#10B981',
            orb:              '#67E8F9',
            scroll:           '#F59E0B',
            loot:             '#EC4899',
            carnet_resource:  '#FCD34D',   // fournitures : jaune
            lieu:             '#FFFBF0',   // panoramas, panneaux, échoppes (tirets, cf. _capDraw)
        };

        let _capResizeBound = false;
        function _capInit() {
            const cv = document.getElementById('captureCanvas');
            if (!cv) return;
            const resize = () => { cv.width = cv.offsetWidth || window.innerWidth; cv.height = cv.offsetHeight || window.innerHeight; };
            resize();
            // _capStart() est rappelé à chaque reprise de partie : sans ce
            // garde-fou, un listener resize de plus s'empilait à chaque fois.
            if (!_capResizeBound) {
                window.addEventListener('resize', resize);
                _capResizeBound = true;
            }
            _capCtx = cv.getContext('2d');
        }

        // Ids des points dont le MARQUEUR est réellement posé sur la mappe.
        // Une zone de capture ne doit jamais se dessiner sans son icône : les
        // échos sont désactivés (ECHOES_DISABLED) et les POI « disabled » ou
        // « gated » sont masqués, mais leurs cercles continuaient d'être
        // tracés — 20 zones d'écho pour zéro marqueur, 27 zones de POI pour 22
        // marqueurs. C'est la source unique de vérité : la visibilité est
        // décidée par updateXxxVisibility(), on la relit au lieu de la
        // redéduire (et de diverger).
        function _capVisibleIds(list, key) {
            const ids = new Set();
            (list || []).forEach(m => {
                if (!m || !m.el || !m[key]) return;
                if (m.el.style.display === 'none') return;
                ids.add(m[key].id);
            });
            return ids;
        }

        function _capUpdate() {
            _capZones = [];
            const add = (lng, lat, r, type) => _capZones.push({ lng, lat, r, type, color: _CAP_COLORS[type] || '#ffffff' });
            // Verrou du terrain : sinon les cercles de capture se dessinaient sur
            // la mappe pendant le parcours guidé, pour des marqueurs invisibles.
            // Seules les ressources posées pour le tutoriel dessinent la leur.
            if (!_obFieldOpen()) {
                DUST_POINTS.forEach(d => { if (d.tuto && !collectedDustPoints.includes(d.id)) add(d.lng, d.lat, DUST_RADIUS, 'dust'); });
                ORB_POINTS.forEach(o => { if (o.tuto && !collectedOrbs.includes(o.id)) add(o.lng, o.lat, ORB_RADIUS, 'orb'); });
                POIS.forEach(poi => { if (_obPoiOuvert(poi) && !collectedCards.includes(poi.localCardId)) add(poi.lng, poi.lat, _poiRadius(poi), 'poi_local'); });
                return;
            }
            const vPoi    = _capVisibleIds(typeof poiMarkers    !== 'undefined' ? poiMarkers    : [], 'poi');
            const vDust   = _capVisibleIds(typeof dustMarkers   !== 'undefined' ? dustMarkers   : [], 'dust');
            const vEcho   = _capVisibleIds(typeof echoMarkers   !== 'undefined' ? echoMarkers   : [], 'echo');
            const vOrb    = _capVisibleIds(typeof orbMarkers    !== 'undefined' ? orbMarkers    : [], 'orb');
            const vScroll = _capVisibleIds(typeof scrollMarkers !== 'undefined' ? scrollMarkers : [], 'scroll');
            const vLoot   = _capVisibleIds(typeof lootMarkers   !== 'undefined' ? lootMarkers   : [], 'loot');
            const vCarnet = _capVisibleIds(typeof carnetResourceMarkers !== 'undefined' ? carnetResourceMarkers : [], 'pt');
            POIS.forEach(poi => {
                if (!vPoi.has(poi.id)) return;
                const st = getPoiThematicStatus(poi);
                if (st === 'local' && !collectedCards.includes(poi.localCardId)) add(poi.lng, poi.lat, _poiRadius(poi), 'poi_local');
                else if (st === 'thematic_available') add(poi.lng, poi.lat, _poiRadius(poi), 'poi_thematic');
                // Pas de zone en 'cooldown' : il n'y a rien à y prendre (le
                // marqueur atténué suffit à signaler le lieu).
            });
            // Rayons = constantes de collecte réelles : dessiner 50 m là où la collecte
            // se déclenche à 30 m faisait entrer le joueur dans un cercle inopérant.
            // Les loots se ramassent au rayon des parchemins (cf. checkNearbyPOI et
            // le clic du marqueur) : ils étaient dessinés à 50 m pour 20 m réels.
            DUST_POINTS.forEach(d => { if (vDust.has(d.id) && !collectedDustPoints.includes(d.id)) add(d.lng, d.lat, DUST_RADIUS, 'dust'); });
            ECHO_POINTS.forEach(e => { if (vEcho.has(e.id) && !collectedEchoes.includes(e.id)) add(e.lng, e.lat, ECHO_RADIUS, 'echo'); });
            ORB_POINTS.forEach(o => { if (vOrb.has(o.id) && !collectedOrbs.includes(o.id)) add(o.lng, o.lat, ORB_RADIUS, 'orb'); });
            SCROLL_POINTS.forEach(s => { if (vScroll.has(s.id) && !collectedScrolls.includes(s.id)) add(s.lng, s.lat, SCROLL_RADIUS, 'scroll'); });
            LOOT_POINTS.forEach(l => { if (vLoot.has(l.id) && !collectedLoots.includes(l.id)) add(l.lng, l.lat, SCROLL_RADIUS, 'loot'); });
            CARNET_RESOURCE_POINTS.forEach(pt => { if (vCarnet.has(pt.id) && !collectedCarnetResources.includes(pt.id)) add(pt.lng, pt.lat, CARNET_RESOURCE_RADIUS, 'carnet_resource'); });
            // Lieux à visiter — panoramas, panneaux d'info, échoppes (David, 03/11) :
            // un seul style, contour en tirets sans remplissage, distinct des zones
            // de collecte. Rayons = ceux de leur détection (échoppe : 30 m, cf. BAZAR_RADIUS).
            const vInfo = _capVisibleIds(typeof infoMarkers    !== 'undefined' ? infoMarkers    : [], 'info');
            const vPan  = _capVisibleIds(typeof panneauMarkers !== 'undefined' ? panneauMarkers : [], 'pan');
            const vBaz  = _capVisibleIds(typeof bazarMarkers   !== 'undefined' ? bazarMarkers   : [], 'bazar');
            INFO_POINTS.forEach(i => { if (vInfo.has(i.id) && !horsZoneDuJour(i.lat, i.lng)) add(i.lng, i.lat, INFO_RADIUS, 'lieu'); });
            PANNEAU_POINTS.forEach(pn => { if (vPan.has(pn.id) && !horsZoneDuJour(pn.lat, pn.lng)) add(pn.lng, pn.lat, PANNEAU_RADIUS, 'lieu'); });
            BAZAR_POINTS.forEach(b => { if (vBaz.has(b.id) && (b.id === 'bazar_tuto' || !horsZoneDuJour(b.lat, b.lng))) add(b.lng, b.lat, 30, 'lieu'); });
        }

        // Cap affiché par le cône de l'avatar (degrés, 0 = nord) : celui du
        // téléphone en GPS (boussole à l'arrêt, cap GPS en marche), sinon le
        // dernier sens de déplacement au joystick ou au clavier. null = pas de cône.
        let _capJoystick = null;
        function _capCone() {
            if (gpsActive) return GeoEngine.getHeading();
            return _capJoystick;
        }

        // Avatar : cône d'orientation, dessiné sous le personnage (son marqueur est
        // au-dessus du captureCanvas). Il reste visible en vue d'ensemble.
        function _capDessinerJoueur(opaciteZones) {
            if (!playerMarker || !map) return;
            const ll = playerMarker.getLngLat();
            const c = map.project(ll);
            const cx = c.x, cy = c.y + 12;   // aux pieds (ombre de l'avatar), pas au centre du marqueur
            const k = Math.max(0.2, Math.cos(map.getPitch() * Math.PI / 180));   // aplatissement au sol
            const ctx = _capCtx;
            const cap = _capCone();
            if (cap != null && isFinite(cap)) {
                const a = (cap - map.getBearing()) * Math.PI / 180, demi = 28 * Math.PI / 180, L = 78;
                ctx.save();
                ctx.translate(cx, cy);
                ctx.beginPath(); ctx.moveTo(0, 0);
                for (let i = 0; i <= 12; i++) {
                    const t = a - demi + (2 * demi) * i / 12;
                    ctx.lineTo(Math.sin(t) * L, -Math.cos(t) * L * k);
                }
                ctx.closePath();
                const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L);
                g.addColorStop(0, 'rgba(252,211,77,0.85)');
                g.addColorStop(1, 'rgba(252,211,77,0.10)');
                ctx.fillStyle = g; ctx.globalAlpha = 1; ctx.fill();
                ctx.restore();
            }
            // Cercle de portée de l'avatar retiré de la mappe (David, 03/11) : la portée
            // (PORTEE_AVATAR) agit toujours, elle n'est simplement plus dessinée.
        }

        function _capDraw() {
            const cv = document.getElementById('captureCanvas');
            if (!cv || !_capCtx || !map) { _capAnim = requestAnimationFrame(_capDraw); return; }
            _capCtx.clearRect(0, 0, cv.width, cv.height);
            // Masquer les zones au zoom large pour eviter les overlaps visuels
            const currentZoom = map.getZoom();
            const zoneOpacity = Math.max(0, Math.min(1, (currentZoom - 15.5) / 0.8));
            if (zoneOpacity <= 0) { _capDessinerJoueur(0); _capAnim = requestAnimationFrame(_capDraw); return; }
            // Isométrie réelle : le rapport hauteur/largeur d'un cercle au sol
            // dépend de l'inclinaison de la caméra. Un ratio fixe (0,38)
            // désaccordait les zones du captureCanvas des polygones dessinés par
            // MapLibre, et les décollait du géofence dès que le pitch bougeait.
            // On le mesure sur la projection courante, une fois par frame.
            const _cC = map.getCenter();
            const _cCenter = map.project(_cC);
            const _cLat = _cC.lat;
            // Directions au sol alignées sur l'écran : « avant » = cap de la carte,
            // « droite » = cap + 90°. Mesurer vers le nord et l'est ne valait que carte
            // orientée au nord : carte tournée (caméra GPS), le rayon horizontal
            // mesuré tombait vers 0 et la zone n'était plus dessinée.
            const _brg = map.getBearing() * Math.PI / 180;
            const _sol = (lng, lat, m, ang) => [lng + m * Math.sin(ang) / (111320 * Math.cos(lat * Math.PI / 180)), lat + m * Math.cos(ang) / 111320];
            const _cNorth = map.project(_sol(_cC.lng, _cLat, 50, _brg));
            const _cEast  = map.project(_sol(_cC.lng, _cLat, 50, _brg + Math.PI / 2));
            const _rxRef = Math.abs(_cEast.x - _cCenter.x);
            const _ryRef = Math.abs(_cNorth.y - _cCenter.y);
            const RATIO_Y = (_rxRef > 0.5 && isFinite(_ryRef)) ? Math.max(0.12, Math.min(1, _ryRef / _rxRef)) : 0.38;
            // Seuils min par type : evite que la zone depasse l icone au zoom large
            const MIN_RX = { poi_local:32, poi_thematic:32, poi_cooldown:32, dust:20, orb:20, echo:28, scroll:18, loot:18, carnet_resource:18, lieu:20 };
            // Opacite remplissage par type
            const FILL_ALPHA = { poi_local:0.10, poi_thematic:0.10, poi_cooldown:0.08, dust:0.13, orb:0.13, echo:0.10, scroll:0.10, loot:0.10, carnet_resource:0.11 };
            // Vue ensemble : la CSS (body.planning-mode) cache les marqueurs de
            // ressources sans toucher à leur style inline — leurs zones restaient
            // donc dessinées, vides, pendant le vol de caméra et au pinch-zoom.
            const _plan = document.body.classList.contains('planning-mode');
            _capZones.forEach(z => {
                if (_plan && !z.type.startsWith('poi_')) return;
                // Façon Pokémon GO (16/11) : en vue proche, seules les zones à portée
                // du joueur sont dessinées ; les autres se chevauchaient partout
                // (lieux à 60-65 m, ressources à 20-30 m). L'onde sous l'avatar et
                // l'état des marqueurs disent le reste.
                if (!_plan && playerPos && !_aPortee(getDistance(playerPos.lat, playerPos.lng, z.lat, z.lng), z.r)) return;
                const c = map.project([z.lng, z.lat]);
                const e = map.project(_sol(z.lng, z.lat, z.r, _brg + Math.PI / 2));
                const rx = Math.hypot(e.x - c.x, e.y - c.y);
                const minRx = MIN_RX[z.type] || 24;
                if (rx < minRx) return;
                const ry = rx * RATIO_Y;
                const fillAlpha = FILL_ALPHA[z.type] || 0.10;
                _capCtx.save();
                _capCtx.translate(c.x, c.y);
                if (z.type === 'lieu') {
                    // Lieu à visiter : tirets clairs doublés d'un liseré sombre (lisibles
                    // sur le fond clair de la mappe comme de nuit), pas de remplissage.
                    _capCtx.setLineDash([8, 6]);
                    _capCtx.beginPath(); _capCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                    _capCtx.strokeStyle = 'rgba(30,27,46,0.40)'; _capCtx.lineWidth = 4; _capCtx.globalAlpha = zoneOpacity; _capCtx.stroke();
                    _capCtx.beginPath(); _capCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                    _capCtx.strokeStyle = '#FFFBF0'; _capCtx.lineWidth = 2; _capCtx.stroke();
                    _capCtx.restore();
                    return;
                }
                // Ombre au sol sous l icone (petit disque aplati centre)
                const sr = Math.min(rx * 0.22, 14);
                _capCtx.beginPath(); _capCtx.ellipse(0, 0, sr, sr * RATIO_Y, 0, 0, Math.PI * 2);
                _capCtx.fillStyle = 'rgba(0,0,0,0.18)'; _capCtx.globalAlpha = zoneOpacity; _capCtx.fill();
                // Remplissage zone
                _capCtx.beginPath(); _capCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                _capCtx.fillStyle = z.color; _capCtx.globalAlpha = fillAlpha * zoneOpacity; _capCtx.fill();
                // Contour fin
                _capCtx.beginPath(); _capCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                _capCtx.strokeStyle = z.color; _capCtx.lineWidth = 1.2; _capCtx.globalAlpha = 0.80 * zoneOpacity; _capCtx.stroke();
                _capCtx.restore();
            });
            _capDessinerJoueur(zoneOpacity);
            _capAnim = requestAnimationFrame(_capDraw);
        }

        function _capStart() {
            if (_capAnim) cancelAnimationFrame(_capAnim);
            _capInit(); _capUpdate(); _capDraw();
        }

        function _applyCaptureLayers(condKey) {
            if (!map) return;
            const c = _CAPTURE_COLORS[condKey] || _CAPTURE_COLORS.day;
            const set = (id, fill, fillOp, line, lineOp, lineW) => {
                try { if (map.getLayer(id)) {
                    map.setPaintProperty(id, 'fill-color', fill);
                    map.setPaintProperty(id, 'fill-opacity', fillOp);
                }} catch(e){}
                const sid = id + '-stroke';
                try { if (map.getLayer(sid)) {
                    map.setPaintProperty(sid, 'line-color', line);
                    map.setPaintProperty(sid, 'line-opacity', lineOp);
                    map.setPaintProperty(sid, 'line-width', lineW);
                }} catch(e){}
            };
            // POI carte — couleur dynamique par statut, on force juste l'opacité
            try { if (map.getLayer('poi-capture-circles')) {
                map.setPaintProperty('poi-capture-circles', 'fill-opacity', c.poi[1]);
            }} catch(e){}
            try { if (map.getLayer('poi-capture-circles-stroke')) {
                map.setPaintProperty('poi-capture-circles-stroke', 'line-opacity', c.poi[3]);
                map.setPaintProperty('poi-capture-circles-stroke', 'line-width',   c.poi[4]);
            }} catch(e){}
            set('dust-capture-circles',  c.dust[0],   c.dust[1],   c.dust[2],   c.dust[3],   c.dust[4]);
            set('echo-capture-circles',  c.echo[0],   c.echo[1],   c.echo[2],   c.echo[3],   c.echo[4]);
            set('orb-circles',           c.orb[0],    c.orb[1],    c.orb[2],    c.orb[3],    c.orb[4]);
            set('scroll-circles',        c.scroll[0], c.scroll[1], c.scroll[2], c.scroll[3], c.scroll[4]);
            set('loot-circles',          (c.loot||c.scroll)[0], (c.loot||c.scroll)[1], (c.loot||c.scroll)[2], (c.loot||c.scroll)[3], (c.loot||c.scroll)[4]);
        }

        function startRain() {
            const canvas = document.getElementById('rainCanvas');
            if (!canvas || _rainAnimFrame) return;
            canvas.classList.add('active');
            canvas.width  = canvas.offsetWidth  || window.innerWidth;
            canvas.height = canvas.offsetHeight || window.innerHeight;
            const ctx = canvas.getContext('2d');
            const drops = Array.from({ length: 120 }, () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                l: Math.random() * 14 + 8,
                v: Math.random() * 4 + 5
            }));
            function draw() {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.strokeStyle = 'rgba(180,200,255,0.35)';
                ctx.lineWidth = 0.8;
                drops.forEach(d => {
                    ctx.beginPath();
                    ctx.moveTo(d.x, d.y);
                    ctx.lineTo(d.x - d.l * 0.2, d.y + d.l);
                    ctx.stroke();
                    d.y += d.v; d.x -= d.v * 0.2;
                    if (d.y > canvas.height) { d.y = -d.l; d.x = Math.random() * canvas.width; }
                });
                _rainAnimFrame = requestAnimationFrame(draw);
            }
            draw();
        }

        function stopRain() {
            const canvas = document.getElementById('rainCanvas');
            if (canvas) canvas.classList.remove('active');
            if (_rainAnimFrame) { cancelAnimationFrame(_rainAnimFrame); _rainAnimFrame = null; }
        }

        function initJoystick() {
            const base = document.getElementById('joystickBase');
            const stick = document.getElementById('joystickStick');
            if (!base || !stick) return;

            let isDragging = false;

            function isUIOpen() {
                const ids = [
                    'collectionsPanel', 'cardPopup', 'cardDetailView',
                    'journalScreen', 'orbSynthOverlay', 'bagScreen', 'photoViewerScreen',
                    'questScreen', 'panneauScreen', 'testPanel',
                    'studioScreen', 'progressionScreen'
                ];
                const standardOpen = ids.some(id => {
                    const el = document.getElementById(id);
                    if (id === 'orbSynthOverlay') return el && el.classList.contains('show');
                    return el && (el.classList.contains('show') || el.style.display === 'flex');
                });
                const bazarEl = document.getElementById('bazarScreen');
                const bazarOpen = bazarEl && (bazarEl.style.transform === 'translateY(0px)' || bazarEl.style.transform === 'translateY(0)');
                return standardOpen || bazarOpen;
            }

            function getCenter() {
                // Recalculé à chaque fois — le DOM peut changer de taille
                // quand les bannières nearby apparaissent/disparaissent
                const rect = base.getBoundingClientRect();
                return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
            }

            function handleStart(e) {
                if (isUIOpen()) return;
                isDragging = true;
                handleMove(e);
            }

            function handleMove(e) {
                if (!isDragging) return;
                e.preventDefault();
                const touch = e.touches ? e.touches[0] : e;
                const center = getCenter(); // toujours frais
                let dx = touch.clientX - center.x;
                let dy = touch.clientY - center.y;
                const maxDist = 35;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > maxDist) { dx = (dx / dist) * maxDist; dy = (dy / dist) * maxDist; }
                stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
                joystickDirection.x = dx / maxDist;
                joystickDirection.y = -dy / maxDist;
                if (!joystickActive) {
                    joystickActive = true;
                    const av = document.getElementById('playerAvatar');
                    if (av) av.classList.add('avatar-walking');
                    startJoystickMovement();
                }
            }

            function handleEnd() {
                isDragging = false;
                stick.style.transform = 'translate(-50%, -50%)';
                joystickDirection = { x: 0, y: 0 };
                joystickActive = false;
                const av = document.getElementById('playerAvatar');
                if (av) av.classList.remove('avatar-walking');
                if (_joyRAF) { cancelAnimationFrame(_joyRAF); _joyRAF = null; }
            }

            base.addEventListener('touchstart', handleStart, { passive: false });
            document.addEventListener('touchmove', handleMove, { passive: false });
            document.addEventListener('touchend', handleEnd);
            base.addEventListener('mousedown', handleStart);
            document.addEventListener('mousemove', handleMove);
            document.addEventListener('mouseup', handleEnd);
        }

        // Le setInterval de 50 ms déplaçait le personnage 20 fois par seconde : sur
        // un écran à 60 Hz, un pas tous les trois rendus — d'où le saccadement. On
        // avance désormais à la fréquence de l'écran, proportionnellement au temps
        // réellement écoulé (dt), pour que la vitesse reste identique quel que soit
        // le taux de rafraîchissement.
        // La logique de jeu (proximité des points, compteurs de distance) reste à
        // 20 Hz : la passer à 60 Hz triplerait le coût sans rien lisser du tout.
        function startJoystickMovement() {
            if (_joyRAF) cancelAnimationFrame(_joyRAF);
            let last = performance.now();
            let acc  = 0;                    // temps cumulé depuis le dernier tick logique
            let logicLat = playerPos.lat;    // position au dernier tick logique
            let logicLng = playerPos.lng;
            const boucle = () => {
                if (!joystickActive) { _joyRAF = null; return; }
                _joyRAF = requestAnimationFrame(boucle);
                const now = performance.now();
                // Retour d'un onglet en arrière-plan : on ne rattrape pas le retard
                // d'un coup, sinon le personnage se téléporte.
                const dt = Math.min(now - last, 100);
                last = now;
                if (gpsActive) return;
                // Rotation manuelle (16/11) : la carte n'est plus toujours nord en haut.
                // Le joystick est relatif à l'écran : « haut » = cap de la caméra,
                // « droite » = cap + 90°. (Avant : nord en haut fixe, d'où un sens
                // inversé dès que la carte était retournée.)
                const _norme = Math.hypot(joystickDirection.x, joystickDirection.y);
                const _angSol = map ? (map.getBearing() * Math.PI / 180 + Math.atan2(joystickDirection.x, joystickDirection.y)) : Math.atan2(joystickDirection.x, joystickDirection.y);
                if (_norme) _capJoystick = ((_angSol * 180 / Math.PI) % 360 + 360) % 360;
                const speed = MOVE_SPEED * _walkSpeed * (dt / 50);
                playerPos = {
                    lat: playerPos.lat + Math.cos(_angSol) * _norme * speed,
                    // Un degré de longitude est plus court (× cos lat) : sans correction,
                    // les diagonales déviaient et l'est-ouest allait 30 % moins vite.
                    lng: playerPos.lng + Math.sin(_angSol) * _norme * speed / Math.cos(playerPos.lat * Math.PI / 180)
                };
                if (playerMarker && map) {
                    updatePlayerOnMap();
                }
                acc += dt;
                if (acc >= 50) {
                    acc = 0;
                    checkNearbyPOI();
                    // Tracker distance — Haversine entre les deux derniers ticks logiques
                    _trackDistanceFromJoystick(logicLat, logicLng, playerPos.lat, playerPos.lng);
                    logicLat = playerPos.lat;
                    logicLng = playerPos.lng;
                }
            };
            _joyRAF = requestAnimationFrame(boucle);
        }

        // Incrémente les compteurs distance pour un déplacement joystick (pas de filtres anti-cheat)
        function _trackDistanceFromJoystick(lat1, lng1, lat2, lng2) {
            try {
                const distM = _haversineMeters(lat1, lng1, lat2, lng2);
                if (distM <= 0) return;
                _resetDistanceCountersIfNewPeriod();
                playerStats.distance_total = (playerStats.distance_total || 0) + distM;
                playerStats.distance_today = (playerStats.distance_today || 0) + distM;
                playerStats.distance_week  = (playerStats.distance_week  || 0) + distM;
                _markOutingDay();
                // v3 : créditer la marche à la zone courante + refresh throttlé des badges (~15 m).
                addZoneDistance(lat2, lng2, distM);
                if (!_DIST._zoneRefresh) _DIST._zoneRefresh = 0;
                _DIST._zoneRefresh += distM;
                if (_DIST._zoneRefresh >= 15) { _DIST._zoneRefresh = 0; if (typeof refreshZonesLayer === 'function') refreshZonesLayer(); }
                if (typeof updateStat === 'function') {
                    updateStat('distance_total', playerStats.distance_total);
                    updateStat('outings_days', playerStats.outings_days);
                }
                // Sauvegarde tous les ~50m
                if (!_DIST._saveCounter) _DIST._saveCounter = 0;
                _DIST._saveCounter += distM;
                if (_DIST._saveCounter >= 50) {
                    _DIST._saveCounter = 0;
                    if (typeof saveProgress === 'function') saveProgress();
                }
                // Refresh UI si l'écran progression est ouvert
                if (typeof refreshProgDistanceUI === 'function') refreshProgDistanceUI();
            } catch(e) {
                console.error('[distance/joystick] erreur:', e);
            }
        }

        // ==================== NEARBY CHECKS ====================

        function getDistance(lat1, lng1, lat2, lng2) {
            const R = 6371e3;
            const φ1 = lat1 * Math.PI / 180, φ2 = lat2 * Math.PI / 180;
            const Δφ = (lat2 - lat1) * Math.PI / 180, Δλ = (lng2 - lng1) * Math.PI / 180;
            const a = Math.sin(Δφ/2)**2 + Math.cos(φ1)*Math.cos(φ2)*Math.sin(Δλ/2)**2;
            return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        }

        // ── Animation collecte sur icône ──
        function _animateCollect(inner, onDone) {
            if (!inner) { if (onDone) onDone(); return; }
            // Double tap pendant l'animation : ignoré. Sinon le second appel
            // mémorisait poiCollect comme animation « d'origine » et la remettait
            // à la fin (icône transparente pour de bon, zone seule visible au
            // respawn), et la ressource était comptée deux fois.
            if (inner.dataset.collecte === '1') return;
            inner.dataset.collecte = '1';
            const _anim = inner.style.animation;
            inner.style.transition = 'none';
            inner.style.animation = 'poiCollect 0.45s ease forwards';
            // La collecte masque le marqueur (display:none) : on lui rend aussitôt
            // son animation d'origine. Sans ça, l'état final de poiCollect
            // (opacité 0) survivait au respawn : la zone revenait, l'orbe non.
            setTimeout(() => { try { if (onDone) onDone(); } finally { inner.style.animation = _anim; delete inner.dataset.collecte; } }, 450);
        }

        // ── Feedback tap sur icône POI (style Pokémon GO) ──
        function _showPoiTapFeedback(type, inRange) {
            const existing = document.getElementById('poiTapFeedback');
            if (existing) existing.remove();
            const el = document.createElement('div');
            el.id = 'poiTapFeedback';
            const msgs = {
                too_far:  { text: 'Rapproche-toi !', icon: '📍', color: 'rgba(239,68,68,0.95)' },
                poi:      { text: 'Carte à portée !', icon: '✦', color: 'rgba(249,115,22,0.95)' },
                dust:     { text: 'Poussière à portée !', icon: '✦', color: 'rgba(168,85,247,0.95)' },
                orb:      { text: 'Orbe à portée !', icon: '✦', color: 'rgba(6,182,212,0.95)' },
                scroll:   { text: 'Parchemin à portée !', icon: '✦', color: 'rgba(245,158,11,0.95)' },
                loot:     { text: 'Mystère à portée !', icon: '✦', color: 'rgba(234,88,12,0.95)' },
                precision: { text: 'Précision GPS insuffisante, patiente…', icon: '📡', color: 'rgba(217,119,6,0.95)' },
                attente:   { text: 'Reste un instant…', icon: '⏳', color: 'rgba(124,58,237,0.95)' },
            };
            // Refus pour précision (hystérésis de capture) : « rapproche-toi » serait trompeur.
            const m = inRange ? (msgs[type] || msgs.too_far)
                : (_zoneDernierStatut === 'precision' ? msgs.precision : msgs.too_far);
            el.style.cssText = `
                position:fixed;top:80px;left:50%;transform:translateX(-50%);
                background:${m.color};color:white;
                padding:8px 18px;border-radius:20px;
                font-size:13px;font-weight:700;letter-spacing:0.5px;
                pointer-events:none;z-index:9999;
                animation:poiTapFeedbackAnim 1.6s ease forwards;
                white-space:nowrap;
                box-shadow:0 4px 12px rgba(0,0,0,0.3);
            `;
            el.textContent = m.icon + ' ' + T(m.text);   // C3 : le texte, pas l'icône, est la clé
            document.body.appendChild(el);
            setTimeout(() => { if (el.parentNode) el.remove(); }, 1600);
        }

        // Ensemble d'écrans NOMMÉS, pas compteur : deux écrans empilés (Collection
        // puis Explorium) restent comptés tous les deux. Le compteur d'avant
        // dérivait : un écran rouvert par-dessus lui-même (panneau après insertion
        // d'un parchemin, coffre du panneau) comptait deux fois pour une seule
        // fermeture, et le verrou restait bloqué — plus aucune console de
        // ramassage ne s'ouvrait de la partie. Ici, rouvrir un écran ouvert ne
        // change rien, et fermer un écran jamais ouvert non plus.
        var _ecransOuverts;   // créé au premier appel (cf. _ecrans)
        function _ecrans() { return _ecransOuverts || (_ecransOuverts = new Set()); }
        function _hideAllNearbyConsoles(ecran) {
            _ecrans().add(ecran || 'ecran');
            document.body.dataset.screenOpen = String(_ecrans().size);
            ['nearbyQuest','nearbyPOI','nearbyDust','nearbyEcho','nearbyOrb','nearbyScroll','nearbyLoot','nearbyBazar','nearbyInfo','nearbyPanneau','nearbyCarnetResource'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.add('hidden');
            });
            // Cacher aussi les pins de quête (ils flottent au-dessus de la mappe)
            if (typeof _hideQuestPins === 'function') _hideQuestPins();
        }

        function _showNearbyConsoles(ecran) {
            _ecrans().delete(ecran || 'ecran');
            const _rest = _ecrans().size;
            document.body.dataset.screenOpen = String(_rest);
            // Un écran reste ouvert dessous : ne rien redonner à voir.
            if (_rest > 0) return;
            // Le joueur doit BOUGER pour revoir une console. En revenant d'un écran,
            // on marque comme déjà vues les zones où il se trouve encore : sans quoi
            // un simple aller-retour vers une interface faisait resurgir la console
            // de l'objet qu'il venait de laisser, encore et encore, sans qu'il ait
            // fait un pas. Sortir de la zone puis y revenir remet le compteur à zéro
            // (cf. _shouldShowPoiConsole, qui efface le « dismissed » à l'entrée).
            //
            // C'est l'inverse exact de ce que faisait ce bloc avant : il remettait
            // _poiEntered à null, ce qui rendait chaque retour sur la mappe
            // équivalent à une nouvelle entrée dans la zone.
            if (typeof _poiEntered === 'object' && typeof _poiDismissed === 'object') {
                Object.keys(_poiEntered).forEach(k => {
                    const id = _poiEntered[k];
                    if (id && _poiDismissed[k]) _poiDismissed[k].add(id);
                });
            }
            // Réafficher les pins de quête
            if (typeof _showQuestPins === 'function') _showQuestPins();
        }

        // La fiche carte et le carnet s'ouvrent par trop de chemins (Sac, popup
        // de carte, Explorium…) pour porter un verrou nommé sans risque de fuite :
        // on lit leur état directement. Sans ça, ouverts hors Collection, ils
        // passaient SOUS les consoles (z-index 300/450 contre 500).
        const _ECRANS_LUS = ['cardDetailView', 'journalScreen'];
        function _isAnyScreenOpen() {
            if (_ecrans().size > 0) return true;
            return _ECRANS_LUS.some(id => { const el = document.getElementById(id); return !!(el && el.classList.contains('show')); });
        }
        function _cacherConsoles() {
            document.querySelectorAll('.nearby-poi').forEach(el => el.classList.add('hidden'));
        }

        // ── Edge-trigger pour les consoles de POI ──
        // Chaque type mémorise le dernier id "à portée" pour ne déclencher la console
        // qu'au moment de l'ENTRÉE dans la zone (et pas tant qu'on y reste)
        // Et : si le joueur ferme la console (cf hideNearbyXXX), on marque comme "déjà vu"
        const _poiEntered = {
            poi: null, dust: null, echo: null, orb: null,
            scroll: null, loot: null, info: null, bazar: null, carnetResource: null,
            // Les panneaux n'avaient aucun edge-trigger : leur console se réaffichait
            // à chaque passage de checkNearbyPanneau, donc à chaque retour d'écran.
            panneau: null
        };
        const _poiDismissed = {
            poi: new Set(), dust: new Set(), echo: new Set(), orb: new Set(),
            scroll: new Set(), loot: new Set(), info: new Set(), bazar: new Set(), carnetResource: new Set(),
            panneau: new Set()
        };
        // Helper : un POI doit-il afficher sa console ?
        // Oui si on vient d'entrer (l'id a changé) ET qu'on n'a pas dismissed cette session
        function _shouldShowPoiConsole(type, currentId) {
            if (!currentId) {
                _poiEntered[type] = null;
                return false;
            }
            // Si on vient d'entrer dans une nouvelle zone
            if (_poiEntered[type] !== currentId) {
                _poiEntered[type] = currentId;
                _poiDismissed[type].delete(currentId); // reset dismissed pour cette nouvelle entrée
                return true;
            }
            // On est encore dans la même zone — afficher seulement si pas dismissed
            return !_poiDismissed[type].has(currentId);
        }
        // Marquer un POI comme "vu et fermé" (la console disparaît jusqu'à ce qu'on resorte/rentre)
        window._dismissPoiConsole = function(type, id) {
            if (id) _poiDismissed[type].add(id);
        };

        // Une ressource ne se ramasse que si son marqueur est réellement affiché :
        // terrain encore fermé, hors périmètre, vue d'ensemble (body.planning-mode,
        // qui masque les ressources par CSS sans toucher au style inline)… La
        // console ne propose jamais de collecter ce que la mappe ne montre pas.
        // Appelé en dernier dans les filtres : seulement pour les points à portée.
        function _marqueurAffiche(liste, cle, id) {
            const m = (liste || []).find(x => x && x[cle] && x[cle].id === id);
            if (!m || !m.el || !m.el.isConnected) return false;
            return getComputedStyle(m.el).display !== 'none';
        }

        function checkNearbyPOI() {
            // Vérifier aussi les objectifs de quêtes actives
            try { checkActiveQuestGeofencing(); } catch(e) { console.error('checkActiveQuestGeofencing', e); }
            // Test 2 : l'ancienne scène 3 (retour à Bellecour avec sept cartes) est
            // retirée (décision du 13/10) : la scène finale part à t0 + 1 h.

            // Pendant l'onboarding, ne pas écraser la bannière du marqueur tutoriel
            if (!_obMapActive()) return;
            const _screenBlocked = _isAnyScreenOpen();
            // Verrou du terrain : tant que le tutoriel n'est pas fini, aucune console
            // de ramassage ne doit s'ouvrir — les marqueurs sont cachés, détecter ce
            // qu'ils portent reviendrait à proposer de collecter l'invisible.
            // L'échoppe fait exception : celle du tutoriel doit rester utilisable.
            const _fieldOpen = _obFieldOpen();
            // POI — gestion locale + thématique
            currentNearbyPOI = null;
            currentNearbyThematic = null;
            const nearbyDiv = document.getElementById('nearbyPOI');

            // POI à portée : on prend en priorité le plus proche qui a quelque chose
            // à offrir (carte locale à collecter, carte thématique disponible).
            // Avant, un seul POI était retenu (le premier de la liste, ou le plus
            // proche) : déjà collecté ou en attente, il masquait la console d'une
            // carte voisine (Vieux-Lyon : Cathédrale et Bibliothèque Saint-Jean
            // sont à 50 m l'une de l'autre).
            let nearbyPoi = null;
            {
                // Hors du périmètre du test : marqueur masqué, carte non proposée.
                const aPortee = POIS.filter(poi => _obPoiOuvert(poi) && _poiActif(poi) && !horsZoneDuJour(poi.lat, poi.lng)
                    && _zoneOk('poi:' + poi.id, poi, _poiRadius(poi), !!poi.radius))
                    .map(poi => ({ poi, d: getDistance(playerPos.lat, playerPos.lng, poi.lat, poi.lng) }))
                    .sort((a, b) => a.d - b.d);
                const utile = aPortee.find(({ poi }) => {
                    const st = getPoiThematicStatus(poi);
                    return st === 'local' || st === 'thematic_available';
                });
                nearbyPoi = (utile || aPortee[0] || {}).poi || null;
            }

            if (nearbyPoi) {
                const status = getPoiThematicStatus(nearbyPoi);

                const showConsole = _shouldShowPoiConsole('poi', nearbyPoi.id) && !_screenBlocked;
                if (status === 'local') {
                    currentNearbyPOI = nearbyPoi;
                    document.getElementById('poiName').textContent = T('Nébuleuse');   // plus le nom interne du POI
                    const btn = nearbyDiv.querySelector('.collect-btn');
                    if (btn) { btn.textContent = 'Interagir'; btn.onclick = collectCard; }   // console réduite au mot « Interagir »
                    const badge = document.getElementById('poiThematicBadge');
                    if (badge) badge.style.display = 'none';
                    const sub = nearbyDiv.querySelector('.nearby-poi-distance');
                    if (sub) sub.textContent = 'À portée de collecte !';
                    if (showConsole) nearbyDiv.classList.remove('hidden');
                    else if (_screenBlocked) nearbyDiv.classList.add('hidden');

                } else if (status === 'thematic_available') {
                    currentNearbyThematic = nearbyPoi;
                    const state = thematicState[nearbyPoi.id];
                    const allCards = Object.values(COLLECTIONS).flatMap(c => c.cards);
                    const card = allCards.find(c => c.id === state.drawnCardId);
                    document.getElementById('poiName').textContent = T('Nébuleuse');
                    const btn = nearbyDiv.querySelector('.collect-btn');
                    if (btn) { btn.textContent = 'Interagir'; btn.onclick = collectThematicCard; }
                    const badge = document.getElementById('poiThematicBadge');
                    if (badge) badge.style.display = 'inline-block';
                    const sub = nearbyDiv.querySelector('.nearby-poi-distance');
                    if (sub) sub.textContent = '✦ Carte thématique disponible';
                    if (showConsole) nearbyDiv.classList.remove('hidden');
                    else if (_screenBlocked) nearbyDiv.classList.add('hidden');

                } else {
                    nearbyDiv.classList.add('hidden');
                    _shouldShowPoiConsole('poi', null);
                }
            } else {
                nearbyDiv.classList.add('hidden');
                _shouldShowPoiConsole('poi', null);
            }

            // Dust
            // Le verrou du terrain laisse passer les ressources du tutoriel : sans
            // leur bannière, le joueur voit le marqueur mais ne peut rien en faire.
            const nearbyDust = DUST_POINTS.find(d =>
                (_fieldOpen || d.tuto) &&
                (d.tuto || !horsZoneDuJour(d.lat, d.lng)) &&   // hors périmètre : marqueur masqué, rien à proposer
                !collectedDustPoints.includes(d.id) &&
                _zoneOk('dust:' + d.id, d, DUST_RADIUS) &&
                _marqueurAffiche(dustMarkers, 'dust', d.id)
            );
            currentNearbyDust = nearbyDust;
            const nearbyDustDiv = document.getElementById('nearbyDust');
            if (nearbyDust) {
                const show = _shouldShowPoiConsole('dust', nearbyDust.id) && !_screenBlocked;
                if (show) nearbyDustDiv.classList.remove('hidden');
                else if (_screenBlocked) nearbyDustDiv.classList.add('hidden');
            } else {
                nearbyDustDiv.classList.add('hidden');
                _shouldShowPoiConsole('dust', null);
            }

            // Echo
            const nearbyEcho = (ECHOES_DISABLED || !_fieldOpen) ? null : ECHO_POINTS.find(e =>
                !collectedEchoes.includes(e.id) && !horsZoneDuJour(e.lat, e.lng) &&
                _zoneOk('echo:' + e.id, e, ECHO_RADIUS) &&
                _marqueurAffiche(echoMarkers, 'echo', e.id)
            );
            currentNearbyEcho = nearbyEcho;
            const nearbyEchoDiv = document.getElementById('nearbyEcho');
            if (nearbyEcho) {
                const info = SUPERTYPES[nearbyEcho.supertype];
                document.getElementById('echoName').innerHTML = `${supertypePastille(nearbyEcho.supertype, 20)} ${T('Écho')}`;
                const show = _shouldShowPoiConsole('echo', nearbyEcho.id) && !_screenBlocked;
                if (show) nearbyEchoDiv.classList.remove('hidden');
                else if (_screenBlocked) nearbyEchoDiv.classList.add('hidden');
            } else {
                nearbyEchoDiv.classList.add('hidden');
                _shouldShowPoiConsole('echo', null);
            }

            // Orb
            const nearbyOrb = ORB_POINTS.find(o =>
                (_fieldOpen || o.tuto) &&
                (o.tuto || !horsZoneDuJour(o.lat, o.lng)) &&
                !collectedOrbs.includes(o.id) &&
                _zoneOk('orb:' + o.id, o, ORB_RADIUS) &&
                _marqueurAffiche(orbMarkers, 'orb', o.id)
            );
            currentNearbyOrb = nearbyOrb;
            const nearbyOrbDiv = document.getElementById('nearbyOrb');
            if (nearbyOrb) {
                const show = _shouldShowPoiConsole('orb', nearbyOrb.id) && !_screenBlocked;
                if (show) nearbyOrbDiv.classList.remove('hidden');
                else if (_screenBlocked) nearbyOrbDiv.classList.add('hidden');
            } else {
                nearbyOrbDiv.classList.add('hidden');
                _shouldShowPoiConsole('orb', null);
            }

            // Scroll
            const nearbyScroll = !_fieldOpen ? null : SCROLL_POINTS.find(s =>
                !collectedScrolls.includes(s.id) && !horsZoneDuJour(s.lat, s.lng) &&
                _zoneOk('scroll:' + s.id, s, SCROLL_RADIUS) &&
                _marqueurAffiche(scrollMarkers, 'scroll', s.id)
            );
            currentNearbyScroll = nearbyScroll;
            const nearbyScrollDiv = document.getElementById('nearbyScroll');
            if (nearbyScroll) {
                // Les parchemins n'ont pas de nom (David, 19/10) : la console dit « Parchemin ».
                document.getElementById('scrollName').textContent = '📜 ' + T('Parchemin');
                const show = _shouldShowPoiConsole('scroll', nearbyScroll.id) && !_screenBlocked;
                if (show) nearbyScrollDiv.classList.remove('hidden');
                else if (_screenBlocked) nearbyScrollDiv.classList.add('hidden');
            } else {
                nearbyScrollDiv.classList.add('hidden');
                _shouldShowPoiConsole('scroll', null);
            }

            // Loot mystère
            const nearbyLoot = !_fieldOpen ? null : LOOT_POINTS.find(l =>
                !collectedLoots.includes(l.id) && !horsZoneDuJour(l.lat, l.lng) &&
                _zoneOk('loot:' + l.id, l, SCROLL_RADIUS) &&
                _marqueurAffiche(lootMarkers, 'loot', l.id)
            );
            currentNearbyLoot = nearbyLoot;
            const nearbyLootDiv = document.getElementById('nearbyLoot');
            if (nearbyLoot) {
                const show = _shouldShowPoiConsole('loot', nearbyLoot.id) && !_screenBlocked;
                if (show) nearbyLootDiv.classList.remove('hidden');
                else if (_screenBlocked) nearbyLootDiv.classList.add('hidden');
            } else {
                nearbyLootDiv.classList.add('hidden');
                _shouldShowPoiConsole('loot', null);
            }

            // Carnet resource (cassette / pellicule / encre)
            const nearbyCR = !_fieldOpen ? null : CARNET_RESOURCE_POINTS.find(pt =>
                !collectedCarnetResources.includes(pt.id) && !horsZoneDuJour(pt.lat, pt.lng) &&
                _zoneOk('carnet:' + pt.id, pt, CARNET_RESOURCE_RADIUS) &&
                _marqueurAffiche(carnetResourceMarkers, 'pt', pt.id)
            );
            currentNearbyCarnetResource = nearbyCR;
            const nearbyCRDiv = document.getElementById('nearbyCarnetResource');
            if (nearbyCR) {
                const type = _getCarnetResourceType(nearbyCR.id);
                document.getElementById('carnetResourceName').innerHTML = '<img src="' + encodeURI(type.image) + '" alt="' + T(type.label || 'ressource') + '" style="width:22px;height:22px;object-fit:contain;vertical-align:middle;margin-right:6px;display:inline-block;" draggable="false" onerror="this.style.display=\'none\';"/>' + T(type.label.charAt(0).toUpperCase() + type.label.slice(1));
                const show = _shouldShowPoiConsole('carnetResource', nearbyCR.id) && !_screenBlocked;
                if (show) nearbyCRDiv.classList.remove('hidden');
                else if (_screenBlocked) nearbyCRDiv.classList.add('hidden');
            } else {
                nearbyCRDiv.classList.add('hidden');
                _shouldShowPoiConsole('carnetResource', null);
            }

            // Panneaux
            checkNearbyPanneau();

            // Info points — halo ready + prompt TAP à portée
            currentNearbyInfo = null;
            (_fieldOpen ? infoMarkers : []).forEach(({ el, inner, info }) => {
                const alreadySaved = museumCollection.some(m => m.infoId === info.id);
                const halo = inner.querySelector('.interact-halo');
                const prompt = inner.querySelector('.tap-prompt');
                if (alreadySaved) {
                    // Photographié : le « TAP » et le halo vert allumés à l'entrée
                    // restaient affichés pour toujours sur le marqueur.
                    if (prompt) prompt.classList.remove('show');
                    if (halo) { halo.style.borderColor = 'rgba(96,165,250,0.7)'; halo.style.boxShadow = ''; }
                    return;
                }
                const inZone = !horsZoneDuJour(info.lat, info.lng) && _zoneOk('info:' + info.id, info, INFO_RADIUS)
                    && _marqueurAffiche(infoMarkers, 'info', info.id);
                if (inZone) {
                    currentNearbyInfo = info;
                    if (halo) { halo.style.borderColor = 'rgba(96,165,250,0.95)'; halo.style.boxShadow = '0 0 6px 2px rgba(96,165,250,0.45)'; halo.style.background = 'transparent'; }
                    if (prompt) prompt.classList.add('show');
                } else {
                    if (halo) { halo.style.borderColor = 'rgba(96,165,250,0.7)'; halo.style.boxShadow = ''; halo.style.background = 'transparent'; }
                    if (prompt) prompt.classList.remove('show');
                }
            });
            // Bannière panorama
            const nearbyInfoDiv = document.getElementById('nearbyInfo');
            if (currentNearbyInfo) {
                document.getElementById('infoPointName').textContent = currentNearbyInfo.title;
                const show = _shouldShowPoiConsole('info', currentNearbyInfo.id) && !_screenBlocked;
                if (show) nearbyInfoDiv.classList.remove('hidden');
                else if (_screenBlocked) nearbyInfoDiv.classList.add('hidden');
            } else {
                nearbyInfoDiv.classList.add('hidden');
                _shouldShowPoiConsole('info', null);
            }
            stackNearbyPanels();
        }

        // ==================== VISIBILITY ====================

        function updatePOIVisibility() {
            // Verrou du terrain : rien ne s'affiche avant la fin du tutoriel,
            // hormis l'Office du Tourisme (cf. _obPoiOuvert).
            if (!_obFieldOpen()) { _obMontrerPoiTuto(); return; }
            const allCards = Object.values(COLLECTIONS).flatMap(c => c.cards);
            const circleFeatures = [];

            poiMarkers.forEach(({ marker, el, poi }) => {
                // POI désactivé pour ce test (ex. parcours Bellecour reporté) : jamais affiché.
                if (poi.disabled) {
                    el.style.display = 'none';
                    return;
                }
                // POI de parcours verrouillé (ex. "ville du livre") : caché tant que
                // le déclencheur (validation Bellecour) n'a pas eu lieu.
                if (poi.gated === 'ville_du_livre' && !_villeDuLivreUnlocked) {
                    el.style.display = 'none';
                    return;
                }
                // Test Bellecour (section 12) : seuls les POI du périmètre s'affichent.
                if (horsZoneDuJour(poi.lat, poi.lng)) {
                    el.style.display = 'none';
                    return;
                }
                const status = getPoiThematicStatus(poi);

                if (status === 'local') {
                    // Carte locale disponible — affichage normal
                    const hasLocal = !collectedCards.includes(poi.localCardId);
                    el.style.display = hasLocal ? 'block' : 'none';
                    if (hasLocal) {
                        el.style.filter = '';
                        circleFeatures.push({ type: 'Feature', properties: { id: poi.id, status: 'local', lng: poi.lng, lat: poi.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(poi.lng, poi.lat, 50, ISOMETRIC_TILT)] } });
                    }
                } else if (status === 'thematic_available') {
                    // Carte thématique tirée, à collecter — aura dorée
                    el.style.display = 'block';
                    el.style.filter = 'hue-rotate(40deg) saturate(1.8) brightness(1.1)';
                    circleFeatures.push({ type: 'Feature', properties: { id: poi.id, status: 'thematic_available', lng: poi.lng, lat: poi.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(poi.lng, poi.lat, 50, ISOMETRIC_TILT)] } });
                } else if (status === 'cooldown') {
                    // Cooldown actif — visible mais atténué
                    el.style.display = 'block';
                    el.style.filter = 'grayscale(0.6) opacity(0.5)';
                    circleFeatures.push({ type: 'Feature', properties: { id: poi.id, status: 'cooldown', lng: poi.lng, lat: poi.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(poi.lng, poi.lat, 50, ISOMETRIC_TILT)] } });
                } else if (status === 'exhausted') {
                    // Pool épuisé — petit marqueur étoilé
                    el.style.display = 'block';
                    el.style.filter = 'sepia(0.5) opacity(0.4)';
                } else {
                    el.style.display = 'none';
                }
            });

            // Cercles MapLibre avec couleur par statut
            if (map.getSource('poi-circles')) {
                map.getSource('poi-circles').setData({
                    type: 'FeatureCollection',
                    features: circleFeatures
                });
                // Petit disque concentrique (8m de rayon) — lng/lat stockés dans properties
                if (map.getSource('poi-dot-source')) {
                    map.getSource('poi-dot-source').setData({
                        type: 'FeatureCollection',
                        features: circleFeatures.map(f => ({
                            type: 'Feature',
                            properties: f.properties,
                            geometry: { type: 'Polygon', coordinates: [_geoEllipse(f.properties.lng, f.properties.lat, 8, ISOMETRIC_TILT)] }
                        }))
                    });
                }
                // Couleur dynamique par statut
                map.setPaintProperty('poi-capture-circles', 'fill-color', [
                    'match', ['get', 'status'],
                    'thematic_available', '#F59E0B',
                    'cooldown', '#9CA3AF', '#A78BFA'
                ]);
                if (map.getLayer('poi-capture-circles-stroke')) {
                    map.setPaintProperty('poi-capture-circles-stroke', 'line-color', [
                        'match', ['get', 'status'],
                        'thematic_available', '#F59E0B',
                        'cooldown', '#9CA3AF', '#A78BFA'
                    ]);
                }
            }
            // Les zones du captureCanvas suivent la visibilité qu'on vient de
            // fixer : sans cet appel, elles ne se rafraîchissaient qu'au
            // prochain updateDust/Orb/Scroll/Loot.
            if (typeof _capUpdate === 'function') _capUpdate();
        }

        function updateDustVisibility() {
            // Verrou du terrain : rien ne s'affiche avant la fin du tutoriel —
            // sauf le point de poussière posé pour le tutoriel lui-même, sans lequel
            // le joueur n'aurait aucun moyen de finir son premier chapitre.
            const _open = _obFieldOpen();
            const visible = [];
            dustMarkers.forEach(({ marker, el, dust }) => {
                if (!_open && !dust.tuto) return;
                const show = !collectedDustPoints.includes(dust.id);
                el.style.display = show ? 'block' : 'none';
                if (show) visible.push(dust);
            });
            if (map.getSource('dust-circles')) {
                map.getSource('dust-circles').setData({
                    type: 'FeatureCollection',
                    features: visible.map(d => ({
                        type: 'Feature', properties: { id: d.id, lng: d.lng, lat: d.lat },
                        geometry: { type: 'Polygon', coordinates: [_geoEllipse(d.lng, d.lat, 30, ISOMETRIC_TILT)] }
                    }))
                });
            }
            _capUpdate();
        }

        function updateEchoVisibility() {
            // Verrou du terrain : rien ne s'affiche avant la fin du tutoriel.
            if (!_obFieldOpen()) return;
            const visible = [];
            echoMarkers.forEach(({ marker, el, echo }) => {
                // §3.4 : échos masqués pour le test 1.
                const show = !ECHOES_DISABLED && !collectedEchoes.includes(echo.id);
                el.style.display = show ? 'block' : 'none';
                if (show) visible.push(echo);
            });
            if (map.getSource('echo-circles')) {
                map.getSource('echo-circles').setData({
                    type: 'FeatureCollection',
                    features: visible.map(e => ({
                        type: 'Feature', properties: { id: e.id, lng: e.lng, lat: e.lat },
                        geometry: { type: 'Polygon', coordinates: [_geoEllipse(e.lng, e.lat, 30, ISOMETRIC_TILT)] }
                    }))
                });
            }
        }
        function updateOrbVisibility() {
            // Verrou du terrain : rien ne s'affiche avant la fin du tutoriel —
            // sauf l'orbe posée pour le tutoriel, que la jeune fille envoie
            // chercher quand la carte s'épuise.
            const _open = _obFieldOpen();
            const visible = [];
            orbMarkers.forEach(({ marker, el, orb }) => {
                if (!_open && !orb.tuto) return;
                const show = !collectedOrbs.includes(orb.id);
                el.style.display = show ? 'block' : 'none';
                if (show) visible.push(orb);
            });
            if (map.getSource('orb-circles')) {
                map.getSource('orb-circles').setData({
                    type: 'FeatureCollection',
                    features: visible.map(o => ({ type: 'Feature', properties: { id: o.id, lng: o.lng, lat: o.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(o.lng, o.lat, 30, ISOMETRIC_TILT)] } }))
                });
            }
            _capUpdate();
        }

        function updateScrollVisibility() {
            // Verrou du terrain : rien ne s'affiche avant la fin du tutoriel.
            if (!_obFieldOpen()) return;
            const visible = [];
            scrollMarkers.forEach(({ marker, el, scroll }) => {
                const show = !collectedScrolls.includes(scroll.id);
                el.style.display = show ? 'block' : 'none';
                if (show) visible.push(scroll);
            });
            if (map.getSource('scroll-circles')) {
                map.getSource('scroll-circles').setData({
                    type: 'FeatureCollection',
                    features: visible.map(s => ({ type: 'Feature', properties: { id: s.id, lng: s.lng, lat: s.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(s.lng, s.lat, 20, ISOMETRIC_TILT)] } }))
                });
                // scroll zones gérées par captureCanvas
            }
            _capUpdate();
        }

        function updateCarnetResourceVisibility() {
            // Verrou du terrain : rien ne s'affiche avant la fin du tutoriel.
            if (!_obFieldOpen()) return;
            const visible = [];
            carnetResourceMarkers.forEach(({ el, pt, type: _oldType }) => {
                const collected = collectedCarnetResources.includes(pt.id);
                if (collected) {
                    el.style.display = 'none';
                    return;
                }
                // Recalculer le type avec le map restauré par loadProgress
                const type = _getCarnetResourceType(pt.id);
                // Mettre à jour l'icône si elle diffère (tirage pre-load)
                const img = el.querySelector('img');
                if (img && img.src !== encodeURI(type.image) && !img.src.endsWith(encodeURI(type.image).replace(/^.*\//, ''))) {
                    img.src = encodeURI(type.image);
                    img.alt = type.label || 'ressource';
                }
                el.style.display = 'block';
                visible.push(pt);
            });
            if (map.getSource('carnet-resource-circles')) {
                map.getSource('carnet-resource-circles').setData({
                    type: 'FeatureCollection',
                    features: visible.map(pt => ({
                        type: 'Feature',
                        properties: { id: pt.id, lng: pt.lng, lat: pt.lat },
                        geometry: { type: 'Polygon', coordinates: [_geoEllipse(pt.lng, pt.lat, CARNET_RESOURCE_RADIUS, ISOMETRIC_TILT)] }
                    }))
                });
            }
            if (typeof _capUpdate === 'function') _capUpdate();
        }

        function updateLootVisibility() {
            // Verrou du terrain : rien ne s'affiche avant la fin du tutoriel.
            if (!_obFieldOpen()) return;
            const visible = [];
            lootMarkers.forEach(({ el, loot }) => {
                const show = !collectedLoots.includes(loot.id);
                el.style.display = show ? 'block' : 'none';
                if (show) visible.push(loot);
            });
            if (map.getSource('loot-circles')) {
                map.getSource('loot-circles').setData({
                    type: 'FeatureCollection',
                    features: visible.map(l => ({ type: 'Feature', properties: { id: l.id, lng: l.lng, lat: l.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(l.lng, l.lat, 20, ISOMETRIC_TILT)] } }))
                });
                // loot zones gérées par captureCanvas
            }
            _capUpdate();
        }

        // Icône poussière mémorielle — PNG centralisé (./main/img/icones/powder.webp)
        function dustIconHtml(size) {
            const s = size || 22;
            return `<img src="./main/img/icones/powder.webp" alt="poussière" style="width:${s}px;height:${s}px;object-fit:contain;display:inline-block;vertical-align:middle;pointer-events:none;" draggable="false">`;
        }
        // Variante "halo" pour les écrans de récompense (avec drop-shadow violet)
        const DUST_SVG_ICON = `<img src="./main/img/icones/powder.webp" alt="poussière" style="width:64px;height:64px;object-fit:contain;display:inline-block;filter:drop-shadow(0 0 10px rgba(168,85,247,0.8));pointer-events:none;" draggable="false">`;

        // Table de loot — pondérée
        const LOOT_TABLE = [
            { weight: 30, give: () => { memorialDust += 50; document.getElementById('dustCounter').textContent = memorialDust; saveProgress(); return { iconHtml: DUST_SVG_ICON, label: '+50 poussière mémorielle' }; } },
            { weight: 18, give: () => { addFilm(1); return { iconHtml: '🎞️', label: '+1 pellicule' }; } },
            { weight: 18, give: () => { bagInv.encre = (bagInv.encre||0)+1; saveProgress(); return { iconHtml: '🖋️', label: '+1 encre' }; } },
            { weight: 18, give: () => { bagInv.cassettes = (bagInv.cassettes||0)+1; saveProgress(); return { iconHtml: '📼', label: '+1 cassette' }; } },
            // Lot 3.4 : pas d'écho dans le test (poids nul tant que ECHOES_DISABLED).
            { weight: ECHOES_DISABLED ? 0 : 8,  give: () => { const types = Object.keys(SUPERTYPES); const t = types[Math.floor(Math.random()*types.length)]; bagInv.echos[t] = (bagInv.echos[t]||0)+1; saveProgress(); return { iconHtml: supertypePastille(t, 40),label: TF('Écho %1', T(SUPERTYPES[t].name)) }; } },
            { weight: 5,  give: () => { bagInv.orbes++; saveProgress(); return { iconHtml: '🔮', label: '+1 orbe de mémoire' }; } },
            { weight: 3,  give: () => { bagInv.parchemins.push({ id:'loot_scroll_'+Date.now(), name:'Parchemin', desc:'Trouvé dans un objet mystère.' }); saveProgress(); return { iconHtml: '📜', label: '+1 parchemin' }; } },
            // Pièce de tenue (David, 23/10) ; toutes obtenues : retombe sur la poussière.
            { weight: 25, give: () => {
                const id = avTirerPiece();
                if (!id) return LOOT_TABLE[0].give();
                const p = avDonnerPiece(id);
                return { iconHtml: avPieceIcone(id), label: TF('Tenue : %1', T(p.o.n)) };
            } },
        ];

        function collectLoot() {
            if (!currentNearbyLoot) return;
            saveProgress();
            const loot = currentNearbyLoot;
            collectedLoots.push(loot.id);
            markPoiCollected(loot.id, 'loots');
            markVisitedPoint('mystery', loot.id); // v3 : point-souvenir (n'affecte pas le % zone)
            Bruitages.jouer('butin');
            currentNearbyLoot = null;
            document.getElementById('nearbyLoot').classList.add('hidden');

            // Tirage pondéré
            const total = LOOT_TABLE.reduce((s, e) => s + e.weight, 0);
            let r = Math.random() * total;
            let reward = LOOT_TABLE[0];
            for (const entry of LOOT_TABLE) { r -= entry.weight; if (r <= 0) { reward = entry; break; } }
            const result = reward.give();

            updateLootVisibility();
            saveProgress();

            // Overlay révélation
            const overlay = document.getElementById('lootRevealOverlay');
            const iconEl  = document.getElementById('lootRevealIcon');
            const labelEl = document.getElementById('lootRevealLabel');
            // iconHtml peut être un SVG ou un emoji
            iconEl.innerHTML = result.iconHtml;
            labelEl.textContent = result.label;
            // Reset animation sur le contenu
            iconEl.style.animation = 'none';
            void iconEl.offsetWidth;
            iconEl.style.animation = 'lootPop 0.5s cubic-bezier(0.34,1.56,0.64,1) both';
            overlay.style.opacity       = '1';
            overlay.style.pointerEvents = 'all';
        }

        function closeLootReveal() {
            _showNearbyConsoles('loot');
            const overlay = document.getElementById('lootRevealOverlay');
            overlay.style.opacity       = '0';
            overlay.style.pointerEvents = 'none';
        }


        function updateInfoVisibility() {
            if (!_obFieldOpen()) return;   // section 12 : terrain ouvert avant la fin du tuto
            const visible = [];
            infoMarkers.forEach(({ marker, el, info }) => {
                const captured = museumCollection.some(m => m.infoId === info.id);
                el.style.display = 'block';
                if (captured) {
                    // Déjà photographié : reste visible comme repère (ne disparaît plus),
                    // atténué. Pas de cercle de capture, pas de re-déclenchement.
                    el.style.opacity = '0.5';
                    el.style.filter = 'grayscale(0.55)';
                } else {
                    el.style.opacity = '';
                    el.style.filter = '';
                    visible.push(info);
                }
            });
            if (map && map.getSource('info-circles')) {
                map.getSource('info-circles').setData({
                    type: 'FeatureCollection',
                    features: visible.map(info => ({
                        type: 'Feature', properties: { id: info.id },
                        geometry: { type: 'Point', coordinates: [info.lng, info.lat] }
                    }))
                });
            }
        }


