# Sidebar grouped by host

Design spec, 2026-12-03. Plugin id `paseo-sidebar-hosts`.

Written in English: the repository is public and the plugin is meant for the Paseo registry.

## Problem

Paseo's built-in sidebar groups workspaces by project or by status, and filters to one host
at a time through the "All hosts" host filter. With three configured hosts (Mac `SOLWS02`,
a Windows box, and the Contabo VPS `vmi3450897`) there is no way to see every workspace and
agent at once, grouped by the machine it runs on. Host membership is visible only after
narrowing the sidebar to a single host.

## Decision

Build a plugin, not a core change.

`CONTRIBUTING.md` in `getpaseo/paseo` states that pull requests are closed by default, that
feature requests opened as issues are closed, and that specialized workflows belong in the
extension ecosystem. `addSidebarView` is the documented extension point and covers the need
without touching core.

## Scope

In scope:

* Host sections, each listing that host's workspaces with their agents nested one level.
* A name filter across all sections.
* Workspace status, taken from the daemon indicator.
* Collapsible host sections, remembered per device.

Out of scope, lost by replacing the built-in list:

* Pin, archive, multi-select. Reachable later through `paseo.workspaces.ref()`.
* Drag reorder. The SDK exposes no drag helpers, so this cannot be rebuilt.
* The "Show background" toggle. Background workspaces and helper agents are hidden.
* Project as a tree level, and subagent trees. Project name shows as a muted detail instead.

## Verified contract

Read from `@getpaseo/plugin@0.18.2` type declarations, not from the website examples. The
examples in `main` already use tokens that 0.18.2 does not ship, so the installed `.d.ts`
is the source of truth.

| API | Shape that matters here |
| --- | --- |
| `addSidebarView` | `{ id, title, description?, Component }` |
| `PluginSidebarViewProps` | `theme`, `layout { compact, platform }`, `active { workspace, agent }`, `navigation { openWorkspace, openAgent, openTerminal, openProject }`, `dismiss()` |
| `PluginTheme.colors` | `surface0`, `surface1`, `surface2`, `border`, `foreground`, `foregroundMuted`, `accent`, `accentForeground`, `statusSuccess`, `statusWarning`, `statusDanger` |
| `useHosts()` | `{ serverId, label, status: "idle" \| "connecting" \| "online" \| "offline" \| "error" }[]` |
| `Query<Snapshot>` | `{ hosts?, where?, orderBy?, groupBy? }`; `groupBy` returns a key, a `{ key, title?, color? }` descriptor, or an array of either |
| Grouped result | `{ key, title, color, items }` |
| `PluginWorkspaceSnapshot` | `hostId`, `ref`, `title`, `name`, `indicator`, `indicatorLabel`, `background`, `pinnedAt`, `labels`, `branch`, `lastPromptAt`, `projectDisplayName`, `project`, `parentAgent` |
| `PluginAgentSnapshot` | `hostId`, `ref`, `workspace`, `parentAgent`, `title`, `provider`, `status`, `backgroundWork.count`, `background`, `lastActivityAt`, `requiresAttention` |

Two consequences:

1. `hostId` sits on the snapshot, not only on the ref. One query with `groupBy: (w) => w.hostId`
   replaces one query per host, so the view holds a single subscription.
2. `projectDisplayName` sits on the workspace snapshot, so the project detail line needs no
   projects query.

## Architecture

Client-only plugin. No `index.server.ts`, no RPC, no network, no filesystem access.

```
index.client.tsx          addSidebarView({ id: "hosts", title: "Hosts", Component: HostsView })
client/hosts-view.tsx     filter input, host order, one section per host
client/host-section.tsx   heading with label and status, collapse, that host's workspaces
client/workspace-node.tsx workspace row plus its agents, decides its own visibility
client/rows.tsx           WorkspaceRow, AgentRow, Heading, status dot
shared/filter.ts          pure helpers, unit tested
shared/preferences.ts     defineSettings, device scope, collapsed section keys
```

Data flow:

```
useWorkspaces({ where: (w) => !w.background, orderBy: compareWorkspaces, groupBy: (w) => w.hostId })
  -> Group<WorkspaceRef>[] keyed by hostId
useHosts()
  -> render order, labels, status
```

Sections render from `useHosts()` and look up their group by `serverId`, so a host with no
workspaces, or one that is offline, still gets a heading. A group whose host is no longer in
`useHosts()` renders under its raw id rather than disappearing.

