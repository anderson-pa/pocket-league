// The game catalog from the Android app's gameslibrary. Leagues are played one
// side against another, so Hearts (always four sides) isn't offered here.
export type Game = {
  id: string;
  name: string;
  icon: string;
  minTeamSize: number;
  maxTeamSize: number;
};

export const GAMES: Game[] = [
  { id: "BADMINTON", name: "Badminton", icon: "badminton", minTeamSize: 1, maxTeamSize: 2 },
  { id: "BILLIARDS_EIGHTBALL", name: "8-ball", icon: "billiards", minTeamSize: 1, maxTeamSize: 2 },
  { id: "BILLIARDS_NINEBALL", name: "9-ball", icon: "billiards", minTeamSize: 1, maxTeamSize: 2 },
  { id: "CARDS_SPADES", name: "Spades", icon: "cards", minTeamSize: 2, maxTeamSize: 2 },
  { id: "DARTS_CRICKET", name: "Darts: Cricket", icon: "darts", minTeamSize: 1, maxTeamSize: 2 },
  { id: "DARTS_FIVEZEROONE", name: "Darts: 501", icon: "darts", minTeamSize: 1, maxTeamSize: 2 },
  { id: "DISC_GOLF", name: "Disc golf", icon: "golf", minTeamSize: 1, maxTeamSize: 2 },
  { id: "GOLF", name: "Golf", icon: "golf", minTeamSize: 1, maxTeamSize: 2 },
  { id: "POLISH_HORSESHOES", name: "Polish Horseshoes", icon: "polishhorseshoes", minTeamSize: 1, maxTeamSize: 2 },
  { id: "UNDEFINED", name: "Something else", icon: "undefined", minTeamSize: 1, maxTeamSize: Infinity },
];

export function getGame(id: string): Game | undefined {
  return GAMES.find((game) => game.id === id);
}

export function allowsTeamSize(game: Game, size: number) {
  return size >= game.minTeamSize && size <= game.maxTeamSize;
}
