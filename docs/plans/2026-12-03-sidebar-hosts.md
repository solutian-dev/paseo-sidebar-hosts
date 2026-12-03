# Sidebar grouped by host, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Paseo sidebar view that lists every host as a collapsible section, with that host's workspaces and their agents nested inside, filterable by name.

**Architecture:** One client-only plugin. A single `useWorkspaces` query grouped by `hostId` feeds sections rendered from `useHosts()`, so offline and empty hosts keep their heading. Each workspace mounts a node that queries its own agents and decides its own visibility under the filter. All branching logic sits in pure modules under `shared/` and is unit tested; the React Native components stay thin glue verified by typecheck and in-app checks.

**Tech Stack:** TypeScript, React 19, React Native primitives, `@getpaseo/plugin` 0.18.2, zod 4, vitest.

**Spec:** `docs/specs/2026-12-03-sidebar-hosts-design.md`

## Global Constraints

* `@getpaseo/plugin` is pinned to `0.18.2`; `paseo-plugin.json` sets `"requirements": { "paseo": ">=0.18.2" }`.
* Follow the installed `node_modules/@getpaseo/plugin/dist/**/*.d.ts`, never the website examples. The examples in `getpaseo/paseo@main` use tokens that 0.18.2 does not ship.
* Only host-provided runtime modules may be imported: `react`, `react-native`, `@tanstack/react-query`, `zod`, and `@getpaseo/plugin` subpaths. No `lucide-react-native`, no `react-native-svg`, no DOM APIs.
* Code at the plugin root other than the entries and config files is a compile error. Implementation lives in `client/` and `shared/`; tests live in `tests/`, which `package.json` `files` excludes from the package.
* Theme colours are limited to `PluginTheme.colors`: `surface0`, `surface1`, `surface2`, `border`, `foreground`, `foregroundMuted`, `accent`, `accentForeground`, `statusSuccess`, `statusWarning`, `statusDanger`.
* Row density: 28px minimum height, 12px horizontal padding, 12pt primary label at 16pt line height, 11pt detail label.
* No em dashes in any file, including `OVERVIEW.md`, which the registry requires and which forbids them too.
* Plugin id `paseo-sidebar-hosts`, sidebar view id `hosts`.
* Git identity `Tomislav Sablic <hello@tomislav-sablic.from.hr>`. Never add a `Co-Authored-By` trailer.
* Licence Apache-2.0, with `NOTICE` recording the rows adapted from `getpaseo/paseo`.

---

### Task 1: Strip the scaffold, stand up tests, first filter helpers

**Files:**
- Delete: `client/greeting.tsx`, `client/web.ts`, `server/greeting.ts`, `shared/greeting.ts`, `index.server.ts`
- Create: `shared/filter.ts`, `tests/filter.test.ts`
- Modify: `index.client.tsx` (replace wholesale), `package.json`, `paseo-plugin.json`

**Interfaces:**
- Consumes: nothing.
- Produces: `matchesFilter(query: string, candidates: readonly (string | null | undefined)[]): boolean`, `shouldShowWorkspace(args: { filterActive: boolean; titleMatches: boolean; matchingAgents: number }): boolean`.

- [ ] **Step 1: Add the test runner and scripts**

Run `npm install -D vitest` so npm resolves the current version, then add `"test": "vitest run"` to `scripts` in `package.json`.

Run: `npm test`
Expected: vitest starts and reports no test files found.

- [ ] **Step 2: Write the failing test**

Create `tests/filter.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { matchesFilter, shouldShowWorkspace } from "../shared/filter";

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
```

- [ ] **Step 3: Run the test and watch it fail**

Run: `npm test`
Expected: FAIL, cannot resolve `../shared/filter`.

- [ ] **Step 4: Write the implementation**

Create `shared/filter.ts`:

```ts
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
```

- [ ] **Step 5: Run the test and watch it pass**

Run: `npm test`
Expected: PASS, 9 tests.

- [ ] **Step 6: Remove the scaffold example and leave one working entry**

