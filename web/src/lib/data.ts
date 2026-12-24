import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import type { Result } from "./standings";

export type Kind = "player" | "team";

export type Competitor = {
  id: string;
  kind: Kind;
  name: string;
  color: string;
  isActive: boolean;
  /** Player names for a team; empty for a player. */
  roster: string[];
};

export type LeagueSummary = {
  id: string;
  name: string;
  game: string;
  isActive: boolean;
  memberCount: number;
  playedCount: number;
};

export type League = {
  id: string;
  name: string;
  game: string;
  teamSize: number;
  isActive: boolean;
  shareToken: string;
  members: Competitor[];
  results: Result[];
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isId = (value: string) => UUID.test(value);

// Colors a new competitor starts with, handed out in turn.
const COLORS = [
  "#d40000", "#1f6feb", "#2e8b57", "#e08a00", "#7b3fb5", "#0b8a8f",
  "#c2387e", "#6b7a1e", "#8a5a34", "#3d4f9f", "#d9541e", "#54616b",
];

const newShareToken = () => randomBytes(16).toString("base64url");

const competitorColumns = () => db()`
  c.id, c.kind, c.name, c.color, c.is_active as "isActive",
  array(
    select p.name from team_members tm join competitors p on p.id = tm.player_id
    where tm.team_id = c.id order by lower(p.name)
  ) as roster`;

export async function listCompetitors(kind?: Kind): Promise<Competitor[]> {
  const sql = db();
  return sql<Competitor[]>`
    select ${competitorColumns()} from competitors c
    ${kind ? sql`where c.kind = ${kind}` : sql``}
    order by lower(c.name)`;
}

export async function getCompetitor(id: string, kind: Kind) {
  if (!isId(id)) return null;
  const [found] = await db()<Competitor[]>`
    select ${competitorColumns()} from competitors c where c.id = ${id} and c.kind = ${kind}`;
  return found ?? null;
}

export async function competitorRecord(id: string) {
  return db()<{ leagueId: string; name: string; wins: number; losses: number }[]>`
    select l.id as "leagueId", l.name,
      count(m.id) filter (where m.winner_id = ${id})::int as wins,
      count(m.id) filter (where m.winner_id <> ${id})::int as losses
    from league_members lm
    join leagues l on l.id = lm.league_id
    left join matches m on m.league_id = l.id and ${id}::uuid in (m.a_id, m.b_id)
    where lm.competitor_id = ${id}
    group by l.id order by l.created_at desc`;
}

export async function createCompetitor(kind: Kind, name: string, playerIds: string[] = []) {
  await db().begin(async (tx) => {
    const [{ count }] = await tx`select count(*)::int as count from competitors`;
    const [{ id }] = await tx`
      insert into competitors (kind, name, color)
      values (${kind}, ${name}, ${COLORS[count % COLORS.length]}) returning id`;
    if (kind === "team") {
      const added = await tx`
        insert into team_members (team_id, player_id)
        select ${id}, id from competitors where kind = 'player' and id = any(${playerIds}::uuid[])`;
      if (added.count !== playerIds.length) throw new Error("Unknown player in team.");
    }
  });
}

export async function updateCompetitor(id: string, name: string, color: string, isActive: boolean) {
  await db()`
    update competitors set name = ${name}, color = ${color}, is_active = ${isActive} where id = ${id}`;
}

export async function listLeagues(): Promise<LeagueSummary[]> {
  return db()<LeagueSummary[]>`
    select l.id, l.name, l.game, l.is_active as "isActive",
      (select count(*)::int from league_members where league_id = l.id) as "memberCount",
      (select count(*)::int from matches where league_id = l.id) as "playedCount"
    from leagues l order by l.created_at desc`;
}

export async function getLeague(by: { id: string } | { shareToken: string }): Promise<League | null> {
  if ("id" in by && !isId(by.id)) return null;
  const sql = db();
  const [league] = await sql<Omit<League, "members" | "results">[]>`
    select id, name, game, team_size as "teamSize", is_active as "isActive", share_token as "shareToken"
    from leagues where ${"id" in by ? sql`id = ${by.id}` : sql`share_token = ${by.shareToken}`}`;
  if (!league) return null;

  const [members, results] = await Promise.all([
    sql<Competitor[]>`
      select ${competitorColumns()} from league_members lm join competitors c on c.id = lm.competitor_id
      where lm.league_id = ${league.id} order by lm.seed`,
    sql<Result[]>`
      select a_id as "aId", b_id as "bId", winner_id as "winnerId"
      from matches where league_id = ${league.id} order by recorded_at`,
  ]);
  return { ...league, members: [...members], results: [...results] };
}

/** Changes whenever anything shown for the league changes. */
export const leagueStamp = (league: League) =>
  createHash("sha256").update(JSON.stringify(league)).digest("base64url").slice(0, 16);

/** How many players each entrant puts on a side. */
export const sideSize = (competitor: Pick<Competitor, "kind" | "roster">) =>
  competitor.kind === "player" ? 1 : competitor.roster.length;

export async function createLeague(name: string, game: string, teamSize: number, memberIds: string[]) {
  return db().begin(async (tx) => {
    const [{ id }] = await tx<{ id: string }[]>`
      insert into leagues (name, game, team_size, share_token)
      values (${name}, ${game}, ${teamSize}, ${newShareToken()}) returning id`;
    await tx`
      insert into league_members (league_id, competitor_id, seed)
      select ${id}, member, seed from unnest(${memberIds}::uuid[]) with ordinality as t (member, seed)`;
    return id;
  });
}

export async function updateLeague(id: string, name: string, isActive: boolean) {
  await db()`update leagues set name = ${name}, is_active = ${isActive} where id = ${id}`;
}

export async function addLeagueMember(leagueId: string, competitorId: string) {
  await db()`
    insert into league_members (league_id, competitor_id, seed)
    select ${leagueId}, ${competitorId}, coalesce(max(seed), 0) + 1
    from league_members where league_id = ${leagueId}
    on conflict (league_id, competitor_id) do nothing`;
}

/** Fails on the matches foreign key if they have already played. */
export async function removeLeagueMember(leagueId: string, competitorId: string) {
  await db()`
    delete from league_members where league_id = ${leagueId} and competitor_id = ${competitorId}`;
}

export async function resetShareLink(leagueId: string) {
  await db()`update leagues set share_token = ${newShareToken()} where id = ${leagueId}`;
}

/** Records or corrects a result. Returns false if the league is finished or gone. */
export async function saveResult(leagueId: string, winnerId: string, loserId: string) {
  const [aId, bId] = [winnerId, loserId].sort();
  const saved = await db()`
    insert into matches (league_id, a_id, b_id, winner_id)
    select id, ${aId}, ${bId}, ${winnerId} from leagues where id = ${leagueId} and is_active
    on conflict (league_id, a_id, b_id) do update set winner_id = excluded.winner_id`;
  return saved.count === 1;
}

export async function clearResult(leagueId: string, one: string, two: string) {
  const [aId, bId] = [one, two].sort();
  await db()`
    delete from matches where league_id = ${leagueId} and a_id = ${aId} and b_id = ${bId}
      and exists (select 1 from leagues where id = ${leagueId} and is_active)`;
}

const MAX_FAILURES = 10;

export async function isLockedOut(ip: string) {
  const [{ failures }] = await db()`
    select count(*)::int as failures from login_failures
    where ip = ${ip} and failed_at > now() - interval '15 minutes'`;
  return failures >= MAX_FAILURES;
}

export async function recordLoginFailure(ip: string) {
  await db()`delete from login_failures where failed_at < now() - interval '1 day'`;
  await db()`insert into login_failures (ip) values (${ip})`;
}
