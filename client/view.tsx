import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, Text, View, type ScrollView as NativeScrollView } from "react-native";
import type { PluginTheme } from "@getpaseo/plugin";
import {
  useProjects,
  useSettings,
  type PluginSidebarViewProps,
  type ProjectRef,
} from "@getpaseo/plugin/client";
import { Icon, Loading, ProjectIcon, ScrollView, useToast } from "@getpaseo/plugin/client/ui";
import {
  groupsSettings,
  viewSettings,
  type Group,
  type ProjectMember,
  type ViewPrefs,
} from "../shared/groups";
import type { DragController } from "./drag";
import { GroupEditor, type Editing } from "./group-editor";
import { ProjectSection } from "./projects";
import { GroupStrip } from "./strip";
import { makeStyles, STRIP_PADDING, TILE_GAP, type Styles } from "./styles";

const AUTO_SCROLL_EDGE = 28;
const AUTO_SCROLL_STEP = 10;

interface Dragged {
  project: ProjectRef;
  name: string;
}

function memberOf(member: ProjectMember, project: ProjectRef): boolean {
  return member.hostId === project.hostId && member.projectId === project.id;
}

function projectKey(project: ProjectRef): string {
  return `${project.hostId}/${project.id}`;
}

export function GroupsView({
  playDropSound,
  ...view
}: PluginSidebarViewProps & { playDropSound(): void }) {
  const groups = useSettings(groupsSettings);
  const prefs = useSettings(viewSettings);
  const styles = useMemo(
    () => makeStyles(view.theme, view.layout.compact),
    [view.theme, view.layout.compact],
  );
  if (groups.status === "loading" || prefs.status === "loading") return <Loading />;
  if (groups.status !== "ready") return <SettingsProblem state={groups} styles={styles} />;
  if (prefs.status !== "ready") return <SettingsProblem state={prefs} styles={styles} />;
  return (
    <Groups
      view={view}
      styles={styles}
      groups={groups.values.groups}
      prefs={prefs.values}
      saveError={groups.saveError ?? prefs.saveError}
      saveGroups={(next) => groups.save({ groups: next }, groups.revision)}
      savePrefs={(next) => prefs.save(next, prefs.revision)}
      playDropSound={playDropSound}
    />
  );
}

interface GroupsProps {
  view: PluginSidebarViewProps;
  styles: Styles;
  groups: Group[];
  prefs: ViewPrefs;
  saveError: string | null;
  saveGroups(next: Group[]): Promise<boolean>;
  savePrefs(next: ViewPrefs): Promise<boolean>;
  playDropSound(): void;
}

