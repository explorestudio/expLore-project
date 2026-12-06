
        // ══════════════════════════════════════════════════════════════
        // CLAVIER DE L'APPLI (06/12/2026)
        // ══════════════════════════════════════════════════════════════
        // Dans l'appli Android, le clavier se pose PAR-DESSUS le jeu
        // (windowSoftInputMode="adjustNothing") : la page n'est plus
        // rétrécie à l'ouverture ni agrandie à la fermeture, donc plus de
        // zone vide à redessiner quand il disparaît (signalé par David).
        // En échange, c'est la page qui se pousse au-dessus du clavier :
        // le module Keyboard de Capacitor donne sa hauteur, posée dans la
        // variable CSS --clavier avec la classe body.clavier-ouvert (cf.
        // style.css), puis le champ actif est ramené en vue s'il le faut.
        // Dans un navigateur, rien de tout cela : le navigateur gère.
        (function () {
            const C = window.Capacitor;
            const K = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Keyboard;
            if (!K) return;
            const racine = document.documentElement;
            let hauteur = 0;

            function rendreVisible() {
                const el = document.activeElement;
                if (!el || !/^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
                const b = el.getBoundingClientRect();
                if (b.bottom > window.innerHeight - hauteur - 16) {
                    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
                }
            }

            K.addListener('keyboardWillShow', (info) => {
                hauteur = (info && info.keyboardHeight) || 0;
                racine.style.setProperty('--clavier', hauteur + 'px');
                document.body.classList.add('clavier-ouvert');
                setTimeout(rendreVisible, 120);   // après la mise en page
            });
            // scrollIntoView fait aussi défiler la page entière (html/body) :
            // à la fermeture, rien ne la redescendait et le jeu restait décalé
            // vers le haut, une bande vide en bas (signalé par David, 06/12).
            function remettreEnPlace() {
                window.scrollTo(0, 0);
                racine.scrollTop = 0;
                document.body.scrollTop = 0;
            }

            K.addListener('keyboardWillHide', () => {
                hauteur = 0;
                racine.style.setProperty('--clavier', '0px');
                document.body.classList.remove('clavier-ouvert');
                remettreEnPlace();
            });
            K.addListener('keyboardDidHide', remettreEnPlace);
        })();
