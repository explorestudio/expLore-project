-- ══════════════════════════════════════════════════════════════════════
-- ExpLore — base Supabase, étape 1 : les parties des joueurs.
--
-- À exécuter une fois dans le tableau de bord Supabase : SQL Editor →
-- coller tout le fichier → Run. Sans effet si on le relance (if not exists).
--
-- Une ligne par compte (anonyme ou lié à un e-mail) : la sauvegarde
-- complète du jeu (lyon_cards_progress) dans `donnees`. Le téléphone reste
-- la référence ; cette copie sert à retrouver sa partie et à mesurer.
-- Sécurité : chaque joueur ne lit et n'écrit QUE sa propre ligne (RLS).
-- La clé publique de l'appli ne donne accès à rien d'autre.
-- ══════════════════════════════════════════════════════════════════════

create table if not exists public.parties (
    user_id      uuid primary key references auth.users (id) on delete cascade,
    donnees      jsonb       not null,
    version_jeu  text,                                  -- ex. "test-3" : version de l'appli qui a écrit
    -- Garde-fou : une sauvegarde normale pèse quelques dizaines de Ko.
    constraint donnees_taille check (octet_length(donnees::text) < 2000000),
    cree_le      timestamptz not null default now(),
    maj_le       timestamptz not null default now()     -- heure du serveur, jamais celle du téléphone
);

comment on table public.parties is 'ExpLore : une sauvegarde de partie par compte joueur.';

-- maj_le : posée par le serveur à chaque écriture.
create or replace function public.parties_maj_le() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.maj_le := now();
    return new;
end;
$$;

drop trigger if exists parties_maj_le on public.parties;
create trigger parties_maj_le before insert or update on public.parties
    for each row execute function public.parties_maj_le();

-- ── Règles d'accès (RLS) ──
-- Les comptes anonymes ont aussi le rôle « authenticated ».
alter table public.parties enable row level security;

drop policy if exists "lire sa partie" on public.parties;
create policy "lire sa partie" on public.parties
    for select to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "créer sa partie" on public.parties;
create policy "créer sa partie" on public.parties
    for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "modifier sa partie" on public.parties;
create policy "modifier sa partie" on public.parties
    for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

-- Les droits d'accès à la table elle-même sont dans 02-acces-parties.sql.

-- Pas de règle « delete » : un joueur ne peut pas effacer sa ligne depuis
-- l'appli. (Supprimer le compte efface la partie : on delete cascade.)
