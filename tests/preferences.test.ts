import { describe, expect, it } from "vitest";
import { sections, toggleCollapsed } from "../shared/preferences";

describe("sections settings", () => {
  it("is a device scoped document at version 1", () => {
    expect(sections.id).toBe("sections");
    expect(sections.scope).toBe("device");
    expect(sections.version).toBe(1);
  });

  it("defaults to nothing collapsed", () => {
    expect(sections.schema.parse({})).toEqual({ collapsed: [] });
  });

  it("keeps stored server ids", () => {
    expect(sections.schema.parse({ collapsed: ["srv_a"] })).toEqual({ collapsed: ["srv_a"] });
  });
});

describe("toggleCollapsed", () => {
  it("collapses a section that was open", () => {
    expect(toggleCollapsed([], "srv_a")).toEqual(["srv_a"]);
  });

  it("opens a section that was collapsed", () => {
    expect(toggleCollapsed(["srv_a", "srv_b"], "srv_a")).toEqual(["srv_b"]);
  });

  it("never stores a duplicate", () => {
    expect(toggleCollapsed(["srv_a"], "srv_a")).toEqual([]);
  });

  it("leaves the input untouched", () => {
    const input = ["srv_a"];
    toggleCollapsed(input, "srv_b");
    expect(input).toEqual(["srv_a"]);
  });
});
