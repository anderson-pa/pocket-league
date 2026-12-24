import type { Metadata } from "next";
import Link from "next/link";
import { addTeam } from "@/app/actions";
import { ActionForm } from "@/components/ActionForm";
import { Badge } from "@/components/Badge";
import { CompetitorList } from "@/components/CompetitorList";
import { requireKeeper } from "@/lib/auth";
import { listCompetitors } from "@/lib/data";

export const metadata: Metadata = { title: "Teams" };

export default async function TeamsPage() {
  await requireKeeper();
  const [teams, players] = await Promise.all([listCompetitors("team"), listCompetitors("player")]);
  const active = players.filter((p) => p.isActive);
  return (
    <main className="page">
      <h1>Teams</h1>
      <CompetitorList competitors={teams} />
      <section>
        <h2>New team</h2>
        {active.length < 2 ? (
          <p className="empty">A team needs two players. <Link href="/players">Add players</Link> first.</p>
        ) : (
          <ActionForm action={addTeam} submit="Add team" savedMessage="Team added." resets>
            <label className="field">Name
              <input name="name" maxLength={40} required autoComplete="off" />
            </label>
            <fieldset>
              <legend>Players</legend>
              {active.map((p) => (
                <label key={p.id} className="check">
                  <input type="checkbox" name="player" value={p.id} /><Badge color={p.color} />{p.name}
                </label>
              ))}
            </fieldset>
          </ActionForm>
        )}
      </section>
    </main>
  );
}
