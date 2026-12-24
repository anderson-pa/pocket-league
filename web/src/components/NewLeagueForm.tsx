"use client";

import { useState } from "react";
import { addLeague } from "@/app/actions";
import { GAMES, allowsTeamSize, getGame } from "@/lib/games";
import { ActionForm } from "./ActionForm";
import { Badge } from "./Badge";

export type Entrant = { id: string; name: string; color: string; roster: string[]; size: number };

const sideLabel = (size: number) => (size === 1 ? "One on one" : `Teams of ${size}`);

export function NewLeagueForm({ entrants }: { entrants: Entrant[] }) {
  const [gameId, setGameId] = useState(GAMES[0].id);
  const [wantedSize, setWantedSize] = useState(1);
  const game = getGame(gameId)!;
  const known = new Set([1, 2, ...entrants.map((e) => e.size)]);
  const sizes = [...known].sort((x, y) => x - y).filter((size) => allowsTeamSize(game, size));
  const size = sizes.includes(wantedSize) ? wantedSize : sizes[0];
  const choices = entrants.filter((e) => e.size === size);

  return (
    <ActionForm action={addLeague} submit="Start league">
      <label className="field">Name
        <input name="name" maxLength={60} required autoComplete="off" />
      </label>
      <label className="field">Game
        <select name="game" value={gameId} onChange={(event) => setGameId(event.target.value)}>
          {GAMES.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </label>
      <label className="field">Sides
        <select name="teamSize" value={size} onChange={(event) => setWantedSize(Number(event.target.value))}>
          {sizes.map((s) => <option key={s} value={s}>{sideLabel(s)}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Who&apos;s in?</legend>
        {choices.length < 2 && (
          <p className="hint">
            {size === 1 ? "Add at least two players first." : `Add at least two teams of ${size} first.`}
          </p>
        )}
        {choices.map((e) => (
          <label key={e.id} className="check">
            <input type="checkbox" name="member" value={e.id} />
            <Badge color={e.color} />
            <span>{e.name}{e.roster.length > 0 && <small>{e.roster.join(", ")}</small>}</span>
          </label>
        ))}
      </fieldset>
    </ActionForm>
  );
}
