import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GarageEnvironment } from "./room";
import { controls, stops, sections, seconds, type Stop } from "./config";

type Options = {
  projects: string[];
  jobs: string[];
  guide: (step: string) => void;
  go: (name: Stop) => void;
  progress: (n: number) => void;
  tip: (s: string) => void;
  ready: () => void;
  fail: () => void;
};
const vec = (...v: number[]) => new T.Vector3(...v);
function GarageLighting(scene: T.Scene, renderer: T.WebGLRenderer) {
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment(),
    env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.66;
  room.dispose();
  pmrem.dispose();
  const sky = new T.HemisphereLight(0xe4efff, 0x746964, 1.05);
  const key = new T.DirectionalLight(0xdceaff, 1.7);
  key.position.set(-2, 7, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  key.shadow.normalBias = 0.012;
  scene.add(sky, key);
  for (const [x, y, z, c, p] of [
    [-3, 2, -4, 0x9774ff, 8],
    [2, 2.6, -4, 0xffad61, 10],
    [-4, 2, -2, 0xff9d50, 9],
    [-3.7, 2, 1, 0x55dcff, 11],
    [2, 3, 1, 0xbcdcff, 5],
    [4, 2, 3, 0xa877ff, 9],
  ]) {
    const l = new T.PointLight(c, p, 6);
    l.position.set(x, y, z);
    scene.add(l);
  }
  return { env, key, sky };
}
// Feather the shaft across its width and fade it along the lamp axis.
function lightTexture(halo: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const pixels = ctx.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) {
    const x = ((i % 128) - 63.5) / 64,
      t = (Math.floor(i / 128) + 0.5) / 128;
    const r = Math.hypot(x, 2 * t - 1);
    const a = halo
      ? Math.exp(-4.6 * r) + 0.85 * Math.exp(-95 * r * r)
      : Math.exp(-4 * (x / (0.15 + 0.85 * t)) ** 2) * (1 - t) ** 2;
    pixels.data.set([255, 255, 255, Math.min(255, 255 * a)], i * 4);
  }
  ctx.putImageData(pixels, 0, 0);
  return new T.CanvasTexture(canvas);
}
function HondaCity(car: T.Group) {
  const hinges: T.Object3D[] = [],
    materials = new Map<string, T.MeshStandardMaterial>();
  car.traverse((o) => {
    if (
      /^(FrontDoor|RearDoor|Trunk|Hood)/.test(o.name) &&
      !(o instanceof T.Mesh)
    )
      hinges.push(o);
    if (o instanceof T.Mesh) {
      o.castShadow = true;
      const m = o.material as T.MeshStandardMaterial;
      m.side = T.DoubleSide;
      materials.set(m.name, m);
      if (m.name === "Smoke" || m.name === "Lens") m.depthWrite = false;
    }
  });
  const halogen = "#ffcf65";
  const blue = "#167aff";
  const halo = lightTexture(true),
    shaft = lightTexture(false);
  const blend = {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
  };
  const beams = [false, true].flatMap((fog) =>
    [-1, 1].map((side) => {
      const color = fog ? blue : halogen;
      const length = fog ? 1.8 : 3.1;
      const light = new T.SpotLight(color, 0, length + 1, 0.46, 0.76);
      light.position.set(
        side * (fog ? 0.595 : 0.49),
        fog ? 0.29 : 0.65,
        fog ? 2.18 : 2.235,
      );
      light.target.position
        .copy(light.position)
        .add(vec(side * 0.16, -light.position.y, length * 0.72));
      car.add(light, light.target);
      const glow = new T.Sprite(
        new T.SpriteMaterial({ ...blend, map: halo, color }),
      );
      glow.scale.setScalar(fog ? 0.69 : 1.04);
      glow.position.copy(light.position);
      glow.renderOrder = 4;
      glow.raycast = () => {};
      car.add(glow);
      const rays = new T.Group();
      rays.position.copy(light.position);
      rays.lookAt(light.target.position);
      car.add(rays);
      const material = new T.MeshBasicMaterial({
        ...blend,
        map: shaft,
        color,
        side: T.DoubleSide,
        opacity: fog ? 0.32 : 0.24,
      });
      const plane = new T.PlaneGeometry(fog ? 0.76 : 1.22, length);
      plane.rotateX(-Math.PI / 2);
      plane.translate(0, 0, length / 2);
      for (let i = 0; i < 3; i++) {
        const slice = new T.Mesh(plane, material);
        slice.rotation.z = (i * Math.PI) / 3;
        slice.raycast = () => {};
        rays.add(slice);
      }
      return { fog, light, glow, rays };
    }),
  );
  return (state: Set<string>, step: number) => {
    for (const o of hinges) {
      const door = o.name.includes("Door"),
        sign = o.name.includes("-") ? -1 : 1;
      const axis = door ? "y" : "x";
      const goal = state.has(door ? "Doors" : o.name)
        ? door
          ? -sign * 1.04
          : o.name === "Hood"
            ? -0.69
            : 0.88
        : 0;
      o.rotation[axis] += (goal - o.rotation[axis]) * step;
    }
    for (const [m, k, c] of [
      ["Head", "Headlights", halogen],
      ["Fog", "Fog lights", blue],
      ["Tail", "Taillights", "#fc0412"],
      ["Dash", "Dashboard", "#23cfff"],
    ]) {
      const mat = materials.get(m);
      if (mat) {
        mat.emissive.set(state.has(k) ? c : "#000000");
        mat.emissiveIntensity = m === "Head" || m === "Fog" ? 3 : 1;
      }
    }
    for (const { fog, light, glow, rays } of beams) {
      const on = state.has(fog ? "Fog lights" : "Headlights");
      light.intensity = on ? (fog ? 16 : 42) : 0;
      glow.visible = rays.visible = on;
    }
  };
}
export function GarageScene(canvas: HTMLCanvasElement, options: Options) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const camera = new T.PerspectiveCamera(36, 1, 0.046, 40),
    scene = new T.Scene();
  scene.background = new T.Color("#141923");
  scene.fog = new T.FogExp2("#1b2130", 0.04);
  const drawers = GarageEnvironment(scene, options.projects, options.jobs);
  const { env, key, sky } = GarageLighting(scene, renderer);
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(
        Array.from({ length: 960 }, () => Math.random() * 9 - 4.5),
        3,
      ),
    ),
    new T.PointsMaterial({
      size: 0.009,
      color: 0xffecd4,
      transparent: true,
      opacity: 0.44,
    }),
  );
  scene.add(dust);
  const shade = document.createElement("canvas");
  shade.width = shade.height = 128;
  const ctx = shade.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#000");
  grad.addColorStop(0.63, "#000c");
  grad.addColorStop(1, "#0000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.35, 6.52),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  scene.add(shadow);
  let disposed = false,
    updateCar: ReturnType<typeof HondaCity> | undefined;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = new Set<string>();
  let active: Stop = "Home",
    angle = 0.711,
    zoom = 1,
    quality = 2,
    last = performance.now(),
    elapsed = 1;
  const focus = vec(),
    origin = vec(),
    startFocus = vec(),
    dest = vec(),
    target = vec();
  let dirty = true;
  function frame() {
    dirty = true;
    const a = stops[active],
      home = active === "Home";
    dest.set(...(a.slice(0, 3) as [number, number, number]));
    target.set(a[3], a[4], a[5]);
    if (home) {
      const radius = Math.min(
        6.44 * zoom,
        4.14 / Math.abs(Math.sin(angle)),
        (Math.cos(angle) > 0.68 ? 4.68 : 4.05) / Math.abs(Math.cos(angle)),
      );
      dest.set(radius * Math.sin(angle), 1.69 * zoom, radius * Math.cos(angle));
      target.y = camera.aspect < 1 ? 0.53 : 0.36;
    }
    if (!home && camera.aspect < 1) {
      target.lerp(vec(a[0], a[4], a[2]), 0.06);
    }
    camera.fov = home
      ? T.MathUtils.radToDeg(
          2 *
            Math.atan(
              (Math.max(2.4, 3.32 / camera.aspect) * Math.pow(zoom, 0.65)) /
                dest.length(),
            ),
        )
      : camera.aspect < 1
        ? 68
        : 44;
    camera.updateProjectionMatrix();
  }
  function resize() {
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, [0.72, 1, 1.55][quality]),
    );
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    frame();
  }
  let fromFov = camera.fov,
    toFov = camera.fov;
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  // Preview states never mutate the visitor's switches.
  let touring = false,
    tourTime = 0,
    currentCue = "";
  const preview = new Set<string>();
  function cue(next: string) {
    if (next === currentCue) return;
    preview.clear();
    if (controls.includes(next)) preview.add(next);
    currentCue = next;
    options.guide(next);
  }
  function stopTour() {
    if (!touring) return;
    touring = false;
    cue("");
    dirty = true;
  }
  function advanceTour(dt: number) {
    tourTime += dt;
    const turn = T.MathUtils.clamp((tourTime - 1.2) / 7, 0, 1);
    const after = tourTime - 8.2;
    if (after < 0 || currentCue === "orbit") {
      angle =
        turn === 1 ? 0.711 : 0.711 + 2 * Math.PI * turn * turn * (3 - 2 * turn);
      frame();
    }
    if (after < 0) return;
    if (after < 0.85) {
      cue("controls");
      return;
    }
    const index = Math.floor((after - 0.85) / 1.2);
    if (index >= controls.length) {
      stopTour();
      return;
    }
    cue(controls[index]);
  }
  function travel(name: Stop) {
    stopTour();
    if (name === "Skills") toggle("Drawers");
    fromFov = camera.fov;
    origin.copy(camera.position);
    startFocus.copy(focus);
    active = name;
    angle = 0.711;
    zoom = 1;
    frame();
    toFov = camera.fov;
    elapsed = reduced ? 1 : 0;
    if (reduced) options.ready();
  }
  function toggle(name: string) {
    dirty = true;
    if (state.has(name)) state.delete(name);
    else state.add(name);
  }
  const ray = new T.Raycaster();
  function hit(e: PointerEvent) {
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    let o: T.Object3D | undefined = ray
      .intersectObjects(scene.children)
      .find((h) => h.object instanceof T.Mesh && h.object !== shadow)?.object;
    while (o) {
      if (o.name.includes("Door")) return "Doors";
      if (o.name === "Hood" || o.name === "Trunk") return o.name;
      if (o.name === "City") return "Headlights";
      if (
        sections.includes(o.name as Stop) ||
        ["Lights", "Solar", "Aramyaw"].includes(o.name)
      )
        return o.name;
      o = o.parent ?? undefined;
    }
    return "";
  }
  let down: number | undefined,
    prev = 0;
  canvas.onpointerdown = (e) => {
    stopTour();
    down = prev = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (down !== undefined && active === "Home") {
      angle -= (e.clientX - prev) * 0.009;
      prev = e.clientX;
      frame();
      options.tip("");
      return;
    }
    if (touring) return;
    const name = hit(e);
    canvas.classList.toggle("hovered", !!name);
    canvas.style.cursor = name ? "pointer" : "grab";
    options.tip(name);
  };
  canvas.onpointerleave = () => {
    options.tip("");
    canvas.classList.remove("hovered");
  };
  canvas.onpointercancel = () => {
    down = undefined;
  };
  canvas.onpointerup = (e) => {
    const click = down !== undefined && Math.abs(e.clientX - down) < 5;
    down = undefined;
    if (!click) return;
    const name = hit(e);
    if (controls.includes(name) || name === "Solar")
      window.dispatchEvent(new CustomEvent("portfolio-section", { detail: name }));
    if (name === "Aramyaw") options.go("Projects");
    else if (name === "Solar")
      options.tip("Solar inverter · DC battery power to AC");
    else if (sections.includes(name as Stop)) {
      options.go(name as Stop);
    } else if (name) toggle(name);
  };
  canvas.onwheel = (e) => {
    stopTour();
    if (active === "Home") {
      zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.0006, 0.66, 1.1);
      frame();
    }
  };
  function CameraController(dt: number, time: number) {
    if (elapsed < 1) {
      elapsed = Math.min(1, elapsed + dt / seconds);
      if (elapsed === 1) {
        frame();
        options.ready();
      }
    }
    const t = elapsed * elapsed * (3 - 2 * elapsed);
    camera.position.lerpVectors(origin, dest, t);
    focus.lerpVectors(startFocus, target, t);
    if (t < 1) {
      camera.fov = T.MathUtils.lerp(fromFov, toFov, t);
      camera.updateProjectionMatrix();
      const lift = Math.sin(t * Math.PI);
      camera.position.y += lift * 1.64;
      focus.y -= lift * 0.23;
    }
    if (active === "Home" && !reduced)
      camera.position.y += Math.sin(time * 0.00054) * 0.028;
    camera.lookAt(focus);
  }
  let firstFrame = true;
  function tick(time: number) {
    if (reduced && !dirty) return;
    dirty = false;
    const dt = Math.min(0.25, (time - last) / 1000);
    last = time;
    if (!reduced) dust.rotation.y = time * 0.000009;
    if (touring) advanceTour(dt);
    CameraController(dt, time);
    const step = reduced ? 1 : 1 - Math.exp(-dt * 6);
    const switches = touring ? preview : state;
    updateCar?.(switches, step);
    drawers.forEach(
      (o, i) =>
        (o.position.z +=
          ((state.has("Drawers") ? 0.28 : 0) +
            (i % 2 ? 0.39 : 0.353) -
            o.position.z) *
          step),
    );
    key.intensity = switches.has("Lights") ? 0.19 : 1.26;
    sky.intensity = switches.has("Lights") ? 0.18 : 0.48;
    scene.environmentIntensity = switches.has("Lights") ? 0.2 : 0.49;
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      options.progress(100);
    }
  }
  function release(g: T.Object3D) {
    g.traverse((o) => {
      if (o instanceof T.Sprite) {
        o.material.map?.dispose();
        o.material.dispose();
      }
      if (o instanceof T.Mesh || o instanceof T.Points) {
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
        if (o instanceof T.InstancedMesh) o.dispose();
      }
    });
  }
  options.progress(35);
  new GLTFLoader().load(
    "/city.glb",
    ({ scene: car }) => {
      if (disposed) {
        release(car);
        return;
      }
      car.name = "City";
      scene.add(car);
      updateCar = HondaCity(car);
      dirty = true;
      options.progress(95);
      renderer.setAnimationLoop(tick);
    },
    (e) => {
      if (!disposed && e.total)
        options.progress(
          35 + Math.min(50, Math.round((e.loaded / e.total) * 50)),
        );
    },
    () => {
      if (!disposed) options.fail();
    },
  );
  canvas.addEventListener("webglcontextlost", options.fail);
  return {
    startTour() {
      if (reduced || disposed || active !== "Home") return;
      tourTime = 0;
      touring = true;
      cue("orbit");
    },
    stopTour,
    travel,
    toggle,
    quality(n: number) {
      quality = n;
      resize();
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", options.fail);
      disposed = true;
      observer.disconnect();
      renderer.setAnimationLoop(null);
      release(scene);
      key.shadow.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
