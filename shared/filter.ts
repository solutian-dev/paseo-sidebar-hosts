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

/**
 * A workspace with a single agent repeats itself: Paseo titles an agent after its opening
 * prompt, and the workspace title is a summary of the same conversation. Show agent rows when
 * there are several, or when a lone agent is the reason the workspace survived the filter.
 */
export function shouldShowAgents(args: {
  agentCount: number;
  filterActive: boolean;
  titleMatches: boolean;
}): boolean {
  if (args.agentCount === 0) return false;
  if (args.agentCount > 1) return true;
  return args.filterActive && !args.titleMatches;
}
