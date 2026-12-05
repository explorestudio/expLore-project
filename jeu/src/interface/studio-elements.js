        // ══════════════════════════════════════════════════════════════
        // STUDIO — panneau des éléments cliquables
        // Chaque objet du décor et les murs ouvrent une feuille dédiée.
        // ══════════════════════════════════════════════════════════════
        function _stTiles(items) {
            return `<div class="studio-panel-grid">${items.map(t =>
                `<button class="studio-tile${t.primaire ? ' primary' : ''}"${t.action ? ` onclick="${t.action}"` : ''}>
                    <span class="studio-tile-emoji">${t.emoji}</span><span>${t.nom}</span>
                    ${t.sous ? `<span class="studio-tile-sub">${t.sous}</span>` : ''}
                </button>`).join('')}</div>`;
        }
        function _stPalette(groupe) {
            const p = STUDIO_PALETTES[groupe];
            const actif = studioTheme[groupe] || 0;
            return `<div class="studio-panel-sub">${p.titre}</div>
                <div class="studio-swatches" data-groupe="${groupe}">${p.choix.map((c, i) =>
                    `<button class="studio-swatch${i === actif ? ' active' : ''}"
                             style="background:${c.vars[p.apercu]}"
                             title="${c.nom}" aria-label="${c.nom}"
                             onclick="setStudioTheme('${groupe}',${i})"></button>`).join('')}</div>`;
        }
        function _stEntete(emoji, titre, desc) {
            return `<div class="studio-panel-title"><span>${emoji}</span> ${titre}</div>
                    <div class="studio-panel-desc">${desc}</div>`;
        }

        const STUDIO_PANELS = {
            garderobe: () => _stEntete('🧥', 'Penderie', 'Change de tenue avant de ressortir.')
                + '<div id="studioGardeRobe" class="gr gr--panneau"></div>',
            home: () => _stEntete('🚪', 'Porte', "Elle donne sur la carte de Lyon. Tes découvertes t'attendent dehors.")
                + _stTiles([{ emoji: '🗺️', nom: 'Retour à la carte', primaire: true, action: 'closeStudioPanel(); closeStudioScreen()' }]),

            decor: () => _stEntete('🎨', 'Décor', "Murs et sol se repeignent d'un geste. Le studio est à toi.")
                + _stPalette('murGauche') + _stPalette('murDroit') + _stPalette('sol'),

            furniture: () => _stEntete('🪑', 'Mobilier', 'La finition du bois et le tissu des assises valent pour toute la pièce.')
                + _stPalette('bois') + _stPalette('assises'),

            arts: () => _stEntete('🖼️', "Cadres d'exposition", 'Trois cadres, trois cartes de ta collection à afficher. À toi de choisir ce que tu montres.')
                + _stTiles([
                    { emoji: '👤', nom: 'Personnage' }, { emoji: '🏞️', nom: 'Paysage' },
                    { emoji: '🏛️', nom: 'Monument' },  { emoji: '🌙', nom: 'Nuit' },
                    { emoji: '🌊', nom: 'Rivière' },   { emoji: '🏙️', nom: 'Ville' },
                ]),

            library: () => _stEntete('📚', 'Bibliothèque', "Chaque carte collectée y ajoute un volume. C'est l'entrée de tes collections.")
                + _stTiles([
                    { emoji: '🃏', nom: 'Collections', primaire: true, action: 'closeStudioPanel(); closeStudioScreen(); openCollections()' },
                    { emoji: '📗', nom: 'Livre de Saison', action: "openStudioPanel('season')" },
                    { emoji: '🪧', nom: 'Plaques', action: "openStudioPanel('plaque')" },
                ]),

            cabinet: () => _stEntete('🗄️', 'Vitrine', 'Ce que tu exposes se voit depuis la pièce.')
                + _stTiles([
                    { emoji: '🧰', nom: 'Coffre', sous: 'Personnalisation', action: "openStudioPanel('chest')" },
                    { emoji: '🪧', nom: 'Plaques de rue', action: "openStudioPanel('plaque')" },
                    { emoji: '📗', nom: 'Livre de Saison', action: "openStudioPanel('season')" },
                ]),

            chest: () => _stEntete('🧰', 'Coffre aux merveilles', 'Ce que tu y ranges habille le studio.')
                + _stTiles([
                    { emoji: '🎨', nom: 'Décor', sous: 'Murs et sol', action: "openStudioPanel('decor')" },
                    { emoji: '🪑', nom: 'Mobilier', sous: 'Bois, tissus', action: "openStudioPanel('furniture')" },
                    { emoji: '🖼️', nom: 'Cadres', action: "openStudioPanel('arts')" },
                ]),

            plaque: () => _stEntete('🪧', 'Plaques de rue', "Les plaques relevées au fil de tes marches. Chaque nom de rue est une couche d'histoire.")
                + _stTiles([
                    { emoji: '🪧', nom: 'Vieux Lyon', sous: '7 relevées' },
                    { emoji: '🪧', nom: 'Presqu\'île', sous: '4 relevées' },
                    { emoji: '🪧', nom: 'Croix-Rousse', sous: '2 relevées' },
                ]),

            season: () => _stEntete('📗', 'Livre de Saison', "L'archive de tes Explorium terminés et des médias qui leur sont associés.")
                + _stTiles([
                    { emoji: '📘', nom: 'Saison 1', sous: 'Lyon à travers les âges' },
                    { emoji: '📙', nom: 'Saison 2', sous: 'À venir' },
                    { emoji: '📕', nom: 'Saison 3', sous: 'À venir' },
                ]),

            lamp: () => {
                const pct = _studioExploriumPct();
                return _stEntete('🕯️', 'Explorium', "La flamme grandit à mesure que ton Explorium se complète.")
                    + `<div class="studio-gauge"><div style="width:${pct}%"></div></div>`
                    + `<div class="studio-panel-desc"><b style="color:#ffd050">${pct} %</b> complété</div>`
                    + _stTiles([{ emoji: '🕸️', nom: "Ouvrir l'Explorium", primaire: true, action: 'if (_exploriumAccessible()) { closeStudioPanel(); closeStudioScreen(); openMindmap(); }' }]);
            },

            window: () => _stEntete('🪟', 'Fenêtre magique', "Elle s'ouvre sur des panoramas de Lyon à travers les âges. La lumière change selon l'heure.")
                + _stTiles([
                    { emoji: '🌅', nom: 'Aube' }, { emoji: '☀️', nom: 'Plein jour' }, { emoji: '🌃', nom: 'Nuit' },
                ]),

            cards: () => _stEntete('🃏', 'Vitrine de cartes', 'Les cartes que tu choisis de montrer, rangée par rangée.')
                + _stTiles([
                    { emoji: '🃏', nom: 'Collections', primaire: true, action: 'closeStudioPanel(); closeStudioScreen(); openCollections()' },
                    { emoji: '⭐', nom: 'Mes favorites' },
                    { emoji: '🆕', nom: 'Dernières trouvées' },
                ]),

            workshop: () => _stEntete('⚗️', 'Atelier', "L'établi et l'étagère à outils. Ce qu'on y fabrique viendra plus tard.")
                + _stTiles([
                    { emoji: '🪑', nom: 'Mobilier', action: "openStudioPanel('furniture')" },
                    { emoji: '🎨', nom: 'Décor', action: "openStudioPanel('decor')" },
                    { emoji: '⚗️', nom: 'Fabrication', sous: 'Bientôt' },
                ]),

            plant: () => _stEntete('🌿', 'Plante mémorielle', 'Elle fleurit chaque fois que tu débloques un nouveau contenu dans tes carnets.')
                + _stTiles([{ emoji: '🌸', nom: 'Carnets', action: 'closeStudioPanel(); closeStudioScreen(); openCollections()' }]),
        };

        function openStudioPanel(cle) {
            const panneau = document.getElementById('studioPanel');
            const corps = document.getElementById('studioPanelBody');
            if (!panneau || !corps || !STUDIO_PANELS[cle]) return;
            corps.innerHTML = STUDIO_PANELS[cle]();
            // Penderie : même outil que « Mon profil », présenté en panneau.
            if (cle === 'garderobe') rendreGardeRobe(document.getElementById('studioGardeRobe'), 'panneau');
            panneau.classList.add('open');
            document.getElementById('studioScreen').classList.add('panel-open');
        }
        function closeStudioPanel() {
            const panneau = document.getElementById('studioPanel');
            if (panneau) panneau.classList.remove('open');
            document.getElementById('studioScreen').classList.remove('panel-open');
        }
        function handleStudioPanelBackdrop(e) {
            if (e.target === e.currentTarget) closeStudioPanel();
        }

