import { getLeague, leagueStamp } from "@/lib/data";

/** What an open page checks to see whether it's out of date. */
export async function GET(_: Request, { params }: RouteContext<"/view/[token]/stamp">) {
  const league = await getLeague({ shareToken: (await params).token });
  return new Response(league ? leagueStamp(league) : null, {
    status: league ? 200 : 404,
    headers: { "Cache-Control": "no-store" },
  });
}
