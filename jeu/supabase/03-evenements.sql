-- ══════════════════════════════════════════════════════════════════════
-- ExpLore — base Supabase, étape 3 : le journal des événements de jeu.
--
-- À exécuter une fois dans le tableau de bord Supabase : SQL Editor →
-- coller tout le fichier → Run. Sans effet si on le relance.
--
-- Une ligne par événement (ouverture de l'appli, carte collectée, étape du
-- tutoriel, quête…), pour TOUS les joueurs, rattachée à leur compte
-- (anonyme ou protégé). Jamais de position GPS (décision de David, 06/12).
--
-- Sécurité :
--   - un joueur peut seulement AJOUTER ses propres événements : il ne peut
--     ni les relire, ni les modifier, ni les effacer ;
--   - seuls les comptes de la table « admins » (David) lisent tout : les
--     événements et les parties, pour le tableau de bord.
-- ══════════════════════════════════════════════════════════════════════

create table if not exists public.evenements (
    id           bigint generated always as identity primary key,
    user_id      uuid        not null default auth.uid() references auth.users (id) on delete cascade,
    t            timestamptz not null,                  -- heure du téléphone (l'événement a pu attendre le réseau)
    recu_le      timestamptz not null default now(),    -- heure du serveur
    type         text        not null,                  -- ex. nebula_crystallized, tuto_step
    donnees      jsonb       not null default '{}',     -- ex. {"card": "lc_presse"}
    session      text,                                  -- un identifiant par lancement de l'appli
    version_jeu  text,                                  -- ex. "appli v1.9.106"
    plateforme   text,                                  -- Android, iPhone, Ordinateur
    code         text,                                  -- code de session de test saisi, s'il y en a un
    -- Garde-fous : un événement normal pèse quelques centaines d'octets.
    constraint evenements_type_court check (char_length(type) <= 64),
    constraint evenements_taille check (octet_length(donnees::text) < 8000)
);

comment on table public.evenements is 'ExpLore : journal des événements de jeu, un par ligne.';

create index if not exists evenements_t on public.evenements (t);
create index if not exists evenements_user on public.evenements (user_id, t);
create index if not exists evenements_type on public.evenements (type, t);

-- ── Administrateurs (lecture de tout, pour le tableau de bord) ──
create table if not exists public.admins (
    user_id uuid primary key references auth.users (id) on delete cascade
);
comment on table public.admins is 'ExpLore : comptes autorisés à lire le tableau de bord.';
alter table public.admins enable row level security;   -- aucune règle : invisible depuis l'appli

-- Vrai si le compte connecté est administrateur. « security definer » :
-- la fonction lit admins avec ses propres droits, l'appli n'y a pas accès.
create or replace function public.est_admin() returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.est_admin() from public;
grant execute on function public.est_admin() to authenticated;

-- ── Règles d'accès (RLS) ──
alter table public.evenements enable row level security;

drop policy if exists "ajouter ses événements" on public.evenements;
create policy "ajouter ses événements" on public.evenements
    for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "admin lit les événements" on public.evenements;
create policy "admin lit les événements" on public.evenements
    for select to authenticated
    using ((select public.est_admin()));

-- Le tableau de bord lit aussi les parties de tous les joueurs (progression).
drop policy if exists "admin lit les parties" on public.parties;
create policy "admin lit les parties" on public.parties
    for select to authenticated
    using ((select public.est_admin()));

-- ── Droits sur les tables (obligatoires sur les projets récents) ──
-- select est accordé, mais la règle ci-dessus ne laisse lire que l'admin.
grant select, insert on table public.evenements to authenticated;

-- ── David administrateur ──
-- Remplacer l'adresse ci-dessous par celle qui protège ta partie dans
-- l'appli (Paramètres › Ma partie), puis exécuter. Sans effet si l'adresse
-- n'existe pas encore : il suffira de relancer après avoir protégé la partie.
insert into public.admins (user_id)
    select id from auth.users where email = 'TON-ADRESSE@exemple.fr'
    on conflict do nothing;
