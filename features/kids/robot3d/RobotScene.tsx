"use client";
/**
 * Vista 3D del robot seguidor de línea de Kids. Dibuja el estado de lib/robot3d/kids-assembly:
 * piezas colocadas, la siguiente pieza del modo guiado como fantasma, cables por etapa y la
 * pieza seleccionada. three.js se carga solo aquí (import dinámico) y la escena se dibuja bajo
 * demanda: no hay bucle continuo si nada cambia.
 *
 * Geometría original y simplificada (centímetros, y hacia arriba, el frente del robot en +z).
 * No es un modelo CAD: las medidas son aproximadas para que las proporciones se reconozcan.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type * as THREE_NS from "three";
import type { KidsRobot, PartId, WireStage } from "@/lib/robot3d/kids-assembly";

type Three = typeof THREE_NS;

export type ViewName = "iso" | "top" | "side" | "front";

export interface RobotSceneHandle {
  rotate: (radians: number) => void;
  view: (v: ViewName) => void;
}

interface Props {
  robot: KidsRobot;
  ghost: PartId | null;
  selected: PartId | null;
  chassisColor: string;
  reducedMotion: boolean;
  onSelect: (id: PartId | null) => void;
  onUnsupported: () => void;
  label: string;
}

const C = {
  motor: 0xf2c230,
  tire: 0x23262d,
  hub: 0xf2c230,
  metal: 0xb9c0cb,
  brass: 0xc9a046,
  uno: 0x13808a,
  esp: 0x26282e,
  module: 0xc9ced6,
  chip: 0x15171c,
  driver: 0xb8264a,
  sensorPcb: 0x1f5fbf,
  sensorEye: 0x101114,
  battery: 0x2b2e35,
  cell: 0xd8463b,
  switchBody: 0x30343c,
  switchKnob: 0xe2523b,
  ground: 0xf1f4ee,
  line: 0x1b1d22,
};

const WIRE_COLORS: Record<WireStage, number[]> = {
  energia: [0xd23b2f, 0x1b1d22],
  motores: [0x2a7de1, 0x2fa05a, 0xf0a020, 0x8b5cf6],
  linea: [0xf0d020, 0xd23b2f, 0x1b1d22],
};

/** Construye todas las piezas una vez; la visibilidad depende del estado. */
function buildParts(T: Three, controller: KidsRobot["controller"]): Map<PartId, THREE_NS.Group> {
  const std = (color: number, extra: Partial<THREE_NS.MeshStandardMaterialParameters> = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
  const box = (w: number, h: number, d: number, color: number | THREE_NS.Material) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), typeof color === "number" ? std(color) : color);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const cyl = (r: number, h: number, color: number, seg = 28) => {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, h, seg), std(color));
    m.castShadow = true;
    return m;
  };
  const at = <O extends THREE_NS.Object3D>(o: O, x: number, y: number, z: number): O => {
    o.position.set(x, y, z);
    return o;
  };
  const group = (id: PartId, ...children: THREE_NS.Object3D[]) => {
    const g = new T.Group();
    g.name = id;
    g.userData.part = id;
    for (const c of children) g.add(c);
    return g;
  };

  const parts = new Map<PartId, THREE_NS.Group>();

  // Chasis: placa de acrílico con dos ranuras para los motores.
  const chassisMat = std(0xffffff, { transparent: true, opacity: 0.88, roughness: 0.25 });
  parts.set("chasis", group("chasis", at(box(12, 0.4, 17, chassisMat), 0, 4.2, 0)));

  for (const side of [-1, 1] as const) {
    const id: PartId = side < 0 ? "motor-izq" : "motor-der";
    const shaft = cyl(0.35, 2.2, 0xffffff, 12);
    shaft.rotation.z = Math.PI / 2;
    parts.set(id, group(id, at(box(2.2, 1.9, 6.4, C.motor), side * 4.6, 3.0, -3.5), at(shaft, side * 6.2, 3.25, -3.5)));

    const wid: PartId = side < 0 ? "rueda-izq" : "rueda-der";
    const tire = cyl(3.25, 2.4, C.tire, 40);
    tire.rotation.z = Math.PI / 2;
    const hub = cyl(1.7, 2.5, C.hub, 6);
    hub.rotation.z = Math.PI / 2;
    parts.set(wid, group(wid, at(tire, side * 7.6, 3.25, -3.5), at(hub, side * 7.6, 3.25, -3.5)));
  }

  const ball = new T.Mesh(new T.SphereGeometry(0.9, 24, 16), std(C.metal, { metalness: 0.7, roughness: 0.25 }));
  ball.castShadow = true;
  parts.set("rueda-loca", group("rueda-loca", at(cyl(1.1, 2.2, C.metal), 0, 2.9, 6), at(ball, 0, 0.9, 6)));

  const posts = [-2.6, 2.6].flatMap((x) => [-2.9, 3.9].map((z) => at(cyl(0.25, 1, C.brass, 10), x, 4.9, z)));
  parts.set("soportes", group("soportes", ...posts));

  // Cerebro: el UNO y la placa ESP32 tienen forma y tamaño distintos (no son intercambiables).
  if (controller === "arduino-uno-r3") {
    parts.set(
      "controlador",
      group(
        "controlador",
        at(box(5.3, 0.16, 6.9, C.uno), 0, 5.48, 0.5),
        at(box(1.0, 0.25, 3.0, C.chip), 0.8, 5.68, 0.2),
        at(box(1.2, 1.0, 1.6, C.metal), -1.6, 6.05, -2.6),
        at(box(0.25, 0.6, 5.2, C.chip), 2.45, 5.86, 0.6),
        at(box(0.25, 0.6, 4.2, C.chip), -2.45, 5.86, 1.0),
      ),
    );
  } else {
    parts.set(
      "controlador",
      group(
        "controlador",
        at(box(2.8, 0.16, 5.5, C.esp), 0, 5.48, 0.5),
        at(box(1.8, 0.32, 2.5, C.module), 0, 5.72, 1.6),
        at(box(0.25, 0.6, 5.0, C.chip), 1.3, 5.86, 0.5),
        at(box(0.25, 0.6, 5.0, C.chip), -1.3, 5.86, 0.5),
      ),
    );
  }

  parts.set("driver", group("driver", at(box(2.0, 0.16, 2.0, C.driver), -4.4, 4.5, 3.4), at(box(0.7, 0.22, 0.9, C.chip), -4.4, 4.62, 3.4)));

  const cells = [-1.7, 0, 1.7].map((x) => {
    const c = cyl(0.7, 4.6, C.cell, 20);
    c.rotation.x = Math.PI / 2;
    return at(c, x, 5.9, -5.8);
  });
  parts.set("bateria", group("bateria", at(box(5.6, 1.3, 5.0, C.battery), 0, 5.05, -5.8), ...cells));

  parts.set("interruptor", group("interruptor", at(box(1.0, 0.9, 2.0, C.switchBody), 5.1, 4.85, -1.2), at(box(0.5, 0.5, 0.7, C.switchKnob), 5.1, 5.4, -0.9)));

  const sensor = (x: number) => [at(box(1.4, 0.16, 3.0, C.sensorPcb), x, 1.1, 8.1), at(box(0.8, 0.7, 0.5, C.sensorEye), x, 0.7, 8.6)];
  parts.set("sensores", group("sensores", at(box(5.2, 3.1, 0.3, C.metal), 0, 2.6, 8.4), ...sensor(-1.4), ...sensor(1.4)));

  return parts;
}