```bash
cd ~/Documents/paseo-sidebar-hosts
git rm -q client/greeting.tsx client/web.ts server/greeting.ts shared/greeting.ts index.server.ts
```

Replace `index.client.tsx` entirely with a minimal view that proves the contribution loads and lists hosts:

```tsx
import { ScrollView, Text } from "react-native";
import {
  useHosts,
  type PluginClientContext,
  type PluginSidebarViewProps,
} from "@getpaseo/plugin/client";

function HostsView(view: PluginSidebarViewProps) {
  const hosts = useHosts();
  return (
    <ScrollView>
      {hosts.map((host) => (
        <Text
          key={host.serverId}
          style={{ color: view.theme.colors.foreground, fontSize: 12, padding: 12 }}
        >
          {host.label} ({host.status})
        </Text>
      ))}
    </ScrollView>
  );
}

export default function contribute(client: PluginClientContext) {
  const remove = client.addSidebarView({
    id: "hosts",
    title: "Hosts",
    description: "Workspaces and agents grouped by host",
    Component: HostsView,
  });
  return () => {
    void remove();
  };
}
```

In `paseo-plugin.json`, drop the `$comment` and `media` keys and add the display name and description:

```json
{
  "id": "paseo-sidebar-hosts",
  "name": "Sidebar by host",
  "description": "Groups sidebar workspaces and agents by host",
  "requirements": { "paseo": ">=0.18.2" }
}
```

- [ ] **Step 7: Typecheck**

Run: `npm run typecheck`
Expected: no output, exit 0.

- [ ] **Step 8: Install the plugin on the Mac daemon and confirm it runs**

```bash
paseo plugin install /Users/Tomislav/Documents/paseo-sidebar-hosts
paseo plugin ls --json
```

Expected: `paseo-sidebar-hosts` present with state `running`. If it is not, read `paseo plugin logs paseo-sidebar-hosts` before changing anything.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "Replace scaffold with a host listing sidebar view and filter helpers"
```

---

### Task 2: Host and workspace ordering

**Files:**
- Create: `shared/order.ts`, `tests/order.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `HostLike { serverId: string; label: string; status: string }`, `orderHosts<T extends HostLike>(hosts: readonly T[]): T[]`, `WorkspaceOrderLike { pinnedAt: string | null; lastPromptAt: string | null; name: string }`, `compareWorkspaces(left: WorkspaceOrderLike, right: WorkspaceOrderLike): number`.

- [ ] **Step 1: Write the failing test**

Create `tests/order.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and watch it fail**

Run: `npm test`
Expected: FAIL, cannot resolve `../shared/order`.

- [ ] **Step 3: Write the implementation**

Create `shared/order.ts`:

```ts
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
```

- [ ] **Step 4: Run the test and watch it pass**

Run: `npm test`
Expected: PASS, 16 tests across two files.

- [ ] **Step 5: Commit**

```bash
git add shared/order.ts tests/order.test.ts
git commit -m "Add host and workspace ordering helpers"
```

---

### Task 3: Indicator colour mapping

**Files:**
- Create: `shared/indicator.ts`, `tests/indicator.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `IndicatorLike = "needs_input" | "failed" | "running" | "attention" | "done"`, `IndicatorPalette { statusDanger: string; statusWarning: string; statusSuccess: string; foregroundMuted: string }`, `indicatorColor(indicator: IndicatorLike, colors: IndicatorPalette): string`.

- [ ] **Step 1: Write the failing test**

Create `tests/indicator.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and watch it fail**

Run: `npm test`
Expected: FAIL, cannot resolve `../shared/indicator`.

- [ ] **Step 3: Write the implementation**

Create `shared/indicator.ts`:

```ts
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
```

- [ ] **Step 4: Run the test and watch it pass**

Run: `npm test`
Expected: PASS, 20 tests across three files.

- [ ] **Step 5: Commit**

```bash
git add shared/indicator.ts tests/indicator.test.ts
git commit -m "Add workspace indicator colour mapping"
```

---

### Task 4: Collapsed section settings

**Files:**
- Create: `shared/preferences.ts`, `tests/preferences.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `sections` (a `SettingsDefinition` with `id: "sections"`, `scope: "device"`, `version: 1`, schema `{ collapsed: string[] }`), `toggleCollapsed(collapsed: readonly string[], key: string): string[]`.

