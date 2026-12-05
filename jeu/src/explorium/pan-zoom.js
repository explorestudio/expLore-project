        // ═══════════════════════════════════════════════════════
        // PAN & ZOOM
        // ═══════════════════════════════════════════════════════
        function v2ApplyTransform() {
            const plane = document.getElementById('v2Plane');
            if (plane) plane.style.transform = `translate(${v2State.panX}px, ${v2State.panY}px) scale(${v2State.zoom})`;
        }
        // Dézoom maximal (David, 19/10) : l'image couvre tout l'écran de l'Explorium,
        // aucun bord noir au-delà.
        function v2ZoomMin() {
            const stage = document.getElementById('v2Stage');
            const r = stage ? stage.getBoundingClientRect() : null;
            if (!r || !r.width || !r.height) return 0.35;
            return Math.max(r.width / V2_MAP_W, r.height / V2_MAP_H);
        }
        function v2ClampPan() {
            const stage = document.getElementById('v2Stage');
            if (!stage) return;
            const r = stage.getBoundingClientRect();
            if (r.width && r.height) v2State.zoom = Math.max(v2ZoomMin(), v2State.zoom);
            const w = V2_MAP_W * v2State.zoom, h = V2_MAP_H * v2State.zoom;
            if (w < r.width) v2State.panX = (r.width - w)/2;
            else v2State.panX = Math.max(r.width - w, Math.min(0, v2State.panX));
            if (h < r.height) v2State.panY = (r.height - h)/2;
            else v2State.panY = Math.max(r.height - h, Math.min(0, v2State.panY));
        }
        function v2CenterOnPresquile() {
            const stage = document.getElementById('v2Stage');
            const r = stage.getBoundingClientRect();
            // Zoom serré : ~1.5x du fit-to-width — on voit ~6-8 nœuds sur la portion visible.
            const fitZoom = r.width / V2_MAP_W;
            v2State.zoom = Math.max(fitZoom * 1.6, 0.7);
            // Centre initial : Presqu'île — un peu en bas pour avoir Croix-Rousse au-dessus visible
            v2State.panX = r.width/2 - 0.42 * V2_MAP_W * v2State.zoom;
            v2State.panY = r.height/2 - 0.48 * V2_MAP_H * v2State.zoom;
            v2ClampPan();
            v2ApplyTransform();
        }

        // ── Pan/zoom animé vers une position normalisée 0..1, zoom plus serré (~2.2x) ──
        function v2AnimateCameraTo(targetX, targetY, targetZoom, durationMs) {
            return new Promise(resolve => {
                const stage = document.getElementById('v2Stage');
                if (!stage) { resolve(); return; }
                const r = stage.getBoundingClientRect();
                const startPanX = v2State.panX;
                const startPanY = v2State.panY;
                const startZoom = v2State.zoom;
                // Pan cible : centrer (targetX, targetY) à l'écran avec le zoom cible
                const endZoom = targetZoom;
                const endPanX = r.width/2  - targetX * V2_MAP_W * endZoom;
                const endPanY = r.height/2 - targetY * V2_MAP_H * endZoom;
                const t0 = performance.now();
                const dur = durationMs || 900;
                function step(now) {
                    const t = Math.min(1, (now - t0) / dur);
                    // Ease in-out cubic
                    const k = t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2;
                    v2State.panX = startPanX + (endPanX - startPanX) * k;
                    v2State.panY = startPanY + (endPanY - startPanY) * k;
                    v2State.zoom = startZoom + (endZoom - startZoom) * k;
                    v2ClampPan();
                    v2ApplyTransform();
                    if (t < 1) requestAnimationFrame(step);
                    else resolve();
                }
                requestAnimationFrame(step);
            });
        }

        // ── Séquence cinématique : pour chaque lumen pending, on zoom dessus et on l'allume ──
        let v2LumenSequencePlaying = false;
        async function v2PlayPendingLumensSequence() {
            if (v2LumenSequencePlaying) return;
            if (!v2PendingLumens.length) return;
            v2LumenSequencePlaying = true;
            const stage = document.getElementById('v2Stage');
            const r = stage?.getBoundingClientRect();
            const fitZoom = r ? r.width / V2_MAP_W : 0.5;
            const cinematicZoom = Math.max(fitZoom * 2.0, 0.9);
            // Petit délai initial pour que le joueur prenne la mesure de l'écran
            await new Promise(res => setTimeout(res, 400));
            while (v2PendingLumens.length > 0) {
                const lumen = v2PendingLumens[0];
                // 1. Caméra vers la position (zoom serré)
                await v2AnimateCameraTo(lumen.x, lumen.y, cinematicZoom, 900);
                // 2. Petite pause "regard"
                await new Promise(res => setTimeout(res, 250));
                // 3. Lumen "s'allume" : on le déplace de pending vers placed → refresh
                v2PendingLumens.shift();
                v2PlacedLumens.push(lumen);
                v2RenderAll();
                // 4. Pause pour admirer l'éclairage
                await new Promise(res => setTimeout(res, 700));
            }
            // 5. Retour caméra à la vue Presqu'île
            await new Promise(res => setTimeout(res, 200));
            const stage2 = document.getElementById('v2Stage');
            const r2 = stage2?.getBoundingClientRect();
            const finalZoom = r2 ? Math.max((r2.width / V2_MAP_W) * 1.6, 0.7) : 0.8;
            await v2AnimateCameraTo(0.42, 0.48, finalZoom, 900);
            v2LumenSequencePlaying = false;
        }

        // ── Séquence d'ouverture : nouvelles cartes, puis lumens (demande de David, 16/10) ──
        // Comme pour les lumens : la caméra va sur chaque carte obtenue depuis la
        // dernière visite ; elle apparaît (éclosion + éclat) et allume sa zone.
        let v2CartesSequencePlaying = false;
        async function v2PlayPendingCardsSequence() {
            if (v2CartesSequencePlaying || v2LumenSequencePlaying) return;
            const attente = v2CartesEnAttente();
            if (!attente.length) { if (v2PendingLumens.length) v2PlayPendingLumensSequence(); return; }
            v2CartesSequencePlaying = true;
            const stage = document.getElementById('v2Stage');
            const r = stage?.getBoundingClientRect();
            const fitZoom = r ? r.width / V2_MAP_W : 0.5;
            const cinematicZoom = Math.max(fitZoom * 2.0, 0.9);
            await new Promise(res => setTimeout(res, 400));
            for (const id of attente) {
                const pos = V2_POSITIONS[id];
                if (!pos) continue;
                await v2AnimateCameraTo(pos.x, pos.y, cinematicZoom, 900);
                await new Promise(res => setTimeout(res, 250));
                if (!v2CartesRevelees.includes(id)) v2CartesRevelees.push(id);
                try { saveProgress(); } catch (e) {}
                v2RenderAll();
                // Éclosion : l'échelle s'anime sur un groupe intérieur (le <g> porte la position)
                const g = document.querySelector('#v2NodesLayer > g[data-card="' + id + '"]');
                if (g) {
                    const dedans = document.createElementNS(V2_SVG_NS, 'g');
                    dedans.setAttribute('class', 'v2-carte-eclot');
                    while (g.firstChild) dedans.appendChild(g.firstChild);
                    g.appendChild(dedans);
                    const anneau = document.createElementNS(V2_SVG_NS, 'circle');
                    anneau.setAttribute('r', 22);
                    anneau.setAttribute('class', 'v2-carte-eclat');
                    g.appendChild(anneau);
                }
                await new Promise(res => setTimeout(res, 900));
            }
            v2CartesSequencePlaying = false;
            if (v2PendingLumens.length) { v2PlayPendingLumensSequence(); return; }   // ramène la caméra
            const r2 = document.getElementById('v2Stage')?.getBoundingClientRect();
            const finalZoom = r2 ? Math.max((r2.width / V2_MAP_W) * 1.6, 0.7) : 0.8;
            await v2AnimateCameraTo(0.42, 0.48, finalZoom, 900);
        }
        function v2SequenceEnAttente() {
            return v2CartesEnAttente().length > 0 || v2PendingLumens.length > 0;
        }

        let v2PanZoomAttached = false;
        function v2AttachPanZoom() {
            if (v2PanZoomAttached) return;
            v2PanZoomAttached = true;
            const stage = document.getElementById('v2Stage');
            const pointers = new Map();
            let lastDist = 0;
            let panStart = null;
            stage.addEventListener('pointerdown', (e) => {
                if (e.target.closest('.v2-node, .v2-media')) return;
                try { stage.setPointerCapture(e.pointerId); } catch(_) {}
                pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                if (pointers.size === 1) {
                    panStart = { x: e.clientX, y: e.clientY, panX: v2State.panX, panY: v2State.panY };
                } else if (pointers.size === 2) {
                    const pts = [...pointers.values()];
                    lastDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                }
            });
            stage.addEventListener('pointermove', (e) => {
                if (!pointers.has(e.pointerId)) return;
                pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                if (pointers.size === 1 && panStart) {
                    v2State.panX = panStart.panX + (e.clientX - panStart.x);
                    v2State.panY = panStart.panY + (e.clientY - panStart.y);
                    v2ClampPan(); v2ApplyTransform();
                } else if (pointers.size === 2) {
                    const pts = [...pointers.values()];
                    const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                    if (lastDist) {
                        const factor = d / lastDist;
                        const cx = (pts[0].x + pts[1].x)/2, cy = (pts[0].y + pts[1].y)/2;
                        const sr = stage.getBoundingClientRect();
                        const mx = cx - sr.left, my = cy - sr.top;
                        const newZoom = Math.max(v2ZoomMin(), Math.min(2.0, v2State.zoom * factor));
                        v2State.panX = mx - (mx - v2State.panX) * (newZoom / v2State.zoom);
                        v2State.panY = my - (my - v2State.panY) * (newZoom / v2State.zoom);
                        v2State.zoom = newZoom;
                        v2ClampPan(); v2ApplyTransform();
                    }
                    lastDist = d;
                }
            });
            const endP = (e) => {
                pointers.delete(e.pointerId);
                if (pointers.size < 2) lastDist = 0;
                if (pointers.size === 0) panStart = null;
            };
            stage.addEventListener('pointerup', endP);
            stage.addEventListener('pointercancel', endP);
            stage.addEventListener('wheel', (e) => {
                e.preventDefault();
                const sr = stage.getBoundingClientRect();
                const mx = e.clientX - sr.left, my = e.clientY - sr.top;
                const factor = e.deltaY < 0 ? 1.1 : 0.9;
                const newZoom = Math.max(v2ZoomMin(), Math.min(2.0, v2State.zoom * factor));
                v2State.panX = mx - (mx - v2State.panX) * (newZoom / v2State.zoom);
                v2State.panY = my - (my - v2State.panY) * (newZoom / v2State.zoom);
                v2State.zoom = newZoom;
                v2ClampPan(); v2ApplyTransform();
            }, { passive: false });
        }

