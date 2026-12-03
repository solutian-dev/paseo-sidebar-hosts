import { describe, expect, it } from "vitest";
import { compareWorkspaces, orderHosts } from "../shared/order";

const host = (serverId: string, label: string, status: string) => ({ serverId, label, status });

describe("orderHosts", () => {
  it("puts online hosts before every other status", () => {
    const ordered = orderHosts([
      host("srv_a", "VPS", "offline"),
      host("srv_b", "Mac", "online"),
    ]);
    expect(ordered.map((item) => item.serverId)).toEqual(["srv_b", "srv_a"]);
  });

  it("sorts hosts of the same status by label", () => {
    const ordered = orderHosts([
      host("srv_a", "Win11", "online"),
      host("srv_b", "Mac", "online"),
      host("srv_c", "VPS", "online"),
    ]);
    expect(ordered.map((item) => item.label)).toEqual(["Mac", "VPS", "Win11"]);
  });

  it("leaves the input untouched", () => {
    const input = [host("srv_a", "Win11", "online"), host("srv_b", "Mac", "online")];
    orderHosts(input);
    expect(input.map((item) => item.label)).toEqual(["Win11", "Mac"]);
  });
});

const workspace = (
  name: string,
  pinnedAt: string | null,
  lastPromptAt: string | null,
) => ({ name, pinnedAt, lastPromptAt });

describe("compareWorkspaces", () => {
  it("puts pinned workspaces first", () => {
    const sorted = [
      workspace("beta", null, "2026-12-03T10:00:00Z"),
      workspace("alpha", "2026-12-01T10:00:00Z", "2026-11-01T10:00:00Z"),
    ].sort(compareWorkspaces);
    expect(sorted.map((item) => item.name)).toEqual(["alpha", "beta"]);
  });

  it("orders unpinned workspaces by most recent prompt", () => {
    const sorted = [
      workspace("older", null, "2026-11-01T10:00:00Z"),
      workspace("newer", null, "2026-12-03T10:00:00Z"),
    ].sort(compareWorkspaces);
    expect(sorted.map((item) => item.name)).toEqual(["newer", "older"]);
  });

  it("treats a missing prompt time as the oldest", () => {
    const sorted = [
      workspace("never", null, null),
      workspace("once", null, "2026-01-01T10:00:00Z"),
    ].sort(compareWorkspaces);
    expect(sorted.map((item) => item.name)).toEqual(["once", "never"]);
  });

  it("falls back to the name when prompt times match", () => {
    const sorted = [
      workspace("beta", null, "2026-12-03T10:00:00Z"),
      workspace("alpha", null, "2026-12-03T10:00:00Z"),
    ].sort(compareWorkspaces);
    expect(sorted.map((item) => item.name)).toEqual(["alpha", "beta"]);
  });
});