Inside a section, each workspace mounts a `WorkspaceNode` that queries its own agents:

```
useAgents({
  hosts: [workspace.hostId],
  where: (a) => a.workspace.key === ref.key && !a.parentAgent && !a.background
                && (workspaceMatches || matchesFilter(filter, [a.title, a.provider])),
  orderBy: ["lastActivityAt", "desc"],
})
```

The node renders `null` when the filter is active, the workspace title does not match, and no
agent matches. Filtering therefore lives in the node, not in the grouped workspaces query,
because that query cannot see agent titles. With a few dozen workspaces the extra mounts are
cheap; if that changes, the fallback is a per host agents query plus an in memory index.

One consequence: a host section cannot know how many of its rows survived the filter, so while
filtering a host with no matches keeps its heading with nothing under it rather than disappearing.
Lifting that decision to the section would need the nodes to report visibility upward, which is not
worth the state plumbing for a cosmetic gain. The muted "No workspaces" line stays reserved for a
host that genuinely has none.

Host order: online hosts first, then the rest, each alphabetically by label. A sidebar view
receives no "this is me" flag (`PluginHostProps.host` is given to sidebar items, not views),
so self cannot be pinned to the top without guessing.

Workspace order inside a section: pinned first, then most recent prompt, then name. Pinning
stays visible even though the plugin offers no pin action.

The workspace row shows the title over the project name only. `indicatorLabel` is left out: it
carries the agent's last activity line, which is the one thing that made the grouped list
unreadable in practice. Status survives as the dot.

Rows are adapted from `plugin-examples/sidebar-views/client/rows.tsx` in `getpaseo/paseo`,
Apache-2.0, recorded in `NOTICE`. Metrics follow the documented sidebar density: 28px minimum
row height, 12px horizontal padding, 12pt primary label at 16pt line height, 11pt detail.
Selection uses `surface2` against `view.active`. The status dot maps `indicator` to
`statusDanger` for `failed`, `statusWarning` for `needs_input` and `attention`,
`statusSuccess` for `running`, and `foregroundMuted` for `done`.

Collapse state is a device scoped settings document, `collapsed: string[]` of server ids.
`useSettings` loading and error states render a muted line with a reload action rather than
an empty sidebar.

## Pure logic, unit tested

* `matchesFilter(query, candidates)`: case and diacritic insensitive, trimmed, empty query matches everything.
* `orderHosts(hosts)`: online first, then by label, stable.
* `toggleCollapsed(list, key)`: add or remove, no duplicates.
* `compareWorkspaces(a, b)`: pinned, then `lastPromptAt` descending, then `name`.
* `indicatorColor(indicator, colors)`: the mapping above.

## Testing

1. `vitest` over `shared/`, written before the implementation.
2. `npm run typecheck`.
3. In the app: three sections appear, filter narrows across hosts, collapse survives a restart,
   an offline host still shows, clicking a workspace and an agent opens the right thing, and
   the view reads correctly in both light and dark themes.

A stub view that only prints `useHosts()` goes first, before any tree code, to confirm that a
plugin installed on the Mac daemon alone sees all three hosts.

## Install

`pluginsEnabled` was set to `true` on the Mac daemon on 2026-12-03. Then
`paseo plugin install /Users/Tomislav/Documents/paseo-sidebar-hosts`, and in the app
Settings > Sidebar > Sidebar view > Hosts. Iteration is `npm run typecheck` followed by
`paseo plugin reload paseo-sidebar-hosts`, with `paseo plugin logs paseo-sidebar-hosts` for
output.

## Repository

`~/Documents/paseo-sidebar-hosts`, public under the `solutian-dev` GitHub organisation,
Apache-2.0, `NOTICE` for the adapted rows. Registry publishing is the last step, following
the plugin publishing documentation.

## Risks

| Risk | Handling |
| --- | --- |
| A single Mac side install may not see the other hosts' entities | Probe before building. Fallback is installing on all three daemons; the documentation states the view renders once across connected hosts |
| Plugins run trusted and unsandboxed | Own code, client only, no network or filesystem use |
| Young SDK, website examples ahead of the released package | Pin `@getpaseo/plugin` 0.18.2, set `requirements.paseo` to `>=0.18.2`, follow the installed declarations |
| Replacing the list drops built-in extras | Listed under Scope, out of scope. Pin and archive can return later through the reference API |
