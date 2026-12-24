import type { Metadata } from "next";
import { addPlayer } from "@/app/actions";
import { ActionForm } from "@/components/ActionForm";
import { CompetitorList } from "@/components/CompetitorList";
import { requireKeeper } from "@/lib/auth";
import { listCompetitors } from "@/lib/data";

export const metadata: Metadata = { title: "Players" };

export default async function PlayersPage() {
  await requireKeeper();
  const players = await listCompetitors("player");
  return (
    <main className="page">
      <h1>Players</h1>
      <ActionForm action={addPlayer} submit="Add player" className="inline-form" resets>
        <label className="field">Name
          <input name="name" maxLength={40} required autoComplete="off" />
        </label>
      </ActionForm>
      <CompetitorList competitors={players} />
    </main>
  );
}
