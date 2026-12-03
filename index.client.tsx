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
