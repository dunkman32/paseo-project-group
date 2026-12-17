# Project grouping

A Paseo plugin that groups projects into tiles at the top of the sidebar. Select a tile to filter the project list. Drag a project onto a tile to add it to that group.

Requires Paseo 0.21.3 or later.

![Project grouping sidebar](assets/screenshot-sidebar.png)

## Install

```bash
paseo plugin install git:dunkman32/paseo-project-group
paseo plugin ls project-grouping
```

Select **Project grouping** in **Settings → Sidebar → Sidebar view**. The Command Center command **Toggle project grouping sidebar** switches between this view and the default view.

## Usage

- **New group:** the **+** button above the tiles.
- **Add a project:** drag its row onto a tile. On touch screens, long-press the row first.
- **Filter:** select a tile. Select it again to show all projects.
- **Reorder:** select a tile, then drag a project up or down its list.
- **Edit:** long-press a tile, or select it and use the pencil button. Set the name, logo and background color, remove projects or delete the group.

A logo is a project's icon or an image file up to 512 KB. Without a logo the tile shows the group name.

## Development

```bash
pnpm install
pnpm run typecheck
paseo plugin install "$PWD"
paseo plugin reload project-grouping
```
