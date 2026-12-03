import { useCallback, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useMutation } from "@tanstack/react-query";
import {
  useAgent,
  usePaseo,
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
  const paseo = usePaseo();
  const workspace = useWorkspace(reference);
  const [hoverRow, setHoverRow] = useState(false);
  const [hoverAction, setHoverAction] = useState(false);
  const [held, setHeld] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const archive = useMutation({
    mutationFn: async () => {
      await paseo.workspaces.ref(reference).archive();
    },
  });
  const open = useCallback(
    () => view.navigation.openWorkspace(reference),
    [view.navigation, reference],
  );
  // Two deliberate presses, because the API has no way back from an archive.
  const act = useCallback(() => {
    if (confirming) {
      archive.mutate();
      return;
    }
    setConfirming(true);
  }, [confirming, archive]);
  const leaveAction = useCallback(() => {
    setHoverAction(false);
    setConfirming(false);
  }, []);
  const hold = useCallback(() => setHeld((value) => !value), []);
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
      flexDirection: "row" as const,
      alignItems: "center" as const,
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
  const armed = confirming || archive.isError;
  const revealed = hoverRow || hoverAction || held || armed || archive.isPending;
  const label = archive.isError
    ? "Failed"
    : archive.isPending
      ? "Archiving"
      : confirming
        ? "Sure?"
        : "Archive";
  return (
    <View style={container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${workspace.title ?? workspace.name}`}
        onPress={open}
        onLongPress={hold}
        onHoverIn={() => setHoverRow(true)}
        onHoverOut={() => setHoverRow(false)}
        style={{ ...rowStyle, flexShrink: 1, flexGrow: 1 }}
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
      {revealed ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            confirming
              ? `Confirm archiving ${workspace.title ?? workspace.name}`
              : `Archive ${workspace.title ?? workspace.name}`
          }
          disabled={archive.isPending}
          onPress={act}
          onHoverIn={() => setHoverAction(true)}
          onHoverOut={leaveAction}
          style={{ paddingHorizontal: 10, paddingVertical: 6, flexShrink: 0 }}
        >
          <Text
            style={{
              color: armed ? view.theme.colors.statusDanger : view.theme.colors.foregroundMuted,
              fontSize: 11,
            }}
          >
            {label}
          </Text>
        </Pressable>
      ) : null}
    </View>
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
