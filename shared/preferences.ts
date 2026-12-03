import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

/** Collapsed host sections, by server id. Device scoped: a sidebar is per client, not per daemon. */
export const sections = defineSettings({
  id: "sections",
  scope: "device",
  version: 1,
  schema: z.object({ collapsed: z.array(z.string()).default([]) }),
});

export function toggleCollapsed(collapsed: readonly string[], key: string): string[] {
  return collapsed.includes(key)
    ? collapsed.filter((item) => item !== key)
    : [...collapsed, key];
}
