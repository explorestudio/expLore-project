        // ══════════════════════════════════════════════════════════════
        // STUDIO — thème personnalisable
        // Les trois pièces peignent leurs surfaces avec des variables CSS
        // (cf. le bloc :root --st-*). Changer une variable repeint le décor
        // sans toucher au dessin. Le choix est persisté.
        // ══════════════════════════════════════════════════════════════
        const STUDIO_THEME_KEY = 'explore_studioTheme';
        const STUDIO_PALETTES = {
            murGauche: { titre: 'Mur gauche', apercu: '--st-wall-l', choix: [
                { nom: 'Prune',   vars: { '--st-wall-l': '#584a72', '--st-skirt-l': '#6f6390' } },
                { nom: 'Ardoise', vars: { '--st-wall-l': '#46525f', '--st-skirt-l': '#5b6b7a' } },
                { nom: 'Terre',   vars: { '--st-wall-l': '#6a5344', '--st-skirt-l': '#856854' } },
                { nom: 'Mousse',  vars: { '--st-wall-l': '#4a5c4e', '--st-skirt-l': '#607762' } },
            ]},
            murDroit: { titre: 'Mur droit', apercu: '--st-wall-r', choix: [
                { nom: 'Prune',   vars: { '--st-wall-r': '#443a5c', '--st-skirt-r': '#584d78' } },
                { nom: 'Ardoise', vars: { '--st-wall-r': '#36404b', '--st-skirt-r': '#48555f' } },
                { nom: 'Terre',   vars: { '--st-wall-r': '#554136', '--st-skirt-r': '#6b5244' } },
                { nom: 'Mousse',  vars: { '--st-wall-r': '#3a4a3e', '--st-skirt-r': '#4c5f4f' } },
            ]},
            sol: { titre: 'Sol', apercu: '--st-floor', choix: [
                { nom: 'Noyer',       vars: { '--st-floor': '#6a4228' } },
                { nom: 'Chêne clair', vars: { '--st-floor': '#8a6038' } },
                { nom: 'Chêne foncé', vars: { '--st-floor': '#4e3020' } },
                { nom: 'Pierre',      vars: { '--st-floor': '#5a5a62' } },
            ]},
            bois: { titre: 'Bois des meubles', apercu: '--st-wood-t', choix: [
                { nom: 'Miel',  vars: { '--st-wood-t': '#9a6534', '--st-wood-l': '#7c4f28', '--st-wood-r': '#5f3b1d' } },
                { nom: 'Foncé', vars: { '--st-wood-t': '#6d4726', '--st-wood-l': '#57381c', '--st-wood-r': '#422a13' } },
                { nom: 'Grisé', vars: { '--st-wood-t': '#8b8070', '--st-wood-l': '#6f6659', '--st-wood-r': '#575046' } },
                { nom: 'Acajou',vars: { '--st-wood-t': '#8f4a35', '--st-wood-l': '#733a29', '--st-wood-r': '#5a2c1f' } },
            ]},
            assises: { titre: 'Tissu des assises', apercu: '--st-sofa-t', choix: [
                { nom: 'Rose fané', vars: { '--st-sofa-t': '#a8586c', '--st-sofa-l': '#8d4658', '--st-sofa-r': '#733a49' } },
                { nom: 'Bleu nuit', vars: { '--st-sofa-t': '#4a5a86', '--st-sofa-l': '#3c4a6f', '--st-sofa-r': '#2f3a58' } },
                { nom: 'Vert',      vars: { '--st-sofa-t': '#4f7d63', '--st-sofa-l': '#406750', '--st-sofa-r': '#325240' } },
                { nom: 'Ocre',      vars: { '--st-sofa-t': '#a5813f', '--st-sofa-l': '#886a33', '--st-sofa-r': '#6d5528' } },
            ]},
        };
        let studioTheme = (() => {
            try { return JSON.parse(localStorage.getItem(STUDIO_THEME_KEY)) || {}; } catch (e) { return {}; }
        })();

        function applyStudioTheme() {
            Object.keys(STUDIO_PALETTES).forEach(groupe => {
                const i = studioTheme[groupe] || 0;
                const choix = STUDIO_PALETTES[groupe].choix[i];
                if (!choix) return;
                Object.entries(choix.vars).forEach(([k, v]) =>
                    document.documentElement.style.setProperty(k, v));
            });
        }
        function setStudioTheme(groupe, index) {
            studioTheme[groupe] = index;
            try { localStorage.setItem(STUDIO_THEME_KEY, JSON.stringify(studioTheme)); } catch (e) {}
            applyStudioTheme();
            updateStudioLamp();
            // Rafraîchit les pastilles actives du panneau ouvert
            document.querySelectorAll(`[data-groupe="${groupe}"] .studio-swatch`).forEach((el, i) =>
                el.classList.toggle('active', i === index));
        }

        // Progression de l'Explorium, en pourcentage de sous-histoires
        // débloquées. Même source que le badge « n / N » de l'Explorium.
        function _studioExploriumPct() {
            try {
                const zones = MINDMAP_ZONES.filter(z => !z.isMeta);
                if (!zones.length) return 0;
                const faits = zones.filter(z => mindmapState.unlockedSubstories.has(z.id)).length;
                return Math.round(faits / zones.length * 100);
            } catch (e) { return 0; }
        }

        // La flamme de la lampe à pétrole est l'indicateur discret de cette
        // progression, comme prévu dans la maquette : plus l'Explorium avance,
        // plus elle est haute et son halo large.
        function updateStudioLamp() {
            const pct = _studioExploriumPct() / 100;
            const flamme = document.getElementById('studioLampFlame');
            const halo   = document.getElementById('studioLampGlow');
            if (flamme) {
                flamme.setAttribute('ry', (4 + pct * 5).toFixed(1));
                flamme.setAttribute('rx', (2.2 + pct * 1.6).toFixed(1));
            }
            if (halo) {
                halo.setAttribute('rx', (22 + pct * 16).toFixed(0));
                halo.setAttribute('ry', (15 + pct * 12).toFixed(0));
                halo.setAttribute('opacity', (0.30 + pct * 0.28).toFixed(2));
            }
        }

