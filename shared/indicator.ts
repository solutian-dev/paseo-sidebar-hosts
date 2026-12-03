/** Mirrors WorkspaceIndicator from @getpaseo/plugin without importing client types. */
export type IndicatorLike = "needs_input" | "failed" | "running" | "attention" | "done";

export interface IndicatorPalette {
  readonly statusDanger: string;
  readonly statusWarning: string;
  readonly statusSuccess: string;
  readonly foregroundMuted: string;
}

export function indicatorColor(indicator: IndicatorLike, colors: IndicatorPalette): string {
  switch (indicator) {
    case "failed":
      return colors.statusDanger;
    case "needs_input":
    case "attention":
      return colors.statusWarning;
    case "running":
      return colors.statusSuccess;
    case "done":
      return colors.foregroundMuted;
  }
}
