"use client";

import { useRef, useState, useTransition } from "react";
import { clearWinner, recordWinner } from "@/app/actions";
import { type Result, findResult, fixtures, standings } from "@/lib/standings";
import { Badge } from "./Badge";

export type BoardMember = { id: string; name: string; color: string; roster: string[] };

type Props = {
  leagueId: string;
  members: BoardMember[];
  results: Result[];
  /** Whether tapping a match lets you pick its winner. */
  canRecord: boolean;
};

export function LeagueBoard({ leagueId, members, results, canRecord }: Props) {
  const [match, setMatch] = useState<[string, string] | null>(null);
  const byId = new Map(members.map((m) => [m.id, m]));
  const ids = members.map((m) => m.id);
  const table = standings(ids, results);
  const toPlay = fixtures(ids).filter(([one, two]) => !findResult(results, one, two));

  return (
    <>
      <section>
        <h2>Standings</h2>
        <table className="standings">
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Rank</span></th>
              <th scope="col" className="name">Name</th>
              <th scope="col">Won</th>
              <th scope="col">Lost</th>
              <th scope="col">Left</th>
            </tr>
          </thead>
          <tbody>
            {table.map((row) => {
              const member = byId.get(row.id)!;
              return (
                <tr key={row.id}>
                  <td className="rank">{row.rank}</td>
                  <th scope="row" className="name">
                    <span className="with-badge"><Badge color={member.color} /><span>{member.name}</span></span>
                    {member.roster.length > 0 && <small>{member.roster.join(", ")}</small>}
                  </th>
                  <td>{row.wins}</td>
                  <td>{row.losses}</td>
                  <td>{row.left}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Results</h2>
        <p className="hint">
          Read across: W means that row won.{canRecord && " Tap a square to set or change the winner."}
        </p>
        <div className="grid-scroll" tabIndex={0} role="region" aria-label="Results grid">
          <table className="grid">
            <thead>
              <tr>
                <td />
                {members.map((m) => <th key={m.id} scope="col"><span>{m.name}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {members.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.name}</th>
                  {members.map((column) => {
                    if (row.id === column.id) return <td key={column.id} className="self" />;
                    const result = findResult(results, row.id, column.id);
                    const mark = result ? (result.winnerId === row.id ? "W" : "L") : "";
                    const outcome = { W: "won", L: "lost", "": "not played" }[mark];
                    return (
                      <td key={column.id} className={mark ? `cell ${mark}` : "cell"}>
                        {canRecord ? (
                          <button
                            type="button"
                            aria-label={`${row.name} against ${column.name}: ${outcome}`}
                            onClick={() => setMatch([row.id, column.id])}
                          >{mark}</button>
                        ) : (
                          <span>{mark || <span className="sr-only">not played</span>}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Still to play ({toPlay.length})</h2>
        {toPlay.length === 0 ? (
          <p className="hint">Every match has been played.</p>
        ) : (
          <ul className="rows">
            {toPlay.map(([one, two]) => {
              const names = (
                <span className="versus">
                  <span>{byId.get(one)!.name}</span><i>v</i><span>{byId.get(two)!.name}</span>
                </span>
              );
              return (
                <li key={one + two}>
                  {canRecord
                    ? <button type="button" className="row" onClick={() => setMatch([one, two])}>{names}</button>
                    : <div className="row">{names}</div>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {match && byId.has(match[0]) && byId.has(match[1]) && (
        <WinnerDialog
          leagueId={leagueId}
          one={byId.get(match[0])!}
          two={byId.get(match[1])!}
          winnerId={findResult(results, ...match)?.winnerId}
          onClose={() => setMatch(null)}
        />
      )}
    </>
  );
}

type DialogProps = {
  leagueId: string;
  one: BoardMember;
  two: BoardMember;
  winnerId?: string;
  onClose: () => void;
};

function WinnerDialog({ leagueId, one, two, winnerId, onClose }: DialogProps) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement | null>(null);

  function run(action: () => ReturnType<typeof recordWinner>) {
    setError(undefined);
    startTransition(async () => {
      try {
        const next = await action();
        if (next?.error) setError(next.error);
        else dialog.current?.close();
      } catch {
        setError("That didn't save. Check your connection, then try again.");
      }
    });
  }

  return (
    <dialog
      ref={(element) => {
        dialog.current = element;
        if (element && !element.open) element.showModal();
      }}
      aria-labelledby="who-won"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <div className="dialog-body">
        <h2 id="who-won">Who won?</h2>
        {[[one, two], [two, one]].map(([winner, loser]) => (
          <button
            key={winner.id}
            type="button"
            className="pick"
            aria-pressed={winnerId === winner.id}
            disabled={pending}
            onClick={() => run(() => recordWinner(leagueId, winner.id, loser.id))}
          >
            <Badge color={winner.color} />{winner.name}
          </button>
        ))}
        {error && <p className="message error" role="alert">{error}</p>}
        <div className="dialog-foot">
          {winnerId && (
            <button type="button" className="button quiet" disabled={pending}
              onClick={() => run(() => clearWinner(leagueId, one.id, two.id))}>
              Clear result
            </button>
          )}
          <button type="button" className="button quiet" onClick={() => dialog.current?.close()}>Cancel</button>
        </div>
      </div>
    </dialog>
  );
}
