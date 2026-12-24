import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addMember, editLeague, removeMember, replaceShareLink } from "@/app/actions";
import { ActionButton } from "@/components/ActionButton";
import { ActionForm } from "@/components/ActionForm";
import { Badge } from "@/components/Badge";
import { requireKeeper } from "@/lib/auth";
import { getLeague, listCompetitors, sideSize } from "@/lib/data";

export const metadata: Metadata = { title: "League settings" };

export default async function EditLeaguePage({ params }: PageProps<"/leagues/[id]/edit">) {
  await requireKeeper();
  const { id } = await params;
  const [league, competitors] = await Promise.all([getLeague({ id }), listCompetitors()]);
  if (!league) notFound();

  const joined = new Set(league.members.map((m) => m.id));
  const played = new Set(league.results.flatMap((r) => [r.aId, r.bId]));
  const available = competitors.filter((c) => c.isActive && !joined.has(c.id) && sideSize(c) === league.teamSize);

  return (
    <main className="page">
      <p><Link href={`/leagues/${id}`}>Back to {league.name}</Link></p>
      <h1>League settings</h1>
      <ActionForm action={editLeague.bind(null, id)} submit="Save" savedMessage="Saved.">
        <label className="field">Name
          <input name="name" defaultValue={league.name} maxLength={60} required autoComplete="off" />
        </label>
        <label className="check">
          <input name="finished" type="checkbox" defaultChecked={!league.isActive} />
          Finished (locks the results until you untick this)
        </label>
      </ActionForm>

      {league.isActive && (
        <section>
          <h2>Who&apos;s in</h2>
          <ul className="rows">
            {league.members.map((m) => (
              <li key={m.id} className="row">
                <Badge color={m.color} />
                <span className="grow"><strong>{m.name}</strong></span>
                {!played.has(m.id) && league.members.length > 2 && (
                  <ActionButton action={removeMember.bind(null, id, m.id)}>Remove</ActionButton>
                )}
              </li>
            ))}
          </ul>
          <p className="hint">Once someone has a result, they stay in.</p>
          {available.length > 0 && (
            <ActionForm action={addMember.bind(null, id)} submit="Add" className="inline-form">
              <label className="field">Add a latecomer
                <select name="member">
                  {available.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            </ActionForm>
          )}
        </section>
      )}

      <section>
        <h2>Friends&apos; link</h2>
        <p className="hint">If the link reached someone it shouldn&apos;t have, replace it. The old one stops working.</p>
        <ActionButton action={replaceShareLink.bind(null, id)}>Replace link</ActionButton>
      </section>
    </main>
  );
}
