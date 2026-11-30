// How many grid screens of each match are mounted. Two grids of one match can be in the stack, and
// they share the session, so only removing the last one is leaving the match (RF-057). Counted per
// session store, so one store's screens never count for another's.
const counts = new WeakMap<object, Map<number, number>>();

/**
 * Registers a mounted grid screen of the match. The function returned releases it, to be called
 * once, and tells whether it was the last grid of that match.
 */
export function ownMatchScreen(store: object, matchId: number): () => boolean {
  const byMatch = counts.get(store) ?? new Map<number, number>();
  counts.set(store, byMatch);
  byMatch.set(matchId, (byMatch.get(matchId) ?? 0) + 1);
  return () => {
    const left = (byMatch.get(matchId) ?? 0) - 1;
    if (left > 0) byMatch.set(matchId, left);
    else byMatch.delete(matchId);
    return left <= 0;
  };
}
