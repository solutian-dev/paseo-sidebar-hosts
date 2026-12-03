function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** True when any candidate contains the query. A blank query matches everything. */
export function matchesFilter(
  query: string,
  candidates: readonly (string | null | undefined)[],
): boolean {
  const needle = normalize(query.trim());
  if (needle.length === 0) return true;
  return candidates.some(
    (candidate) => typeof candidate === "string" && normalize(candidate).includes(needle),
  );
}

/** A filtered workspace survives on its own title or on a matching agent. */
export function shouldShowWorkspace(args: {
  filterActive: boolean;
  titleMatches: boolean;
  matchingAgents: number;
}): boolean {
  if (!args.filterActive) return true;
  return args.titleMatches || args.matchingAgents > 0;
}
