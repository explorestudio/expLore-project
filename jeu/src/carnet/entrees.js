        // ══════════════════════════════════════════════════════════════
        const JSB_ENTRIES = CONTENU.JSB_ENTRIES;

        let _jsbUid = 0;

        function _jsbEsc(s) {
            return String(s == null ? '' : s)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }

        // Corps de texte d'une entrée : les textes de Canelle sont écrits en
        // paragraphes, on les rend comme tels au lieu de les aplatir.
        //   ligne vide       → nouveau paragraphe
        //   « >> » en tête   → encart lettre (anecdote collée dans le carnet)
        //   {{sp:réponse}}   → réponse masquée, dévoilée au tap
        // Tout passe par _jsbEsc avant d'être balisé : rien d'injectable.
        function _jsbPara(txt) {
            if (!txt) return '';
            // C3 (19/10) : traduit le texte ENTIER avant de le découper — une fois en
            // paragraphes et spoilers, ses nœuds ne correspondaient plus à aucune clé.
            return String(T(String(txt))).split(/\n[ \t]*\n/).map(function (p) {
                p = p.trim();
                if (!p) return '';
                const letter = /^>>\s*/.test(p);
                if (letter) p = p.replace(/^>>\s*/, '');
                const inner = _jsbEsc(p)
                    .replace(/\{\{sp:([^}]*)\}\}/g, function (m, rep) {
                        return '<span class="jsb-spoiler" role="button" tabindex="0"'
                             + ' onclick="this.classList.add(&#39;on&#39;)">' + rep + '</span>';
                    })
                    .replace(/\n/g, '<br>');
                return letter
                    ? '<div class="jsb-letter">' + inner + '</div>'
                    : '<p>' + inner + '</p>';
            }).join('');
        }

        // Gabarit associé à une entrée du carnet, ou null si la carte n'en a pas
        function _jsbTemplateFor(cardId, level, index) {
            const list = JSB_ENTRIES[cardId];
            if (!list) return null;
            const tpl = list.find(function (e) { return e.level === level && e.index === index; });
            return (tpl && JSB_TEMPLATES[tpl.template]) ? tpl : null;
        }

        // ── Nébuleuse de page ──
        // La carte est une mémoire cristallisée : sur quelques pages, sa
        // nébuleuse affleure derrière l'écriture. Deux tracés seulement —
        // un ruban qui longe la marge, un autre qui coupe le coin haut —,
        // et des étoiles à quatre branches semées le long.
        // Le dégradé fait naître et mourir le ruban dans le papier : sans
        // lui, les deux bouts se terminaient net, comme un trait de feutre.
        function _jsbNebula(uid, variant) {
            const edge = variant === 'edge';
            const vb   = edge ? '0 0 98 300' : '0 0 172 114';
            const wisp = edge
                ? 'M62 4C26 50 80 94 42 146C12 188 64 212 36 296'
                : 'M2 100C42 74 56 26 112 30C144 32 156 58 170 42';
            // Étoiles : x, y, rayon. Semées le long du ruban, jamais dessus.
            const stars = edge
                ? [[64, 34, 5.5], [36, 118, 3.6], [56, 194, 4.4], [30, 262, 3]]
                : [[24, 84, 4.2], [76, 44, 5.6], [124, 22, 3.4], [156, 60, 3]];
            const g = 'jsbNb' + uid;
            let h = '<svg class="jsb-deco jsb-nebula jsb-nebula--' + variant + '"'
                  + ' viewBox="' + vb + '" preserveAspectRatio="'
                  + (edge ? 'xMidYMid slice' : 'xMidYMid meet') + '" aria-hidden="true">'
                  + '<defs><linearGradient id="' + g + '" x1="0" y1="0" '
                  +   'x2="' + (edge ? '0' : '1') + '" y2="' + (edge ? '1' : '0') + '">'
                  +   '<stop offset="0%"   stop-color="currentColor" stop-opacity="0"/>'
                  +   '<stop offset="30%"  stop-color="currentColor" stop-opacity="1"/>'
                  +   '<stop offset="68%"  stop-color="currentColor" stop-opacity="0.8"/>'
                  +   '<stop offset="100%" stop-color="currentColor" stop-opacity="0"/>'
                  + '</linearGradient></defs>'
                  + '<g fill="none" stroke="url(#' + g + ')" stroke-linecap="round">'
                  +   '<path d="' + wisp + '" stroke-width="17" opacity="0.1"/>'
                  +   '<path d="' + wisp + '" stroke-width="7"  opacity="0.16"/>'
                  // Le trait fin est le seul vraiment net : au-dessus de 0.3 il
                  // se lit comme un trait de feutre en travers du texte.
                  +   '<path d="' + wisp + '" stroke-width="2"  opacity="0.26"/>'
                  + '</g>';
            stars.forEach(function (s, i) {
                const x = s[0], y = s[1], r = s[2], q = r * 0.16;
                h += '<path opacity="' + (0.5 - i * 0.07).toFixed(2) + '" fill="currentColor" d="'
                   + 'M' + x + ' ' + (y - r)
                   + 'Q' + (x + q) + ' ' + (y - q) + ' ' + (x + r) + ' ' + y
                   + 'Q' + (x + q) + ' ' + (y + q) + ' ' + x + ' ' + (y + r)
                   + 'Q' + (x - q) + ' ' + (y + q) + ' ' + (x - r) + ' ' + y
                   + 'Q' + (x - q) + ' ' + (y - q) + ' ' + x + ' ' + (y - r) + 'Z"/>';
            });
            return h + '</svg>';
        }

        // ── Décorations : CSS pur ou SVG inline, jamais d'image externe ──
        function _jsbDeco(name, uid, entry) {
            switch (name) {
                case 'tape_top':
                    return '<span class="jsb-deco jsb-tape-top"></span>';
                case 'tape_corner':
                    return '<span class="jsb-deco jsb-tape-corner"></span>';
                case 'corner_fold':
                    return '<span class="jsb-deco jsb-fold"></span>';
                case 'paperclip_top':
                    return '<svg class="jsb-deco jsb-clip" viewBox="0 0 22 44" fill="none" aria-hidden="true">'
                         +   '<path d="M15.5 10v22a5.5 5.5 0 0 1-11 0V9a3.6 3.6 0 0 1 7.2 0v21.5a1.9 1.9 0 0 1-3.8 0V12"'
                         +     ' stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
                         + '</svg>';
                case 'nebula_edge':
                    return _jsbNebula(uid, 'edge');
                case 'nebula_corner':
                    return _jsbNebula(uid, 'corner');
                case 'stamp_date':
                    // Millésime porté par l'entrée (`stampDate`) ; sans lui, pas de tampon.
                    if (!entry || !entry.stampDate) return '';
                    return '<span class="jsb-deco jsb-stamp-date">' + _jsbEsc(entry.stampDate) + '</span>';
                case 'stamp_lyon_patrimoine':
                    return '<svg class="jsb-deco jsb-stamp" viewBox="0 0 100 100" aria-hidden="true">'
                         +   '<defs><path id="jsbArc' + uid + '" fill="none" '
                         +     'd="M50,50 m-33,0 a33,33 0 1,1 66,0 a33,33 0 1,1 -66,0"/></defs>'
                         +   '<circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" stroke-width="2.6"/>'
                         +   '<circle cx="50" cy="50" r="39" fill="none" stroke="currentColor" stroke-width="0.9"/>'
                         +   '<text fill="currentColor" font-family="Georgia, serif" font-size="9.5" letter-spacing="1.4">'
                         +     '<textPath href="#jsbArc' + uid + '" startOffset="4%">LYON · PATRIMOINE · MÉMOIRE</textPath>'
                         +   '</text>'
                         +   '<text x="50" y="47" text-anchor="middle" fill="currentColor" '
                         +     'font-family="Georgia, serif" font-size="11" letter-spacing="1">ARCHIVES</text>'
                         +   '<text x="50" y="61" text-anchor="middle" fill="currentColor" '
                         +     'font-family="Georgia, serif" font-size="8.5" letter-spacing="1">— O.T. —</text>'
                         + '</svg>';
                case 'stamp_onlylyon':
                    // Cachet ONLYLYON, calé sur le tampon fourni par David
                    // (« ONLYLYON agencement lion.png ») : deux cercles fins et
                    // rapprochés, « ONLY » en haut, le lion et « LYON » sur la
                    // même ligne — l'agencement du logo de la marque —, puis
                    // « — O.T. — » et « LYON » en arc bas.
                    // Positions relevées sur l'image et rapportées au rayon du
                    // cercle, pour que les proportions tiennent quelle que soit
                    // la taille d'affichage. `textLength` fige la largeur des deux
                    // mots : sans lui, une substitution de police décalerait le
                    // lion par rapport au bloc de texte.
                    // Évocation dessinée, PAS le fichier officiel de la marque :
                    // si l'Office fournit son vectoriel, le substituer.
                    return '<svg class="jsb-deco jsb-stamp" viewBox="0 0 100 100" aria-hidden="true">'
                         +   '<defs>'
                         +     '<path id="jsbArcB' + uid + '" fill="none" '
                         +       'd="M50,50 m-33,0 a33,33 0 0,0 66,0"/>'
                         +   '</defs>'
                         +   '<circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.9"/>'
                         +   '<circle cx="50" cy="50" r="42.6" fill="none" stroke="currentColor" stroke-width="1.5"/>'
                         +   '<g fill="currentColor" font-family="Georgia, serif" font-weight="600" font-size="16">'
                         +     '<text x="25.2" y="33" textLength="38.6" lengthAdjust="spacingAndGlyphs">ONLY</text>'
                         +     '<text x="44.5" y="46" textLength="38.6" lengthAdjust="spacingAndGlyphs">LYON</text>'
                         +   '</g>'
                         // Lion : silhouette VECTORISÉE depuis le tampon de référence
                         // fourni par David (seuillage + contour + simplification), et
                         // non dessinée à la main — quatre tentatives au jugé donnaient
                         // un sanglier ou un chat. Repère propre de 52 × 30 unités,
                         // posé ensuite au centre du cachet ; pour la retoucher, mieux
                         // vaut repartir de l'image source que déplacer des points.
                         +   '<g fill="currentColor" transform="translate(10.8,34.6) scale(0.578)">'
                         +     '<path fill-rule="evenodd" d='
                         +       '"'
                         +       'M44.9 0L43.29 0.59L41.96 0.59L39.91 1.51L39.45 2.23L37.91 2.59L37.4 3.56L36.22 4.18L34.68 5.35L34.02 6.33'
                         +       'L33.25 6.69L21.16 6.28L18.44 6.69L16.14 7.51L15.01 8.17L13.14 9.99L8.22 17.67L7.81 17.78L7.25 18.85'
                         +       'L5.74 20.31L4.3 21.08L3.18 21.18L2.31 20.77L1.82 20.08L1.77 19.21L2.36 18.52L3.89 18.73L4 18.37L5.43 18.16'
                         +       'L6.28 17.42L5.33 16.16L4.25 15.7L2.25 16.21L1.15 17.16L0.03 19.16L0.03 20.65L1.02 21.9L1.84 22.31L3.38 22.41'
                         +       'L5.12 21.95L8.25 19.8L11.25 15.93L11.81 15.83L10.48 19.47L9.07 21.08L8.17 21.57L7.81 22.44L7.86 24.23'
                         +       'L7.25 26.23L7.25 27.36L7.56 28.64L8.25 29.38L10.96 29.38L12.68 28.69L12.47 27.15L11.73 26.56L10.37 26.28'
                         +       'L10.63 24.49L11.94 23.08L15.47 20.98L18.24 18.73L18.78 18.8L18.98 20.39L18.26 22.44L17.85 22.7L17.8 23.72'
                         +       'L20.31 26.9L20.62 27.82L22.75 29.43L25.87 29.38L26.56 28.74L26.15 27.26L25.41 26.77L23.93 26.92L22.62 25.15'
                         +       'L22.21 23.98L22.21 23.52L24.26 19.88L24.95 17.44L27.26 17.96L31.05 19.49L32.22 19.34L33.17 19.67L33.12 21.21'
                         +       'L33.89 21.36L33.94 25.41L34.35 26.38L34.3 27.72L35.25 28.92L38.99 29.13L40.19 28.28L39.7 26.82L38.73 26.36'
                         +       'L37.71 26.41L37.32 25.72L37.37 24.18L38.58 20.83L38.99 20.83L39.09 21.34L40.01 21.18L40.17 21.65L40.75 21.67'
                         +       'L40.78 22.11L41.57 22.18L44.29 26.79L45.85 28.77L47.54 29.28L50.57 28.87L50.59 27.15L49.49 26.36L48.11 26.46'
                         +       'L47 24.59L45.42 20.8L45.26 18.9L45.95 18.78L46.08 18.14L46.75 17.67L48.8 13.42L48.7 9.94L49.52 10.3'
                         +       'L49.59 10.89L50.67 10.89L51.1 10.55L52.03 6.97L52.03 5.58L50.1 4.48L49.67 3.59L48.41 2.95L47.77 1.74'
                         +       'L46.62 1.05L46.31 0.44L44.9 0Z'
                         +       '"/>'
                         +   '</g>'
                         +   '<text x="50" y="63" text-anchor="middle" fill="currentColor" '
                         +     'font-family="Georgia, serif" font-size="9" letter-spacing="1.2">— O.T. —</text>'
                         +   '<text fill="currentColor" font-family="Georgia, serif" font-weight="600" '
                         +     'font-size="13.5" letter-spacing="1.6">'
                         +     '<textPath href="#jsbArcB' + uid + '" startOffset="50%" text-anchor="middle">LYON</textPath>'
                         +   '</text>'
                         + '</svg>';
                default:
                    return '';
            }
        }

        // Cadre photo : image + repli « Image à venir », et accès au dossier
        // quand l'entrée en déclare un.
        function _jsbFrame(src, o) {
            o = o || {};
            const onErr = 'this.style.display=&#39;none&#39;;this.parentNode.classList.add(&#39;no-img&#39;);';
            // Entrée à dossier : le cadre nu laisse place à la pile de tirages.
            if (o.dossierKey) return _jsbPile(src, o, onErr);
            // Cadre simple mais consultable : le tirage s'ouvre en plein écran au
            // tap, sans prendre l'allure d'une pile. C'est ce qu'il faut quand la
            // page montre déjà toutes ses vues — il n'y a rien de caché dessous,
            // seulement de quoi regarder de plus près.
            let cls = 'jsb-photo';
            if (!src)      cls += ' no-img';
            if (o.cls)     cls += ' ' + o.cls;
            if (o.openKey) cls += ' tapable';
            let attrs = '';
            if (o.openKey) {
                attrs = ' role="button" tabindex="0" aria-label="Agrandir la photo"'
                      + ' onclick="openJsbDossier(&#39;' + o.openKey + '&#39;,' + (o.openIndex || 0) + ')"';
            }
            let h = '<div class="' + cls + '"' + attrs
                  + ' style="--jsb-rot:' + (o.rot || 0) + 'deg;">';
            if (src) h += '<img src="' + _jsbEsc(src) + '" alt="" onerror="' + onErr + '">';
            h += '<div class="jsb-photo-ph">Image à venir</div>';
            // Cartouches cliquables posés sur le tirage. Trois couches, toutes
            // calées sur la boîte de l'IMAGE et non du cadre (cf. --jsb-pad-*,
            // les fractions --hx/--hy/--lx/--ly sont celles de la photo) :
            //   1. les traits de rappel, en SVG étiré sur la photo ;
            //   2. les points de visée, minuscules — ils désignent le bâtiment
            //      sans le masquer, c'est tout leur intérêt ;
            //   3. les plaques elles-mêmes, posées à l'écart de ce qu'elles
            //      nomment, comme une étiquette de musée.
            const hs = o.hotspots || [];
            // Un cartouche qui déclare son gabarit (`w`/`h`) est déjà peint dans le
            // tirage, trait et pastille compris : on ne dessine que les autres.
            const toDraw = hs.filter(function (s) { return !s.w; });
            if (toDraw.length) {
                // `preserveAspectRatio="none"` : le viewBox 0-100 se plaque sur la
                // photo quelle que soit sa forme, donc les % du gabarit valent
                // directement des coordonnées. `non-scaling-stroke` garde le trait
                // fin — sans lui l'étirement l'épaissirait d'un côté.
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
            // `stopPropagation` : sur un cadre `tapable`, toucher une plaque ne
            // doit pas aussi ouvrir la photo en grand.
            hs.forEach(function (s, i) {
                h += _jsbHotBtn(s, 'jsbHotPick(this,' + (i + 1) + ')');
            });
            h += '</div>';
            return h;
        }

        // Le bouton d'un cartouche, en page comme en visionneuse — même repère,
        // même fabrique. Deux formes selon la source de la plaque :
        //   • plaque du code : le bouton EST la plaque, il en porte le libellé ;
        //   • plaque peinte dans le tirage (gabarit `w`/`h` en % de l'image) :
        //     le bouton n'est qu'une zone tactile posée dessus, le libellé passe
        //     en `aria-label` puisque l'image l'affiche déjà.
        function _jsbHotBtn(s, call) {
            const zone = !!s.w;
            let st = '--hx:' + (s.lx / 100) + ';--hy:' + (s.ly / 100) + ';';
            if (zone) st += '--hw:' + (s.w / 100) + ';--hh:' + (s.h / 100) + ';';
            return '<button type="button" class="jsb-hot' + (zone ? ' zone' : '') + '" '
                 +   'style="' + st + '" '
                 +   (zone ? 'aria-label="' + _jsbEsc(s.label) + '" ' : '')
                 +   'onclick="event.stopPropagation();' + call + ';">'
                 +   (zone ? '' : _jsbEsc(s.plate || s.label))
                 + '</button>';
        }

        // Un repère touché : il devient le seul actif, et la légende de son rang
        // remplace celle qui était affichée. Rang 0 = la légende de départ.
        function jsbHotPick(el, idx) {
            const wrap = el.closest('.jsb-hot-wrap');
            if (!wrap) return;
            const was = el.classList.contains('on');
            wrap.querySelectorAll('.jsb-hot').forEach(function (b) { b.classList.remove('on'); });
            // Retoucher le repère actif repose la légende d'origine : on ne reste
            // pas coincé sur un détail après l'avoir lu.
            const target = was ? 0 : idx;
            if (!was) el.classList.add('on');
            wrap.querySelectorAll('.jsb-hot-cap').forEach(function (c, n) {
                c.classList.toggle('on', n === target);
            });
            wrap.classList.toggle('touched', !was);
        }

        // Pile de tirages : celui du dessus en entier, les autres en dessous,
        // décalés. Les feuilles du dessous ne sont dessinées que si le dossier
        // en compte assez — une pile « épaisse » pour deux vues mentirait sur
        // ce qu'elle contient.
        function _jsbPile(src, o, onErr) {
            const n = o.count || 0;
            let h = '<div class="jsb-pile' + (o.cls ? ' ' + o.cls : '') + '"'
                  + ' style="--jsb-rot:' + (o.rot || 0) + 'deg;"'
                  + ' role="button" tabindex="0"'
                  + ' aria-label="' + _jsbEsc(n > 1 ? TF('Ouvrir le dossier photo — %1 vues', n)
                                     : TF('Ouvrir le dossier photo — %1 vue',  n)) + '"'
                  + ' onclick="jsbPileOpen(this,\'' + o.dossierKey + '\',' + (o.start || 0) + ')">';
            if (n > 2) h += '<span class="jsb-pile-sheet s3"></span>';
            if (n > 1) h += '<span class="jsb-pile-sheet s2"></span>';
            h +=   '<div class="jsb-pile-photo' + (src ? '' : ' no-img') + '">';
            if (src) h += '<img src="' + _jsbEsc(src) + '" alt="" onerror="' + onErr + '">';
            h +=     '<div class="jsb-photo-ph">Image à venir</div>';
            h +=   '</div>';
            // Mention manuscrite, sans emoji : le carnet a déjà son trombone
            // dessiné, et la police cursive rend mal les glyphes emoji.
            h +=   '<span class="jsb-pile-count">'
                 + (n > 1 ? TF('%1 vues', n) : TF('%1 vue', n)) + '</span>';
            h += '</div>';
            return h;
        }

        // Éventail de la pile puis visionneuse. Le garde-fou `busy` évite qu'un
        // double tap relance l'animation par-dessus elle-même.
        function jsbPileOpen(el, key, start) {
            if (!el) { openJsbDossier(key, start); return; }
            if (el.dataset.jsbBusy) return;
            el.dataset.jsbBusy = '1';
            el.classList.add('out');
            setTimeout(function () {
                el.classList.remove('out');
                delete el.dataset.jsbBusy;
                openJsbDossier(key, start);
            }, 240);
        }

        // Enregistre le dossier d'une entrée et renvoie sa clé (ou null)
        // Enregistre UN dossier sous une clé donnée et renvoie cette clé (ou null).
        // Une entrée peut en déclarer plusieurs — deux colonnes comparées ont chacune
        // leur pochette —, d'où la clé passée en paramètre plutôt que déduite.
        function _jsbPutDossier(dsr, key, fallbackTitle) {
            if (!dsr || !dsr.photos || !dsr.photos.length) return null;
            // Pas de sous-titre : la visionneuse ne porte que le titre du dossier.
            _jsbDsrData[key] = {
                title: dsr.title || fallbackTitle || 'Dossier',
                photos: dsr.photos,
            };
            return key;
        }

        // Recopie les cartouches d'un tirage de page sur la MÊME vue du dossier :
        // agrandir un schéma ne doit pas lui faire perdre sa légende. Une seule
        // source (les `imageBelowHotspots` de l'entrée), deux affichages.
        function _jsbDsrHotspots(key, src, spots) {
            const data = _jsbDsrData[key];
            if (!data) return;
            data.photos = data.photos.map(function (p) {
                if (p.src !== src) return p;
                return { src: p.src, caption: p.caption, hotspots: spots };
            });
        }

        // Dossier unique d'une entrée, rangé sous la clé de l'entrée elle-même.
        function _jsbRegisterDossier(entry, ctx) {
            return _jsbPutDossier(entry.dossier, ctx.key, entry.title);
        }

        function _jsbOpen(entry, uid) {
            let h = '<div class="jsb-page jsb-' + entry.template.replace(/_/g, '-') + '">';
            (entry.decorations || []).forEach(function (d) { h += _jsbDeco(d, uid, entry); });
            return h;
        }


