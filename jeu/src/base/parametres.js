        // ══════════════════════════════════════════════════════════════
        // PARAMÈTRES — langue · calques · son
        // Le panneau remplace les deux boutons flottants d'avant (calque
        // quartiers, musique) et l'entrée langue du menu avatar.
        // ══════════════════════════════════════════════════════════════
        function openSettings() {
            const ov = document.getElementById('settingsOverlay');
            if (!ov) return;
            syncSettingsPanel();
            ov.classList.add('open');
        }
        function closeSettings() {
            const ov = document.getElementById('settingsOverlay');
            if (ov) ov.classList.remove('open');
        }
        function handleSettingsBackdrop(e) {
            if (e.target === e.currentTarget) closeSettings();
        }
        // État reflété à l'ouverture seulement : le panneau n'est lu que
        // quand il est visible, pas besoin d'une synchro permanente.
        function syncSettingsPanel() {
            const isEn = (typeof CURRENT_LANG !== 'undefined' && CURRENT_LANG === 'en');
            const fr = document.getElementById('setLangFr');
            const en = document.getElementById('setLangEn');
            if (fr) fr.classList.toggle('active', !isEn);
            if (en) en.classList.toggle('active', isEn);
            const sw = document.getElementById('setZonesSwitch');
            if (sw) sw.classList.toggle('on', _zonesLayerVisible);
            if (typeof BgMusic !== 'undefined' && BgMusic.syncSettings) BgMusic.syncSettings();
            // Session : sans code (ou invité), rien à clôturer ; close, le bouton s'éteint.
            const a = (typeof _accesLire === 'function') ? (_acces || _accesLire()) : null;
            const avecCode = !!(a && a.code && !a.invite);
            ['settingsSessionRow', 'settingsSessionNote'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = avecCode ? '' : 'none';
            });
            const sb = document.getElementById('settingsSessionBtn');
            if (sb && avecCode) {
                sb.disabled = !!a.sessionClosed;
                sb.textContent = T(a.sessionClosed ? 'Session terminée ✓' : 'Terminer ma session');
            }
            // Ma partie (protéger / retrouver, src/base/en-ligne.js)
            if (window.EnLigne) window.EnLigne.syncReglages();
        }
        // Choisir la langue déjà active ne doit rien faire : toggleLanguage
        // recharge la page.
        function setSettingsLang(lang) {
            const isEn = (typeof CURRENT_LANG !== 'undefined' && CURRENT_LANG === 'en');
            if ((lang === 'en') === isEn) return;
            toggleLanguage();
        }
        function onSettingsVolume(val) {
            const pct = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
            const lbl = document.getElementById('settingsVolumeVal');
            if (lbl) lbl.textContent = pct + ' %';
            if (typeof BgMusic !== 'undefined' && BgMusic.setVolume) BgMusic.setVolume(pct / 100);
        }

        // ── Détail de complétion d'une zone (clic sur le bandeau) ──
        function _injectZoneDetailCSS() {
            if (document.getElementById('zoneDetailStyle')) return;
            const st = document.createElement('style');
            st.id = 'zoneDetailStyle';
            st.textContent =
                "#zoneDetailPanel{position:fixed;inset:0;z-index:9500;display:none;align-items:center;justify-content:center;"
              + "background:rgba(10,8,18,0.55);}"
              + "#zoneDetailPanel.show{display:flex;}"
              + ".zd-card{font-family:'Crimson Pro','Crimson Text',Georgia,serif;background:#F6F2E8;border:1px solid #9B6D2E;"
              + "border-radius:14px;padding:18px 20px 20px;width:min(320px,86vw);box-shadow:0 10px 40px rgba(0,0,0,0.4);position:relative;}"
              + ".zd-close{position:absolute;top:8px;right:10px;background:none;border:none;font-size:18px;color:#8a5a1e;cursor:pointer;line-height:1;}"
              + ".zd-title{font-size:15px;font-weight:700;color:#6A5028;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;padding-right:22px;line-height:1.2;}"
              + ".zd-pct{font-size:30px;font-weight:800;color:#8a5a1e;line-height:1;}"
              + ".zd-bar{height:7px;background:rgba(106,80,40,0.18);border-radius:4px;overflow:hidden;margin:8px 0 14px;}"
              + ".zd-bar-fill{height:100%;background:#C89039;border-radius:4px;}"
              + ".zd-row{display:flex;justify-content:space-between;font-size:14px;color:#5a4a30;padding:5px 0;border-top:1px solid rgba(106,80,40,0.12);}"
              + ".zd-row span:last-child{font-weight:700;color:#6A5028;}";
            document.head.appendChild(st);
        }
        function openZoneDetail(zoneId) {
            const zone = TEST_ZONES.find(z => z.id === zoneId);
            if (!zone) return;
            if (typeof _obOnOpenZoneDetail === 'function') _obOnOpenZoneDetail();
            _injectZoneDetailCSS();
            const c = computeZoneCompletion(zone);
            const d = c.detail;
            let panel = document.getElementById('zoneDetailPanel');
            if (!panel) {
                panel = document.createElement('div');
                panel.id = 'zoneDetailPanel';
                panel.addEventListener('click', e => { if (e.target === panel) closeZoneDetail(); });
                document.body.appendChild(panel);
            }
            const row = (label, faits, total) => '<div class="zd-row"><span>' + label + '</span><span>' + faits + '/' + total + '</span></div>';
            panel.innerHTML =
                '<div class="zd-card">'
              + '<button class="zd-close" onclick="closeZoneDetail()">✕</button>'
              + '<div class="zd-title">' + zone.name + '</div>'
              + '<div class="zd-pct">' + c.percentage + '%</div>'
              + '<div class="zd-bar"><div class="zd-bar-fill" style="width:' + c.percentage + '%"></div></div>'
              + row('Cartes-lieu', d.cartes.faits, d.cartes.total)
              + row('Panoramas', d.panoramas.faits, d.panoramas.total)
              + row("Points d'info", d.pointsInfo.faits, d.pointsInfo.total)
              + '<div class="zd-row"><span>Marche</span><span>' + Math.round(d.marche.meters) + ' / ' + d.marche.target + ' m</span></div>'
              + '</div>';
            panel.classList.add('show');
        }
        function closeZoneDetail() {
            const panel = document.getElementById('zoneDetailPanel');
            if (panel) panel.classList.remove('show');
        }

        // ── Bouton test : bascule l'aperçu "zones complétées" (100%) ──
        function testToggleCompleteZones() {
            _previewCompleteZones = !_previewCompleteZones;
            refreshZonesLayer();
            if (typeof showToast === 'function') showToast(_previewCompleteZones ? '🗺️ Zones : aperçu complété (100%)' : '↩ Zones : complétion réelle');
        }

        // ── Points-souvenirs : rendu + marquage ──
        function buildVisitedPointsGeoJSON() {
            return {
                type: 'FeatureCollection',
                features: visitedPoints.map(p => ({ type: 'Feature', properties: { type: p.type }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } }))
            };
        }
        function refreshVisitedPointsLayer() {
            if (typeof map !== 'undefined' && map && map.getSource && map.getSource('visited-points')) {
                map.getSource('visited-points').setData(buildVisitedPointsGeoJSON());
            }
        }
        // Appelé à chaque action significative (carte, panorama, info, parchemin, mystère).
        // Enregistre un point à la position ACTUELLE du joueur (pas celle de l'objet).
        function markVisitedPoint(type, ref) {
            if (typeof playerPos === 'undefined' || !playerPos) return; // pas de position → rien
            visitedPoints.push({ lat: playerPos.lat, lng: playerPos.lng, type, timestamp: Date.now(), ref: ref || null });
            saveVisitedPoints();
            refreshVisitedPointsLayer();
        }

        // Ray-casting : le point {lat,lng} est-il dans le polygone [{lat,lng}] ? (zones + réutilisable)
        function pointInPolygonLatLng(pt, polygon) {
            let inside = false;
            for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
                const xi = polygon[i].lng, yi = polygon[i].lat;
                const xj = polygon[j].lng, yj = polygon[j].lat;
                const intersect = ((yi > pt.lat) !== (yj > pt.lat)) &&
                    (pt.lng < (xj - xi) * (pt.lat - yi) / (yj - yi) + xi);
                if (intersect) inside = !inside;
            }
            return inside;
        }

        // ── Toasts onboarding "lore" (§3.3) ──
        // ── Toast système ────────────────────────────────────────────
        // Message court et factuel : ce qu'on vient de gagner, ce qui manque,
        // ce qui est refusé. Distinct du toast « lore » (sépia, narratif) et
        // du toast de carte. Appelé depuis une soixantaine d'endroits — sans
        // lui, un manque de fourniture ou un refus ne produisait aucun retour.
        // icone (facultatif, 31/10) : HTML d'une icône du jeu placé devant le texte
        // (ex. ICONE_POUSSIERE) ; le message, lui, reste inséré en texte brut.
        function showToast(msg, ms, icone) {
            if (!msg) return;
            if (!document.getElementById('sysToastStyle')) {
                const st = document.createElement('style');
                st.id = 'sysToastStyle';
                st.textContent = ".sys-toast{position:absolute;top:90px;left:50%;transform:translateX(-50%) translateY(-8px);"
                    + "z-index:1600;max-width:min(320px,86%);background:rgba(15,12,28,0.92);backdrop-filter:blur(8px);"
                    + "-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.14);border-radius:24px;"
                    + "padding:9px 18px;font-size:13px;font-weight:700;color:#fff;text-align:center;line-height:1.4;"
                    + "box-shadow:0 4px 20px rgba(0,0,0,0.5);opacity:0;transition:opacity .22s ease,transform .22s ease;"
                    + "pointer-events:none;}"
                    + ".sys-toast.show{opacity:1;transform:translateX(-50%) translateY(0);}";
                document.head.appendChild(st);
            }
            // Un seul à la fois : le dernier message est le plus pertinent
            const old = document.getElementById('sysToast');
            if (old) old.remove();
            const el = document.createElement('div');
            el.id = 'sysToast';
            el.className = 'sys-toast';
            el.textContent = msg;
            if (icone) el.insertAdjacentHTML('afterbegin', icone + ' ');
            (document.getElementById('mainApp') || document.body).appendChild(el);
            requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
            setTimeout(() => {
                el.classList.remove('show');
                setTimeout(() => { if (el.parentNode) el.remove(); }, 260);
            }, ms || 2400);
        }


        // ==================== COLLECTION ====================

        // ==================== MISE AU POINT ====================

        let mapointCard = null;
        let lastRevealedCard = null;
        let mapointAnimId = null;
        let mapointState = {};

        let _mapointOpen = false;
