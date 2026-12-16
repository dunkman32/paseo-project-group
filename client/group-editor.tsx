import { useMemo, useState, type ReactNode } from "react";
import { Pressable, Text, View, type StyleProp, type TextStyle } from "react-native";
import type { PluginTheme } from "@getpaseo/plugin";
import { useProject, useProjects, type ProjectRef } from "@getpaseo/plugin/client";
import { Icon, Modal, ProjectIcon, ScrollView, TextInput } from "@getpaseo/plugin/client/ui";
import type { Group, GroupLogo, ProjectMember } from "../shared/groups";
import { Logo } from "./logo";
import { PALETTE, swatchFor } from "./palette";
import { canPickFile, pickImageFile } from "./web";

export interface Editing {
  group: Group | null;
}

interface GroupEditorProps {
  editing: Editing | null;
  theme: PluginTheme;
  saveError: string | null;
  onClose(): void;
  onSave(group: Group): Promise<boolean>;
  onDelete(group: Group): Promise<boolean>;
}

export function GroupEditor({ editing, theme, onClose, ...actions }: GroupEditorProps) {
  return (
    <Modal
      title={editing?.group ? "Edit group" : "New group"}
      open={editing !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Modal.Content>
        {editing ? (
          <EditorForm
            key={editing.group?.id ?? "new"}
            group={editing.group}
            theme={theme}
            onClose={onClose}
            {...actions}
          />
        ) : null}
      </Modal.Content>
    </Modal>
  );
}

function newGroupId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function sameMember(a: ProjectMember, b: ProjectMember): boolean {
  return a.hostId === b.hostId && a.projectId === b.projectId;
}

function EditorForm({
  group,
  theme,
  saveError,
  onClose,
  onSave,
  onDelete,
}: Omit<GroupEditorProps, "editing"> & { group: Group | null }) {
  const { colors } = theme;
  const styles = useMemo(() => makeFormStyles(theme), [theme]);
  const [name, setName] = useState(group?.name ?? "");
  const [upload, setUpload] = useState<{ name: string; uri: string } | null>(
    group?.logo?.kind === "image" ? { name: "Image file", uri: group.logo.source } : null,
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [projectLogo, setProjectLogo] = useState<ProjectMember | null>(
    group?.logo?.kind === "project"
      ? { hostId: group.logo.hostId, projectId: group.logo.projectId }
      : null,
  );
  const [color, setColor] = useState<string | null>(group?.color ?? null);
  const [members, setMembers] = useState<ProjectMember[]>(group?.projects ?? []);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const projects = useProjects({ orderBy: "displayName" });

  const logo: GroupLogo | null = upload
    ? { kind: "image", source: upload.uri }
    : projectLogo
      ? { kind: "project", ...projectLogo }
      : null;
  const swatch = swatchFor(color);

  function chooseLogo(next: { upload?: typeof upload; project?: ProjectMember }) {
    setUpload(next.upload ?? null);
    setProjectLogo(next.project ?? null);
    setUploadError(null);
  }

  async function pickFile() {
    try {
      const picked = await pickImageFile();
      if (picked) chooseLogo({ upload: picked });
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : String(error));
    }
  }
  const memberRefs = members.map((member) => ({
    member,
    reference: projects.find(
      (project) => project.hostId === member.hostId && project.id === member.projectId,
    ),
  }));

  async function run(action: () => Promise<boolean>) {
    setBusy(true);
    const saved = await action();
    setBusy(false);
    if (saved) onClose();
  }

  return (
    <View style={{ gap: 16 }}>
      <View style={[styles.preview, swatch ? { backgroundColor: swatch.fill } : null]}>
        <Logo
          logo={logo}
          size={32}
          fallback={
            <Text
              numberOfLines={2}
              style={[styles.previewLabel, swatch ? { color: swatch.text } : null]}
            >
              {name.trim() || "Label"}
            </Text>
          }
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your workspace"
          placeholderTextColor={colors.foregroundMuted}
          autoFocus={group === null}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Logo</Text>
        <ScrollView horizontal style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
          <Chip selected={logo === null} onPress={() => chooseLogo({})} styles={styles}>
            <Icon name="Type" size={14} color={colors.foregroundMuted} />
            <Text style={styles.chipText}>Label</Text>
          </Chip>
          {canPickFile ? (
            <Chip selected={upload !== null} onPress={() => void pickFile()} styles={styles}>
              <Icon name="Upload" size={14} color={colors.foregroundMuted} />
              <Text numberOfLines={1} style={styles.chipText}>
                {upload ? upload.name : "Choose file"}
              </Text>
            </Chip>
          ) : null}
          {memberRefs.map(({ member, reference }) =>
            reference ? (
              <Chip
                key={reference.key}
                selected={projectLogo !== null && sameMember(projectLogo, member)}
                onPress={() => chooseLogo({ project: member })}
                styles={styles}
              >
                <ProjectIcon project={reference} size={16} />
                <ProjectName reference={reference} style={styles.chipText} />
              </Chip>
            ) : null,
          )}
        </ScrollView>
        {uploadError ? <Text style={styles.error}>{uploadError}</Text> : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Background</Text>
        <View style={styles.swatches}>
          <SwatchButton
            label="Default"
            fill={colors.surface1}
            selected={color === null}
            onPress={() => setColor(null)}
            styles={styles}
          >
            <Icon name="Ban" size={12} color={colors.foregroundMuted} />
          </SwatchButton>
          {PALETTE.map((item) => (
            <SwatchButton
              key={item.id}
              label={item.name}
              fill={item.fill}
              selected={color === item.id}
              onPress={() => setColor(item.id)}
              styles={styles}
            />
          ))}
        </View>
      </View>

      {members.length > 0 ? (
        <View style={styles.field}>
          <Text style={styles.label}>Projects</Text>
          {memberRefs.map(({ member, reference }) => (
            <View key={`${member.hostId}/${member.projectId}`} style={styles.memberRow}>
              {reference ? <ProjectIcon project={reference} size={16} /> : null}
              {reference ? (
                <ProjectName reference={reference} style={styles.memberName} />
              ) : (
                <Text style={[styles.memberName, { color: colors.foregroundMuted }]}>
                  {member.projectId}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove from group"
                hitSlop={6}
                onPress={() => {
                  setMembers(members.filter((item) => !sameMember(item, member)));
                  if (projectLogo && sameMember(projectLogo, member)) setProjectLogo(null);
                }}
              >
                <Icon name="X" size={14} color={colors.foregroundMuted} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {saveError ? <Text style={styles.error}>{saveError}</Text> : null}

      <View style={styles.actions}>
        {group ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => (confirmDelete ? void run(() => onDelete(group)) : setConfirmDelete(true))}
            style={styles.button}
          >
            <Text style={styles.dangerText}>{confirmDelete ? "Confirm delete" : "Delete"}</Text>
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.button}>
          <Text style={styles.buttonText}>Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={busy || name.trim() === ""}
          onPress={() =>
            void run(() =>
              onSave({
                id: group?.id ?? newGroupId(),
                name: name.trim(),
                logo,
                color,
                projects: members,
              }),
            )
          }
          style={[styles.button, styles.primary, name.trim() === "" ? { opacity: 0.5 } : null]}
        >
          <Text style={styles.primaryText}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ProjectName({ reference, style }: { reference: ProjectRef; style: StyleProp<TextStyle> }) {
  const name = useProject(reference, (project) => project.displayName);
  return (
    <Text numberOfLines={1} style={style}>
      {name}
    </Text>
  );
}

function Chip({
  selected,
  onPress,
  styles,
  children,
}: {
  selected: boolean;
  onPress(): void;
  styles: FormStyles;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : null]}
    >
      {children}
    </Pressable>
  );
}

function SwatchButton({
  label,
  fill,
  selected,
  onPress,
  styles,
  children,
}: {
  label: string;
  fill: string;
  selected: boolean;
  onPress(): void;
  styles: FormStyles;
  children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.swatchRing, selected ? styles.swatchRingSelected : null]}
    >
      <View style={[styles.swatchDot, { backgroundColor: fill }]}>{children}</View>
    </Pressable>
  );
}

function makeFormStyles(theme: PluginTheme) {
  const { colors } = theme;
  const sm = theme.fontSize?.sm ?? 12;
  const base = theme.fontSize?.base ?? 14;
  return {
    preview: {
      alignSelf: "center",
      width: 96,
      height: 60,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 6,
    },
    previewLabel: { color: colors.foreground, fontSize: sm, fontWeight: "500", textAlign: "center" },
    field: { gap: 8 },
    label: { color: colors.foregroundMuted, fontSize: sm },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      backgroundColor: colors.surface2,
      color: colors.foreground,
      fontSize: base,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    error: { color: colors.statusDanger, fontSize: sm },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipSelected: { borderColor: colors.accent, backgroundColor: colors.surface2 },
    chipText: { color: colors.foreground, fontSize: sm },
    swatches: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    swatchRing: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 2,
      borderColor: "transparent",
      alignItems: "center",
      justifyContent: "center",
    },
    swatchRingSelected: { borderColor: colors.foreground },
    swatchDot: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    memberRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 28 },
    memberName: { flex: 1, color: colors.foreground, fontSize: base },
    actions: { flexDirection: "row", alignItems: "center", gap: 8 },
    button: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
    buttonText: { color: colors.foreground, fontSize: base },
    dangerText: { color: colors.statusDanger, fontSize: base },
    primary: { backgroundColor: colors.accent },
    primaryText: { color: colors.accentForeground, fontSize: base, fontWeight: "500" },
  } as const;
}

type FormStyles = ReturnType<typeof makeFormStyles>;
