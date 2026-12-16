import type { RefObject } from "react";
import {
  Pressable,
  Text,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView as NativeScrollView,
} from "react-native";
import type { PluginTheme } from "@getpaseo/plugin";
import { Icon, ScrollView } from "@getpaseo/plugin/client/ui";
import type { Group } from "../shared/groups";
import { Logo } from "./logo";
import { swatchFor } from "./palette";
import { STRIP_PADDING, TILE_GAP, type Styles } from "./styles";

interface GroupStripProps {
  groups: readonly Group[];
  selectedId: string | null;
  dropId: string | null;
  dragging: boolean;
  tileWidth: number;
  tileHeight: number;
  pointer: boolean;
  theme: PluginTheme;
  styles: Styles;
  scrollRef: RefObject<NativeScrollView | null>;
  onScroll(event: NativeSyntheticEvent<NativeScrollEvent>): void;
  onContentSizeChange(width: number): void;
  onSelect(group: Group): void;
  onEdit(group: Group): void;
  onCreate(): void;
}

export function GroupStrip(props: GroupStripProps) {
  const { groups, tileWidth, tileHeight, styles, theme } = props;
  return (
    <ScrollView
      ref={props.scrollRef}
      horizontal
      showsHorizontalScrollIndicator={props.pointer}
      scrollEventThrottle={16}
      onScroll={props.onScroll}
      onContentSizeChange={(width) => props.onContentSizeChange(width)}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: STRIP_PADDING, gap: TILE_GAP }}
    >
      {groups.length === 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New group"
          onPress={props.onCreate}
          style={[styles.tile, styles.tileDashed, { width: tileWidth, height: tileHeight, gap: 4 }]}
        >
          <Icon name="Plus" size={16} color={theme.colors.foregroundMuted} />
          <Text style={styles.linkText}>New group</Text>
        </Pressable>
      ) : null}
      {groups.map((group) => {
        const swatch = swatchFor(group.color);
        const selected = group.id === props.selectedId;
        const dropping = group.id === props.dropId;
        const fill = swatch
          ? swatch.fill
          : selected || dropping
            ? theme.colors.surface2
            : theme.colors.surface1;
        return (
          <Pressable
            key={group.id}
            accessibilityRole="button"
            accessibilityLabel={group.name}
            accessibilityState={{ selected }}
            onPress={() => props.onSelect(group)}
            onLongPress={() => props.onEdit(group)}
            style={({ pressed }) => [
              styles.tile,
              { width: tileWidth, height: tileHeight, backgroundColor: fill },
              props.dragging ? styles.tileDashed : null,
              selected ? styles.tileSelected : null,
              dropping ? styles.tileDrop : null,
              pressed ? styles.tilePressed : null,
            ]}
          >
            <Logo
              logo={group.logo}
              size={Math.min(32, tileHeight - 20)}
              fallback={
                <Text
                  numberOfLines={2}
                  selectable={false}
                  style={[styles.tileLabel, swatch ? { color: swatch.text } : null]}
                >
                  {group.name}
                </Text>
              }
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
