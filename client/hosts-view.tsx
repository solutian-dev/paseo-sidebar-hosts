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
