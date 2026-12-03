import { View } from "react-native";
import {
  useAgents,
  useWorkspace,
  type PluginSidebarViewProps,
  type WorkspaceRef,
} from "@getpaseo/plugin/client";
import { matchesFilter, shouldShowAgents, shouldShowWorkspace } from "../shared/filter";
import { isToday } from "../shared/time";
import { AgentRow, WorkspaceRow } from "./rows";

const indent = { paddingLeft: 12 } as const;

export function WorkspaceNode({
  reference,
  filter,
  todayOnly,
  view,
}: {
  reference: WorkspaceRef;
  filter: string;
  todayOnly: boolean;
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
  if (todayOnly && !isToday(workspace.lastPromptAt, new Date())) return null;
  if (!shouldShowWorkspace({ filterActive, titleMatches, matchingAgents: agents.length })) {
    return null;
  }
  const showAgents = shouldShowAgents({
    agentCount: agents.length,
    filterActive,
    titleMatches,
  });
  return (
    <View>
      <WorkspaceRow reference={reference} view={view} />
      {showAgents ? (
        <View style={indent}>
          {agents.map((agent) => (
            <AgentRow key={agent.key} reference={agent} view={view} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
