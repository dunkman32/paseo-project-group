import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { PluginTheme, WorkspaceIndicator } from "@getpaseo/plugin";
import {
  useProject,
  useWorkspace,
  useWorkspaces,
  type PluginSidebarViewProps,
  type ProjectRef,
  type WorkspaceRef,
} from "@getpaseo/plugin/client";
import { Icon, ProjectIcon } from "@getpaseo/plugin/client/ui";
import type { DragController } from "./drag";
import type { Styles } from "./styles";

const VISIBLE_WORKSPACES = 7;
const DRAG_THRESHOLD = 6;

interface ProjectSectionProps {
  reference: ProjectRef;
  view: PluginSidebarViewProps;
  styles: Styles;
  collapsed: boolean;
  pointer: boolean;
  drag: DragController;
  onToggle(reference: ProjectRef): void;
}

export function ProjectSection(props: ProjectSectionProps) {
  const { reference, view, styles } = props;
  const name = useProject(reference, (project) => project.displayName);
  const workspaces = useWorkspaces({
    where: (item) =>
      item.project.key === reference.key && !item.background && item.archivingAt === null,
    orderBy: (a, b) =>
      (b.lastPromptAt ?? b.createdAt ?? "").localeCompare(a.lastPromptAt ?? a.createdAt ?? ""),
  });
  const [showAll, setShowAll] = useState(false);
  if (name === null) return null;
  const hidden = workspaces.length - VISIBLE_WORKSPACES;
  const shown = showAll ? workspaces : workspaces.slice(0, VISIBLE_WORKSPACES);
  return (
    <View style={styles.projectBlock}>
      <ProjectHeader {...props} name={name} />
      {props.collapsed ? null : (
        <>
          {shown.map((workspace) => (
            <WorkspaceRow key={workspace.key} reference={workspace} view={view} styles={styles} />
          ))}
          {hidden > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAll((value) => !value)}
              style={styles.link}
            >
              <Text style={styles.linkText}>{showAll ? "Show less" : `Show ${hidden} more`}</Text>
            </Pressable>
          ) : null}
          {workspaces.length === 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => view.navigation.openProject(reference)}
              style={styles.link}
            >
              <Icon name="Plus" size={12} color={view.theme.colors.foregroundMuted} />
              <Text style={styles.linkText}>New workspace</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
}

/**
 * Pointer layouts start a drag once the press moves past the threshold. Touch layouts start it
 * with a long press, because a plain move there scrolls the list.
 */
function ProjectHeader({
  reference,
  name,
  view,
  styles,
  collapsed,
  pointer,
  drag,
  onToggle,
}: ProjectSectionProps & { name: string }) {
  const [hovered, setHovered] = useState(false);
  // On web, a Pressable's hover ends when the pointer enters a Pressable nested in it.
  const [addHovered, setAddHovered] = useState(false);
  const showHover = hovered || addHovered;
  const start = useRef<{ x: number; y: number } | null>(null);
  const armed = useRef(false);
  // The Pressable's press-out and this view's grant can arrive in either order on a handoff.
  const handoff = useRef(false);
  const muted = view.theme.colors.foregroundMuted;
  return (
    <View
      onStartShouldSetResponderCapture={(event) => {
        start.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
        return false;
      }}
      onMoveShouldSetResponder={(event) => {
        if (!armed.current) {
          if (!pointer || start.current === null) return false;
          const moved =
            Math.abs(event.nativeEvent.pageX - start.current.x) +
            Math.abs(event.nativeEvent.pageY - start.current.y);
          if (moved < DRAG_THRESHOLD) return false;
        }
        handoff.current = true;
        return true;
      }}
      onResponderGrant={(event) => {
        if (!armed.current) drag.start(reference, name, event.nativeEvent.pageX, event.nativeEvent.pageY);
        armed.current = false;
        handoff.current = false;
      }}
      onResponderTerminationRequest={() => false}
      onResponderMove={(event) => drag.move(event.nativeEvent.pageX, event.nativeEvent.pageY)}
      onResponderRelease={(event) => drag.drop(event.nativeEvent.pageX, event.nativeEvent.pageY)}
      onResponderTerminate={() => drag.cancel()}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityState={{ expanded: !collapsed }}
        onPress={() => onToggle(reference)}
        onLongPress={(event) => {
          armed.current = true;
          drag.start(reference, name, event.nativeEvent.pageX, event.nativeEvent.pageY);
        }}
        onPressOut={() => {
          if (!armed.current || handoff.current) return;
          armed.current = false;
          drag.cancel();
        }}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        style={({ pressed }) => [
          styles.projectHeader,
          showHover ? styles.hovered : null,
          pressed ? styles.pressed : null,
        ]}
      >
        <ProjectIcon project={reference} size={16} />
        <Text numberOfLines={1} selectable={false} style={styles.projectName}>
          {name}
        </Text>
        <View style={styles.trailing}>
          {showHover || !pointer ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`New workspace in ${name}`}
              hitSlop={6}
              onPress={() => view.navigation.openProject(reference)}
              onHoverIn={() => setAddHovered(true)}
              onHoverOut={() => setAddHovered(false)}
            >
              <Icon name="Plus" size={14} color={muted} />
            </Pressable>
          ) : null}
          <Icon name={collapsed ? "ChevronRight" : "ChevronDown"} size={14} color={muted} />
        </View>
      </Pressable>
    </View>
  );
}

function WorkspaceRow({
  reference,
  view,
  styles,
}: {
  reference: WorkspaceRef;
  view: PluginSidebarViewProps;
  styles: Styles;
}) {
  const workspace = useWorkspace(reference, (item) => ({
    title: item.title ?? item.name,
    indicator: item.indicator,
  }));
  const [hovered, setHovered] = useState(false);
  if (workspace === null) return null;
  const active = view.active.workspace?.key === reference.key;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={workspace.title}
      onPress={() => view.navigation.openWorkspace(reference)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.workspaceRow,
        hovered ? styles.hovered : null,
        active || pressed ? styles.active : null,
      ]}
    >
      <View style={styles.status}>
        <StatusIndicator indicator={workspace.indicator} theme={view.theme} />
      </View>
      <Text numberOfLines={1} selectable={false} style={styles.workspaceTitle}>
        {workspace.title}
      </Text>
    </Pressable>
  );
}

function StatusIndicator({ indicator, theme }: { indicator: WorkspaceIndicator; theme: PluginTheme }) {
  const { colors } = theme;
  switch (indicator) {
    case "running":
      return (
        <ActivityIndicator
          size="small"
          color={colors.foregroundMuted}
          style={{ transform: [{ scale: 0.55 }] }}
        />
      );
    case "waiting":
      return <Icon name="Hourglass" size={12} color={colors.foregroundMuted} />;
    case "needs_input":
      return <Icon name="CircleAlert" size={12} color={colors.statusWarning} />;
    case "failed":
      return <Icon name="CircleX" size={12} color={colors.statusDanger} />;
    case "attention":
      return <Dot color={colors.accent} />;
    case "done":
      return <Dot color={colors.foregroundMuted} />;
  }
}

function Dot({ color }: { color: string }) {
  return <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />;
}
