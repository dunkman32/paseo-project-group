import type { ProjectRef } from "@getpaseo/plugin/client";

/** Window coordinates, as in a responder event's `pageX` and `pageY`. */
export interface DragController {
  start(project: ProjectRef, name: string, x: number, y: number): void;
  move(x: number, y: number): void;
  drop(x: number, y: number): void;
  cancel(): void;
}
