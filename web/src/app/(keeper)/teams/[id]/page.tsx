import { CompetitorPage, competitorMetadata } from "@/components/CompetitorPage";

export const metadata = competitorMetadata("team");

export default async function Page({ params }: PageProps<"/teams/[id]">) {
  return <CompetitorPage kind="team" id={(await params).id} />;
}
