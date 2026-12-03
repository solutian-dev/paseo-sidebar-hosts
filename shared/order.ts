export interface HostLike {
  readonly serverId: string;
  readonly label: string;
  readonly status: string;
}

/**
 * Online hosts first, then everything else, each group by label. A sidebar view gets no
 * "this host is me" flag, so self cannot be pinned to the top without guessing.
 */
export function orderHosts<T extends HostLike>(hosts: readonly T[]): T[] {
  return [...hosts].sort((left, right) => {
    const byStatus = Number(right.status === "online") - Number(left.status === "online");
    if (byStatus !== 0) return byStatus;
    return left.label.localeCompare(right.label);
  });
}

export interface WorkspaceOrderLike {
  readonly pinnedAt: string | null;
  readonly lastPromptAt: string | null;
  readonly name: string;
}

/** Pinned first, then the most recent prompt, then the name. ISO timestamps compare as text. */
export function compareWorkspaces(left: WorkspaceOrderLike, right: WorkspaceOrderLike): number {
  const byPinned = Number(right.pinnedAt !== null) - Number(left.pinnedAt !== null);
  if (byPinned !== 0) return byPinned;
  const leftPrompt = left.lastPromptAt ?? "";
  const rightPrompt = right.lastPromptAt ?? "";
  if (leftPrompt !== rightPrompt) return rightPrompt.localeCompare(leftPrompt);
  return left.name.localeCompare(right.name);
}
