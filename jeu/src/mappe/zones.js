        // ════════════════════════════════════════════════════════════════
        //  ZONES PRÉ-DÉFINIES (% complétion) + POINTS-SOUVENIRS (v3)
        //  Remplace l'ancien système de triangulation. Deux couches :
        //   • zones nommées avec % → « où tu en es »
        //   • points-souvenirs personnels → « d'où tu viens »
        // ════════════════════════════════════════════════════════════════

        // 7 zones nommées couvrant le périmètre de test. Contours approximatifs :
        // ils peuvent se chevaucher ; un point compte pour toutes les zones qui le contiennent.
        // Pavage rectangulaire jointif (distinct + couverture totale). Bornes :
        //   Saône x1=4.828, Rhône x2=4.841 ; latitudes y1=45.744, y2=45.760.
        //   Confluence = pointe sud-ouest (xc=4.822). Ajustable via ces bornes.
        const TEST_ZONES = CONTENU.TEST_ZONES;

        // Points-souvenirs : { lat, lng, type, timestamp, ref }. Permanents, locaux, jamais réinit.
        let visitedPoints = [];
        function saveVisitedPoints() {
            try { localStorage.setItem('expLore_visitedPoints_v1', JSON.stringify(visitedPoints)); } catch(e) {}
        }
        function loadVisitedPoints() {
            try { const raw = localStorage.getItem('expLore_visitedPoints_v1'); visitedPoints = raw ? JSON.parse(raw) : []; }
            catch(e) { visitedPoints = []; }
        }

        // ── Distance parcourue par zone : la marche compte dans la complétion ──
        let zoneDistance = {};                 // { zoneId: mètres cumulés }
        const ZONE_DISTANCE_TARGET = 1000;     // 1 km marché dans la zone = objectif "marche" plein
        let _previewCompleteZones = false;     // bouton test : force l'affichage à 100%
        function saveZoneDistance() {
            try { localStorage.setItem('expLore_zoneDistance_v1', JSON.stringify(zoneDistance)); } catch(e) {}
        }
        function loadZoneDistance() {
            try { const raw = localStorage.getItem('expLore_zoneDistance_v1'); zoneDistance = raw ? JSON.parse(raw) : {}; }
            catch(e) { zoneDistance = {}; }
        }
        // Ajoute des mètres à la zone contenant le joueur (appelé par les trackers de distance).
        function addZoneDistance(lat, lng, meters) {
            if (!meters || meters <= 0) return;
            const zone = findZoneOf(lat, lng);
            if (!zone) return;
            zoneDistance[zone.id] = (zoneDistance[zone.id] || 0) + meters;
            saveZoneDistance();
        }

        // ── Zones : état d'accomplissement des objets ──
        function isCardCaptured(poiId) {
            const poi = POIS.find(p => p.id === poiId);
            return poi ? collectedCards.includes(poi.localCardId) : collectedCards.includes(poiId);
        }
        function isPanoramaTaken(infoId) {
            return museumCollection.some(m => m.infoId === infoId);
        }
        function isPanneauCompleted(panId) {
            return !!(panneauState[panId] && panneauState[panId].lootboxOpened);
        }

        // % de complétion d'une zone : cartes-lieu capturées + panoramas + points d'info.
        // (parchemins/poussière/orbes/mystères ne comptent pas — trop volatils.)
        function computeZoneCompletion(zone) {
            const inZone = obj => pointInPolygonLatLng({ lat: obj.lat, lng: obj.lng }, zone.polygon);
            const cartes     = POIS.filter(p => !p.disabled && inZone(p)); // POI désactivés (Bellecour) exclus
            const panoramas  = INFO_POINTS.filter(inZone);
            const pointsInfo = PANNEAU_POINTS.filter(inZone);
            const cartesFaites    = cartes.filter(c => isCardCaptured(c.id)).length;
            const panoramasFaits  = panoramas.filter(p => isPanoramaTaken(p.id)).length;
            const pointsInfoFaits = pointsInfo.filter(p => isPanneauCompleted(p.id)).length;
            // La MARCHE compte comme un objectif à part entière (+1 au total) : la
            // fraction parcourue (0..1) sur ZONE_DISTANCE_TARGET s'ajoute aux "faits".
            const meters   = zoneDistance[zone.id] || 0;
            const distFrac = Math.min(1, meters / ZONE_DISTANCE_TARGET);
            const total = cartes.length + panoramas.length + pointsInfo.length + 1; // +1 = objectif marche
            let faits   = cartesFaites + panoramasFaits + pointsInfoFaits + distFrac;
            let percentage = total > 0 ? Math.round((faits / total) * 100) : 0;
            if (_previewCompleteZones) { faits = total; percentage = 100; } // bouton test
            return {
                total, faits, percentage,
                detail: {
                    cartes:     { total: cartes.length,     faits: _previewCompleteZones ? cartes.length     : cartesFaites },
                    panoramas:  { total: panoramas.length,  faits: _previewCompleteZones ? panoramas.length  : panoramasFaits },
                    pointsInfo: { total: pointsInfo.length, faits: _previewCompleteZones ? pointsInfo.length : pointsInfoFaits },
                    marche:     { meters: _previewCompleteZones ? ZONE_DISTANCE_TARGET : meters, target: ZONE_DISTANCE_TARGET, frac: _previewCompleteZones ? 1 : distFrac }
                }
            };
        }

        // Zone contenant un point (pour les points-souvenirs / usages futurs).
        function findZoneOf(lat, lng) {
            return TEST_ZONES.find(zone => pointInPolygonLatLng({ lat, lng }, zone.polygon));
        }

        function buildZonesGeoJSON() {
            return {
                type: 'FeatureCollection',
                features: TEST_ZONES.map(zone => {
                    const c = computeZoneCompletion(zone);
                    return {
                        type: 'Feature',
                        properties: { id: zone.id, name: zone.name, percentage: c.percentage, label: zone.name + ' · ' + c.percentage + '%' },
                        geometry: { type: 'Polygon', coordinates: [ zone.polygon.map(p => [p.lng, p.lat]).concat([[zone.polygon[0].lng, zone.polygon[0].lat]]) ] }
                    };
                })
            };
        }
        function refreshZonesLayer() {
            if (typeof map !== 'undefined' && map && map.getSource && map.getSource('test-zones')) {
                map.getSource('test-zones').setData(buildZonesGeoJSON());
            }
            updateZoneBadges();
        }

        // ── Badges HTML de zone (nom + barre de progression + %) ──
        let _zoneBadges = {}; // id -> { marker, el }
        function _zoneCentroid(zone) {
            let lat = 0, lng = 0;
            zone.polygon.forEach(p => { lat += p.lat; lng += p.lng; });
            const n = zone.polygon.length || 1;
            return { lat: lat / n, lng: lng / n };
        }
        function _injectZoneBadgeCSS() {
            if (document.getElementById('zoneBadgeStyle')) return;
            const st = document.createElement('style');
            st.id = 'zoneBadgeStyle';
            st.textContent =
                ".zone-badge{font-family:'Crimson Pro','Crimson Text',Georgia,serif;background:rgba(246,242,232,0.94);"
              + "border:1px solid #9B6D2E;border-radius:9px;padding:4px 9px 5px;max-width:150px;box-shadow:0 2px 9px rgba(0,0,0,0.20);"
              + "pointer-events:auto;cursor:pointer;text-align:center;user-select:none;}"
              + ".zone-badge-name{font-size:10px;font-weight:600;color:#6A5028;text-transform:uppercase;letter-spacing:0.4px;"
              + "line-height:1.15;margin-bottom:3px;}"
              + ".zone-badge-row{display:flex;align-items:center;gap:6px;justify-content:center;}"
              + ".zone-badge-bar{flex:1;height:5px;max-width:64px;background:rgba(106,80,40,0.18);border-radius:3px;overflow:hidden;}"
              + ".zone-badge-bar-fill{height:100%;width:0%;background:#C89039;border-radius:3px;transition:width .45s ease;}"
              + ".zone-badge-pct{font-size:13px;font-weight:800;color:#8a5a1e;min-width:34px;text-align:right;}"
              + ".zone-badge.is-empty{opacity:0.7;}.zone-badge.is-empty .zone-badge-pct{color:#9a9284;}"
              + ".zone-badge.is-done{border-color:#2E7D46;}.zone-badge.is-done .zone-badge-bar-fill{background:#2E9E54;}"
              + ".zone-badge.is-done .zone-badge-pct{color:#2E7D46;}";
            document.head.appendChild(st);
        }
        function initZoneBadges() {
            if (typeof map === 'undefined' || !map || typeof maplibregl === 'undefined') return;
            if (Object.keys(_zoneBadges).length) return; // déjà créés
            _injectZoneBadgeCSS();
            TEST_ZONES.forEach(zone => {
                const c = _zoneCentroid(zone);
                const el = document.createElement('div');
                el.className = 'zone-badge';
                el.innerHTML = '<div class="zone-badge-name"></div>'
                    + '<div class="zone-badge-row"><div class="zone-badge-bar"><div class="zone-badge-bar-fill"></div></div>'
                    + '<div class="zone-badge-pct">0%</div></div>';
                el.querySelector('.zone-badge-name').textContent = zone.name;
                el.title = 'Voir le détail de la complétion';
                el.addEventListener('click', () => openZoneDetail(zone.id));
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([c.lng, c.lat]).addTo(map);
                _zoneBadges[zone.id] = { marker, el };
            });
            updateZoneBadges();
        }
        function updateZoneBadges() {
            TEST_ZONES.forEach(zone => {
                const b = _zoneBadges[zone.id];
                if (!b) return;
                const pct = computeZoneCompletion(zone).percentage;
                const fill = b.el.querySelector('.zone-badge-bar-fill');
                const pctEl = b.el.querySelector('.zone-badge-pct');
                if (fill) fill.style.width = pct + '%';
                if (pctEl) pctEl.textContent = pct + '%';
                b.el.classList.toggle('is-empty', pct === 0);
                b.el.classList.toggle('is-done', pct === 100);
            });
        }

        // ── Calque quartiers : afficher/masquer contours + badges (persistant) ──
        let _zonesLayerVisible = (() => {
            try { return localStorage.getItem('explore_zonesLayerVisible') !== '0'; } catch(e) { return true; }
        })();
        function applyZonesLayerVisibility() {
            // Test Bellecour (section 12) : zones de quartier masquées tant que le
            // périmètre du test est affiché (la jauge du périmètre les remplace).
            const montrer = _zonesLayerVisible && _perimetreLeve;
            const vis = montrer ? 'visible' : 'none';
            try { if (map && map.getLayer && map.getLayer('zones-line')) map.setLayoutProperty('zones-line', 'visibility', vis); } catch(e) {}
            Object.values(_zoneBadges).forEach(b => { if (b && b.el) b.el.style.display = montrer ? '' : 'none'; });
            const sw = document.getElementById('setZonesSwitch');
            if (sw) sw.classList.toggle('on', _zonesLayerVisible);
        }
        function toggleZonesLayer() {
            _zonesLayerVisible = !_zonesLayerVisible;
            try { localStorage.setItem('explore_zonesLayerVisible', _zonesLayerVisible ? '1' : '0'); } catch(e) {}
            applyZonesLayerVisibility();
        }

