import * as THREE from "three";
import type { RoomModel, Side } from "./types";

/** Learning Lab, SHA 223. Built from the 2D floor plan and photos; sizes are visual estimates. */
const RW = 7.2, RD = 8.8, CH = 3.0, T = 0.12, CX = RW / 2, CZ = RD / 2;

function build(scene: THREE.Scene, walls: Record<Side, THREE.Group>) {
  const M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 });
  const mat = {
    wall: M(0xf3f1ea), table: M(0xe2c48f), leg: M(0xf5f5f2), chair: M(0x2f6fd6), chairDark: M(0x1f4fa8), spare: M(0xa3a8ae),
    metal: M(0x9aa0a6), store: M(0xc9ccd1), white: M(0xfbfbf8), black: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 }),
    wood: M(0xb5763f), concrete: M(0x9b978e), lectern: M(0x3f4247), bin: M(0x8d9399), recycle: M(0x2f6fd6), frame: M(0x6b6f74),
    glass: new THREE.MeshStandardMaterial({ color: 0x9fd3f2, transparent: true, opacity: 0.35, roughness: 0.1 }),
    shade: new THREE.MeshStandardMaterial({ color: 0x2c3a4a, transparent: true, opacity: 0.7 }),
    poster: M(0x2c5aa0), sign: M(0x8fb3e0),
  };

  // Floor: charcoal carpet tiles
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#3d4049"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#4a4d56"; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(RW, RD);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(CX, 0, CZ); floor.receiveShadow = true; scene.add(floor);
  const base = new THREE.Mesh(new THREE.BoxGeometry(RW + 2 * T + 0.6, 0.1, RD + 2 * T + 0.6), M(0xcfd6da));
  base.position.set(CX, -0.051, CZ); scene.add(base);

  function B(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material, parent: THREE.Object3D = scene, shadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.castShadow = shadow; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }

  // North (front) wall: whiteboard with poster, TV, clock
  B(-T, RW + T, 0, CH, -T, 0, mat.wall, walls.N);
  B(0.95, 3.25, 0.9, 2.1, 0, 0.03, mat.frame, walls.N); B(0.98, 3.22, 0.93, 2.07, 0.03, 0.035, mat.white, walls.N);
  B(1.02, 1.62, 1.45, 2.02, 0.035, 0.04, mat.poster, walls.N);
  B(3.4, 5.0, 1.15, 2.05, 0, 0.06, mat.black, walls.N);
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 32), mat.white);
  clock.rotation.x = Math.PI / 2; clock.position.set(4.2, 2.5, 0.03); walls.N.add(clock);
  // South (rear) wall: second whiteboard
  B(-T, RW + T, 0, CH, RD, RD + T, mat.wall, walls.S);
  B(1.95, 5.5, 0.9, 2.1, RD - 0.03, RD, mat.frame, walls.S); B(1.98, 5.47, 0.93, 2.07, RD - 0.035, RD - 0.03, mat.white, walls.S);
  // West (window) wall: piers, glazing and shades
  const west: [number, number, string][] = [[0, 0.4, "s"], [0.4, 1.4, "shade"], [1.4, 2.4, "s"], [2.4, 3.8, "shade"], [3.8, 4.5, "s"], [4.5, 6.6, "glass"], [6.6, RD, "s"]];
  for (const [a, b, k] of west) {
    if (k === "s") { B(-T, 0, 0, CH, a === 0 ? -T : a, b === RD ? RD + T : b, mat.wall, walls.W); continue; }
    B(-T, 0, 0, 0.08, a, b, mat.frame, walls.W); B(-T, 0, CH - 0.08, CH, a, b, mat.frame, walls.W);
    B(-0.08, -0.04, 0.08, CH - 0.08, a, b, mat.glass, walls.W, false);
    if (k === "shade") B(-0.03, -0.01, 1.0, CH - 0.08, a + 0.02, b - 0.02, mat.shade, walls.W, false);
    for (let z = a; z <= b + 0.001; z += (b - a) / Math.max(1, Math.round((b - a) / 1.05))) B(-T, 0, 0, CH, z - 0.025, z + 0.025, mat.frame, walls.W);
  }
  // East (corridor) wall: doors, sidelights, headers
  const DH = 2.15;
  const east: [number, number, string][] = [[-T, 0.15, "s"], [0.15, 1.05, "door"], [1.05, 1.65, "glass"], [1.65, 6.75, "s"], [6.75, 7.4, "glass"], [7.4, 8.4, "door"], [8.4, RD + T, "s"]];
  for (const [a, b, k] of east) {
    if (k === "s") { B(RW, RW + T, 0, CH, a, b, mat.wall, walls.E); continue; }
    B(RW, RW + T, DH, CH, a, b, mat.wall, walls.E);
    B(RW, RW + T, DH - 0.05, DH, a, b, mat.frame, walls.E);
    if (k === "glass") {
      B(RW + 0.04, RW + 0.08, 0, DH - 0.05, a, b, mat.glass, walls.E, false);
      B(RW, RW + T, 0, DH, a, a + 0.04, mat.frame, walls.E); B(RW, RW + T, 0, DH, b - 0.04, b, mat.frame, walls.E);
    }
  }
  B(RW + 0.02, RW + T + 0.02, DH + 0.05, DH + 0.2, 7.4, 8.4, mat.metal, walls.E); // auto-opener
  // Door leaves, open into the room
  B(6.3, 7.2, 0, 2.1, 0.15, 0.19, mat.wood); B(6.2, 7.2, 0, 2.1, 8.36, 8.4, mat.wood);

  // Column
  B(0, 0.35, 0, CH, 3.85, 4.45, mat.concrete);

  // Tables
  function table(x0: number, x1: number, z0: number, z1: number) {
    B(x0, x1, 0.72, 0.75, z0, z1, mat.table);
    for (const [lx, lz] of [[x0 + 0.04, z0 + 0.04], [x1 - 0.04, z0 + 0.04], [x0 + 0.04, z1 - 0.04], [x1 - 0.04, z1 - 0.04]]) B(lx - 0.02, lx + 0.02, 0, 0.72, lz - 0.02, lz + 0.02, mat.leg);
  }
  function group(x0: number, z0: number, segs: number) {
    for (let i = 0; i < segs; i++) for (let c = 0; c < 2; c++) table(x0 + 0.6 * c + 0.005, x0 + 0.6 * (c + 1) - 0.005, z0 + 1.5 * i + 0.005, z0 + 1.5 * (i + 1) - 0.005);
  }
  group(0.85, 1.5, 1); group(0.85, 3.3, 1); group(0.85, 5.1, 1); group(4.0, 1.8, 3);

  // Chairs: `back` is the side the backrest is on
  function chair(cx: number, cz: number, back: Side, grey = false) {
    const s = 0.23, seat = grey ? mat.spare : mat.chair;
    B(cx - s, cx + s, 0.43, 0.47, cz - s, cz + s, seat);
    const bk = { W: [cx - s, cx - s + 0.04, cz - s, cz + s], E: [cx + s - 0.04, cx + s, cz - s, cz + s], N: [cx - s, cx + s, cz - s, cz - s + 0.04], S: [cx - s, cx + s, cz + s - 0.04, cz + s] }[back];
    B(bk[0], bk[1], 0.5, 0.88, bk[2], bk[3], grey ? mat.spare : mat.chairDark);
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(cx + lx * (s - 0.03) - 0.012, cx + lx * (s - 0.03) + 0.012, 0, 0.43, cz + lz * (s - 0.03) - 0.012, cz + lz * (s - 0.03) + 0.012, mat.metal);
  }
  for (const z0 of [1.5, 3.3, 5.1]) for (const d of [0.375, 1.125]) { chair(0.62, z0 + d, "W"); chair(2.28, z0 + d, "E"); }
  for (const z0 of [1.8, 3.3, 4.8]) for (const d of [0.375, 1.125]) { chair(3.77, z0 + d, "W"); chair(5.43, z0 + d, "E"); }
  chair(6.0, 0.55, "E"); chair(0.5, 8.3, "S"); chair(0.6, 7.7, "W"); chair(1.05, 8.3, "S", true);

  // Storage and fixtures
  B(3.35, 4.2, 0, 0.72, 0, 0.48, mat.store); // low 2-drawer file under TV
  B(4.95, 5.75, 1.02, 1.06, 0.3, 0.85, mat.lectern); B(5.3, 5.4, 0.08, 1.02, 0.52, 0.62, mat.lectern); B(5.0, 5.7, 0, 0.08, 0.35, 0.8, mat.lectern);
  B(6.75, 7.2, 0, 1.95, 3.0, 3.95, mat.store); // 6-drawer lateral file
  for (let i = 1; i < 6; i++) B(6.74, 6.75, i * 0.32, i * 0.32 + 0.01, 3.02, 3.93, mat.frame, scene, false);
  B(6.6, 7.2, 0, 1.9, 4.5, 5.45, mat.white); // 2-door cabinet
  B(6.59, 6.6, 0.05, 1.85, 4.97, 4.98, mat.frame, scene, false);
  B(6.82, 7.2, 0, 0.7, 5.5, 5.86, mat.bin); B(6.82, 7.2, 0, 0.7, 5.86, 6.22, mat.recycle);
  B(7.03, 7.13, 0, 1.0, 6.35, 6.45, mat.metal); // push-to-open post
  B(7.14, 7.2, 1.3, 1.55, 2.15, 2.35, mat.lectern); B(7.18, 7.2, 1.5, 1.9, 1.75, 2.05, mat.white); // phone + emergency sign
  table(3.85, 5.35, 8.22, 8.7); // mobile table
  const sign = B(1.2, 1.95, 0, 0.9, 8.68, 8.72, mat.sign);
  sign.rotation.x = -0.12;
}

