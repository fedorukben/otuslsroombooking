import type * as THREE from "three";

export type Side = "N" | "S" | "W" | "E";

/** Everything the viewer needs to show one room. Coordinates are metres: x west→east, y up, z north→south. */
export interface RoomModel {
  /** Room width (x) and depth (z) in metres. */
  width: number;
  depth: number;
  /** One-line size summary shown above the model. */
  summary: string;
  /** Builds the room into `scene`. Wall meshes go into the matching group so they can fade when they block the view. */
  build: (scene: THREE.Scene, walls: Record<Side, THREE.Group>) => void;
  /** Floating labels: text and the point they point at. */
  labels: [string, number, number, number][];
  /** Camera presets: [camera position, look-at target]. The first is the starting view. */
  views: { id: string; label: string; pos: [number, number, number]; target: [number, number, number] }[];
  /** Colour key under the model. */
  key: [string, string][];
  /** "What's in the room" list. */
  inventory: string[];
  /** How accurate the model is. */
  accuracy: string;
}
