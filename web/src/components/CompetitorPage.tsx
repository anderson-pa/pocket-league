import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { editCompetitor } from "@/app/actions";
import { requireKeeper } from "@/lib/auth";
import { type Kind, competitorRecord, getCompetitor } from "@/lib/data";
import { ActionForm } from "./ActionForm";
import { Badge } from "./Badge";

export const competitorMetadata = (kind: Kind): Metadata => ({ title: kind === "player" ? "Player" : "Team" });

export async function CompetitorPage({ kind, id }: { kind: Kind; id: string }) {
  await requireKeeper();
  const competitor = await getCompetitor(id, kind);
  if (!competitor) notFound();
  const record = await competitorRecord(id);

  return (
    <main className="page">
      <h1 className="with-badge"><Badge color={competitor.color} />{competitor.name}</h1>
      {kind === "team" && <p className="lede">{competitor.roster.join(", ")}</p>}

      {record.length > 0 && (
        <section>
          <h2>Leagues</h2>
          <ul className="rows">
            {record.map((league) => (
              <li key={league.leagueId}>
                <Link className="row" href={`/leagues/${league.leagueId}`}>
                  <span className="grow"><strong>{league.name}</strong></span>
                  <span className="figure">{league.wins} won, {league.losses} lost</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Details</h2>
        <ActionForm action={editCompetitor.bind(null, id)} submit="Save" savedMessage="Saved.">
          <label className="field">Name
            <input name="name" defaultValue={competitor.name} maxLength={40} required autoComplete="off" />
          </label>
          <label className="field">Color
            <input name="color" type="color" defaultValue={competitor.color} />
          </label>
          <label className="check">
            <input name="active" type="checkbox" defaultChecked={competitor.isActive} />
            Still playing (offered when you set up new leagues)
          </label>
        </ActionForm>
      </section>
    </main>
  );
}
