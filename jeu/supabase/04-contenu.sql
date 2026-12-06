-- ══════════════════════════════════════════════════════════════════════
-- ExpLore — base Supabase, étape 3a : le contenu du jeu publié en ligne.
--
-- À exécuter une fois dans le tableau de bord Supabase : SQL Editor →
-- nouvelle requête → coller tout le fichier → Run. Sans effet si on le
-- relance. Suppose 03-evenements.sql déjà passé (table admins, est_admin).
--
-- Une ligne = une version publiée du contenu (cartes, lieux, quêtes,
-- récits, traductions), en entier. On n'efface ni ne modifie jamais une
-- version : revenir en arrière = republier une ancienne version, qui
-- devient la plus récente.
--
-- Le jeu télécharge la plus récente version de SON format (voir
-- jeu/contenu/format.jsonc) et l'applique au lancement suivant.
--
-- Sécurité :
--   - tout le monde peut LIRE (le même contenu est déjà dans l'appli) ;
--   - seuls les comptes de la table « admins » peuvent PUBLIER.
-- ══════════════════════════════════════════════════════════════════════

create table if not exists public.contenu (
    version     bigint generated always as identity primary key,
    format      int         not null,                    -- format du contenu attendu par le code du jeu
    publie_le   timestamptz not null default now(),
    publie_par  uuid        default auth.uid() references auth.users (id) on delete set null,
    note        text,                                    -- ce qui a changé, en une phrase
    donnees     json        not null,                    -- json, pas jsonb : jsonb réordonne les clés ; { "POIS": [...], "COLLECTIONS": {...}, ... }
    constraint contenu_note_courte check (note is null or char_length(note) <= 500),
    constraint contenu_taille check (octet_length(donnees::text) < 5000000)
);

comment on table public.contenu is 'ExpLore : versions publiées du contenu du jeu (la plus récente fait foi).';

create index if not exists contenu_format on public.contenu (format, version desc);

alter table public.contenu enable row level security;

drop policy if exists "tout le monde lit le contenu" on public.contenu;
create policy "tout le monde lit le contenu" on public.contenu
    for select to anon, authenticated
    using (true);

drop policy if exists "admin publie le contenu" on public.contenu;
create policy "admin publie le contenu" on public.contenu
    for insert to authenticated
    with check ((select public.est_admin()));

-- Aucune règle update / delete : une version publiée ne change plus.
grant select on table public.contenu to anon, authenticated;
grant insert on table public.contenu to authenticated;
