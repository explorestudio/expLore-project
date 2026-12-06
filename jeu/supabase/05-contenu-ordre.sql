-- ══════════════════════════════════════════════════════════════════════
-- ExpLore — correctif de l'étape 3a (07/12/2026) : garder l'ordre du contenu.
--
-- À exécuter une fois, après 04-contenu.sql : SQL Editor → nouvelle
-- requête → coller tout le fichier → Run.
--
-- Le type « jsonb » réordonne les clés des objets : les collections, les
-- quêtes… ne sortaient plus dans l'ordre du dépôt, et le jeu affiche
-- certaines listes dans cet ordre. Le type « json » garde le texte tel
-- qu'envoyé. La version 1, publiée avec l'ordre perdu, est retirée (c'était
-- un essai) : la prochaine publication prendra le numéro 2.
-- ══════════════════════════════════════════════════════════════════════

delete from public.contenu;
alter table public.contenu alter column donnees type json using donnees::json;
