import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeagueBoard } from "@/components/LeagueBoard";
import { LeagueTitle } from "@/components/LeagueTitle";
import { ShareLink } from "@/components/ShareLink";
import { requireKeeper } from "@/lib/auth";
import { getLeague } from "@/lib/data";

export const metadata: Metadata = { title: "League" };

export default async function LeaguePage({ params }: PageProps<"/leagues/[id]">) {
  await requireKeeper();
  const { id } = await params;
  const league = await getLeague({ id });
  if (!league) notFound();

  return (
    <main className="page">
      <LeagueTitle league={league} />
      <LeagueBoard leagueId={league.id} members={league.members} results={league.results} canRecord={league.isActive} />
      <section>
        <h2>Friends&apos; link</h2>
        <p className="hint">Anyone with this link can follow the league. They can&apos;t change anything.</p>
        <ShareLink path={`/view/${league.shareToken}`} leagueName={league.name} />
      </section>
      <p><Link href={`/leagues/${league.id}/edit`}>League settings</Link></p>
    </main>
  );
}
