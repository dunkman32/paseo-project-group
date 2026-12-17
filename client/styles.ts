import type { PluginTheme } from "@getpaseo/plugin";

export const STRIP_PADDING = 8;
export const TILE_GAP = 8;
export const PROJECT_GAP = 14;

export function makeStyles(theme: PluginTheme, compact: boolean) {
  const { colors } = theme;
  const sm = theme.fontSize?.sm ?? 12;
  const base = theme.fontSize?.base ?? 14;
  return {
    root: { flex: 1 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingLeft: 16,
      paddingRight: 12,
      paddingTop: 8,
      paddingBottom: 6,
    },
    headerTitle: {
      flex: 1,
      color: colors.foregroundMuted,
      fontSize: sm,
      lineHeight: 16,
      fontWeight: "500",
    },
    iconButton: {
      width: compact ? 32 : 22,
      height: compact ? 32 : 22,
      borderRadius: 6,
      alignItems: "center",
      justifyContent: "center",
    },
    pressed: { backgroundColor: colors.surface2 },
    hovered: { backgroundColor: colors.surface1 },
    active: { backgroundColor: colors.surface2 },
    tile: {
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 6,
      overflow: "hidden",
    },
    tileSelected: { borderColor: colors.foreground, borderWidth: 2 },
    tileDrop: { borderColor: colors.accent, borderWidth: 2, borderStyle: "solid" },
    tileDashed: { borderStyle: "dashed" },
    tilePressed: { opacity: 0.85 },
    tileLabel: {
      color: colors.foreground,
      fontSize: sm,
      lineHeight: 15,
      fontWeight: "500",
      textAlign: "center",
    },
    error: { color: colors.statusDanger, fontSize: sm, paddingHorizontal: 16, paddingTop: 6 },
    hint: { color: colors.foregroundMuted, fontSize: sm, paddingHorizontal: 16, paddingTop: 12 },
    list: { flex: 1, marginTop: 8 },
    listContent: { paddingHorizontal: 8, paddingBottom: 16 },
    projectBlock: { paddingBottom: PROJECT_GAP },
    projectHeader: {
      minHeight: compact ? 44 : 30,
      paddingLeft: 8,
      paddingRight: 12,
      marginBottom: 2,
      borderRadius: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    projectName: {
      flexShrink: 1,
      color: colors.foregroundMuted,
      fontSize: 13,
      lineHeight: 16,
      fontWeight: "500",
    },
    trailing: { marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 6 },
    workspaceRow: {
      minHeight: compact ? 40 : 30,
      paddingHorizontal: 8,
      marginBottom: 2,
      borderRadius: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    workspaceTitle: { flex: 1, color: colors.foreground, fontSize: base, lineHeight: 20 },
    status: { width: 16, height: 16, alignItems: "center", justifyContent: "center" },
    link: {
      minHeight: compact ? 36 : 24,
      paddingLeft: 8,
      borderRadius: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    linkText: { color: colors.foregroundMuted, fontSize: sm },
    ghost: {
      position: "absolute",
      left: 0,
      top: 0,
      maxWidth: 220,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.accent,
      backgroundColor: colors.surface2,
      opacity: 0.95,
      pointerEvents: "none",
    },
    ghostText: { color: colors.foreground, fontSize: sm },
    slotLine: {
      position: "absolute",
      left: 16,
      right: 16,
      height: 2,
      marginTop: -1,
      borderRadius: 1,
      backgroundColor: colors.accent,
      pointerEvents: "none",
    },
  } as const;
}

export type Styles = ReturnType<typeof makeStyles>;