export const learningLab: RoomModel = {
  width: RW,
  depth: RD,
  summary: "About 7.2 × 8.8 m with a 3 m ceiling.",
  build,
  labels: [
    ["Group A · 4 seats", 1.45, 0.95, 2.25], ["Group B · 4 seats", 1.45, 0.95, 4.05], ["Group C · 4 seats", 1.45, 0.95, 5.85], ["Group D · 12 seats", 4.6, 0.95, 4.05],
    ["Whiteboard 1", 2.1, 2.3, 0.05], ["TV + clock", 4.2, 2.85, 0.05], ["Lectern", 5.35, 1.3, 0.6], ["Door 1", 6.75, 2.35, 0.3], ["Door 2 · auto", 6.7, 2.35, 8.3],
    ["Lateral file", 6.97, 2.15, 3.47], ["Cabinet", 6.9, 2.1, 4.97], ["Bins", 7.0, 0.95, 5.86], ["Whiteboard 2", 3.7, 2.3, 8.75], ["Mobile table", 4.6, 1.0, 8.45],
    ["Column", 0.17, 3.15, 4.15], ["Window 1", -0.05, 3.15, 5.55], ["Window 2", -0.05, 3.15, 3.1], ["Window 3", -0.05, 3.15, 0.9], ["Spare chairs", 0.8, 1.15, 8.0],
  ],
  views: [
    { id: "over", label: "Overview", pos: [CX + 7, 9, CZ + 9.5], target: [CX, 0.6, CZ] },
    { id: "top", label: "Top down", pos: [CX, 15.5, CZ + 0.01], target: [CX, 0, CZ] },
    { id: "rear", label: "Eye level from rear", pos: [3.0, 1.6, 8.4], target: [3.6, 1.1, 0] },
    { id: "win", label: "From the windows", pos: [0.45, 1.6, 4.9], target: [7.2, 1.0, 4.0] },
    { id: "door", label: "From Door 2", pos: [6.7, 1.65, 7.6], target: [1.5, 0.9, 1.2] },
  ],
  key: [
    ["#e2c48f", "Work table"], ["#2f6fd6", "Chair"], ["#a3a8ae", "Spare chair"], ["#9fd3f2", "Window / glazed sidelight"],
    ["#b5763f", "Door"], ["#c9ccd1", "Storage"], ["#9b978e", "Concrete column"],
  ],
  inventory: [
    "12 work tables in four groups: A, B and C by the windows (2 tables, 4 seats each), D down the corridor side (6 tables, 12 seats)",
    "28 chairs: 24 at tables, 4 loose or spare",
    "Front wall: whiteboard with Peer Tutor poster, wall TV with clock, low 2-drawer file, mobile lectern",
    "Corridor wall: Door 1 and Door 2 (auto-opener), two glazed sidelights, 6-drawer lateral file, 2-door cabinet, bins, push-to-open post, wall phone",
    "Rear wall: second whiteboard, mobile folding table, leaning sign board",
    "Window wall: three floor-to-ceiling bays (two with roller shades) and a concrete column",
  ],
  accuracy:
    "Sizes are visual estimates from photos, roughly ±0.5 m, and the 3 m ceiling is assumed from the floor-to-ceiling windows. Door swings are inferred from the hardware. Ceiling lights, vents and the speaker are left out so the room stays readable. Confirm on site before ordering or moving furniture.",
};
