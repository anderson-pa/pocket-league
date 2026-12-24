import type { Metadata } from "next";
import { NewLeagueForm } from "@/components/NewLeagueForm";
import { requireKeeper } from "@/lib/auth";
import { listCompetitors, sideSize } from "@/lib/data";

export const metadata: Metadata = { title: "New league" };

export default async function NewLeaguePage() {
  await requireKeeper();
  const competitors = (await listCompetitors()).filter((c) => c.isActive);
  return (
    <main className="page">
      <h1>New league</h1>
      <p className="lede">Everyone plays everyone else once.</p>
      <NewLeagueForm
        entrants={competitors.map((c) => ({
          id: c.id, name: c.name, color: c.color, roster: c.roster, size: sideSize(c),
        }))}
      />
    </main>
  );
}
