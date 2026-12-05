        // ══════════════════════════════════════════════════════════════
        // Pastille de type sur une entrée révélée du carnet
        // Une fois ouverte, l'entrée ne dit plus par quelle fourniture elle
        // l'a été. On rappelle la ressource consommée avec l'icône qu'elle
        // porte déjà sur la mappe — pellicule, cassette, encre.
        // ══════════════════════════════════════════════════════════════
        const JRN_TYPE_ICONS = {
            visual: { src: './main/img/icones/icon-pellicule.webp', label: 'Entrée visuelle · révélée par une pellicule' },
            audio:  { src: './main/img/icones/icon-cassette.webp',  label: 'Entrée audio · révélée par une cassette' },
            text:   { src: './main/img/icones/icon-encre.webp',     label: 'Entrée textuelle · révélée par de l\'encre' },
        };

        // Cassette dessinée en SVG : le PNG est une illustration figée, ses
        // bobines ne peuvent pas tourner. Ce doublon ne sort que pendant la
        // lecture, le temps que la bande défile.
        function _jrnCassetteSvg() {
            return '<svg class="jrn-reels" viewBox="0 0 40 26" aria-hidden="true">'
                 +   '<rect x="1" y="1" width="38" height="24" rx="3.5" fill="#e9b93c" stroke="#3a2a12" stroke-width="1.6"/>'
                 +   '<rect x="5" y="9.5" width="30" height="7" fill="#2a1c0c"/>'
                 +   '<line class="jrn-reels-tape" x1="5" y1="13" x2="35" y2="13" stroke="#eed79a" stroke-width="2.2" stroke-dasharray="3 4"/>'
                 +   '<g class="jrn-reels-hub"><circle cx="13" cy="13" r="4.6" fill="#f7edd4" stroke="#3a2a12" stroke-width="1.3"/>'
                 +     '<path d="M13 13L13 8.4M13 13L9 15.3M13 13L17 15.3" stroke="#3a2a12" stroke-width="1.3" stroke-linecap="round"/></g>'
                 +   '<g class="jrn-reels-hub"><circle cx="27" cy="13" r="4.6" fill="#f7edd4" stroke="#3a2a12" stroke-width="1.3"/>'
                 +     '<path d="M27 13L27 8.4M27 13L23 15.3M27 13L31 15.3" stroke="#3a2a12" stroke-width="1.3" stroke-linecap="round"/></g>'
                 + '</svg>';
        }

        // Type inconnu (vieilles entrées sans _type) → aucune pastille plutôt
        // qu'une pastille fausse.
        function _jrnTypeBadge(type) {
            const ic = JRN_TYPE_ICONS[type];
            if (!ic) return '';
            return '<span class="jrn-type jrn-type--' + type + '" title="' + ic.label + '">'
                 +   '<img src="' + encodeURI(ic.src) + '" alt="" draggable="false" onerror="this.style.display=\'none\';">'
                 +   (type === 'audio' ? _jrnCassetteSvg() : '')
                 + '</span>';
        }

        // Titre de l'arc, tel que les entrées le portent : « Arc I · <titre> ».
        // Renvoie la partie utile de la première entrée qui en déclare un.
        const _JRN_ARC_RE = /^\s*Arc\s+[IVXLCDM0-9]+\s*·\s*(.+)$/i;
        function _jrnArcTitle(entries) {
            for (let i = 0; i < (entries || []).length; i++) {
                const m = _JRN_ARC_RE.exec(entries[i].date || '');
                if (m) return m[1].trim();
            }
            return '';
        }

        function _jsbHead(entry, ctx) {
            let h = _jrnTypeBadge(ctx.type);
            // Le titre d'arc coiffe désormais le chapitre : le répéter au-dessus de
            // chaque page revenait à le lire trois fois d'affilée. Une date réelle
            // (« Lyon, 1808 ») garde sa ligne de contexte.
            if (ctx.date && !_JRN_ARC_RE.test(ctx.date)) {
                h += '<div class="jsb-eyebrow">' + _jsbEsc(ctx.date) + '</div>';
            }
            if (entry.title) h += '<div class="jsb-title">' + _jsbEsc(entry.title) + '</div>';
            return h;
        }

        // ── Gabarit 1 : image scotchée, légende, corps justifié, citation ──
        function _jsbImageCitation(entry, ctx) {
            const uid = ++_jsbUid;
            const key = _jsbRegisterDossier(entry, ctx);
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            // `framesOpenDossier` : la page montre déjà toutes ses vues. Les cadres
            // restent des tirages simples — chacun ouvre la visionneuse sur SA photo
            // — au lieu de se replier en pile, et les légendes restent lisibles en page.
            const tapOnly = !!entry.framesOpenDossier;
            // Le tirage du bas porte des cartouches : la visionneuse les reprend
            // sur la même vue, sinon agrandir la photo la dépouillerait de sa légende.
            if (key && entry.imageBelow && (entry.imageBelowHotspots || []).length) {
                _jsbDsrHotspots(key, entry.imageBelow, entry.imageBelowHotspots);
            }
            // Pas de clé `image` → entrée texte-seul : aucun emplacement photo.
            // Chemin renseigné mais fichier absent → repli « Image à venir ».
            // `imageAVenir` sans `image` → l'emplacement « Image à venir » d'emblée,
            // sans requête (image en attente de droits, David 04/11).
            if (!entry.image && entry.imageAVenir) {
                h += _jsbFrame(null, { rot: ((uid * 37) % 21 - 10) / 10 });
            }
            if (entry.image) {
                h += _jsbFrame(entry.image, {
                    rot: ((uid * 37) % 21 - 10) / 10,   // −1.0° à +1.0°, stable par entrée
                    dossierKey: tapOnly ? null : key,
                    count: key ? entry.dossier.photos.length : 0,
                    openKey: tapOnly ? key : null,
                    openIndex: 0,
                    // Une page qui vaut par ses vues les montre en grand.
                    cls: tapOnly ? 'wide' : null,
                });
            }
            // Entrée à dossier : la légende se lit dans la visionneuse, pas sous
            // la pochette — c'est ce qu'on gagne à l'ouvrir. Sauf en `tapOnly`,
            // où rien n'est caché : la légende reste sur la page.
            if (entry.imageCaption && (!key || tapOnly)) {
                h += '<div class="jsb-caption">' + _jsbEsc(entry.imageCaption) + '</div>';
            }
            if (entry.body)         h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            // Seconde vue collée sous le texte : la page se lit alors image →
            // légende → image, ce que demandait Canelle pour « Un bâtiment jumeau ».
            // Elle n'a pas de dossier propre : c'est un tirage simple.
            if (entry.imageBelow) {
                const spots = entry.imageBelowHotspots || [];
                if (spots.length) h += '<div class="jsb-hot-wrap">';
                h += _jsbFrame(entry.imageBelow, {
                    rot: ((uid * 29) % 19 - 9) / 10,
                    openKey: tapOnly ? key : null,
                    openIndex: 1,
                    cls: tapOnly ? 'wide' : null,
                    hotspots: spots,
                });
                if (spots.length) {
                    // Toutes les légendes sont écrites dans la page, une seule
                    // visible : elles se superposent dans la même case de grille.
                    // Rien n'est injecté au clic — la hauteur ne saute pas, et la
                    // table I18N les traduit comme n'importe quel texte de la page.
                    h += '<div class="jsb-hot-caps">';
                    h +=   '<div class="jsb-caption jsb-hot-cap on">'
                         +   _jsbEsc(entry.imageBelowCaption || '')
                         + '</div>';
                    spots.forEach(function (s) {
                        // Libellé, tiret et texte dans trois nœuds distincts :
                        // la table I18N indexe des chaînes entières, un « — »
                        // collé au texte en ferait une clé introuvable.
                        h += '<div class="jsb-caption jsb-hot-cap">'
                           +   '<b>' + _jsbEsc(s.label) + '</b>'
                           +   '<i class="jsb-hot-sep">—</i>'
                           +   '<span>' + _jsbEsc(s.text) + '</span>'
                           + '</div>';
                    });
                    h += '</div>';
                    h += '<div class="jsb-hot-hint">Touche les cartouches de la photo.</div>';
                    h += '</div>';
                } else if (entry.imageBelowCaption) {
                    h += '<div class="jsb-caption">' + _jsbEsc(entry.imageBelowCaption) + '</div>';
                }
            }
            if (entry.quote)        h += '<div class="jsb-quote">« ' + _jsbEsc(T(entry.quote)) + ' »</div>';
            return h + '</div>';
        }

        // Note épinglée sur la page. Sortie du gabarit « anecdote » : une note de
        // la main du scribe n'appartient à aucune mise en page en particulier,
        // n'importe quelle page peut en porter une. Sans `postit`, rien n'est rendu.
        function _jsbPostit(entry) {
            if (!entry.postit) return '';
            const tones = { yellow: '#f7e58c', pink: '#f7c8c8', blue: '#c4dbef' };
            return '<div class="jsb-postit" style="--jsb-postit:'
                 +   (tones[entry.postit.color] || tones.yellow) + ';">'
                 +   '<span class="jsb-pin" style="--jsb-pin:#b03a3a;"></span>'
                 +   _jsbEsc(entry.postit.text)
                 + '</div>';
        }

        // ── Gabarit 2 : image collée sur le côté, texte autour, post-it ──
        function _jsbImagePostit(entry, ctx) {
            const uid = ++_jsbUid;
            const key = _jsbRegisterDossier(entry, ctx);
            const side = entry.imageSide === 'left' ? ' left' : '';
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            if (entry.image && entry.imageDetoure) {
                // Dessin détouré (fond transparent) posé à même la page : ni cadre, ni
                // pile, ni bascule. Un tap l'agrandit dans la visionneuse (David, 03/11).
                h += _jsbFrame(entry.image, {
                    cls: 'jsb-float-photo detoure' + side,
                    openKey: key,
                    openIndex: 0,
                });
            } else if (entry.image) {
                h += _jsbFrame(entry.image, {
                    cls: 'jsb-float-photo' + side,
                    rot: ((uid * 53) % 25 - 12) / 5,    // −2.4° à +2.4°
                    dossierKey: key,
                    count: key ? entry.dossier.photos.length : 0,
                });
            }
            if (entry.body) h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            h += _jsbPostit(entry);
            return h + '<div style="clear:both;"></div></div>';
        }

        // ── Gabarit 9 : objet détouré + bulles qui éclosent (David, 04/11) ──
        // L'objet (PNG transparent) est posé à même la page ; chaque bulle (photo
        // ronde + légende manuscrite) éclot à son tour, reliée par un trait au point
        // visé sur l'objet. L'animation part quand la page arrive à l'écran
        // (_jsbAnimerBulles). Un tap sur une bulle ou sur le portrait ouvre la
        // visionneuse du dossier à la bonne vue. Corps et portrait suivent.
        function _jsbPresseBulles(entry, ctx) {
            const uid = ++_jsbUid;
            const key = _jsbRegisterDossier(entry, ctx);
            const ouvrir = i => key ? ' onclick="openJsbDossier(&#39;' + key + '&#39;,' + i + ')"' : '';
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            const bulles = entry.bulles || [];
            h += '<div class="jsb-bulles" style="aspect-ratio:' + (entry.imageRatio || 0.78) + ';">';
            h += '<img class="jsb-bulles-objet" src="' + _jsbEsc(entry.image) + '" alt="" draggable="false">';
            h += '<svg class="jsb-bulles-traits" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">';
            bulles.forEach(function (b, i) {
                h += '<line x1="' + b.x + '" y1="' + b.y + '" x2="' + b.vx + '" y2="' + b.vy + '" '
                   + 'vector-effect="non-scaling-stroke" style="--d:' + (0.5 + i * 0.9) + 's"/>';
            });
            h += '</svg>';
            bulles.forEach(function (b, i) {
                const d = (0.5 + i * 0.9) + 's';
                h += '<span class="jsb-bulle-cible" style="left:' + b.vx + '%;top:' + b.vy + '%;--d:' + d + '"></span>';
                h += '<button type="button" class="jsb-bulle" style="left:' + b.x + '%;top:' + b.y + '%;--d:' + d + '"'
                   + ' aria-label="' + _jsbEsc(T(b.label)) + '"' + ouvrir(i) + '>'
                   +   '<span class="jsb-bulle-img" style="background-image:url(&quot;' + encodeURI(b.src) + '&quot;)"></span>'
                   +   '<span class="jsb-bulle-lbl">' + _jsbEsc(T(b.label)) + '</span>'
                   + '</button>';
            });
            h += '</div>';
            if (entry.body) h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            if (entry.portrait) {
                h += '<figure class="jsb-portrait">'
                   +   '<img src="' + _jsbEsc(entry.portrait) + '" alt="" draggable="false"' + ouvrir(bulles.length) + '>'
                   +   (entry.portraitCaption ? '<figcaption>' + _jsbEsc(T(entry.portraitCaption)) + '</figcaption>' : '')
                   + '</figure>';
            }
            return h + '</div>';
        }
        // ── Gabarit 11 : BD qui défile (David, 04/11) ──
        // Une seule case à la fois, en grand. Après le temps de lecture, elle rétrécit
        // et se range en vignette sous la scène pendant que la suivante apparaît ; la
        // planche se reconstitue ainsi en dessous, puis s'efface et tout recommence.
        // Démarre quand la page est visible, se met en pause sinon (_jsbBdDefiler).
        // Tap sur la case en cours ou sur une vignette → visionneuse à cette case.
        // Géométrie (en fraction de la largeur L) : scène 0,90 L à 0,05 L du bord ;
        // vignette i de 0,20 L, à 0,04 + 0,24 i du bord, posée 0,04 L sous la scène.
        // Les décalages sont exprimés en % de la case elle-même (0,90 L).
        const JSB_BD_LECTURE_MS = 4500;   // temps passé sur chaque case
        function _jsbBdCases(entry, ctx) {
            const uid = ++_jsbUid;
            const key = _jsbRegisterDossier(entry, ctx);
            const fr = (typeof CURRENT_LANG === 'undefined') || CURRENT_LANG === 'fr';
            const cases = entry.cases || [];
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            h += '<div class="jsb-bdd" data-legendes="' + _jsbEsc(JSON.stringify(fr ? [] : cases.map(c => T(c.legende || '')))) + '">';
            cases.forEach(function (c, i) {
                const dx = ((0.04 + 0.24 * i - 0.05) / 0.9 * 100).toFixed(2);
                const dy = (0.94 / 0.9 * 100).toFixed(2);
                const r  = [-4, 3, -2, 4][i % 4];
                h += '<img class="jsb-bdd-case" src="' + _jsbEsc(c.src) + '" alt="' + _jsbEsc(T(c.legende || '')) + '" draggable="false"'
                   +   ' style="--dx:' + dx + '%;--dy:' + dy + '%;--r:' + r + 'deg;z-index:' + (10 - i) + ';"'
                   +   (key ? ' onclick="openJsbDossier(&#39;' + key + '&#39;,' + i + ')"' : '') + '>';
            });
            h += '</div>';
            if (!fr) h += '<div class="jsb-bdd-trad"></div>';
            if (entry.body) h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            return h + '</div>';
        }
        // Moteur du défilement : une boucle par planche, pausée hors de l'écran.
        function _jsbBdDefiler(root) {
            const blocs = (root || document).querySelectorAll('.jsb-bdd:not([data-pret])');
            blocs.forEach(function (bloc) {
                bloc.setAttribute('data-pret', '1');
                const cases = Array.from(bloc.querySelectorAll('.jsb-bdd-case'));
                const trad = bloc.parentElement.querySelector('.jsb-bdd-trad');
                let legendes = [];
                try { legendes = JSON.parse(bloc.getAttribute('data-legendes') || '[]'); } catch (e) {}
                const st = { i: -1, t: null, actif: false };
                const ecrire = i => { if (trad) trad.textContent = legendes[i] || ''; };
                const suite = (fn, ms) => { clearTimeout(st.t); st.t = setTimeout(() => { if (!bloc.isConnected) return; fn(); }, ms); };
                function etape() {
                    if (st.i >= 0) { cases[st.i].classList.remove('actif'); cases[st.i].classList.add('range'); }
                    st.i++;
                    if (st.i < cases.length) {
                        const c = cases[st.i];
                        setTimeout(() => { c.classList.add('actif'); ecrire(st.i); }, st.i ? 380 : 0);
                        suite(etape, JSB_BD_LECTURE_MS);
                    } else {
                        ecrire(-1);
                        suite(recommencer, 3200);   // la planche reste visible, rangée en dessous
                    }
                }
                function recommencer() {
                    cases.forEach(c => c.classList.add('efface'));
                    suite(() => { cases.forEach(c => c.classList.remove('range', 'actif', 'efface')); st.i = -1; suite(etape, 450); }, 650);
                }
                const lancer = () => { if (st.actif) return; st.actif = true; if (st.i < 0) etape(); else suite(etape, 2000); };
                const pause  = () => { st.actif = false; clearTimeout(st.t); };
                if (!('IntersectionObserver' in window)) { lancer(); return; }
                const io = new IntersectionObserver(en => {
                    if (!bloc.isConnected) { io.disconnect(); pause(); return; }
                    en.forEach(e => e.isIntersecting ? lancer() : pause());
                }, { threshold: 0.4 });
                io.observe(bloc);
            });
        }


        // ── Gabarit 10 : portrait détouré pleine page (David, 04/11) ──
        // Le portrait (PNG transparent) posé sur la page, sa légende dessous, puis
        // le corps s'il y en a un. Tap → visionneuse.
        function _jsbPortraitDetoure(entry, ctx) {
            const uid = ++_jsbUid;
            const key = _jsbRegisterDossier(entry, ctx);
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            h += '<figure class="jsb-portrait jsb-portrait--page">'
               +   '<img src="' + _jsbEsc(entry.portrait) + '" alt="" draggable="false"'
               +     (key ? ' onclick="openJsbDossier(&#39;' + key + '&#39;,0)"' : '') + '>'
               +   (entry.portraitCaption ? '<figcaption>' + _jsbEsc(T(entry.portraitCaption)) + '</figcaption>' : '')
               + '</figure>';
            if (entry.body) h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            if (entry.note) h += '<div class="jsb-note">' + _jsbEsc(T(entry.note)) + '</div>';
            return h + '</div>';
        }

        // Lance l'éclosion des bulles quand leur page devient visible (une fois par rendu).
        function _jsbAnimerBulles(root) {
            const blocs = (root || document).querySelectorAll('.jsb-bulles:not(.joue)');
            if (!blocs.length) return;
            if (!('IntersectionObserver' in window)) { blocs.forEach(b => b.classList.add('joue')); return; }
            const io = new IntersectionObserver(entrees => {
                entrees.forEach(en => { if (en.isIntersecting) { en.target.classList.add('joue'); io.unobserve(en.target); } });
            }, { threshold: 0.35 });
            blocs.forEach(b => io.observe(b));
        }

        // ── Gabarit 8 : carte d'identité (David, 03/11) ──
        // Le corps « Libellé : valeur », une rubrique par ligne, devient les champs
        // de la carte. `stamp` : image du timbre ; absente → « Timbre à venir ».
        // Le corps est traduit ENTIER avant d'être découpé (cf. _jsbPara).
        function _jsbIdCard(entry, ctx) {
            const uid = ++_jsbUid;
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            const lignes = String(T(String(entry.body || ''))).split(/\n+/).map(l => l.trim()).filter(Boolean);
            h += '<div class="jsb-id" style="--jsb-rot:' + (((uid * 31) % 13 - 6) / 10) + 'deg;">';
            h += '<div class="jsb-id-head">' + _jsbEsc(T(entry.idHeader || "Carte d'identité")) + '</div>';
            h += '<div class="jsb-id-main"><div class="jsb-id-stamp">'
               + (entry.stamp
                    ? '<img src="' + encodeURI(entry.stamp) + '" alt="" draggable="false">'
                    : '<span>' + _jsbEsc(T('Timbre à venir')) + '</span>')
               + '</div><div class="jsb-id-who">';
            if (entry.idName)  h += '<div class="jsb-id-name">' + _jsbEsc(entry.idName) + '</div>';
            if (entry.idAlias) h += '<div class="jsb-id-alias">' + _jsbEsc(T(entry.idAlias)) + '</div>';
            h += '</div></div><dl class="jsb-id-fields">';
            lignes.forEach(function (l) {
                const m = /^([^:]{1,30}?)\s*:\s*(.+)$/.exec(l);
                h += m ? '<dt>' + _jsbEsc(m[1]) + '</dt><dd>' + _jsbEsc(m[2]) + '</dd>'
                       : '<dd class="jsb-id-libre">' + _jsbEsc(l) + '</dd>';
            });
            h += '</dl></div>';
            return h + '</div>';
        }

        // ── Gabarit 3 : illustration + liste « À observer » ──
        function _jsbIllustrationList(entry, ctx) {
            const uid = ++_jsbUid;
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            h += '<div class="jsb-illus-row">';
            h +=   '<div class="jsb-illus' + (entry.image ? '' : ' no-img') + '">';
            if (entry.image) {
                h += '<img src="' + _jsbEsc(entry.image) + '" alt="" '
                   +   'onerror="this.style.display=&#39;none&#39;;this.parentNode.classList.add(&#39;no-img&#39;);">';
            }
            h +=   '</div>';
            h +=   '<div class="jsb-list">';
            h +=     '<div class="jsb-list-title">' + _jsbEsc(entry.listTitle || 'À observer') + '</div>';
            h +=     '<ul>' + (entry.list || []).map(function (li) {
                        return '<li>' + _jsbEsc(li) + '</li>';
                     }).join('') + '</ul>';
            h +=   '</div>';
            h += '</div>';
            if (entry.body) h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            h += _jsbPostit(entry);
            return h + '</div>';
        }

        // ── Gabarit 4 : deux images côte à côte, labels en surimpression ──
        function _jsbTwoImages(entry, ctx) {
            const uid = ++_jsbUid;
            // Trois cas :
            //   `dossierLeft` / `dossierRight` → une pochette par colonne. Chaque
            //     cadre ouvre la sienne à sa première vue, et feuilleter ne fait
            //     jamais dériver d'un côté vers l'autre.
            //   `dossier` seul → une pochette commune, le cadre de gauche l'ouvre
            //     à la 1re vue, celui de droite à la 2e.
            //   ni l'un ni l'autre → cadres inertes.
            const kL = _jsbPutDossier(entry.dossierLeft,  ctx.key + '_l', entry.imageLeftLabel)
                    || _jsbRegisterDossier(entry, ctx);
            const kR = _jsbPutDossier(entry.dossierRight, ctx.key + '_r', entry.imageRightLabel)
                    || _jsbRegisterDossier(entry, ctx);
            // Sur pochette commune, la droite s'ouvre à la 2e vue ; sur pochettes
            // séparées, chacune repart de la sienne.
            const iR = entry.dossierRight ? 0 : 1;
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            h += '<div class="jsb-compare">';
            // Un côté qui a SA pochette fait défiler ses vues tout seul, en boucle :
            // le dossier se donne à voir sans qu'on ait à l'ouvrir. Sur pochette
            // commune, pas de défilement — les deux colonnes puiseraient dans la
            // même pile et la comparaison n'aurait plus de sens.
            const sides = [
                { src: entry.imageLeft,  label: entry.imageLeftLabel,  key: kL, start: 0,
                  own: entry.dossierLeft },
                { src: entry.imageRight, label: entry.imageRightLabel, key: kR, start: iR,
                  own: entry.dossierRight },
            ];
            sides.forEach(function (side, n) {
                if (n === 1) h += '<span class="jsb-compare-sep">↔</span>';
                const views = (side.own && side.own.photos) ? side.own.photos : [];
                const auto  = views.length > 1;
                const nb    = auto ? views.length : 0;
                h += '<div class="jsb-compare-item' + (auto ? ' auto' : '') + '"'
                   + (side.key ? ' data-key="' + _jsbEsc(side.key) + '"'
                          + ' data-i="' + side.start + '" data-phase="' + n + '"'
                          + ' onclick="jsbCompareOpen(this)"'
                          + ' role="button" tabindex="0"'
                          + ' aria-label="Consulter le dossier photo"' : '')
                   + '>';
                h +=   '<span class="jsb-compare-stack">';
                if (auto) {
                    views.forEach(function (p, i) {
                        h += '<img class="' + (i === side.start ? 'on' : '') + '" '
                           +   'src="' + _jsbEsc(p.src) + '" alt="" '
                           +   'onerror="this.style.visibility=&#39;hidden&#39;;">';
                    });
                } else if (side.src) {
                    h += '<img class="on" src="' + _jsbEsc(side.src) + '" alt="" '
                       +   'onerror="this.style.visibility=&#39;hidden&#39;;">';
                }
                h +=   '</span>';
                // Bandeau du bas : le côté à gauche, le nombre de vues à droite —
                // c'est lui qui dit que le tirage s'ouvre.
                h +=   '<span class="jsb-compare-bar">';
                h +=     '<span class="jsb-compare-label">' + _jsbEsc(side.label || '') + '</span>';
                if (nb) h += '<span class="jsb-compare-count">'
                        + (nb > 1 ? TF('%1 vues', nb) : TF('%1 vue', nb)) + '</span>';
                h +=   '</span>';
                h += '</div>';
            });
            h += '</div>';
            jsbCompareAutoplay();
            if (entry.body)  h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            // Main courante en pied de page, comme sur `image_citation` : une entrée
            // qui change de gabarit ne doit pas perdre sa citation au passage.
            if (entry.quote) h += '<div class="jsb-quote">« ' + _jsbEsc(T(entry.quote)) + ' »</div>';
            return h + '</div>';
        }

        // Ouvre la pochette d'un côté SUR LA VUE AFFICHÉE : le diaporama et la
        // visionneuse racontent la même chose au même moment.
        function jsbCompareOpen(el) {
            if (!el || !el.dataset.key) return;
            openJsbDossier(el.dataset.key, +el.dataset.i || 0);
        }

        // Un seul minuteur pour tous les vis-à-vis de la page — le carnet est
        // reconstruit d'un bloc (`innerHTML`), inutile d'en attacher un par cadre.
        // Il s'arrête de lui-même quand plus aucun n'est à l'écran.
        let _jsbCmpTimer = null, _jsbCmpStep = 0, _jsbCmpIdle = 0;
        function jsbCompareAutoplay() {
            if (_jsbCmpTimer) return;
            _jsbCmpIdle = 0;
            _jsbCmpTimer = setInterval(function () {
                const items = document.querySelectorAll('.jsb-compare-item.auto');
                if (!items.length) {
                    // Deux tours à vide : le carnet est fermé ou refait sans
                    // vis-à-vis. Le premier tour peut tomber avant le rendu.
                    if (++_jsbCmpIdle >= 2) { clearInterval(_jsbCmpTimer); _jsbCmpTimer = null; }
                    return;
                }
                _jsbCmpIdle = 0;
                _jsbCmpStep++;
                items.forEach(function (it) {
                    // Décalage d'un tour entre gauche et droite : les deux tirages
                    // ne basculent jamais ensemble, l'œil suit l'un puis l'autre.
                    if ((_jsbCmpStep + (+it.dataset.phase || 0)) % 2) return;
                    const imgs = it.querySelectorAll('.jsb-compare-stack img');
                    if (imgs.length < 2) return;
                    const cur = (+it.dataset.i || 0) % imgs.length;
                    const nxt = (cur + 1) % imgs.length;
                    imgs[cur].classList.remove('on');
                    imgs[nxt].classList.add('on');
                    it.dataset.i = nxt;
                });
            }, 1700);
        }

        // Cassette du lecteur audio (gabarit `audio_entry`). Même palette que la
        // pastille de type, en plus grand : ici on voit les bobines et la bande.
        function _jsbCassetteSvg() {
            const hub = function (cx) {
                return '<g class="jsb-cass-hub">'
                     +   '<circle cx="' + cx + '" cy="44" r="7" fill="#f7edd4" stroke="#3a2a12" stroke-width="1.6"/>'
                     +   '<path d="M' + cx + ' 44L' + cx + ' 37'
                     +          'M' + cx + ' 44L' + (cx - 6) + ' 47.5'
                     +          'M' + cx + ' 44L' + (cx + 6) + ' 47.5" '
                     +     'stroke="#3a2a12" stroke-width="1.6" stroke-linecap="round"/>'
                     + '</g>';
            };
            return '<svg class="jsb-cassette" viewBox="0 0 120 76" aria-hidden="true">'
                 +   '<rect x="2" y="2" width="116" height="72" rx="6" fill="#e9b93c" stroke="#3a2a12" stroke-width="2.4"/>'
                 +   '<rect x="12" y="9" width="96" height="20" rx="2" fill="#f7edd4" stroke="#3a2a12" stroke-width="1.4"/>'
                 +   '<line x1="18" y1="16" x2="102" y2="16" stroke="rgba(58,42,18,0.32)" stroke-width="1.4"/>'
                 +   '<line x1="18" y1="23" x2="84"  y2="23" stroke="rgba(58,42,18,0.32)" stroke-width="1.4"/>'
                 +   '<rect x="14" y="30" width="92" height="28" rx="2" fill="#2a1c0c"/>'
                 +   '<line class="jsb-cass-tape" x1="38" y1="44" x2="82" y2="44" stroke="#eed79a" stroke-width="2.6" stroke-dasharray="5 6"/>'
                 +   '<circle class="jsb-cass-pack jsb-cass-pack--l" cx="38" cy="44" r="13.5" fill="#5a3f1c"/>'
                 +   '<circle class="jsb-cass-pack jsb-cass-pack--r" cx="82" cy="44" r="7.5"  fill="#5a3f1c"/>'
                 +   hub(38) + hub(82)
                 +   '<rect x="46" y="63" width="28" height="6" rx="1.5" fill="#2a1c0c" opacity="0.55"/>'
                 + '</svg>';
        }

        // ── Gabarit 5 : encart audio (lecture déclenchée au tap, jamais auto) ──
        function _jsbAudioEntry(entry, ctx) {
            const uid = ++_jsbUid;
            const au  = entry.audio || {};
            const aid = 'jsbAudio' + uid;
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            if (entry.body) h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            // La durée n'est pas codée en dur : elle s'affiche sur
            // `loadedmetadata`, d'ici là le compteur reste à `--:--`.
            h += '<div class="jsb-audio" data-audio-entry>';
            h +=   '<audio id="' + aid + '" src="' + _jsbEsc(au.src || '') + '" preload="metadata"></audio>';
            if (au.label) h += '<span class="jsb-audio-label">' + _jsbEsc(au.label) + '</span>';
            h +=   _jsbCassetteSvg();
            h +=   '<button class="jsb-audio-play" type="button" aria-label="Lire l\'extrait sonore">'
                 +   _jsbIconPlay() + '</button>';
            // Waveform statique : uniquement si l'image est fournie ; pas de
            // repli visuel si le fichier manque, l'encart reste bouton + timer.
            if (au.waveformImage) {
                h += '<img class="jsb-audio-wave" src="' + _jsbEsc(au.waveformImage) + '" alt="" '
                   +   'onerror="this.remove();">';
            }
            h +=   '<span class="jsb-audio-time">00:00 / --:--</span>';
            h += '</div>';
            if (entry.audioNote) h += '<div class="jsb-audio-note">' + _jsbEsc(entry.audioNote) + '</div>';
            return h + '</div>';
        }

        // ── Gabarit 6 : sorties web (site / app), ouverture en nouvel onglet ──
        // Une entrée sans `href` reste affichée mais inerte : on ne fabrique
        // pas d'URL, on montre que la place est réservée.
        function _jsbLinksScreen(entry, ctx) {
            const uid = ++_jsbUid;
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            // `bodyVoice: 'org'` : le corps n'est pas de la main du scribe, c'est
            // une note rapportée. Il prend la police des dialogues (cf. .vn-line).
            if (entry.body) {
                h += '<div class="jsb-body' + (entry.bodyVoice === 'org' ? ' jsb-body--org' : '') + '">'
                   + _jsbPara(entry.body) + '</div>';
            }
            h += '<div class="jsb-links">';
            (entry.links || []).forEach(function (l) {
                const live = !!l.href;
                h += live
                    ? '<a class="jsb-link" href="' + _jsbEsc(l.href) + '"'
                      + ' target="_blank" rel="noopener noreferrer">'
                    : '<span class="jsb-link pending">';
                // Pastille dessinée si l'entrée en fournit une. L'emoji reste écrit
                // dessous, masqué par la classe `img` ; si le tirage ne charge pas,
                // son `onerror` retire la classe et l'emoji réapparaît dans son rond.
                // Aucun texte injecté dans onerror.
                h +=   '<span class="jsb-link-mark' + (l.iconImage ? ' img' : '') + '">'
                     +   _jsbEsc(l.icon || '◈')
                     +   (l.iconImage
                            ? '<img src="' + _jsbEsc(l.iconImage) + '" alt="" '
                              + 'onerror="this.parentNode.classList.remove(&#39;img&#39;);this.remove();">'
                            : '')
                     + '</span>';
                // Le chevron reste DANS le cadre : hors de lui il flotterait sur
                // le papier, à côté du dessin, sans plus rien désigner.
                h +=   '<span class="jsb-link-txt">';
                if (l.label) {
                    h += '<span class="jsb-link-label">' + _jsbEsc(l.label)
                       + (live ? '<span class="jsb-link-ext" aria-hidden="true">↗</span>' : '')
                       + '</span>';
                }
                if (l.caption) h += '<span class="jsb-link-caption">' + _jsbEsc(l.caption) + '</span>';
                if (!live)     h += '<span class="jsb-link-todo">lien à venir</span>';
                h +=   '</span>';
                h += live ? '</a>' : '</span>';
            });
            h += '</div>';
            if (entry.linksNote) {
                h += '<div class="jsb-audio-note">' + _jsbEsc(entry.linksNote) + '</div>';
            }
            return h + '</div>';
        }

        // ── Gabarit 7 : frise chronologique statique, deux colonnes ──
        // Un repère peut n'avoir d'événement que d'un côté : la case d'en face
        // garde sa place dans la grille mais ne dessine aucun cadre.
        function _jsbTimeline(entry, ctx) {
            const uid  = ++_jsbUid;
            // Deux colonnes, sans nom imposé : « Contre lui / Pour lui » vaut
            // « Pavillon Est / Pavillon Ouest ». Chaque carte dit les siennes.
            const cols = entry.columns || ['Colonne 1', 'Colonne 2'];
            let h = _jsbOpen(entry, uid) + _jsbHead(entry, ctx);
            if (entry.body) h += '<div class="jsb-body">' + _jsbPara(entry.body) + '</div>';
            // Une main courante peut coiffer la frise : c'est elle qui dit le lien
            // entre les deux colonnes, la frise dit seulement les dates.
            if (entry.quote) h += '<div class="jsb-quote">« ' + _jsbEsc(T(entry.quote)) + ' »</div>';
            h += '<div class="jsb-tl">';
            h +=   '<div class="jsb-tl-head">'
                 +   '<span>' + _jsbEsc(cols[0]) + '</span>'
                 +   '<span>' + _jsbEsc(cols[1]) + '</span>'
                 + '</div>';
            (entry.timeline || []).forEach(function (row) {
                h += '<div class="jsb-tl-row">';
                h +=   '<span class="jsb-tl-when">' + _jsbEsc(row.when || '') + '</span>';
                // `both` : le même événement des deux côtés. Une case unique qui
                // traverse les deux colonnes — le nœud qui lie les deux pavillons,
                // là où le reste de la frise les tient séparés.
                if (row.both) {
                    h += '<span class="jsb-tl-cell both">'
                       +   '<span class="jsb-tl-ico" aria-hidden="true">' + _jsbEsc(row.both.icon || '·') + '</span>'
                       +   '<span>' + _jsbEsc(row.both.text || '') + '</span>'
                       + '</span>';
                    h += '</div>';
                    return;
                }
                // `left`/`right` : les deux colonnes de la frise. `est`/`ouest`
                // restent lus pour les données qui les emploient encore.
                [row.left || row.est, row.right || row.ouest].forEach(function (cell) {
                    if (!cell) { h += '<span class="jsb-tl-cell empty"></span>'; return; }
                    h += '<span class="jsb-tl-cell">'
                       +   '<span class="jsb-tl-ico" aria-hidden="true">' + _jsbEsc(cell.icon || '·') + '</span>'
                       +   '<span>' + _jsbEsc(cell.text || '') + '</span>'
                       + '</span>';
                });
                h += '</div>';
            });
            h += '</div>';
            if (entry.timelineNote) {
                h += '<div class="jsb-audio-note">' + _jsbEsc(entry.timelineNote) + '</div>';
            }
            return h + '</div>';
        }

        const JSB_TEMPLATES = {
            image_citation:        _jsbImageCitation,
            image_anecdote_postit: _jsbImagePostit,
            illustration_list:     _jsbIllustrationList,
            two_images_compare:    _jsbTwoImages,
            audio_entry:           _jsbAudioEntry,
            links_screen:          _jsbLinksScreen,
            timeline_page:         _jsbTimeline,
            id_card:               _jsbIdCard,
            presse_bulles:         _jsbPresseBulles,
            portrait_detoure:      _jsbPortraitDetoure,
            bd_cases:              _jsbBdCases,
        };

