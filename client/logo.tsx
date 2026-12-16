import { useState, type ReactNode } from "react";
import { Image } from "react-native";
import { useProjects } from "@getpaseo/plugin/client";
import { ProjectIcon } from "@getpaseo/plugin/client/ui";
import type { GroupLogo } from "../shared/groups";

interface LogoProps {
  logo: GroupLogo | null;
  size: number;
  fallback: ReactNode;
}

export function Logo({ logo, size, fallback }: LogoProps) {
  if (logo === null) return fallback;
  if (logo.kind === "project") {
    return (
      <ProjectLogo hostId={logo.hostId} projectId={logo.projectId} size={size} fallback={fallback} />
    );
  }
  return <ImageLogo key={logo.source} uri={logo.source} size={size} fallback={fallback} />;
}

function ProjectLogo({
  hostId,
  projectId,
  size,
  fallback,
}: {
  hostId: string;
  projectId: string;
  size: number;
  fallback: ReactNode;
}) {
  const matches = useProjects({
    where: (item) => item.hostId === hostId && item.ref.id === projectId,
  });
  if (matches.length === 0) return fallback;
  return <ProjectIcon project={matches[0]} size={size} />;
}

function ImageLogo({ uri, size, fallback }: { uri: string; size: number; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return (
    <Image
      source={{ uri }}
      style={{ width: size, height: size }}
      resizeMode="contain"
      onError={() => setFailed(true)}
    />
  );
}