function Groups({
  view,
  styles,
  groups,
  prefs,
  saveError,
  saveGroups,
  savePrefs,
  playDropSound,
}: GroupsProps) {
  const { theme, layout } = view;
  const pointer = layout.platform === "web" && !layout.compact;
  const toast = useToast();
  const projects = useProjects({ orderBy: "displayName" });
  const selected = groups.find((group) => group.id === prefs.selectedGroupId) ?? null;
  const visible = useMemo(() => {
    const membersOf = (group: Group) =>
      group.projects.flatMap((member) => projects.filter((project) => memberOf(member, project)));
    if (selected) return membersOf(selected);
    const grouped = groups.flatMap(membersOf);
    return [...grouped, ...projects.filter((project) => !grouped.includes(project))];
  }, [projects, groups, selected]);

  const [stripWidth, setStripWidth] = useState(0);
  const tileWidth = Math.max(48, (stripWidth - 2 * STRIP_PADDING - 2 * TILE_GAP) / 3);
  const tileHeight = layout.compact ? 64 : 56;
  const [editing, setEditing] = useState<Editing | null>(null);

  const rootRef = useRef<View>(null);
  const stripRef = useRef<View>(null);
  const scrollRef = useRef<NativeScrollView>(null);
  const geometry = useRef({
    root: { x: 0, y: 0 },
    strip: { x: 0, y: 0, width: 0, height: 0 },
    scrollX: 0,
    contentWidth: 0,
    pointer: { x: 0, y: 0 },
  });
  const dragged = useRef<Dragged | null>(null);
  const dropTarget = useRef<Group | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [ghost] = useState(() => new Animated.ValueXY());
  const [dragging, setDragging] = useState<Dragged | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const latest = useRef({ groups, tileWidth, saveGroups, toast, playDropSound });
  useLayoutEffect(() => {
    latest.current = { groups, tileWidth, saveGroups, toast, playDropSound };
  });

  const measure = useCallback(() => {
    rootRef.current?.measureInWindow((x, y) => {
      geometry.current.root = { x, y };
    });
    stripRef.current?.measureInWindow((x, y, width, height) => {
      geometry.current.strip = { x, y, width, height };
    });
  }, []);

  const drag = useMemo<DragController>(() => {
    function groupAt(x: number, y: number): Group | null {
      const { strip, scrollX } = geometry.current;
      if (x < strip.x || x > strip.x + strip.width) return null;
      if (y < strip.y || y > strip.y + strip.height) return null;
      const { groups, tileWidth } = latest.current;
      const offset = x - strip.x + scrollX - STRIP_PADDING;
      if (offset < 0) return null;
      const index = Math.floor(offset / (tileWidth + TILE_GAP));
      if (index >= groups.length || offset - index * (tileWidth + TILE_GAP) > tileWidth) return null;
      return groups[index];
    }

    function hover(x: number, y: number) {
      const target = groupAt(x, y);
      if (target?.id === dropTarget.current?.id) return;
      dropTarget.current = target;
      setDropId(target ? target.id : null);
    }

    function place(x: number, y: number) {
      geometry.current.pointer = { x, y };
      const { root } = geometry.current;
      ghost.setValue({ x: x - root.x + 12, y: y - root.y - 12 });
      hover(x, y);
    }

    function autoScroll() {
      const { strip, pointer, scrollX, contentWidth } = geometry.current;
      if (pointer.y < strip.y - 16 || pointer.y > strip.y + strip.height + 16) return;
      const step =
        pointer.x < strip.x + AUTO_SCROLL_EDGE
          ? -AUTO_SCROLL_STEP
          : pointer.x > strip.x + strip.width - AUTO_SCROLL_EDGE
            ? AUTO_SCROLL_STEP
            : 0;
      const next = Math.min(Math.max(scrollX + step, 0), Math.max(contentWidth - strip.width, 0));
      if (next === scrollX) return;
      geometry.current.scrollX = next;
      scrollRef.current?.scrollTo({ x: next, animated: false });
      hover(pointer.x, pointer.y);
    }

    function stopTimer() {
      if (timer.current !== null) clearInterval(timer.current);
      timer.current = null;
    }

    function finish(): Dragged | null {
      stopTimer();
      const item = dragged.current;
      dragged.current = null;
      dropTarget.current = null;
      setDropId(null);
      setDragging(null);
      return item;
    }

    async function assign(item: Dragged, target: Group) {
      const { groups, saveGroups, toast, playDropSound } = latest.current;
      if (target.projects.some((member) => memberOf(member, item.project))) return;
      playDropSound();
      const member = { hostId: item.project.hostId, projectId: item.project.id };
      // A project belongs to one group: dropping it moves it.
      const next = groups.map((group) =>
        group.id === target.id
          ? { ...group, projects: [...group.projects, member] }
          : { ...group, projects: group.projects.filter((m) => !memberOf(m, item.project)) },
      );
      if (await saveGroups(next)) toast.show(`${item.name} → ${target.name}`, { variant: "success" });
    }

    return {
      start(project, name, x, y) {
        stopTimer();
        measure();
        dragged.current = { project, name };
        setDragging({ project, name });
        place(x, y);
        timer.current = setInterval(autoScroll, 16);
      },
      move: place,
      drop(x, y) {
        const target = groupAt(x, y);
        const item = finish();
        if (item && target) void assign(item, target);
      },
      cancel() {
        finish();
      },
    };
  }, [ghost, measure]);

  const toggleProject = (project: ProjectRef) => {
    const key = projectKey(project);
    const collapsed = prefs.collapsedProjects;
    void savePrefs({
      ...prefs,
      collapsedProjects: collapsed.includes(key)
        ? collapsed.filter((item) => item !== key)
        : [...collapsed, key],
    });
  };

  const saveGroup = (group: Group) =>
    saveGroups(
      groups.some((item) => item.id === group.id)
        ? groups.map((item) => (item.id === group.id ? group : item))
        : [...groups, group],
    );

  const deleteGroup = (group: Group) => saveGroups(groups.filter((item) => item.id !== group.id));

  const allEmpty = groups.length > 0 && groups.every((group) => group.projects.length === 0);

  return (
    <View ref={rootRef} onLayout={measure} style={styles.root}>
      <View style={styles.header}>
        <Text numberOfLines={1} style={styles.headerTitle}>
          {selected ? selected.name : "All projects"}
        </Text>
        {selected ? (
          <HeaderButton
            icon="Pencil"
            label={`Edit ${selected.name}`}
            onPress={() => setEditing({ group: selected })}
            theme={theme}
            styles={styles}
          />
        ) : null}
        <HeaderButton
          icon="Plus"
          label="New group"
          onPress={() => setEditing({ group: null })}
          theme={theme}
          styles={styles}
        />
      </View>
      <View
        ref={stripRef}
        onLayout={(event) => {
          setStripWidth(event.nativeEvent.layout.width);
          measure();
        }}
      >
        <GroupStrip
          groups={groups}
          selectedId={selected ? selected.id : null}
          dropId={dropId}
          dragging={dragging !== null}
          tileWidth={tileWidth}
          tileHeight={tileHeight}
          pointer={pointer}
          theme={theme}
          styles={styles}
          scrollRef={scrollRef}
          onScroll={(event) => {
            geometry.current.scrollX = event.nativeEvent.contentOffset.x;
          }}
          onContentSizeChange={(width) => {
            geometry.current.contentWidth = width;
          }}
          onSelect={(group) =>
            void savePrefs({
              ...prefs,
              selectedGroupId: group.id === prefs.selectedGroupId ? null : group.id,
            })
          }
          onEdit={(group) => setEditing({ group })}
          onCreate={() => setEditing({ group: null })}
        />
      </View>
      {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
      {allEmpty ? <Text style={styles.hint}>Drag a project onto a tile.</Text> : null}
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        scrollEnabled={pointer || dragging === null}
      >
        {visible.map((project) => (
          <ProjectSection
            key={project.key}
            reference={project}
            view={view}
            styles={styles}
            pointer={pointer}
            drag={drag}
            collapsed={prefs.collapsedProjects.includes(projectKey(project))}
            onToggle={toggleProject}
          />
        ))}
        {selected && visible.length === 0 ? (
          <Text style={styles.hint}>No projects. Tap the tile to show all.</Text>
        ) : null}
      </ScrollView>
      {dragging ? (
        <Animated.View style={[styles.ghost, { transform: ghost.getTranslateTransform() }]}>
          <ProjectIcon project={dragging.project} size={14} />
          <Text numberOfLines={1} style={styles.ghostText}>
            {dragging.name}
          </Text>
        </Animated.View>
      ) : null}
      <GroupEditor
        editing={editing}
        theme={theme}
        saveError={saveError}
        onClose={() => setEditing(null)}
        onSave={saveGroup}
        onDelete={deleteGroup}
      />
    </View>
  );
}

function HeaderButton({
  icon,
  label,
  onPress,
  theme,
  styles,
}: {
  icon: string;
  label: string;
  onPress(): void;
  theme: PluginTheme;
  styles: Styles;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
    >
      <Icon name={icon} size={14} color={theme.colors.foregroundMuted} />
    </Pressable>
  );
}

function SettingsProblem({
  state,
  styles,
}: {
  state: { status: string; error: string; reload(): Promise<void>; reset(): Promise<boolean> };
  styles: Styles;
}) {
  return (
    <View style={styles.root}>
      <Text style={styles.error}>{state.error}</Text>
      <Pressable accessibilityRole="button" onPress={() => void state.reload()} style={styles.link}>
        <Text style={styles.linkText}>Reload</Text>
      </Pressable>
      {state.status === "invalid" ? (
        <Pressable accessibilityRole="button" onPress={() => void state.reset()} style={styles.link}>
          <Text style={styles.linkText}>Reset groups (deletes all groups)</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