/** Puntos de anclaje de los cables (aproximados) por etapa. */
const WIRE_PATHS: Record<WireStage, [number, number, number][][]> = {
  energia: [
    [
      [1.8, 5.8, -3.4],
      [4.0, 6.4, -2.8],
      [5.1, 5.4, -1.6],
    ],
    [
      [5.1, 5.4, -0.6],
      [2.5, 6.8, -1.0],
      [-1.8, 6.0, -2.4],
    ],
    [
      [5.0, 5.3, -0.5],
      [0.0, 7.4, 2.6],
      [-4.1, 4.7, 2.7],
    ],
  ],
  motores: [
    [
      [2.4, 6.1, 1.6],
      [-1.0, 7.2, 3.0],
      [-4.0, 4.8, 3.6],
    ],
    [
      [2.4, 6.1, 1.0],
      [-1.4, 7.0, 2.4],
      [-4.4, 4.8, 2.8],
    ],
    [
      [-4.9, 4.6, 2.5],
      [-6.0, 3.6, -0.6],
      [-4.6, 3.6, -1.6],
    ],
    [
      [-3.8, 4.6, 2.5],
      [2.0, 3.6, 0.0],
      [4.6, 3.6, -1.6],
    ],
  ],
  linea: [
    [
      [-2.4, 6.1, 2.8],
      [-2.4, 6.4, 6.6],
      [-1.4, 2.2, 8.2],
    ],
    [
      [-2.4, 6.1, 3.3],
      [0.2, 6.6, 6.8],
      [1.4, 2.2, 8.2],
    ],
    [
      [-2.4, 6.1, 3.8],
      [0.0, 5.4, 7.6],
      [0.0, 2.6, 8.3],
    ],
  ],
};

