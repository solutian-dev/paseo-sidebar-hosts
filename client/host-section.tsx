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
  todayOnly,
  collapsed,
  onToggle,
  view,
}: {
  label: string;
  status: string;
  serverId: string;
  workspaces: readonly WorkspaceRef[];
  filter: string;
  todayOnly: boolean;
  collapsed: boolean;
  onToggle: (serverId: string) => void;
  view: PluginSidebarViewProps;
}) {
  const toggle = useCallback(() => onToggle(serverId), [onToggle, serverId]);
  const narrowed = filter.trim().length > 0 || todayOnly;
  const parts: string[] = [];
  if (status !== "online") parts.push(status);
  if (!narrowed) {
    parts.push(workspaces.length === 1 ? "1 workspace" : `${workspaces.length} workspaces`);
  }
  const empty = workspaces.length === 0;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${collapsed ? "Expand" : "Collapse"} ${label}`}
        onPress={toggle}
      >
        <Heading
          title={`${collapsed ? "+" : "-"} ${label}`}
          detail={parts.join(" · ")}
          view={view}
        />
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
                todayOnly={todayOnly}
                view={view}
              />
            ))
          )}
        </View>
      )}
    </View>
  );
}
