// ExpLore — outils communs aux pages d'administration du contenu
// (contenu.html, editeur.html). Étape 3b, 07/12/2026.
'use strict';
window.Admin = (function () {
    const $ = (id) => document.getElementById(id);
    const echapper = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const dateLisible = (iso) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const copie = (x) => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
    const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

    // Fichiers du contenu (jeu/contenu/), tous publiés ; jamais config/ ni format.jsonc.
    const FICHIERS = ['carte', 'cartes', 'recits', 'quetes', 'en'];

    // JSONC → objet (même lecture que le jeu : commentaires retirés hors des chaînes).
    function lireJsonc(t) {
        let s = '', dansChaine = false;
        for (let i = 0; i < t.length; i++) {
            const c = t[i];
            if (dansChaine) { s += c; if (c === '\\') { s += t[++i]; } else if (c === '"') dansChaine = false; continue; }
            if (c === '"') { dansChaine = true; s += c; continue; }
            if (c === '/' && t[i + 1] === '/') { while (i < t.length && t[i] !== '\n') i++; s += '\n'; continue; }
            if (c === '/' && t[i + 1] === '*') { i += 2; while (i < t.length && !(t[i] === '*' && t[i + 1] === '/')) i++; i++; continue; }
            s += c;
        }
        return JSON.parse(s);
    }
    async function chargerJsonc(url) {
        const r = await fetch(url, { cache: 'no-cache' });
        if (!r.ok) throw new Error(url + ' : HTTP ' + r.status);
        return lireJsonc(await r.text());
    }

    // Contenu du dépôt : les 5 fichiers réunis, vérifiés.
    async function chargerDepot() {
        const erreurs = [], donnees = {}, origine = {};
        let date = null;
        for (const f of FICHIERS) {
            const url = '../contenu/' + f + '.jsonc';
            try {
                const r = await fetch(url, { cache: 'no-cache' });
                if (!r.ok) throw new Error('HTTP ' + r.status);
                const lm = r.headers.get('last-modified');
                if (lm && (!date || new Date(lm) > date)) date = new Date(lm);
                const o = lireJsonc(await r.text());
                if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('n\'est pas un objet');
                for (const [cle, val] of Object.entries(o)) {
                    if (cle === 'CONFIG') { erreurs.push(f + '.jsonc : CONFIG n\'a rien à faire dans le contenu'); continue; }
                    if (cle in donnees) erreurs.push('« ' + cle + ' » figure dans ' + origine[cle] + '.jsonc et ' + f + '.jsonc');
                    donnees[cle] = val; origine[cle] = f;
                }
            } catch (e) { erreurs.push(f + '.jsonc illisible : ' + (e.message || e)); }
        }
        return { donnees, origine, erreurs, date };
    }

    // Vérifications communes avant publication (bloc vide, etc.).
    function erreursContenu(d) {
        const err = [];
        for (const [cle, val] of Object.entries(d || {})) {
            if (val == null || (typeof val === 'object' && !Object.keys(val).length)) err.push('« ' + cle + ' » est vide');
        }
        if (d && d.CONFIG) err.push('CONFIG n\'a rien à faire dans le contenu');
        return err;
    }

    // ── Fusion à trois (import du dépôt dans le brouillon) ──
    // base = le dépôt au dernier import ; depot = le dépôt maintenant ;
    // brouillon = ce que l'éditeur a fait depuis. Ce qui n'a changé que d'un
    // côté est pris de ce côté ; ce qui a changé des deux côtés, différemment,
    // est un conflit : on garde le brouillon, sauf choix contraire
    // (choix[chemin] === 'depot'). Les listes d'objets à « id » se fusionnent
    // élément par élément ; les autres listes, en bloc.
    const estObjet = (x) => x && typeof x === 'object' && !Array.isArray(x);
    const listeAId = (x) => Array.isArray(x) && x.length > 0 && x.every(e => estObjet(e) && typeof e.id === 'string');
    function fusionner(base, depot, brouillon, choix, conflits, chemin) {
        chemin = chemin || '';
        if (egal(depot, base)) return brouillon;
        if (egal(brouillon, base) || egal(depot, brouillon)) return depot;
        if (estObjet(depot) && estObjet(brouillon)) {
            const b = estObjet(base) ? base : {};
            const sortie = {};
            const cles = [...Object.keys(brouillon), ...Object.keys(depot).filter(k => !(k in brouillon))];
            for (const k of cles) {
                const v = fusionner(b[k], depot[k], brouillon[k], choix, conflits, chemin + '/' + k);
                if (v !== undefined) sortie[k] = v;
            }
            return sortie;
        }
        if ((listeAId(depot) || depot === undefined) && (listeAId(brouillon) || brouillon === undefined) && depot && brouillon) {
            const parId = (l) => new Map((Array.isArray(l) ? l : []).filter(estObjet).map(e => [e.id, e]));
            const mb = parId(base), md = parId(depot), mr = parId(brouillon);
            const ids = [...mr.keys(), ...[...md.keys()].filter(k => !mr.has(k))];
            const sortie = [];
            for (const id of ids) {
                const v = fusionner(mb.get(id), md.get(id), mr.get(id), choix, conflits, chemin + '/' + id);
                if (v !== undefined) sortie.push(v);
            }
            return sortie;
        }
        conflits.push({ chemin, depot, brouillon });
        return (choix && choix[chemin] === 'depot') ? depot : brouillon;
    }

    // ── Connexion : la session du tableau de bord (index.html) ──
    // Renvoie { client, user } si un admin est connecté ; sinon affiche le
    // bloc #nonConnecte (avec #msgAcces) et renvoie null.
    async function connecter(retour) {
        const refuser = (msg) => {
            if (msg && $('msgAcces')) $('msgAcces').textContent = msg;
            const a = $('lienConnexion'); if (a) a.href = './?retour=' + retour;
            if ($('nonConnecte')) $('nonConnecte').style.display = '';
            return null;
        };
        let cfg;
        try { cfg = (await chargerJsonc('../config/test.jsonc')).CONFIG.supabase; }
        catch (e) { return refuser('Réglages introuvables (config/test.jsonc).'); }
        const client = window.supabase.createClient(cfg.url, cfg.cle, { auth: { persistSession: true, storageKey: 'explore_tableau' } });
        const { data } = await client.auth.getSession();
        const user = data && data.session && data.session.user;
        if (!user || user.is_anonymous) return refuser();
        const a = await client.rpc('est_admin');
        if (a.error || !a.data) return refuser('Ce compte (' + (user.email || '?') + ') n\'a pas accès : il doit figurer dans la table « admins ».');
        if ($('compteEmail')) $('compteEmail').textContent = user.email || '';
        return { client, user, cfg };
    }

    return { $, echapper, dateLisible, copie, egal, FICHIERS, lireJsonc, chargerJsonc, chargerDepot, erreursContenu, fusionner, connecter };
})();
