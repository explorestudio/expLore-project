        // ══════════════════════════════════════════════════════════════
        // INTERRUPTEURS D'ESSAI (11/12/2026)
        // ══════════════════════════════════════════════════════════════
        // Un changement dont David n'est pas sûr entre dans le code ÉTEINT, et
        // s'allume depuis le menu test (code équipe). Réglage par appareil,
        // en localStorage (clé « essais »), gardé d'un lancement à l'autre.
        // Règle : un essai tranché disparaît de cette liste — soit son code
        // devient la règle, soit il est supprimé. Pas d'interrupteur éternel.
        // Dans le code : if (essaiActif('monEssai')) { … }
        const ESSAIS_CLE = 'essais';
        const ESSAIS = [
            {
                id: 'contenuBrouillon',
                titre: 'Contenu : brouillon de l\'éditeur',
                detail: 'Le jeu charge le brouillon de l\'éditeur au lieu de la version publiée, sur ce téléphone seulement. '
                      + 'Demande d\'être connecté avec une adresse d\'administrateur (Paramètres › Ma partie › Retrouver une partie).',
                relancer: true,
                // Ligne d'état et bouton propres à cet essai (src/base/en-ligne.js).
                complement: function (zone) {
                    const info = window.CONTENU_INFO || {};
                    const email = window.EnLigne && EnLigne.emailProtege;
                    const lignes = [];
                    lignes.push(email ? 'Connecté : ' + email : 'Pas connecté avec un e-mail : le brouillon restera illisible.');
                    if (info.source === 'brouillon') lignes.push('En cours : brouillon, révision ' + info.brouillon + '.');
                    else lignes.push('En cours : ' + (info.source === 'en ligne' ? 'version publiée v' + info.version : 'contenu de l\'appli v' + (info.version || 0)) + '.');
                    if (info.brouillonRefuse) lignes.push('⚠️ Révision ' + info.brouillonRefuse + ' écartée : le jeu n\'a pas démarré avec.');
                    zone.innerHTML = '<div class="essai-etat">' + lignes.map(echapperEssai).join('<br>') + '</div>'
                        + '<button class="test-action-btn" id="btnEssaiBrouillon">⟳ Charger le brouillon et relancer</button>';
                    const b = document.getElementById('btnEssaiBrouillon');
                    b.onclick = async function () {
                        if (!window.EnLigne) return;
                        b.disabled = true; b.textContent = '⟳ Chargement…';
                        const r = await EnLigne.chargerBrouillon(true);
                        if (r.ok) { location.reload(); return; }
                        b.disabled = false; b.textContent = '⟳ Charger le brouillon et relancer';
                        showToast('Brouillon non chargé : ' + r.raison, 5000);
                    };
                }
            },
        ];

        function _essaisLire() {
            try { return JSON.parse(localStorage.getItem(ESSAIS_CLE) || '{}') || {}; } catch (e) { return {}; }
        }
        function essaiActif(id) { return !!_essaisLire()[id]; }
        function essaiRegler(id, actif) {
            const e = _essaisLire();
            if (actif) e[id] = true; else delete e[id];
            try { localStorage.setItem(ESSAIS_CLE, JSON.stringify(e)); } catch (err) {}
        }
        function echapperEssai(t) {
            return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        }

        // Section « Essais » du menu test (#testEssais), redessinée à chaque ouverture.
        function essaisAfficher() {
            const el = document.getElementById('testEssais');
            if (!el) return;
            if (!ESSAIS.length) { el.innerHTML = '<div class="essai-detail">Aucun essai en cours.</div>'; return; }
            el.innerHTML = ESSAIS.map(e =>
                '<div class="essai">'
                + '<label class="essai-ligne"><input type="checkbox" data-essai="' + e.id + '"' + (essaiActif(e.id) ? ' checked' : '') + '>'
                + '<span>' + echapperEssai(e.titre) + '</span></label>'
                + '<div class="essai-detail">' + echapperEssai(e.detail) + (e.relancer ? ' <i>Pris en compte au prochain lancement.</i>' : '') + '</div>'
                + '<div class="essai-complement" data-complement="' + e.id + '"></div>'
                + '</div>').join('');
            ESSAIS.forEach(e => {
                const zone = el.querySelector('[data-complement="' + e.id + '"]');
                if (e.complement && essaiActif(e.id)) e.complement(zone);
            });
            el.querySelectorAll('input[data-essai]').forEach(c => {
                c.onchange = () => { essaiRegler(c.dataset.essai, c.checked); essaisAfficher(); };
            });
        }
