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
