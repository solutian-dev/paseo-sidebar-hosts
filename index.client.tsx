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
