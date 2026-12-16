import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

const projectMember = z.object({ hostId: z.string(), projectId: z.string() });

const logo = z.discriminatedUnion("kind", [
  // A data URL of the image file the user chose.
  z.object({ kind: z.literal("image"), source: z.string().min(1) }),
  z.object({ kind: z.literal("project"), hostId: z.string(), projectId: z.string() }),
]);

const group = z.object({
  id: z.string(),
  name: z.string().min(1),
  logo: logo.nullable(),
  /** A palette swatch ID; null keeps the theme surface. */
  color: z.string().nullable().default(null),
  projects: z.array(projectMember),
});

export type ProjectMember = z.infer<typeof projectMember>;
export type GroupLogo = z.infer<typeof logo>;
export type Group = z.infer<typeof group>;

export const groupsSettings = defineSettings({
  id: "groups",
  scope: "host",
  version: 1,
  schema: z.object({ groups: z.array(group).default([]) }),
});

const viewPrefs = z.object({
  selectedGroupId: z.string().nullable().default(null),
  collapsedProjects: z.array(z.string()).default([]),
});

export type ViewPrefs = z.infer<typeof viewPrefs>;

export const viewSettings = defineSettings({
  id: "view",
  scope: "device",
  version: 1,
  schema: viewPrefs,
});
