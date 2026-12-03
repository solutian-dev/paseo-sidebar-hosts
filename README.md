# paseo-sidebar-hosts

A [Paseo](https://paseo.sh) sidebar view that groups workspaces and agents by host.

Paseo's built-in sidebar groups by project or status and filters to one host at a time. This
view keeps every host on screen: one collapsible section per host, that host's workspaces
inside it, and each workspace's agents nested underneath.

## Install

    paseo plugin install git:solutian-dev/paseo-sidebar-hosts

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

Follow the type declarations in `node_modules/@getpaseo/plugin/dist`, not the examples on
paseo.sh: the examples in `getpaseo/paseo@main` use API that the released package does not
ship yet.

## Licence

Apache-2.0. The row components are adapted from the `sidebar-views` example in
[getpaseo/paseo](https://github.com/getpaseo/paseo); see `NOTICE`.
