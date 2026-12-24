import Image from "next/image";
import { getGame } from "@/lib/games";

export function GameIcon({ game, size = 32 }: { game: string; size?: number }) {
  const icon = getGame(game)?.icon ?? "undefined";
  return <Image className="game-icon" src={`/games/${icon}.png`} alt="" width={size} height={size} unoptimized />;
}
