import { describe, expect, it } from "vitest";
import { indicatorColor } from "../shared/indicator";

const palette = {
  statusDanger: "danger",
  statusWarning: "warning",
  statusSuccess: "success",
  foregroundMuted: "muted",
};

describe("indicatorColor", () => {
  it("maps a failed workspace to the danger colour", () => {
    expect(indicatorColor("failed", palette)).toBe("danger");
  });

  it("maps waiting states to the warning colour", () => {
    expect(indicatorColor("needs_input", palette)).toBe("warning");
    expect(indicatorColor("attention", palette)).toBe("warning");
  });

  it("maps a running workspace to the success colour", () => {
    expect(indicatorColor("running", palette)).toBe("success");
  });

  it("maps a finished workspace to the muted colour", () => {
    expect(indicatorColor("done", palette)).toBe("muted");
  });
});
