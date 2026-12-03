/** 3D room models that can be attached to a room. The key is stored on the room (rooms.model_3d). */
export const ROOM_MODELS = [{ key: "learning-lab", label: "Learning Lab (SHA 223)" }] as const;

export type RoomModelKey = (typeof ROOM_MODELS)[number]["key"];

export const isRoomModelKey = (k: unknown): k is RoomModelKey => ROOM_MODELS.some((m) => m.key === k);
