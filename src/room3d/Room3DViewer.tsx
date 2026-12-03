import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { learningLab } from "./learningLab";
import type { RoomModel, Side } from "./types";

const MODELS: Record<string, RoomModel> = { "learning-lab": learningLab };

/** Interactive 3D model of a room: orbit, zoom, preset views, labels, and walls that drop away when they block the view. */
export function Room3DViewer({ modelKey }: { modelKey: string }) {
  const model = MODELS[modelKey];
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ go: (i: number) => void; set: (k: "labels" | "walls" | "spin", v: boolean) => void } | null>(null);
  const [view, setView] = useState(0);
  const [opts, setOpts] = useState({ labels: true, walls: true, spin: false });
  const [error, setError] = useState("");
  const [hint, setHint] = useState(true);

  useEffect(() => {
    if (!model) return;
    const stage = stageRef.current!, canvas = canvasRef.current!, tagLayer = tagsRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    } catch {
      setError("The 3D view needs WebGL, which this browser has turned off.");
      return;
    }
    const { width: RW, depth: RD } = model;
    const CX = RW / 2, CZ = RD / 2;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef1f3);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 1;
    controls.maxDistance = 40;
    controls.autoRotateSpeed = 0.8;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 0.75 * Math.PI));
    const sun = new THREE.DirectionalLight(0xffffff, 0.65 * Math.PI);
    sun.position.set(-6, 12, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
    sun.target.position.set(CX, 0, CZ);
    scene.add(sun, sun.target);

    const walls: Record<Side, THREE.Group> = { N: new THREE.Group(), S: new THREE.Group(), W: new THREE.Group(), E: new THREE.Group() };
    Object.values(walls).forEach((g) => scene.add(g));
    model.build(scene, walls);

    const labels = model.labels.map(([t, x, y, z]) => {
      const el = document.createElement("div");
      el.className = "r3d-tag";
      el.textContent = t;
      tagLayer.appendChild(el);
      return { el, v: new THREE.Vector3(x, y, z) };
    });

    const state = { labels: true, walls: true };
    let anim: { from: { p: THREE.Vector3; t: THREE.Vector3 }; to: { p: THREE.Vector3; t: THREE.Vector3 }; start: number } | null = null;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const go = (i: number) => {
      const v = model.views[i];
      const to = { p: new THREE.Vector3(...v.pos), t: new THREE.Vector3(...v.target) };
      if (reduce) { camera.position.copy(to.p); controls.target.copy(to.t); return; }
      anim = { from: { p: camera.position.clone(), t: controls.target.clone() }, to, start: performance.now() };
    };
    api.current = {
      go,
      set: (k, v) => {
        if (k === "spin") controls.autoRotate = v;
        else state[k] = v;
        if (k === "labels") tagLayer.style.display = v ? "" : "none";
      },
    };
    camera.position.set(...model.views[0].pos);
    controls.target.set(...model.views[0].target);
    const onStart = () => { anim = null; setView(-1); setHint(false); };
    controls.addEventListener("start", onStart);

    const resize = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    resize();

    const tmp = new THREE.Vector3();
    let raf = 0;
    const frame = (now: number) => {
      if (anim) {
        const k = Math.min(1, (now - anim.start) / 900), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        camera.position.lerpVectors(anim.from.p, anim.to.p, e);
        controls.target.lerpVectors(anim.from.t, anim.to.t, e);
        if (k === 1) anim = null;
      }
      controls.update();
      const p = camera.position;
      const inside = p.x > 0 && p.x < RW && p.z > 0 && p.z < RD;
      const outside: Record<Side, boolean> = { N: p.z < 0, S: p.z > RD, W: p.x < 0, E: p.x > RW };
      for (const k of Object.keys(walls) as Side[]) walls[k].visible = !state.walls || inside || !outside[k];
      renderer.render(scene, camera);
      if (state.labels) {
        const w = stage.clientWidth, h = stage.clientHeight;
        for (const l of labels) {
          tmp.copy(l.v).project(camera);
          const vis = tmp.z < 1 && tmp.z > -1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
          l.el.style.display = vis ? "" : "none";
          if (vis) { l.el.style.left = `${((tmp.x + 1) / 2) * w}px`; l.el.style.top = `${((1 - tmp.y) / 2) * h}px`; }
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.removeEventListener("start", onStart);
      controls.dispose();
      labels.forEach((l) => l.el.remove());
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); });
        }
      });
      renderer.dispose();
      api.current = null;
    };
  }, [model]);

  if (!model) return <p className="muted">There's no 3D model for this room.</p>;

  const toggle = (k: keyof typeof opts) => {
    const v = !opts[k];
    setOpts({ ...opts, [k]: v });
    api.current?.set(k, v);
  };

  return (
    <div className="r3d">
      <p className="muted r3d-summary">
        {model.summary} Drag to orbit, scroll or pinch to zoom, right-drag to pan. Walls between you and the room drop away so you can always see in.
      </p>
      <div className="r3d-stage" ref={stageRef}>
        <canvas ref={canvasRef} aria-label="Interactive 3D model of the room showing furniture, windows, doors and storage" />
        <div className="r3d-tags" ref={tagsRef} />
        {hint && !error && <div className="r3d-hint">Drag to orbit · scroll to zoom</div>}
        {error && <div className="r3d-err">{error}</div>}
      </div>
      <div className="r3d-bar" role="group" aria-label="Views">
        {model.views.map((v, i) => (
          <button key={v.id} type="button" className="btn small" aria-pressed={view === i} onClick={() => { setView(i); api.current?.go(i); }}>
            {v.label}
          </button>
        ))}
        <span className="r3d-sep" aria-hidden="true" />
        <button type="button" className="btn small" aria-pressed={opts.labels} onClick={() => toggle("labels")}>Labels</button>
        <button type="button" className="btn small" aria-pressed={opts.walls} onClick={() => toggle("walls")}>Auto-hide walls</button>
        <button type="button" className="btn small" aria-pressed={opts.spin} onClick={() => toggle("spin")}>Turntable</button>
      </div>
      <div className="legend r3d-key" aria-label="Colour key">
        {model.key.map(([c, t]) => (
          <span key={t}><i style={{ background: c }} /> {t}</span>
        ))}
      </div>
      <div className="r3d-cols">
        <div>
          <h3>What's in the room</h3>
          <ul>{model.inventory.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div>
          <h3>Accuracy</h3>
          <p className="small muted">{model.accuracy}</p>
        </div>
      </div>
    </div>
  );
}

export default Room3DViewer;
