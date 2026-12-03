import { lazy, Suspense } from "react";
import type { Room } from "../../shared/types";
import { roomLabel } from "../lib/time";
import { Modal } from "./Modal";

const Room3DViewer = lazy(() => import("../room3d/Room3DViewer"));

/** "View in 3D" pop-up. The 3D library only loads when someone opens it. */
export function Room3DModal({ room, onClose }: { room: Pick<Room, "name" | "code" | "model3d">; onClose: () => void }) {
  return (
    <Modal title={`${roomLabel(room)} in 3D`} onClose={onClose} xl>
      <Suspense fallback={<p className="muted">Loading 3D model…</p>}>
        <Room3DViewer modelKey={room.model3d} />
      </Suspense>
    </Modal>
  );
}
