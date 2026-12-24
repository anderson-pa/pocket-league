import type { League } from "@/lib/data";
import { getGame } from "@/lib/games";
import { GameIcon } from "./GameIcon";

export function LeagueTitle({ league }: { league: Pick<League, "name" | "game" | "isActive"> }) {
  return (
    <div className="league-title">
      <GameIcon game={league.game} size={48} />
      <div>
        <h1>{league.name}</h1>
        <p className="lede">{getGame(league.game)?.name}{!league.isActive && ", finished"}</p>
      </div>
    </div>
  );
}
