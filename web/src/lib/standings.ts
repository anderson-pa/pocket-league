export type Result = { aId: string; bId: string; winnerId: string };

export type Standing = {
  id: string;
  rank: number;
  wins: number;
  losses: number;
  left: number;
};

const loserOf = (result: Result) => (result.winnerId === result.aId ? result.bId : result.aId);

/**
 * Most wins first, then fewest losses. Anyone still level is separated by the
 * matches they played against each other; if that doesn't settle it they share
 * a rank. `ids` is in seed order, which decides who is listed first in a tie.
 */
export function standings(ids: string[], results: Result[]): Standing[] {
  const wins = (id: string) => results.filter((r) => r.winnerId === id).length;
  const losses = (id: string) => results.filter((r) => loserOf(r) === id).length;

  const records = ids.map((id) => {
    const won = wins(id);
    const lost = losses(id);
    return { id, wins: won, losses: lost, left: ids.length - 1 - won - lost };
  });

  const headToHead = (record: (typeof records)[number]) => {
    const level = new Set(
      records.filter((r) => r.wins === record.wins && r.losses === record.losses).map((r) => r.id),
    );
    return results.reduce((net, r) => {
      if (!level.has(r.aId) || !level.has(r.bId)) return net;
      if (r.winnerId === record.id) return net + 1;
      return loserOf(r) === record.id ? net - 1 : net;
    }, 0);
  };

  const ordered = records
    .map((record) => ({ ...record, net: headToHead(record) }))
    .sort((x, y) => y.wins - x.wins || x.losses - y.losses || y.net - x.net);

  let rank = 1;
  return ordered.map(({ net, ...record }, index) => {
    const above = ordered[index - 1];
    if (above && (above.wins !== record.wins || above.losses !== record.losses || above.net !== net)) {
      rank = index + 1;
    }
    return { ...record, rank };
  });
}

/**
 * Every pair once, ordered in rounds (the circle method) so that playing down
 * the list doesn't have one person playing all their matches back to back.
 */
export function fixtures(ids: string[]): [string, string][] {
  const circle: (string | null)[] = ids.length % 2 ? [...ids, null] : [...ids];
  const pairs: [string, string][] = [];
  for (let round = 0; round < circle.length - 1; round++) {
    for (let i = 0; i < circle.length / 2; i++) {
      const one = circle[i];
      const two = circle[circle.length - 1 - i];
      if (one && two) pairs.push([one, two]);
    }
    circle.splice(1, 0, circle.pop()!);
  }
  return pairs;
}

export function findResult(results: Result[], one: string, two: string) {
  return results.find((r) => (r.aId === one && r.bId === two) || (r.aId === two && r.bId === one));
}
