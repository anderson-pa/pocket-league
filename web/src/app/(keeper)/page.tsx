import type { Metadata } from "next";
import Link from "next/link";
import { GameIcon } from "@/components/GameIcon";
import { requireKeeper } from "@/lib/auth";
import { type LeagueSummary, listLeagues } from "@/lib/data";
import { getGame } from "@/lib/games";

export const metadata: Metadata = { title: "Leagues" };

export default async function LeaguesPage() {
  await requireKeeper();
  const leagues = await listLeagues();
  const finished = leagues.filter((l) => !l.isActive);

  return (
    <main className="page">
      <div className="title-row">
        <h1>Leagues</h1>
        <Link className="button" href="/leagues/new">New league</Link>
      </div>
      {leagues.length === 0 && (
        <p className="empty">
          No leagues yet. <Link href="/players">Add your players</Link> first, then start one.
        </p>
      )}
      <Rows leagues={leagues.filter((l) => l.isActive)} />
      {finished.length > 0 && (
        <details>
          <summary>Finished ({finished.length})</summary>
          <Rows leagues={finished} />
        </details>
      )}
    </main>
  );
}

function Rows({ leagues }: { leagues: LeagueSummary[] }) {
  return (
    <ul className="rows">
      {leagues.map((league) => (
        <li key={league.id}>
          <Link className="row" href={`/leagues/${league.id}`}>
            <GameIcon game={league.game} />
            <span className="grow">
              <strong>{league.name}</strong>
              <small>{getGame(league.game)?.name}</small>
            </span>
            <span className="figure">
              {league.playedCount} of {(league.memberCount * (league.memberCount - 1)) / 2} played
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
