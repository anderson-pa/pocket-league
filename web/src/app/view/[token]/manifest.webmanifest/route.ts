import { appManifest } from "@/lib/manifest";
import { getLeague } from "@/lib/data";

/** Lets a friend put this league, rather than the sign-in page, on their home screen. */
export async function GET(_: Request, { params }: RouteContext<"/view/[token]/manifest.webmanifest">) {
  const { token } = await params;
  const league = await getLeague({ shareToken: token });
  if (!league) return new Response(null, { status: 404 });
  return Response.json(appManifest(league.name, `/view/${league.shareToken}`));
}