- [ ] **Step 1: Write the failing test**

Create `tests/preferences.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and watch it fail**

Run: `npm test`
Expected: FAIL, cannot resolve `../shared/preferences`.

- [ ] **Step 3: Write the implementation**

Create `shared/preferences.ts`:

```ts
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
```

- [ ] **Step 4: Run the test and watch it pass**

Run: `npm test`
Expected: PASS, 27 tests across four files.

- [ ] **Step 5: Typecheck and commit**

Run: `npm run typecheck`, expect exit 0.

```bash
git add shared/preferences.ts tests/preferences.test.ts
git commit -m "Add device scoped collapsed section settings"
```

---

### Task 5: Row components

**Files:**
- Create: `client/rows.tsx`, `NOTICE`

**Interfaces:**
- Consumes: `indicatorColor`, `IndicatorPalette` from `shared/indicator`.
- Produces: `Heading({ title, detail?, view })`, `StatusDot({ color })`, `WorkspaceRow({ reference, view })`, `AgentRow({ reference, view })`.

Components carry no branching logic worth a unit test and the plugin ships no React Native test renderer, so they are verified by `npm run typecheck` and the in-app check in Task 9. Every decision they display comes from the tested modules above.

- [ ] **Step 1: Write the rows**

Create `client/rows.tsx`:

```tsx
import { useCallback, useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import {
  useAgent,
  useWorkspace,
  type AgentRef,
  type PluginSidebarViewProps,
  type WorkspaceRef,
} from "@getpaseo/plugin/client";
import { indicatorColor } from "../shared/indicator";

const rowStyle = {
  minHeight: 28,
  paddingHorizontal: 12,
  paddingVertical: 4,
  justifyContent: "center",
} as const;

const lineStyle = { flexDirection: "row", alignItems: "center", gap: 6 } as const;

export function StatusDot({ color }: { color: string }) {
  return <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />;
}

export function Heading({
  title,
  detail,
  view,
}: {
  title: string;
  detail?: string | null;
  view: PluginSidebarViewProps;
}) {
  const style = useMemo(
    () => ({
      color: view.theme.colors.foregroundMuted,
      fontSize: 11,
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 4,
    }),
    [view.theme],
  );
  return (
    <Text accessibilityRole="header" numberOfLines={1} style={style}>
      {detail ? `${title}  ${detail}` : title}
    </Text>
  );
}

export function WorkspaceRow({
  reference,
  view,
}: {
  reference: WorkspaceRef;
  view: PluginSidebarViewProps;
}) {
  const workspace = useWorkspace(reference);
  const open = useCallback(
    () => view.navigation.openWorkspace(reference),
    [view.navigation, reference],
  );
  const title = useMemo(
    () => ({ color: view.theme.colors.foreground, fontSize: 12, lineHeight: 16, flexShrink: 1 }),
    [view.theme],
  );
  const detail = useMemo(
    () => ({ color: view.theme.colors.foregroundMuted, fontSize: 11 }),
    [view.theme],
  );
  const selected = view.active.workspace?.key === reference.key;
  const container = useMemo(
    () => ({
      ...rowStyle,
      backgroundColor: selected ? view.theme.colors.surface2 : undefined,
    }),
    [selected, view.theme],
  );
  if (!workspace) return null;
  const second = [workspace.projectDisplayName, workspace.indicatorLabel]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(" · ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${workspace.title ?? workspace.name}`}
      onPress={open}
      style={container}
    >
      <View style={lineStyle}>
        <StatusDot color={indicatorColor(workspace.indicator, view.theme.colors)} />
        <Text numberOfLines={1} style={title}>
          {workspace.title ?? workspace.name}
        </Text>
      </View>
      {second.length > 0 ? (
        <Text numberOfLines={1} style={detail}>
          {second}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function AgentRow({
  reference,
  view,
}: {
  reference: AgentRef;
  view: PluginSidebarViewProps;
}) {
  const agent = useAgent(reference);
  const open = useCallback(() => view.navigation.openAgent(reference), [view.navigation, reference]);
  const title = useMemo(
    () => ({ color: view.theme.colors.foreground, fontSize: 12, lineHeight: 16, flexShrink: 1 }),
    [view.theme],
  );
  const detail = useMemo(
    () => ({ color: view.theme.colors.foregroundMuted, fontSize: 11 }),
    [view.theme],
  );
  const selected = view.active.agent?.key === reference.key;
  const container = useMemo(
    () => ({
      ...rowStyle,
      backgroundColor: selected ? view.theme.colors.surface2 : undefined,
    }),
    [selected, view.theme],
  );
  if (!agent) return null;
  const tasks = agent.backgroundWork.count;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open agent ${agent.title ?? agent.provider}`}
      onPress={open}
      style={container}
    >
      <View style={lineStyle}>
        {agent.requiresAttention ? <StatusDot color={view.theme.colors.statusWarning} /> : null}
        <Text numberOfLines={1} style={title}>
          {agent.title ?? agent.provider}
        </Text>
      </View>
      {tasks > 0 ? (
        <Text numberOfLines={1} style={detail}>
          {tasks === 1 ? "1 background task" : `${tasks} background tasks`}
        </Text>
      ) : null}
    </Pressable>
  );
}
```

- [ ] **Step 2: Record the adaptation**

Create `NOTICE`:

```
paseo-sidebar-hosts
Copyright 2026 Solutian d.o.o.

The row components in client/rows.tsx are adapted from
plugin-examples/sidebar-views/client/rows.tsx in https://github.com/getpaseo/paseo
Copyright (c) 2025-present Mohamed Boudra, licensed under the Apache License 2.0.
```

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`
Expected: exit 0. If `workspace.indicator` is rejected by `indicatorColor`, confirm `WorkspaceIndicator` in `node_modules/@getpaseo/plugin/dist/client/contracts.d.ts` still matches `IndicatorLike` and widen `IndicatorLike` to match rather than casting.

- [ ] **Step 4: Commit**

```bash
git add client/rows.tsx NOTICE
git commit -m "Add workspace and agent rows with status dots"
```

---

### Task 6: Workspace node with its agents

**Files:**
- Create: `client/workspace-node.tsx`

**Interfaces:**
- Consumes: `matchesFilter`, `shouldShowWorkspace` from `shared/filter`; `AgentRow`, `WorkspaceRow` from `client/rows`.
- Produces: `WorkspaceNode({ reference: WorkspaceRef; filter: string; view: PluginSidebarViewProps })`.

- [ ] **Step 1: Write the node**

Create `client/workspace-node.tsx`:

```tsx
import { View } from "react-native";
import {
  useAgents,
  useWorkspace,
  type PluginSidebarViewProps,
  type WorkspaceRef,
} from "@getpaseo/plugin/client";
import { matchesFilter, shouldShowWorkspace } from "../shared/filter";
import { AgentRow, WorkspaceRow } from "./rows";

const indent = { paddingLeft: 12 } as const;

export function WorkspaceNode({
  reference,
  filter,
  view,
}: {
  reference: WorkspaceRef;
  filter: string;
  view: PluginSidebarViewProps;
}) {
  const workspace = useWorkspace(reference);
  const filterActive = filter.trim().length > 0;
  const titleMatches = matchesFilter(filter, [
    workspace?.title,
    workspace?.name,
    workspace?.branch,
  ]);
  const agents = useAgents({
    hosts: [reference.hostId],
    where: (agent) =>
      agent.workspace.key === reference.key &&
      agent.parentAgent === null &&
      !agent.background &&
      (titleMatches || matchesFilter(filter, [agent.title, agent.provider])),
    orderBy: ["lastActivityAt", "desc"],
  });
  if (!workspace) return null;
  if (!shouldShowWorkspace({ filterActive, titleMatches, matchingAgents: agents.length })) {
    return null;
  }
  return (
    <View>
      <WorkspaceRow reference={reference} view={view} />
      <View style={indent}>
        {agents.map((agent) => (
          <AgentRow key={agent.key} reference={agent} view={view} />
        ))}
      </View>
    </View>
  );
}
```

Two details that matter. The query object carries no `groupBy` key, which is what selects the `readonly AgentRef[]` overload of `useAgents`; adding one would change the return type to groups. Filtering lives here rather than in the grouped workspaces query because that query sees workspace snapshots only and cannot know agent titles.

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: exit 0. If `agents` is typed as a union with `Group<AgentRef>[]`, the query literal gained a `groupBy` key; remove it.

- [ ] **Step 3: Commit**

```bash
git add client/workspace-node.tsx
git commit -m "Add workspace node that nests its own agents"
```

---

### Task 7: Host section

**Files:**
- Create: `client/host-section.tsx`

**Interfaces:**
- Consumes: `Heading` from `client/rows`; `WorkspaceNode` from `client/workspace-node`.
- Produces: `HostSection({ label: string; status: string; serverId: string; workspaces: readonly WorkspaceRef[]; filter: string; collapsed: boolean; onToggle: (serverId: string) => void; view: PluginSidebarViewProps })`.

- [ ] **Step 1: Write the section**

Create `client/host-section.tsx`:

```tsx
import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import type { PluginSidebarViewProps, WorkspaceRef } from "@getpaseo/plugin/client";
import { Heading } from "./rows";
import { WorkspaceNode } from "./workspace-node";

export function HostSection({
  label,
  status,
  serverId,
  workspaces,
  filter,
  collapsed,
  onToggle,
  view,
}: {
  label: string;
  status: string;
  serverId: string;
  workspaces: readonly WorkspaceRef[];
  filter: string;
  collapsed: boolean;
  onToggle: (serverId: string) => void;
  view: PluginSidebarViewProps;
}) {
  const toggle = useCallback(() => onToggle(serverId), [onToggle, serverId]);
  const filterActive = filter.trim().length > 0;
  const parts: string[] = [];
  if (status !== "online") parts.push(status);
  if (!filterActive) parts.push(workspaces.length === 1 ? "1 workspace" : `${workspaces.length} workspaces`);
  const empty = workspaces.length === 0;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${collapsed ? "Expand" : "Collapse"} ${label}`}
        onPress={toggle}
      >
        <Heading title={`${collapsed ? "+" : "-"} ${label}`} detail={parts.join(" · ")} view={view} />
      </Pressable>
      {collapsed ? null : (
        <View>
          {empty ? (
            <Text
              style={{
                color: view.theme.colors.foregroundMuted,
                fontSize: 11,
                paddingHorizontal: 12,
                paddingBottom: 4,
              }}
            >
              No workspaces
            </Text>
          ) : (
            workspaces.map((workspace) => (
              <WorkspaceNode
                key={workspace.key}
                reference={workspace}
                filter={filter}
                view={view}
              />
            ))
          )}
        </View>
      )}
    </View>
  );
}
```

- [ ] **Step 2: Typecheck and commit**

Run: `npm run typecheck`, expect exit 0.

```bash
git add client/host-section.tsx
git commit -m "Add collapsible host section with status and count"
```

---

### Task 8: The view itself

**Files:**
- Modify: `index.client.tsx` (replace the Task 1 placeholder view)
- Create: `client/hosts-view.tsx`

**Interfaces:**
- Consumes: `orderHosts` from `shared/order`, `compareWorkspaces` from `shared/order`, `sections` and `toggleCollapsed` from `shared/preferences`, `HostSection` from `client/host-section`.
- Produces: `HostsView(view: PluginSidebarViewProps)`.

- [ ] **Step 1: Write the view**

Create `client/hosts-view.tsx`:

```tsx
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import {
  useHosts,
  useSettings,
  useWorkspaces,
  type PluginSidebarViewProps,
} from "@getpaseo/plugin/client";
import { compareWorkspaces, orderHosts } from "../shared/order";
import { sections, toggleCollapsed } from "../shared/preferences";
import { HostSection } from "./host-section";

export function HostsView(view: PluginSidebarViewProps) {
  const [filter, setFilter] = useState("");
  const hosts = useHosts();
  const settings = useSettings(sections);
  const groups = useWorkspaces({
    where: (workspace) => !workspace.background,
    orderBy: compareWorkspaces,
    groupBy: (workspace) => workspace.hostId,
  });
  const ordered = useMemo(() => orderHosts(hosts), [hosts]);
  const byHost = useMemo(
    () => new Map(groups.map((group) => [group.key, group.items])),
    [groups],
  );
  const unknown = useMemo(
    () => groups.filter((group) => !hosts.some((host) => host.serverId === group.key)),
    [groups, hosts],
  );
  const collapsed = settings.status === "ready" ? settings.values.collapsed : [];
  const onToggle = useCallback(
    (serverId: string) => {
      if (settings.status !== "ready") return;
      void settings.save(
        { collapsed: toggleCollapsed(settings.values.collapsed, serverId) },
        settings.revision,
      );
    },
    [settings],
  );
  const muted = useMemo(
    () => ({ color: view.theme.colors.foregroundMuted, fontSize: 11, padding: 12 }),
    [view.theme],
  );
  const input = useMemo(
    () => ({
      color: view.theme.colors.foreground,
      backgroundColor: view.theme.colors.surface1,
      borderColor: view.theme.colors.border,
      borderWidth: 1,
      borderRadius: 6,
      fontSize: 12,
      marginHorizontal: 12,
      marginTop: 8,
      paddingHorizontal: 8,
      paddingVertical: 4,
    }),
    [view.theme],
  );
  if (settings.status === "loading") return <Text style={muted}>Loading sections</Text>;
  if (settings.status === "error" || settings.status === "invalid") {
    return (
      <View>
        <Text style={muted}>{settings.error}</Text>
        <Pressable accessibilityRole="button" onPress={() => void settings.reload()}>
          <Text style={muted}>Retry</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <TextInput
        accessibilityLabel="Filter workspaces and agents"
        placeholder="Filter"
        placeholderTextColor={view.theme.colors.foregroundMuted}
        value={filter}
        onChangeText={setFilter}
        style={input}
      />
      <ScrollView>
        {ordered.map((host) => (
          <HostSection
            key={host.serverId}
            serverId={host.serverId}
            label={host.label}
            status={host.status}
            workspaces={byHost.get(host.serverId) ?? []}
            filter={filter}
            collapsed={collapsed.includes(host.serverId)}
            onToggle={onToggle}
            view={view}
          />
        ))}
        {unknown.map((group) => (
          <HostSection
            key={group.key}
            serverId={group.key}
            label={group.title ?? group.key}
            status="unknown"
            workspaces={group.items}
            filter={filter}
            collapsed={collapsed.includes(group.key)}
            onToggle={onToggle}
            view={view}
          />
        ))}
      </ScrollView>
    </View>
  );
}
```

- [ ] **Step 2: Wire the entry**

Replace `index.client.tsx` entirely:

```tsx
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { HostsView } from "./client/hosts-view";

export default function contribute(client: PluginClientContext) {
  const remove = client.addSidebarView({
    id: "hosts",
    title: "Hosts",
    description: "Workspaces and agents grouped by host",
    Component: HostsView,
  });
  return () => {
    void remove();
  };
}
```

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`
Expected: exit 0. `groups` must be `readonly Group<WorkspaceRef>[]`; the `groupBy` key in the query literal is what selects that overload.

- [ ] **Step 4: Run the whole suite**

Run: `npm test`
Expected: PASS, 27 tests.

- [ ] **Step 5: Commit**

```bash
git add index.client.tsx client/hosts-view.tsx
git commit -m "Group the sidebar by host, with a filter and remembered collapse"
```

---

### Task 9: Reload, verify in the app, write the package text

**Files:**
- Create: `README.md`, `LICENSE`
- Modify: `OVERVIEW.md` (replace the scaffold comment)

**Interfaces:**
- Consumes: everything above.
- Produces: an installed, selected, working sidebar view.

- [ ] **Step 1: Reload the plugin**

```bash
cd ~/Documents/paseo-sidebar-hosts && npm run typecheck && paseo plugin reload paseo-sidebar-hosts && paseo plugin ls --json
```

Expected: state `running`. On failure, read `paseo plugin logs paseo-sidebar-hosts`.

- [ ] **Step 2: Select the view**

In the Paseo app: Settings > Sidebar > Sidebar view > Hosts. This is a click in the desktop app and cannot be done from the CLI.

- [ ] **Step 3: Check the behaviour**

Walk the list and confirm each item:

* One section per configured host, online hosts first, each labelled as in Settings. If only the Mac appears while the app is connected to three hosts, the single install does not reach the others: install the same directory on the other daemons with `paseo --host <endpoint> plugin install <path>` and re-check. The documentation says the view renders once across connected hosts, so expect one list, not three.
* Workspaces under the right host, pinned ones first, with project and indicator on the second line.
* Agents nested under their workspace, newest activity first, helper and background agents absent.
* Typing in the filter narrows across every host, keeps a workspace whose agent matches, and hides the rest.
* Collapsing a host survives quitting and reopening the app.
* A disconnected host still shows its heading with its status.
* Clicking a workspace and an agent opens the right one.
* Readable in both light and dark themes.

- [ ] **Step 4: Write the licence and the two descriptions**

Fetch the Apache-2.0 text into `LICENSE`:

```bash
curl -fsSL https://www.apache.org/licenses/LICENSE-2.0.txt -o LICENSE
```

`OVERVIEW.md` replaces the scaffold comment and follows the rules that comment sets out: what it does first, then anything not obvious, then setup, then limits. No installation commands, no badges, no em dashes. Roughly:

```markdown
# Sidebar by host

Groups the Paseo sidebar by host. Every configured host gets a section, with that host's
workspaces inside it and each workspace's agents nested underneath, so work on several
machines is visible at once instead of one host at a time.

A filter above the list narrows workspaces and agents across all hosts. A workspace stays
visible when one of its agents matches. Host sections collapse, and the collapsed set is
remembered per device.

Hosts are ordered with the online ones first, then by label. Workspaces are ordered pinned
first, then by most recent prompt. Background workspaces and helper agents are hidden.

Needs Paseo 0.18.2 or newer. It reads workspaces, agents and hosts through the plugin API
and sends nothing anywhere. Selecting a sidebar view replaces the built-in list, so pinning,
archiving, multi-select and drag reorder are not available while it is active.
```

Create `README.md`:

```markdown
# paseo-sidebar-hosts

A [Paseo](https://paseo.sh) sidebar view that groups workspaces and agents by host.

Paseo's built-in sidebar groups by project or status and filters to one host at a time. This
view keeps every host on screen: one collapsible section per host, that host's workspaces
inside it, and each workspace's agents nested underneath.

## Install

    paseo plugin install solutian-dev/paseo-sidebar-hosts

Then pick it in Settings > Sidebar > Sidebar view > Hosts.

## Behaviour

* Filter above the list narrows workspaces and agents across all hosts. A workspace stays
  visible when one of its agents matches.
* Host sections collapse, remembered per device.
* Hosts: online first, then by label. Workspaces: pinned first, then most recent prompt.
* Background workspaces and helper agents are hidden.
* Selecting any plugin sidebar view replaces the built-in list, so pinning, archiving,
  multi-select and drag reorder are unavailable while this view is active.

Requires Paseo 0.18.2 or newer.

## Development

    npm install
    npm test
    npm run typecheck
    paseo plugin install /absolute/path/to/paseo-sidebar-hosts
    paseo plugin reload paseo-sidebar-hosts
    paseo plugin logs paseo-sidebar-hosts

## Licence

Apache-2.0. The row components are adapted from the `sidebar-views` example in
[getpaseo/paseo](https://github.com/getpaseo/paseo); see `NOTICE`.
```

Add a screenshot to the README only once there is a real one; do not leave an image link that resolves to nothing.

- [ ] **Step 5: Commit**

```bash
git add README.md LICENSE OVERVIEW.md
git commit -m "Add licence, registry overview and readme"
```

---

### Task 10: Publish the repository

**Files:** none in the working tree.

- [ ] **Step 1: Create the remote and push**

```bash
cd ~/Documents/paseo-sidebar-hosts
gh repo create solutian-dev/paseo-sidebar-hosts --public \
  --description "Paseo sidebar view that groups workspaces and agents by host" \
  --source . --remote origin --push
```

- [ ] **Step 2: Confirm**

Run: `gh repo view solutian-dev/paseo-sidebar-hosts --json url,visibility`
Expected: public, with the expected URL. Confirm no commit carries a `Co-Authored-By` trailer: `git log --format='%b' | grep -c Co-Authored-By` must print `0`.

---

### Task 11: Record it in the vault

**Files:**
- Create: `~/Documents/solutian-vault/solutian/ops/paseo-sidebar-hosts.md`
- Modify: `~/Documents/solutian-vault/solutian/scripts/index.md`, `~/Documents/solutian-vault/log.md`

- [ ] **Step 1: Write the ops note**

Create `solutian/ops/paseo-sidebar-hosts.md`:

```markdown
# Paseo sidebar po hostovima

_Created: 2026-12-03_

Vlastiti Paseo plugin koji u sidebaru grupira workspaceove i agente po hostu. Built-in
sidebar grupira po projektu ili statusu i filtrira na jedan host, pa se s tri hosta
(Mac SOLWS02, Win11, VPS vmi3450897) nije vidjelo sve odjednom.

Repo: https://github.com/solutian-dev/paseo-sidebar-hosts, radna kopija
`~/Documents/paseo-sidebar-hosts`. Spec i plan su u `docs/` tog repoa.

## Stanje

| | |
|---|---|
| Plugin id | `paseo-sidebar-hosts`, view id `hosts` |
| Daemon | plugini uključeni na Macu 03.12.2026 (`pluginsEnabled: true` u `~/.paseo/config.json`) |
| Verzija | `@getpaseo/plugin` 0.18.2, `requirements.paseo >=0.18.2` |

## Rukovanje

```
paseo plugin install /Users/Tomislav/Documents/paseo-sidebar-hosts
paseo plugin reload paseo-sidebar-hosts
paseo plugin logs paseo-sidebar-hosts
paseo plugin ls
```

View se bira po klijentu: Settings > Sidebar > Sidebar view > Hosts. Odabir je lokalan za
aplikaciju, nije dio plugina, pa na Win11 i iPhoneu treba kliknuti isto.

## Što built-in lista ima, a ovaj view nema

Pin, arhiviranje, multi-select i drag reorder. Prva tri se mogu dodati preko
`paseo.workspaces.ref()`, drag ne: SDK ne nudi drag helpere. Plugin sidebar view zamjenjuje
cijeli sadržaj liste, to je cijena grupiranja.

## Pravila koja su se pokazala

Čitati instalirani `node_modules/@getpaseo/plugin/dist/**/*.d.ts`, ne primjere s
paseo.sh: primjeri u `main` koriste tokene koje objavljena verzija još ne nosi.
```

- [ ] **Step 2: Link it**

Add a line to `solutian/scripts/index.md` pointing at the new page, and an ingest line to `log.md`.

- [ ] **Step 3: Commit and push the vault**

```bash
git -C ~/Documents/solutian-vault add -A
git -C ~/Documents/solutian-vault commit -m "ops: paseo sidebar by host plugin"
git -C ~/Documents/solutian-vault push
```

---

### Task 12: Registry listing, follow-up

Only after the view has run for a few days and the README has a real screenshot.

- [ ] **Step 1: Read the current rules**

Fetch `https://paseo.sh/docs/plugins/publishing.md` and follow it. It governs the listing page, npm, Git and the registry; do not guess at the mechanics from this plan.

- [ ] **Step 2: Report what it needs**

If it requires an npm publish or a registry pull request, report the exact steps and any credential needed rather than improvising with Tomislav's accounts.
