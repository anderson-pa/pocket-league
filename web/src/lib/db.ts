import { connect } from "./connection";

// Kept on globalThis so hot reloads in development reuse the same pool.
const store = globalThis as typeof globalThis & { leagueDb?: ReturnType<typeof connect> };

export function db() {
  return (store.leagueDb ??= connect(5));
}
