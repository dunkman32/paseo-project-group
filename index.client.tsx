import type { PluginClientContext, PluginSidebarViewProps } from "@getpaseo/plugin/client";
import { DROP_SOUND } from "./client/drop-sound";
import { GroupsView } from "./client/view";

export default function contribute(client: PluginClientContext) {
  function playDropSound() {
    // Playback can be refused, e.g. by browser autoplay rules; the drop is saved either way.
    client.playAudio(DROP_SOUND).catch(() => {});
  }
  function GroupsSidebar(view: PluginSidebarViewProps) {
    return <GroupsView {...view} playDropSound={playDropSound} />;
  }
  const removeView = client.addSidebarView({
    id: "groups",
    title: "Project grouping",
    description: "Projects filtered by group tiles",
    Component: GroupsSidebar,
  });
  const removeCommand = client.addCommandCenterItem({
    id: "toggle-groups-view",
    title: "Toggle project grouping sidebar",
    icon: "LayoutGrid",
    keywords: ["groups", "sidebar", "tiles"],
    context: "global",
    async onSelect() {
      await client.sidebarView.toggle("groups");
    },
  });
  return async () => {
    await removeCommand();
    await removeView();
  };
}