function buildWires(T: Three): Map<WireStage, THREE_NS.Group> {
  const out = new Map<WireStage, THREE_NS.Group>();
  for (const stage of Object.keys(WIRE_PATHS) as WireStage[]) {
    const g = new T.Group();
    WIRE_PATHS[stage].forEach((pts, i) => {
      const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z)));
      const color = WIRE_COLORS[stage][i % WIRE_COLORS[stage].length]!;
      const mesh = new T.Mesh(new T.TubeGeometry(curve, 32, 0.12, 8, false), new T.MeshStandardMaterial({ color, roughness: 0.4 }));
      mesh.castShadow = true;
      g.add(mesh);
    });
    out.set(stage, g);
  }
  return out;
}

const VIEWS: Record<ViewName, [number, number, number]> = {
  iso: [22, 20, 24],
  top: [0.01, 38, 0.01],
  side: [36, 8, 0],
  front: [0, 8, 36],
};

export const RobotScene = forwardRef<RobotSceneHandle, Props>(function RobotScene(props, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  const api = useRef<{
    render: () => void;
    sync: (p: Props) => void;
    rotate: (a: number) => void;
    view: (v: ViewName) => void;
    dispose: () => void;
  } | null>(null);
  const latest = useRef(props);
  const [ready, setReady] = useState(false);

  useImperativeHandle(ref, () => ({
    rotate: (a) => api.current?.rotate(a),
    view: (v) => api.current?.view(v),
  }));

  useEffect(() => {
    latest.current = props;
    api.current?.sync(props);
  });

  // La escena se monta una vez por tipo de cerebro (cambia la geometría de la placa).
  const controller = props.robot.controller;
  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;
    (async () => {
      const T = await import("three");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      if (cancelled) return;
      let renderer: THREE_NS.WebGLRenderer;
      try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        latest.current.onUnsupported();
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      renderer.outputColorSpace = T.SRGBColorSpace;
      host.appendChild(renderer.domElement);
      renderer.domElement.setAttribute("aria-hidden", "true");

      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(35, 1, 0.1, 400);
      camera.position.set(...VIEWS.iso);

      scene.add(new T.HemisphereLight(0xffffff, 0xb8c4d6, 1.6));
      const sun = new T.DirectionalLight(0xffffff, 2.2);
      sun.position.set(14, 30, 18);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -20;
      sun.shadow.camera.right = 20;
      sun.shadow.camera.top = 20;
      sun.shadow.camera.bottom = -20;
      scene.add(sun);

      // Tapete con una línea negra: el robot ya está sobre su pista.
      const ground = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshStandardMaterial({ color: C.ground, roughness: 0.95 }));
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);
      const tape = new T.Mesh(new T.PlaneGeometry(2, 120), new T.MeshStandardMaterial({ color: C.line, roughness: 0.9 }));
      tape.rotation.x = -Math.PI / 2;
      tape.position.y = 0.01;
      tape.receiveShadow = true;
      scene.add(tape);

      const parts = buildParts(T, controller);
      for (const g of parts.values()) scene.add(g);
      const wires = buildWires(T);
      for (const g of wires.values()) scene.add(g);

      // Fantasma: copia translúcida de la siguiente pieza del modo guiado.
      const ghostMat = new T.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.35, depthWrite: false });
      const ghosts = new Map<PartId, THREE_NS.Group>();
      for (const [id, g] of parts) {
        const c = g.clone(true);
        c.traverse((o) => {
          if ((o as THREE_NS.Mesh).isMesh) {
            const m = o as THREE_NS.Mesh;
            m.material = ghostMat;
            m.castShadow = false;
          }
        });
        c.visible = false;
        ghosts.set(id, c);
        scene.add(c);
      }

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 3.5, 1);
      controls.enableDamping = true;
      controls.minDistance = 14;
      controls.maxDistance = 70;
      controls.maxPolarAngle = Math.PI / 2 - 0.05;

      let frame = 0;
      const anims = new Map<PartId, { start: number; from: number }>();
      const shown = new Set<PartId>();
      let first = true;

      const tick = (now: number) => {
        frame = 0;
        let busy = controls.update();
        for (const [id, a] of anims) {
          const g = parts.get(id)!;
          const t = Math.min(1, (now - a.start) / 380);
          const ease = 1 - Math.pow(1 - t, 3);
          g.position.y = a.from * (1 - ease);
          if (t >= 1) anims.delete(id);
          else busy = true;
        }
        renderer.render(scene, camera);
        if (busy) frame = requestAnimationFrame(tick);
      };
      const render = () => {
        if (!frame) frame = requestAnimationFrame(tick);
      };
      controls.addEventListener("change", render);

      const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        render();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const sync = (p: Props) => {
        const now = performance.now();
        for (const [id, g] of parts) {
          const on = p.robot.placed.includes(id);
          g.visible = on;
          if (on && !shown.has(id)) {
            shown.add(id);
            if (!first && !p.reducedMotion) {
              anims.set(id, { start: now, from: 9 });
              g.position.y = 9;
            }
          }
          if (!on) {
            shown.delete(id);
            g.position.y = 0;
          }
          g.traverse((o) => {
            const m = (o as THREE_NS.Mesh).material as THREE_NS.MeshStandardMaterial | undefined;
            if (m && "emissive" in m) m.emissive.setHex(p.selected === id ? 0x3a2a00 : 0x000000);
          });
        }
        for (const [id, g] of ghosts) g.visible = p.ghost === id && !p.robot.placed.includes(id);
        for (const [stage, g] of wires) g.visible = p.robot.wired.includes(stage);
        const chassis = parts.get("chasis")!.children[0] as THREE_NS.Mesh;
        (chassis.material as THREE_NS.MeshStandardMaterial).color.set(p.chassisColor);
        first = false;
        render();
      };

      // Selección: un toque sin arrastrar elige la pieza bajo el puntero.
      const ray = new T.Raycaster();
      let down: { x: number; y: number } | null = null;
      const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
      const onUp = (e: PointerEvent) => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
        const r = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
        const hits = ray.intersectObjects([...parts.values()].filter((g) => g.visible), true);
        let o: THREE_NS.Object3D | null = hits[0]?.object ?? null;
        while (o && !o.userData.part) o = o.parent;
        latest.current.onSelect((o?.userData.part as PartId | undefined) ?? null);
      };
      renderer.domElement.addEventListener("pointerdown", onDown);
      renderer.domElement.addEventListener("pointerup", onUp);

      const rotate = (a: number) => {
        const off = camera.position.clone().sub(controls.target);
        off.applyAxisAngle(new T.Vector3(0, 1, 0), a);
        camera.position.copy(controls.target).add(off);
        render();
      };
      const view = (v: ViewName) => {
        camera.position.set(...VIEWS[v]);
        controls.target.set(0, 3.5, 1);
        render();
      };

      api.current = {
        render,
        sync,
        rotate,
        view,
        dispose: () => {
          cancelAnimationFrame(frame);
          ro.disconnect();
          controls.dispose();
          renderer.domElement.removeEventListener("pointerdown", onDown);
          renderer.domElement.removeEventListener("pointerup", onUp);
          scene.traverse((o) => {
            const m = o as THREE_NS.Mesh;
            if (m.isMesh) {
              m.geometry.dispose();
              const mats = Array.isArray(m.material) ? m.material : [m.material];
              for (const mat of mats) mat.dispose();
            }
          });
          renderer.dispose();
          renderer.domElement.remove();
        },
      };
      resize();
      sync(latest.current);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      api.current?.dispose();
      api.current = null;
      setReady(false);
    };
  }, [controller]);

  return (
    <div ref={hostRef} className="robot3d-host" role="img" aria-label={props.label} data-ready={ready ? "true" : undefined}>
      {!ready ? <p className="robot3d-loading">Preparando el taller 3D…</p> : null}
    </div>
  );
});
