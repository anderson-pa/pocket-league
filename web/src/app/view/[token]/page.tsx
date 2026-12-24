import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Flap } from "@/components/Flap";
import { LeagueBoard } from "@/components/LeagueBoard";
import { LeagueTitle } from "@/components/LeagueTitle";
import { LiveRefresh } from "@/components/LiveRefresh";
import { getLeague, leagueStamp } from "@/lib/data";

const findLeague = cache((shareToken: string) => getLeague({ shareToken }));

export async function generateMetadata({ params }: PageProps<"/view/[token]">): Promise<Metadata> {
  const { token } = await params;
  const league = await findLeague(token);
  if (!league) return {};
  return {
    title: league.name,
    description: "Standings and results, updated as they happen.",
    manifest: `/view/${token}/manifest.webmanifest`,
    referrer: "no-referrer",
  };
}

export default async function ViewPage({ params }: PageProps<"/view/[token]">) {
  const league = await findLeague((await params).token);
  if (!league) notFound();
  return (
    <>
      <Flap><span className="wordmark">Pocket League</span></Flap>
      <main className="page">
        <LeagueTitle league={league} />
        <LeagueBoard leagueId={league.id} members={league.members} results={league.results} canRecord={false} />
      </main>
      <LiveRefresh stampPath={`/view/${league.shareToken}/stamp`} stamp={leagueStamp(league)} />
    </>
  );
}
