import { CompetitorPage, competitorMetadata } from "@/components/CompetitorPage";

export const metadata = competitorMetadata("player");

export default async function Page({ params }: PageProps<"/players/[id]">) {
  return <CompetitorPage kind="player" id={(await params).id} />;
}
