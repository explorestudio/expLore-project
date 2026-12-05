        // ═══════════════════════════════════════════════════════════
        // VOÛTE V2 (BÊTA) — Médias-au-centre, prérequis visibles
        // Réutilise GRAPPE_QUESTS, _getEtapeStatus, _acceptQuestEtape
        // ═══════════════════════════════════════════════════════════

        // ── Carte Lyon (data URI JPEG, ~554KB) ──
        const V2_LYON_MAP_DATA_URI = './main/img/carte-lyon-v2.jpg';

        // ── Nouveaux acteurs-monde additionnels (peuvent être référencés en prérequis) ──
        // Ces IDs sont propres à la Voûte V2 et ne polluent pas le système principal.
        // Les acteurs existants (tc_*, card*) restent inchangés.
        const V2_NEW_ACTORS = {
            // Hexagones — objets/concepts symboliques additionnels
            v2_astrolabe:   { name: 'Astrolabe',     kind: 'world', emoji: '🧭', level: 8  },
            v2_atelier_canut:{name: 'Atelier canut', kind: 'world', emoji: '🧵', level: 7  },
            // Traboule retirée (David, 18/10) : visible seulement si une carte voisine
            // (Cathédrale / Bibliothèque Saint-Jean) l'éclairait, donc liée au terrain.
        };

        // ── Positions sur la carte de Lyon (% du canvas, ancrées par quartier) ──
        // Carte Lyon ~941×1672 portrait. Zones réelles :
        //   Croix-Rousse (haut, y≈0.05-0.20), Fourvière (ouest, x≈0.05-0.20),
        //   Presqu'île (centre, x≈0.35-0.55), Tête d'Or (NE, x≈0.70-0.90 y≈0.10-0.30),
        //   Part-Dieu (est, x≈0.70-0.90 y≈0.35-0.55), Guillotière (SE, x≈0.55-0.80 y≈0.55-0.75),
        //   Confluence (sud, y≈0.80-0.95)
        // Règle : distance min ~0.12 entre deux nœuds pour éviter chevauchements.
        const V2_POSITIONS = {
            // ── Croix-Rousse / Nord (y ≈ 0.07-0.10) ──
            card18:          { x: 0.28, y: 0.07 },  // Auguste Comte
            v2_atelier_canut:{ x: 0.55, y: 0.08 },  // Atelier canut

            // ── Tête d'Or / NE (haut droite) ──
            tc_linne:        { x: 0.78, y: 0.10 },  // Jardin botanique
            tc_herbier:      { x: 0.92, y: 0.20 },

            // ── Pentes (y ≈ 0.18-0.21) ──
            tc_darwin:       { x: 0.15, y: 0.18 },
            tc_microscope:   { x: 0.42, y: 0.18 },
            tc_marie_curie:  { x: 0.62, y: 0.21 },

            // ── Fourvière / Ouest (x ≈ 0.05) ──
            card12:          { x: 0.05, y: 0.30 },  // Théâtres romains
            card15:          { x: 0.05, y: 0.42 },  // Horloge Saint-Jean

            // ── Vieux-Lyon ──
            card4:           { x: 0.24, y: 0.40 },  // Guignol
            tc_masque:       { x: 0.22, y: 0.55 },
            tc_commedia:     { x: 0.10, y: 0.72 },
            tc_moliere:      { x: 0.24, y: 0.78 },

            // ── Presqu'île (x ≈ 0.38-0.50) ──
            card2:           { x: 0.40, y: 0.32 },  // F. Lumière
            v2_astrolabe:    { x: 0.40, y: 0.48 },
            tc_cabinet:      { x: 0.45, y: 0.60 },
            card17:          { x: 0.38, y: 0.72 },  // Curiosités
            tc_academie:     { x: 0.50, y: 0.78 },

            // ── Confluence ──
            card21:          { x: 0.42, y: 0.90 },

            // ── Part-Dieu (x ≈ 0.70-0.92) ──
            tc_gutenberg:    { x: 0.78, y: 0.30 },
            tc_imprimerie:   { x: 0.70, y: 0.45 },
            tc_bibliotheque: { x: 0.92, y: 0.40 },

            // ── Guillotière / SE ──
            card1:           { x: 0.70, y: 0.62 },  // St-Exupéry
            tc_ibn_battuta:  { x: 0.88, y: 0.60 },

            // ── Grappe "Lyon, ville du livre" (Presqu'île / Vieux-Lyon Saint-Jean) ──
            card6:                { x: 0.58, y: 0.68 },  // Place Bellecour
            // Office du Tourisme retiré (lot 3, A7) : prérequis d'aucun média, il n'est
            // dessiné dans aucun calque ; sa position allumait un cercle vide et
            // envoyait la caméra sur une carte qui n'éclosait jamais.
            card_louise_labe:     { x: 0.62, y: 0.52 },  // Louise Labé (nord de la Presqu'île)
            card_dolet:           { x: 0.34, y: 0.58 },  // Rue Mercière
            card_presse_gutenberg:  { x: 0.46, y: 0.54 },  // Rue de la Poulaillerie (presse de Gutenberg)
            card_gryphe:          { x: 0.30, y: 0.63 },  // Rue Mercière (Gryphe)
            card13:               { x: 0.09, y: 0.50 },  // Cathédrale Saint-Jean
            card_palais_st_jean:  { x: 0.05, y: 0.58 },  // Palais Saint-Jean
        };

        // ── Prérequis additionnels par étape (étape ID → array de prerequis V2) ──
        // Optionnel : pour 30-50% des étapes seulement. Si une étape n'est pas listée,
        // on garde ses prérequis originaux. Ces prérequis additionnels rendent la
        // grammaire "média au centre de plusieurs acteurs" visible sur certains médias.
        const V2_EXTRA_PREREQS = {
            // Mesure du monde
            'mm_e1': [{ cardId: 'v2_astrolabe' }],          // Microscope + Astrolabe (instruments)
            'mm_e3': [{ cardId: 'tc_herbier' }],            // Darwin + Herbier (vivant classé)
            // Mémoire des formes
            'mf_e2': [{ cardId: 'v2_atelier_canut' }],      // Guignol + Atelier canut (Lyon populaire)
            'mf_e4': [{ cardId: 'tc_imprimerie' }],         // F. Lumière + Imprimerie (reproduction de l'image)
            // Pouvoir des lieux
            'pl_e3': [{ cardId: 'card12' }],                // Académie + Théâtres romains
        };

        // ─────────────────────────────────────────────────────────────
        // INTÉGRATION V1 ↔ V2 : les acteurs V2 deviennent des prérequis OFFICIELS
        // ─────────────────────────────────────────────────────────────
        // 1) Pseudo-cartes pour que getCardById() les retrouve (la V1 lit etape.prerequis
        //    et appelle getCardById sur chaque prérequis). Ces pseudo-cartes ne s'affichent
        //    PAS dans le Sac ni dans les Collections (flag _v2WorldActor).
        const V2_WORLD_ACTOR_CARDS = Object.entries(V2_NEW_ACTORS).map(([id, a]) => ({
            id,
            name: a.name,
            kind: 'thematic',
            type: 'world_actor',  // type spécifique pour les distinguer
            description: a.name + ' — élément du monde rencontré sur le terrain.',
            illu: null,
            emoji: a.emoji,
            level: a.level || 1,
            _v2WorldActor: true,  // flag de masquage
        }));
        const V2_WORLD_ACTOR_BY_ID = Object.fromEntries(V2_WORLD_ACTOR_CARDS.map(c => [c.id, c]));

        // 2) Hook getCardById pour résoudre les pseudo-cartes V2
        (function v2HookGetCardById() {
            if (typeof getCardById !== 'function') return;
            const orig = window.getCardById;
            window.getCardById = function(id) {
                if (V2_WORLD_ACTOR_BY_ID[id]) return V2_WORLD_ACTOR_BY_ID[id];
                return orig.call(this, id);
            };
        })();

        // 3) Hook getAllCards pour exclure ces pseudo-cartes (elles ne sont PAS dans le Sac)
        //    et inclure la carte tutoriel (Les clefs de la ville) afin qu'elle apparaisse
        //    dans la Collection une fois collectée.
        (function v2HookGetAllCards() {
            if (typeof getAllCards !== 'function') return;
            const orig = window.getAllCards;
            window.getAllCards = function() {
                const list = orig.call(this).filter(c => !c || !c._v2WorldActor);
                if (typeof OB_TUTORIAL_CARD !== 'undefined'
                    && typeof collectedCards !== 'undefined'
                    && collectedCards.includes(OB_TUTORIAL_CARD.id)
                    && !list.some(c => c && c.id === OB_TUTORIAL_CARD.id)) {
                    // La vignette suit la progression : visuel du niveau courant
                    const _otThumb = (typeof getCardArtForLevel === 'function')
                        ? getCardArtForLevel(OB_TUTORIAL_CARD, Math.max(0, _otVisualCount(OB_TUTORIAL_CARD) - 1))
                        : OB_TUTORIAL_CARD.art;
                    list.push({ ...OB_TUTORIAL_CARD, image: OB_TUTORIAL_CARD.image || _otThumb });
                }
                return list;
            };
        })();

        // 4) Patcher GRAPPE_QUESTS pour injecter les V2_EXTRA_PREREQS comme prérequis officiels
        (function v2PatchGrappeQuests() {
            if (typeof GRAPPE_QUESTS === 'undefined') return;
            Object.values(GRAPPE_QUESTS).forEach(grappe => {
                if (!grappe.quete?.etapes) return;
                grappe.quete.etapes.forEach(etape => {
                    const extras = V2_EXTRA_PREREQS[etape.id];
                    if (!extras) return;
                    extras.forEach(extra => {
                        // Ne pas dupliquer si déjà présent
                        if (etape.prerequis.find(p => p.cardId === extra.cardId)) return;
                        // Pour les acteurs V2, minLevel par défaut = 1
                        etape.prerequis.push({
                            cardId: extra.cardId,
                            minLevel: extra.minLevel || 1,
                        });
                    });
                });
            });
        })();

        // 5) Pour qu'un "rencontre" d'élément du monde compte comme prérequis satisfait,
        //    on l'ajoute à collectedCards + on lui crée une entrée cardLevels au niveau 1.
        function v2MarkWorldActorEncountered(id) {
            if (!V2_NEW_ACTORS[id]) return;
            if (typeof collectedCards !== 'undefined' && !collectedCards.includes(id)) {
                collectedCards.push(id);
            }
            if (typeof cardLevels !== 'undefined' && !cardLevels[id]) {
                cardLevels[id] = {
                    level: V2_NEW_ACTORS[id].level || 1,
                    experience: 0,
                    dustSpent: 0,
                    heartsDone: {0:[],1:[],2:[]},
                };
            }
            if (typeof saveProgress === 'function') saveProgress();
        }
        function v2UnmarkWorldActorEncountered(id) {
            if (!V2_NEW_ACTORS[id]) return;
            if (typeof collectedCards !== 'undefined') {
                const idx = collectedCards.indexOf(id);
                if (idx >= 0) collectedCards.splice(idx, 1);
            }
            if (typeof cardLevels !== 'undefined') {
                delete cardLevels[id];
            }
            if (typeof saveProgress === 'function') saveProgress();
        }

        // ── Métadonnées d'affichage des cartes (emoji affiché sur le nœud) ──
        // (les noms vrais sont déjà dans COLLECTIONS / CARDS du proto principal)
        // Toutes les cartes du proto principal (tc_* et cardN) sont des ACTEURS (cercles).
        // Seuls les v2_* sont des ÉLÉMENTS DU MONDE (hexagones, non cliquables comme cartes).
        const V2_CARD_META = CONTENU.V2_CARD_META;
        Object.entries(V2_NEW_ACTORS).forEach(([id, a]) => {
            V2_CARD_META[id] = { emoji: a.emoji, kind: a.kind };
        });

        // ── Couleurs des médias par grappe ──
        const V2_GRAPPE_COLORS = {
            mesure_monde: '#38bdf8',
            memoire_formes: '#f472b6',
            pouvoir_lieux: '#fb923c',
            ville_du_livre: '#b45309',
        };

        // Prefix "mf_", "pl_" : les étapes existent dans GRAPPE_QUESTS sous d'autres préfixes ?
        // Vérifions et adaptons via grappe ID → préfixe d'étape.
        const V2_GRAPPE_TO_PREFIX = {
            mesure_monde:   'mm_',
            memoire_formes: 'mf_',
            pouvoir_lieux:  'pl_',
        };

        // ── État local V2 ──
        let v2State = { panX:0, panY:0, zoom:1 };
        let V2_MAP_W = 941, V2_MAP_H = 1672;
        const V2_SVG_NS = 'http://www.w3.org/2000/svg';

        // ── Grappe sélectionnée (une seule constellation affichée à la fois) ──
        let v2SelectedGrappeId = null;
        // IDs de cartes (+ éléments du monde) impliqués dans une grappe donnée
        // Une grappe n'apparaît dans l'Explorium qu'une fois que le joueur en tient
        // au moins une carte (ou qu'une de ses étapes est déjà obtenue). Pendant le
        // prêt de focale (test.html), tout est montré : c'est l'atlas tel qu'il est.
        const V2_GRAPPES_OUVERTES = ['ville_du_livre'];
        function v2GrappeVisible(gid) {
            // La grappe du tutoriel ne sert qu'au rendez-vous de Bellecour (journal
            // de quêtes, boussole) : elle n'existe pas dans l'Explorium.
            if (gid === 'tutoriel') return false;
            // David, 19/10 : seule « Lyon, ville du livre » peut apparaître pour le test.
            if (!V2_GRAPPES_OUVERTES.includes(gid)) return false;
            if (typeof _v2Focale !== 'undefined' && _v2Focale) return true;
            const g = GRAPPE_QUESTS[gid];
            if (!g || !g.quete || !g.quete.etapes) return false;
            const etat = (typeof grappeQuestState !== 'undefined' && grappeQuestState[gid]) || {};
            return g.quete.etapes.some(e => etat[e.id] === 'completed'
                || (e.prerequis || []).some(r => v2IsOwned(r.cardId))
                || (V2_EXTRA_PREREQS[e.id] || []).some(r => v2IsOwned(r.cardId)));
        }
        // Annonce les nouveaux médias à l'entrée, seulement si leur nombre a augmenté
        let _v2NouveauxAnnonces = 0;
        function v2AnnoncerNouveauxMedias() {
            const n = v2GetAllEtapes().filter(m => v2MediaIsVisible(m) && v2MediaEstNouveau(m)).length;
            if (n > _v2NouveauxAnnonces && typeof showToast === 'function') {
                showToast(n === 1 ? T('✨ Un nouveau média est apparu dans l\'Explorium')
                                  : TF('✨ %1 nouveaux médias sont apparus dans l\'Explorium', n));
            }
            _v2NouveauxAnnonces = n;
        }
        function v2GrappesVisibles() {
            return Object.keys(GRAPPE_QUESTS).filter(v2GrappeVisible);
        }
        // Média jamais ouvert (distinct du pulse « statut changé depuis la consultation »)
        function v2MediaEstNouveau(merged) {
            return v2ConsultedMedias[merged.etape.id] === undefined;
        }
        // Lot 3.7 : carte obtenue jamais consultée depuis l'Explorium (v2CartesVues).
        function v2CarteEstNouvelle(cardId) {
            return !V2_NEW_ACTORS[cardId] && !v2CartesVues[cardId] && v2IsOwned(cardId);
        }
        // Nouveautés d'une grappe = nombre de chapitres (étapes) qui ont du nouveau à
        // montrer dans sa fiche : un prérequis monté de stade (carte obtenue, niveau
        // atteint) ou un média visible jamais ouvert. Les points dorés des cartes ne
        // comptent plus : le compteur ne promet que ce que la fiche montre (16/10).
        function v2EtapesMediasNouveaux(gid) {
            return new Set(v2GetAllEtapes().filter(m => m.grappeId === gid
                && v2MediaIsVisible(m) && v2MediaEstNouveau(m)).map(m => m.etape.id));
        }
        // Option A (24/10) : une étape dont le média est encore dans l'ombre ne
        // compte pas, même si un de ses prérequis a monté : rien ne la montrerait.
        function v2EtapeANouveau(gid, etape) {
            // Un chantier n'est pas une récompense : il n'allume aucune pastille (1er nov.).
            if (etape && etape.chantier) return false;
            // Étage fermé non plus (24/10) : son volet ne montre rien. Le nouveau est
            // gardé, il s'allume quand l'étage s'ouvre.
            if (!_etapeEtageOuvert(gid, etape)) return false;
            const m = v2GetAllEtapes().find(x => x.etape.id === etape.id);
            if (!m || !v2MediaIsVisible(m)) return false;
            return v2MediaEstNouveau(m) || v2EtapeAPrereqNouveau(gid, etape);
        }
        function v2GrappeNouveautes(gid) {
            const g = GRAPPE_QUESTS[gid];
            if (!g || !g.quete) return 0;
            return g.quete.etapes.filter(e => v2EtapeANouveau(gid, e)).length;
        }
        function v2ExploriumANouveau() {
            return v2GrappesVisibles().some(gid => v2GrappeNouveautes(gid) > 0);
        }

        function v2GetGrappeCardIds(grappeId) {
            const ids = new Set();
            v2GetAllEtapes().filter(e => e.grappeId === grappeId).forEach(e => {
                e.mergedPrereqs.forEach(p => ids.add(p.cardId));
            });
            return ids;
        }

        // ── Helpers ──
        function v2GetCardName(cardId) {
            // Cherche dans V2_NEW_ACTORS d'abord
            if (V2_NEW_ACTORS[cardId]) return V2_NEW_ACTORS[cardId].name;
            // Cherche dans CARDS si dispo, sinon COLLECTIONS
            if (typeof CARDS !== 'undefined' && CARDS[cardId]?.name) return CARDS[cardId].name;
            if (typeof COLLECTIONS !== 'undefined') {
                for (const cid of Object.keys(COLLECTIONS)) {
                    const f = COLLECTIONS[cid].cards.find(c => c.id === cardId);
                    if (f?.name) return f.name;
                }
            }
            return cardId;
        }
        function v2IsOwned(cardId) {
            // État unifié : tout passe par collectedCards (peuplé par v2MarkWorldActorEncountered
            // pour les acteurs V2 et par le système de collection normal pour les cartes).
            return typeof collectedCards !== 'undefined' && collectedCards.includes(cardId);
        }
        // Conservé pour rétro-compat avec d'éventuels appels résiduels
        let v2DebugOwned = new Set();

        function v2GetCardLevel(cardId) {
            if (V2_NEW_ACTORS[cardId]) return V2_NEW_ACTORS[cardId].level;
            // Lot 3 (A5) : une carte collectée démarre au niveau 0 ; « || 1 » le
            // comptait 1 et rendait disponible un média qui exige le niveau 1.
            if (typeof cardLevels !== 'undefined' && cardLevels[cardId]) return cardLevels[cardId].level || 0;
            return 0;
        }

        // Récupère toutes les étapes consolidées avec leurs prérequis enrichis
        function v2GetAllEtapes() {
            const result = [];
            if (typeof GRAPPE_QUESTS === 'undefined') return result;
            Object.entries(GRAPPE_QUESTS).forEach(([gid, grappe]) => {
                if (!grappe.quete?.etapes) return;
                if (!v2GrappeVisible(gid)) return;   // récit pas encore apparu
                grappe.quete.etapes.forEach((etape, idx) => {
                    // Fusion des prérequis : ceux d'origine + V2_EXTRA_PREREQS[etape.id]
                    const merged = [...etape.prerequis];
                    if (V2_EXTRA_PREREQS[etape.id]) {
                        V2_EXTRA_PREREQS[etape.id].forEach(p => {
                            if (!merged.find(m => m.cardId === p.cardId)) merged.push(p);
                        });
                    }
                    result.push({
                        grappeId: gid,
                        grappeTitle: grappe.title,
                        color: V2_GRAPPE_COLORS[gid] || '#d9a441',
                        etape,
                        etapeIdx: idx,
                        mergedPrereqs: merged,
                    });
                });
            });
            return result;
        }

        function v2GetEtapeStatusV2(grappeId, etapeWithMergedPrereqs) {
            // Média en chantier : il émerge (une carte trouvée) mais ne délivre aucune quête.
            if (etapeWithMergedPrereqs.etape.chantier) {
                return etapeWithMergedPrereqs.mergedPrereqs.some(req => v2IsOwned(req.cardId)) ? 'partial' : 'locked';
            }
            // S'inspire de _getEtapeStatus mais utilise les prérequis fusionnés
            if (typeof grappeQuestState !== 'undefined' && grappeQuestState[grappeId]) {
                const stored = grappeQuestState[grappeId][etapeWithMergedPrereqs.etape.id];
                if (stored === 'completed') return 'completed';
            }
            // Lot 4.2 (playtest 2) : même verrou d'étage que la verrière et _getEtapeStatus.
            if (!_etapeEtageOuvert(grappeId, etapeWithMergedPrereqs.etape)) return 'locked';
            if (typeof grappeQuestState !== 'undefined' && grappeQuestState[grappeId]
                && grappeQuestState[grappeId][etapeWithMergedPrereqs.etape.id] === 'active') return 'active';
            const allMet = etapeWithMergedPrereqs.mergedPrereqs.every(req => {
                if (!v2IsOwned(req.cardId)) return false;
                const lvl = v2GetCardLevel(req.cardId);
                return !req.minLevel || lvl >= req.minLevel;
            });
            if (allMet) return 'available';
            const anyMet = etapeWithMergedPrereqs.mergedPrereqs.some(req => v2IsOwned(req.cardId));
            return anyMet ? 'partial' : 'locked';
        }

        // ── Position d'un média = centroïde de ses prérequis, ajusté ──
        // Cache : on calcule les positions une seule fois par appel à v2RenderAll
        let _v2MediaPositionsCache = null;
        function v2ResetMediaPositions() { _v2MediaPositionsCache = null; }

        function _v2ComputeAllMediaPositions(allEtapes) {
            // Étape 1 : centroïde brut
            const raw = allEtapes.map(merged => {
                const positions = merged.mergedPrereqs
                    .map(p => V2_POSITIONS[p.cardId])
                    .filter(Boolean);
                if (!positions.length) return { id: merged.etape.id, x: 0.5, y: 0.5 };
                return {
                    id: merged.etape.id,
                    x: positions.reduce((s,p) => s+p.x, 0) / positions.length,
                    y: positions.reduce((s,p) => s+p.y, 0) / positions.length,
                };
            });

            // Étape 2 : repousser les médias des nœuds avec une distance ASYMÉTRIQUE.
            // Un nœud occupe ~42px en haut (halo+cercle) + ~42px en bas (label),
            // soit ~0.10 en y vs ~0.05 en x sur une carte 941×1672.
            // Le média mesure ~64×46px → il faut une marge généreuse pour ne pas chevaucher.
            const NODE_RX = 0.085;        // demi-largeur d'évitement (cercle + halo + demi-média + marge)
            const NODE_RY_UP = 0.065;     // au-dessus du nœud
            const NODE_RY_DOWN = 0.115;   // sous le nœud (label complet inclus)
            const MEDIA_RADIUS = 0.115;   // distance entre deux médias
            const MAX_ITER = 80;
            for (let iter = 0; iter < MAX_ITER; iter++) {
                let moved = false;
                raw.forEach(m => {
                    // Distance min aux nœuds : ellipse asymétrique
                    for (const nodeId of Object.keys(V2_POSITIONS)) {
                        const np = V2_POSITIONS[nodeId];
                        const dx = m.x - np.x, dy = m.y - np.y;
                        const ry = dy > 0 ? NODE_RY_DOWN : NODE_RY_UP;
                        const ndx = dx / NODE_RX;
                        const ndy = dy / ry;
                        const nd = Math.hypot(ndx, ndy);
                        if (nd < 1 && nd > 0.001) {
                            const factor = (1 - nd) / nd;
                            m.x += dx * factor * 1.2;
                            m.y += dy * factor * 1.2;
                            moved = true;
                        } else if (nd < 0.001) {
                            // Média pile sur un nœud : pousser dans une direction par défaut
                            m.x += 0.05;
                            m.y -= 0.05;
                            moved = true;
                        }
                    }
                    // Distance min aux autres médias
                    raw.forEach(other => {
                        if (other.id === m.id) return;
                        const dx = m.x - other.x, dy = m.y - other.y;
                        const d = Math.hypot(dx, dy);
                        if (d < MEDIA_RADIUS && d > 0.001) {
                            const f = (MEDIA_RADIUS - d) / d / 2;
                            m.x += dx * f;
                            m.y += dy * f;
                            other.x -= dx * f;
                            other.y -= dy * f;
                            moved = true;
                        }
                    });
                    // Clamp dans la carte
                    m.x = Math.max(0.06, Math.min(0.94, m.x));
                    m.y = Math.max(0.04, Math.min(0.96, m.y));
                });
                if (!moved) break;
            }

            // Étape 3 : FALLBACK RADIAL pour les médias qui chevauchent encore un nœud.
            // On les place sur une orbite autour de leur centroïde idéal, sur un angle libre.
            // (Limite : tous les nœuds, pas seulement les prérequis ; les autres médias placés.)
            const angleCandidates = [];
            for (let a = 0; a < 360; a += 15) angleCandidates.push(a * Math.PI / 180);
            const ORBIT_RADII = [0.12, 0.15, 0.18, 0.22];
            raw.forEach(m => {
                // Test : ce média chevauche-t-il encore un nœud ou un autre média ?
                const chevauche = () => {
                    for (const nodeId of Object.keys(V2_POSITIONS)) {
                        const np = V2_POSITIONS[nodeId];
                        const ry = (m.y - np.y) > 0 ? NODE_RY_DOWN : NODE_RY_UP;
                        const ndx = (m.x - np.x) / NODE_RX;
                        const ndy = (m.y - np.y) / ry;
                        if (Math.hypot(ndx, ndy) < 1) return true;
                    }
                    for (const o of raw) {
                        if (o.id === m.id) continue;
                        if (Math.hypot(m.x - o.x, m.y - o.y) < MEDIA_RADIUS * 0.85) return true;
                    }
                    return false;
                };
                if (!chevauche()) return;
                // Position de référence = centroïde initial (re-calculé)
                const positions = allEtapes.find(e => e.etape.id === m.id)?.mergedPrereqs
                    .map(p => V2_POSITIONS[p.cardId]).filter(Boolean) || [];
                let cx = m.x, cy = m.y;
                if (positions.length) {
                    cx = positions.reduce((s,p) => s+p.x, 0) / positions.length;
                    cy = positions.reduce((s,p) => s+p.y, 0) / positions.length;
                }
                // Chercher un angle/rayon libre
                let placed = false;
                for (const r of ORBIT_RADII) {
                    for (const a of angleCandidates) {
                        const candX = Math.max(0.06, Math.min(0.94, cx + Math.cos(a) * r));
                        const candY = Math.max(0.04, Math.min(0.96, cy + Math.sin(a) * r));
                        // Tester sans le déplacer encore
                        const savedX = m.x, savedY = m.y;
                        m.x = candX; m.y = candY;
                        if (!chevauche()) { placed = true; break; }
                        m.x = savedX; m.y = savedY;
                    }
                    if (placed) break;
                }
                // Si toujours rien, on reste à la dernière position (acceptable)
            });

            // Indexer par id
            const map = {};
            raw.forEach(m => { map[m.id] = { x: m.x, y: m.y }; });
            return map;
        }

        function v2GetMediaPosition(merged) {
            if (!_v2MediaPositionsCache) {
                _v2MediaPositionsCache = _v2ComputeAllMediaPositions(v2GetAllEtapes());
            }
            return _v2MediaPositionsCache[merged.etape.id] || { x: 0.5, y: 0.5 };
        }

        // Pour un acteur : éclairé si OBTENU OU si un acteur OBTENU est à proximité
        // ── Rayon d'illumination autour d'un acteur obtenu / lumen (unités 0..1) ──
        const V2_LIGHT_RADIUS = 0.13;
        const V2_LUMEN_RADIUS = 0.22;  // les lumens éclairent largement, pour couvrir avec moins d'unités

        // Lumens V2 placés sur la carte Lyon — alimentés par gainAutoLumen via hook
        let v2PlacedLumens = [];   // [{x, y}] lumens déjà animés, sources permanentes
        let v2PendingLumens = [];  // [{x, y}] lumens en attente d'animation cinématique
        // Médias consultés : { etapeId: statusAtConsult } — le pulse réapparaît si le statut change
        let v2ConsultedMedias = {};
        // Cartes obtenues déjà consultées depuis l'Explorium : { cardId: true } (lot 3.7, sauvegardé)
        let v2CartesVues = {};
        // Cartes déjà révélées (apparues) dans l'Explorium : [cardId] (sauvegardé). null =
        // jamais initialisé : à la première ouverture, tout ce qui est possédé compte comme
        // révélé (l'arrivée de la section 17 fait sa propre révélation).
        let v2CartesRevelees = null;
        function v2CarteEnAttente(cardId) {
            return Array.isArray(v2CartesRevelees) && !V2_NEW_ACTORS[cardId] && !!V2_POSITIONS[cardId]
                && v2IsOwned(cardId) && !v2CartesRevelees.includes(cardId);
        }
        function v2CartesEnAttente() {
            return Object.keys(V2_POSITIONS).filter(v2CarteEnAttente);
        }
        // Prérequis vus dans la fiche de grappe (demande de David, 16/10) :
        // { 'grappe:étape:carte': stade vu }, stade 0 = carte absente, 1 = carte
        // obtenue, 2 = niveau requis atteint. Chaque montée de stade est une nouveauté
        // jusqu'à ce que la fiche l'ait montrée. Sauvegardé ; null = jamais initialisé
        // (première ouverture de l'Explorium : tout l'état présent compte comme vu).
        let v2PrereqVus = null;
        function v2PrereqStade(req) {
            const s = _getCardLevelDisplay(req.cardId);
            return !s.has ? 0 : (s.level >= (req.minLevel || 0) ? 2 : 1);
        }
        function _v2PrereqCle(gid, etapeId, cardId) { return gid + ':' + etapeId + ':' + cardId; }
        function v2PrereqVu(gid, etapeId, req) {
            if (!v2PrereqVus) return v2PrereqStade(req);
            return v2PrereqVus[_v2PrereqCle(gid, etapeId, req.cardId)] || 0;
        }
        function v2EtapeAPrereqNouveau(gid, etape) {
            return (etape.prerequis || []).some(req => v2PrereqStade(req) > v2PrereqVu(gid, etape.id, req));
        }
        function v2MarquerPrereqVus(gid, etape) {
            if (!v2PrereqVus) return;
            (etape.prerequis || []).forEach(req => { v2PrereqVus[_v2PrereqCle(gid, etape.id, req.cardId)] = v2PrereqStade(req); });
        }
        // David, 24/10 : plus d'instantané à la première ouverture. Les cartes réunies
        // avant l'Explorium (celles qui l'ont ouvert) étaient comptées comme vues :
        // les cases de l'étage 1 se dessinaient sans pastille. Tout est nouveau.
        function v2InitPrereqVus() {
            v2PrereqVus = {};
        }
        function v2RevelerToutesLesCartes() {
            v2CartesRevelees = Object.keys(V2_POSITIONS).filter(id => !V2_NEW_ACTORS[id] && v2IsOwned(id));
        }

        // Vérifie si un média mérite l'animation "pulse non consulté".
        // Un média est "non consulté" si :
        //   - jamais cliqué (pas dans v2ConsultedMedias)
        //   - OU cliqué mais son statut a changé depuis (locked→partial, partial→available, etc.)
        function v2MediaIsUnconsulted(merged, currentStatus) {
            const seen = v2ConsultedMedias[merged.etape.id];
            if (seen === undefined) return true;  // jamais cliqué
            return seen !== currentStatus;        // statut a évolué depuis la consultation
        }

        function v2MarkMediaConsulted(merged, currentStatus) {
            v2ConsultedMedias[merged.etape.id] = currentStatus;
            if (typeof saveProgress === 'function') saveProgress();
            rafraichirPastilleExplorium();
        }

        // Synchronise les lumens V2 avec le compteur V1.
        // Les nouveaux lumens vont dans la queue pending (animation à la prochaine ouverture).
        function v2SyncLumensFromV1() {
            let v1Count = 0;
            try {
                // pendingAutoLumens : lumens gagnés mais pas encore placés (entre la libération
                // d'une entrée carnet et l'ouverture suivante de la mappe). Comptés aussi car ils
                // existent du point de vue du joueur dès leur obtention.
                if (typeof pendingAutoLumens !== 'undefined') v1Count += pendingAutoLumens;
                if (typeof autoLumens !== 'undefined') v1Count += autoLumens.length;
                if (typeof placedLumens !== 'undefined') v1Count += placedLumens.length;
            } catch(_) {}
            const totalV2 = v2PlacedLumens.length + v2PendingLumens.length;
            const missing = v1Count - totalV2;
            for (let i = 0; i < missing; i++) {
                // Position déterminée maintenant pour pouvoir l'afficher en animation après
                const pos = v2FindBestLumenPosition(v2PendingLumens);
                if (pos) v2PendingLumens.push(pos);
            }
        }

        // Trouve une position non encore éclairée pour poser un lumen V2
        // includeAdditional : tableau supplémentaire de positions à considérer comme prises
        function v2FindBestLumenPosition(includeAdditional) {
            const sources = v2GetLightSources();
            if (includeAdditional) {
                includeAdditional.forEach(p => sources.push({ x: p.x, y: p.y, radius: V2_LUMEN_RADIUS }));
            }
            const gridStep = 0.1;
            const candidates = [];
            for (let gx = gridStep * 0.5; gx <= 1.0; gx += gridStep) {
                for (let gy = gridStep * 0.5; gy <= 1.0; gy += gridStep) {
                    let minDist = Infinity;
                    sources.forEach(s => {
                        const r = s.radius || V2_LIGHT_RADIUS;
                        const d = Math.hypot(gx - s.x, gy - s.y) - r;
                        if (d < minDist) minDist = d;
                    });
                    if (minDist > 0.02) candidates.push({ x: gx, y: gy, score: minDist });
                }
            }
            if (!candidates.length) return null;
            candidates.sort((a, b) => b.score - a.score);
            // Prendre un des 3 meilleurs aléatoirement pour varier
            const top = candidates.slice(0, 3);
            return top[Math.floor(Math.random() * top.length)];
        }

        function v2GetLightSources() {
            const sources = [];
            // 1. Cartes du proto principal OBTENUES (acteurs cercles) avec position V2 fixée.
            //    Les éléments du monde V2 ne sont PAS sources de lumière.
            //    Les cartes sans position V2 (card3, card5, etc.) ne le sont pas non plus :
            //    c'est le système des lumens qui éclaire le reste de la carte.
            Object.entries(V2_POSITIONS).forEach(([id, pos]) => {
                if (V2_NEW_ACTORS[id]) return;
                // Carte pas encore révélée dans l'Explorium : sa lumière vient avec son apparition
                if (v2IsOwned(id) && !v2CarteEnAttente(id)) sources.push({ x: pos.x, y: pos.y, radius: V2_LIGHT_RADIUS });
            });
            // 2. Lumens V2 déjà placés (animation passée, source permanente)
            v2PlacedLumens.forEach(l => {
                sources.push({ x: l.x, y: l.y, radius: V2_LUMEN_RADIUS });
            });
            return sources;
        }

        function v2IsPointIlluminated(x, y) {
            // Prêt de focale : tout ce qui est dans son cercle est éclairé
            if (_v2Focale && Math.hypot(x * V2_MAP_W - _v2Focale.cx, y * V2_MAP_H - _v2Focale.cy) < _v2Focale.r) return true;
            if (v2DansReserve(x, y)) return false;   // lot 4.4 : réserve d'ombre d'un acteur
            const sources = v2GetLightSources();
            if (!sources.length) return false;
            for (const s of sources) {
                const r = s.radius || V2_LIGHT_RADIUS;
                // Seuil : on considère le point éclairé seulement dans 75% du rayon de la source.
                // Au-delà, le voile reste assez opaque pour que la "révélation" ne soit pas convaincante.
                // Cohérent avec le gradient du voile (centre 100% → bord 0%, perçage net jusqu'à ~0.75r).
                if (Math.hypot(x - s.x, y - s.y) < r * 0.75) return true;
            }
            return false;
        }

        function v2NodeIsVisible(cardId) {
            const pos = V2_POSITIONS[cardId];
            if (!pos) return false;
            // Éléments du monde V2 (Astrolabe, Atelier canut) :
            // INVISIBLES dans le noir absolu. Apparaissent uniquement quand
            // leur zone est éclairée par un lumen ou un acteur obtenu proche.
            if (V2_NEW_ACTORS[cardId]) {
                return v2IsPointIlluminated(pos.x, pos.y);
            }
            // Cartes (acteurs cercles) : TOUJOURS visibles en silhouette pointillée,
            // même dans le noir total. Le joueur sait où sont les cartes dès le départ.
            return true;
        }

        function v2NodeIsIlluminated(cardId) {
            const pos = V2_POSITIONS[cardId];
            if (!pos) return false;
            if (v2IsOwned(cardId)) return true;
            return v2IsPointIlluminated(pos.x, pos.y);
        }

        function v2MediaIsVisible(merged) {
            // Les médias sont visibles UNIQUEMENT dans les zones éclairées.
            // Sinon on spoilerait l'existence de quêtes pour des cartes pas encore atteintes.
            const pos = v2GetMediaPosition(merged);
            return v2IsPointIlluminated(pos.x, pos.y);
        }

        // ── Dessin du voile sombre (canvas) — assombrit, ne masque pas ──
        function v2DrawVeil() {
            const canvas = document.getElementById('v2VeilCanvas');
            if (!canvas) return;
            canvas.width = V2_MAP_W;
            canvas.height = V2_MAP_H;
            canvas.style.width = V2_MAP_W + 'px';
            canvas.style.height = V2_MAP_H + 'px';
            const ctx = canvas.getContext('2d');
            // 1. Voile noir absolu (la carte Lyon est totalement masquée par défaut)
            ctx.fillStyle = 'rgba(2, 1, 4, 1)';
            ctx.fillRect(0, 0, V2_MAP_W, V2_MAP_H);
            // 2. Découpe progressive des halos lumineux (destination-out)
            //    Au centre du halo : transparence quasi totale (carte révélée).
            //    Aux bords : opacité restante = noir, transition douce.
            ctx.globalCompositeOperation = 'destination-out';
            const sources = v2GetLightSources();
            sources.forEach(s => {
                const cx = s.x * V2_MAP_W;
                const cy = s.y * V2_MAP_H;
                const r = (s.radius || V2_LIGHT_RADIUS) * V2_MAP_W * 1.3;
                const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
                grad.addColorStop(0,    'rgba(0,0,0,1)');      // centre : 100% perçage
                grad.addColorStop(0.55, 'rgba(0,0,0,0.95)');   // jusqu'à ~0.7r : largement éclairé
                grad.addColorStop(0.85, 'rgba(0,0,0,0.35)');   // bord doux
                grad.addColorStop(1,    'rgba(0,0,0,0)');      // limite : aucun perçage
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fill();
            });
            // Prêt de focale : grand perçage à bord doux, qui se resserre au retrait
            if (_v2Focale && _v2Focale.r > 1) {
                const f = _v2Focale;
                const grad = ctx.createRadialGradient(f.cx, f.cy, 0, f.cx, f.cy, f.r);
                grad.addColorStop(0,    'rgba(0,0,0,1)');
                grad.addColorStop(0.78, 'rgba(0,0,0,0.92)');
                grad.addColorStop(1,    'rgba(0,0,0,0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(f.cx, f.cy, f.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalCompositeOperation = 'source-over';
            // 3. Réserves d'ombre (lot 4.4) : repeintes par-dessus les halos.
            v2ReservesOmbre().forEach(z => {
                const cx = z.x * V2_MAP_W, cy = z.y * V2_MAP_H, r = z.r * V2_MAP_W;
                const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
                grad.addColorStop(0,    'rgba(2,1,4,1)');
                grad.addColorStop(0.75, 'rgba(2,1,4,1)');
                grad.addColorStop(1,    'rgba(2,1,4,0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // ── Réserves d'ombre des acteurs non-cartes (lot 4.4, playtest 2) ──
        // La lumière est commune à tous les calques, mais le calque d'une grappe
        // ne montre que ses propres acteurs : sans réserve, un autre calque
        // révélait le lieu d'un acteur (Astrolabe, Atelier canut) sans
        // l'acteur. Autour de chaque acteur non affiché dans le calque courant, la
        // zone reste dans l'ombre (voile, médias, éclairage). Dans le calque de sa
        // grappe, l'acteur se révèle comme avant (cartes ou lumens).
        // Une réserve ne couvre jamais une carte affichée dans le calque : son rayon
        // s'arrête avant la plus proche (marge d'une demi-vignette), et elle disparaît
        // si l'acteur est posé sur une carte.
        const V2_RESERVE_RADIUS = 0.07;
        const V2_RESERVE_MARGE  = 0.035;
        function v2ReservesOmbre() {
            const grappeCardIds = v2SelectedGrappeId ? v2GetGrappeCardIds(v2SelectedGrappeId) : null;
            if (!grappeCardIds) return [];   // sans calque : tous les acteurs sont affichés
            const cartes = [...grappeCardIds].filter(id => !V2_NEW_ACTORS[id] && V2_POSITIONS[id]).map(id => V2_POSITIONS[id]);
            return Object.keys(V2_NEW_ACTORS)
                .filter(id => V2_POSITIONS[id] && !grappeCardIds.has(id))
                .map(id => {
                    const a = V2_POSITIONS[id];
                    const dMin = cartes.reduce((m, c) => Math.min(m, Math.hypot(c.x - a.x, c.y - a.y)), Infinity);
                    return { x: a.x, y: a.y, r: Math.min(V2_RESERVE_RADIUS, dMin - V2_RESERVE_MARGE) };
                })
                .filter(z => z.r >= 0.02);
        }
        function v2DansReserve(x, y, reserves) {
            return (reserves || v2ReservesOmbre()).some(z => Math.hypot(x - z.x, y - z.y) < z.r);
        }

        // ── Prêt de focale (ancienne scène finale du test 2) ──
        // L'animation (v2PretDeFocale) est retirée ; le rendu lit encore
        // _v2Focale ({ cx, cy, r } en pixels de carte, ou null), qui reste à null.
        let _v2Focale = null;

