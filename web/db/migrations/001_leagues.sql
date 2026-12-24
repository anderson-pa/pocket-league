-- A competitor is anything that can enter a league: a single player or a team.
create table competitors (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('player', 'team')),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 40),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index competitors_name_key on competitors (kind, lower(name));

create table team_members (
  team_id uuid not null references competitors (id) on delete cascade,
  player_id uuid not null references competitors (id),
  primary key (team_id, player_id),
  check (team_id <> player_id)
);
create index team_members_player_idx on team_members (player_id);

create table leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 60),
  game text not null,
  team_size integer not null check (team_size >= 1),
  is_active boolean not null default true,
  share_token text not null unique,
  created_at timestamptz not null default now()
);
create unique index leagues_name_key on leagues (lower(name));

create table league_members (
  league_id uuid not null references leagues (id) on delete cascade,
  competitor_id uuid not null references competitors (id),
  seed integer not null,
  primary key (league_id, competitor_id),
  unique (league_id, seed)
);
create index league_members_competitor_idx on league_members (competitor_id);

-- One row per played match. Each pair meets once, stored with a_id < b_id so
-- the same pair can't be recorded twice in opposite orders.
create table matches (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null,
  a_id uuid not null,
  b_id uuid not null,
  winner_id uuid not null,
  recorded_at timestamptz not null default now(),
  foreign key (league_id, a_id) references league_members (league_id, competitor_id),
  foreign key (league_id, b_id) references league_members (league_id, competitor_id),
  unique (league_id, a_id, b_id),
  check (a_id < b_id),
  check (winner_id in (a_id, b_id))
);

create table login_failures (
  ip text not null,
  failed_at timestamptz not null default now()
);
create index login_failures_ip_idx on login_failures (ip, failed_at);

-- Supabase serves the public schema over its own web API. Row level security
-- with no policies closes that door; the app connects as the table owner,
-- which isn't affected.
alter table competitors enable row level security;
alter table team_members enable row level security;
alter table leagues enable row level security;
alter table league_members enable row level security;
alter table matches enable row level security;
alter table login_failures enable row level security;
