import { describe, expect, it } from "vitest";
import { matchesFilter, shouldShowAgents, shouldShowWorkspace } from "../shared/filter";

describe("matchesFilter", () => {
  it("matches everything when the query is blank", () => {
    expect(matchesFilter("", ["anything"])).toBe(true);
    expect(matchesFilter("   ", ["anything"])).toBe(true);
  });

  it("ignores case and surrounding space", () => {
    expect(matchesFilter("  VAULT ", ["solutian-vault"])).toBe(true);
  });

  it("ignores diacritics on both sides", () => {
    expect(matchesFilter("sesir", ["Šešir priča"])).toBe(true);
    expect(matchesFilter("šešir", ["sesir prica"])).toBe(true);
  });

  it("skips null and undefined candidates", () => {
    expect(matchesFilter("vault", [null, undefined, "vault"])).toBe(true);
    expect(matchesFilter("vault", [null, undefined])).toBe(false);
  });

  it("returns false when nothing contains the query", () => {
    expect(matchesFilter("moderela", ["solutian-vault", "atlassian-lab"])).toBe(false);
  });
});

describe("shouldShowWorkspace", () => {
  it("shows every workspace when no filter is active", () => {
    expect(shouldShowWorkspace({ filterActive: false, titleMatches: false, matchingAgents: 0 })).toBe(true);
  });

  it("shows a workspace whose own title matches", () => {
    expect(shouldShowWorkspace({ filterActive: true, titleMatches: true, matchingAgents: 0 })).toBe(true);
  });

  it("shows a workspace that only has a matching agent", () => {
    expect(shouldShowWorkspace({ filterActive: true, titleMatches: false, matchingAgents: 2 })).toBe(true);
  });

  it("hides a workspace with no match anywhere", () => {
    expect(shouldShowWorkspace({ filterActive: true, titleMatches: false, matchingAgents: 0 })).toBe(false);
  });
});

describe("shouldShowAgents", () => {
  it("shows nothing when the workspace has no agents", () => {
    expect(shouldShowAgents({ agentCount: 0, filterActive: false, titleMatches: false })).toBe(false);
  });

  it("hides a lone agent, whose title only repeats the workspace", () => {
    expect(shouldShowAgents({ agentCount: 1, filterActive: false, titleMatches: false })).toBe(false);
  });

  it("shows agents once there is more than one", () => {
    expect(shouldShowAgents({ agentCount: 2, filterActive: false, titleMatches: false })).toBe(true);
  });

  it("shows a lone agent that is the reason the workspace survived the filter", () => {
    expect(shouldShowAgents({ agentCount: 1, filterActive: true, titleMatches: false })).toBe(true);
  });

  it("still hides a lone agent when the workspace title is what matched", () => {
    expect(shouldShowAgents({ agentCount: 1, filterActive: true, titleMatches: true })).toBe(false);
  });
});
