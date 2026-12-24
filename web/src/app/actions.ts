"use server";

import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, configuredPasscode, requireKeeper } from "@/lib/auth";
import * as data from "@/lib/data";
import { allowsTeamSize, getGame } from "@/lib/games";
import { MIN_PASSCODE, SESSION_SECONDS, createSession, isPasscode } from "@/lib/session";

export type FormState = { error?: string; saved?: boolean };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim().replace(/\s+/g, " ");
const ids = (form: FormData, key: string) => [...new Set(form.getAll(key).map(String))];

const errorCode = (error: unknown) =>
  error && typeof error === "object" && "code" in error ? error.code : undefined;
const isDuplicate = (error: unknown) => errorCode(error) === "23505";
const isStillReferenced = (error: unknown) => errorCode(error) === "23503";

function nameProblem(name: string, limit: number) {
  if (!name) return "Enter a name.";
  if ([...name].length > limit) return `Keep the name to ${limit} characters or fewer.`;
  return null;
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const passcode = configuredPasscode();
  if (!passcode) {
    return { error: `Set SCOREKEEPER_PASSCODE to at least ${MIN_PASSCODE} characters on the server first.` };
  }
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (await data.isLockedOut(ip)) return { error: "Too many wrong tries. Wait 15 minutes, then try again." };
  if (!isPasscode(String(form.get("passcode") ?? ""), passcode)) {
    await data.recordLoginFailure(ip);
    return { error: "That passcode isn't right." };
  }
  (await cookies()).set(SESSION_COOKIE, createSession(passcode), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_SECONDS,
    path: "/",
  });
  redirect("/");
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

export async function addPlayer(_: FormState, form: FormData): Promise<FormState> {
  await requireKeeper();
  const name = text(form, "name");
  const problem = nameProblem(name, 40);
  if (problem) return { error: problem };
  try {
    await data.createCompetitor("player", name);
  } catch (error) {
    if (isDuplicate(error)) return { error: `There's already a player called ${name}.` };
    throw error;
  }
  refresh();
  return { saved: true };
}

export async function addTeam(_: FormState, form: FormData): Promise<FormState> {
  await requireKeeper();
  const name = text(form, "name");
  const problem = nameProblem(name, 40);
  if (problem) return { error: problem };
  const playerIds = ids(form, "player");
  if (playerIds.length < 2) return { error: "Pick at least two players." };
  if (!playerIds.every(data.isId)) return { error: "Pick players from the list." };
  try {
    await data.createCompetitor("team", name, playerIds);
  } catch (error) {
    if (isDuplicate(error)) return { error: `There's already a team called ${name}.` };
    throw error;
  }
  refresh();
  return { saved: true };
}

export async function editCompetitor(id: string, _: FormState, form: FormData): Promise<FormState> {
  await requireKeeper();
  const name = text(form, "name");
  const problem = nameProblem(name, 40);
  if (problem) return { error: problem };
  const color = text(form, "color").toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(color)) return { error: "Pick a color." };
  try {
    await data.updateCompetitor(id, name, color, form.get("active") === "on");
  } catch (error) {
    if (isDuplicate(error)) return { error: `The name ${name} is already taken.` };
    throw error;
  }
  refresh();
  return { saved: true };
}

export async function addLeague(_: FormState, form: FormData): Promise<FormState> {
  await requireKeeper();
  const name = text(form, "name");
  const problem = nameProblem(name, 60);
  if (problem) return { error: problem };
  const game = getGame(text(form, "game"));
  if (!game) return { error: "Pick a game." };
  const teamSize = Number(form.get("teamSize"));
  if (!Number.isInteger(teamSize) || !allowsTeamSize(game, teamSize)) {
    return { error: `${game.name} can't be played with that many players on a side.` };
  }
  const chosen = new Set(ids(form, "member"));
  const members = (await data.listCompetitors()).filter(
    (c) => chosen.has(c.id) && c.isActive && data.sideSize(c) === teamSize,
  );
  if (members.length < 2) return { error: "Pick at least two to play." };

  let id: string;
  try {
    id = await data.createLeague(name, game.id, teamSize, members.map((c) => c.id));
  } catch (error) {
    if (isDuplicate(error)) return { error: `There's already a league called ${name}.` };
    throw error;
  }
  redirect(`/leagues/${id}`);
}

export async function editLeague(id: string, _: FormState, form: FormData): Promise<FormState> {
  await requireKeeper();
  const name = text(form, "name");
  const problem = nameProblem(name, 60);
  if (problem) return { error: problem };
  try {
    await data.updateLeague(id, name, form.get("finished") !== "on");
  } catch (error) {
    if (isDuplicate(error)) return { error: `There's already a league called ${name}.` };
    throw error;
  }
  refresh();
  return { saved: true };
}

export async function addMember(leagueId: string, _: FormState, form: FormData): Promise<FormState> {
  await requireKeeper();
  const [league, competitors] = await Promise.all([data.getLeague({ id: leagueId }), data.listCompetitors()]);
  const competitor = competitors.find((c) => c.id === form.get("member"));
  if (!league || !competitor || data.sideSize(competitor) !== league.teamSize) {
    return { error: "Pick someone to add." };
  }
  await data.addLeagueMember(leagueId, competitor.id);
  refresh();
  return { saved: true };
}

export async function removeMember(leagueId: string, competitorId: string): Promise<FormState> {
  await requireKeeper();
  try {
    await data.removeLeagueMember(leagueId, competitorId);
  } catch (error) {
    if (isStillReferenced(error)) return { error: "They've already played, so they can't be removed." };
    throw error;
  }
  refresh();
  return { saved: true };
}

export async function replaceShareLink(leagueId: string): Promise<FormState> {
  await requireKeeper();
  await data.resetShareLink(leagueId);
  refresh();
  return { saved: true };
}

export async function recordWinner(leagueId: string, winnerId: string, loserId: string): Promise<FormState> {
  await requireKeeper();
  if (!(await data.saveResult(leagueId, winnerId, loserId))) {
    return { error: "This league is finished. Reopen it to change results." };
  }
  refresh();
  return { saved: true };
}

export async function clearWinner(leagueId: string, one: string, two: string): Promise<FormState> {
  await requireKeeper();
  await data.clearResult(leagueId, one, two);
  refresh();
  return { saved: true };
}
