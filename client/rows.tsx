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
import { formatLastActivity } from "../shared/time";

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
  // Deliberately not indicatorLabel: Paseo puts the agent's last activity line in it, which
  // makes a grouped sidebar unreadable. lastPromptAt is also the sort key, so the time on the
  // row explains the order of the list.
  const second = [workspace.projectDisplayName, formatLastActivity(workspace.lastPromptAt, new Date())]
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
