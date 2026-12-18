import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function GarageEnvironment(
  scene: T.Scene,
  projects: string[],
  jobs: string[],
) {
  const mat = new Map<string, T.MeshStandardMaterial>();
  const boxGeo = new T.BoxGeometry(),
    soft = new RoundedBoxGeometry(1, 1, 1, 2, 0.085),
    sphere = new T.SphereGeometry(1, 24, 16);
  const metal = "#404751",
    dark = "#141921",
    red = "#af291d",
    chrome = "#99a6ac",
    orange = "#ff642a",
    wood = "#9c7151";
  let group = new T.Group();
  function station(x: number, z: number, name = "", angle = 0) {
    group = new T.Group();
    scene.add(group);
    group.position.set(x, 0, z);
    group.rotation.y = angle;
    group.name = name;
    return group;
  }
  function obj(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
  ) {
    if (!mat.has(c))
      mat.set(
        c,
        new T.MeshStandardMaterial({
          color: c,
          metalness: c === chrome ? 0.8 : 0.26,
          roughness: 0.53,
        }),
      );
    const o = new T.Mesh(g, mat.get(c)!);
    group.add(o);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  const box = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = false,
  ) => obj(r ? soft : boxGeo, c, x, y, z, w, h, d);
  const ring = (
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    c = dark,
  ) => obj(new T.TorusGeometry(r, t, 10, 40), c, x, y, z);
  function line(c: string, r: number, ...points: number[][]) {
    const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    return obj(new T.TubeGeometry(path, points.length * 5, r, 6), c, 0, 0, 0);
  }
  function surface(w: number, h: number) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!,
      map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return { ctx, map };
  }
  function label(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg = dark,
    fg = "#ffefe0",
  ) {
    const { ctx, map } = surface(512, Math.max(48, (512 * h) / w));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, ctx.canvas.height);
    ctx.fillStyle = fg;
    ctx.font = "italic 900 " + ctx.canvas.height * 0.61 + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, ctx.canvas.height * 0.53, 470);
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    group.add(o);
    o.position.set(x, y, z);
    return o;
  }
  station(0, 0);
  const { ctx, map } = surface(1024, 1024);
  ctx.fillStyle = "#56595c";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 145000; i++) {
    ctx.fillStyle = i % 2 ? "#0000001a" : "#ffffff10";
    ctx.fillRect(
      Math.random() * 1024,
      Math.random() * 1024,
      1 + Math.random() * 3,
      2,
    );
  }
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = "#100e0a18";
    ctx.beginPath();
    ctx.arc(
      150 + Math.random() * 105,
      325 + Math.random() * 70,
      Math.random() ** 4 * 26,
      0,
      7,
    );
    ctx.fill();
  }
  ctx.strokeStyle = "#222325";
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 1024, 1024);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(4, 4);
  const floor = box("#ababab", 0, -0.05, 0, 12, 0.1, 12);
  floor.material.map = map;
  floor.material.bumpMap = map;
  floor.material.bumpScale = 0.021;
  floor.material.roughness = 0.42;
  floor.receiveShadow = true;
  for (const s of [-1, 1]) {
    box("#dbb574", s * 1.68, 0.002, 0, 0.045, 0.002, 5.86);
    for (let i = 0; i < 6; i++)
      box("#dbb574", s * 1.48, 0.003, -2.91 + i * 1.16, 0.39, 0.003, 0.047);
  }
  for (let i = 0; i < 4; i++) {
    station(-5.4 * Math.sin(i * pi2), -5.4 * Math.cos(i * pi2), "", i * pi2);
    box("#303641", 0, 2.4, 0, 11, 4.8, 0.14);
    box("#22262c", 0, 0.62, 0.08, 11, 1.24, 0.1);
    box(orange, 0, 1.24, 0.14, 11, 0.036, 0.01);
    for (let j = -5; j <= 5; j++) {
      box(metal, j, 2.98, 0.1, 0.047, 3.5, 0.11);
      box("#97bbcd", j, 3.36, 0.11, 0.92, 0.79, 0.03).material.emissive.set(
        "#68899e",
      );
      box(dark, j, 3.36, 0.15, 0.025, 0.8, 0.02);
    }
    for (const y of [2.9, 3.38, 3.81, 4.16])
      box(metal, 0, y, 0.18, 11, 0.059, 0.13);
    for (const x of [-4.9, -1.67, 1.67, 4.9])
      box(dark, x, 2.3, 0.26, 0.14, 4.6, 0.23);
    for (const y of [2.64, 2.73])
      line(y > 2.7 ? red : chrome, 0.028, [-5, y, 0.37], [4, y, 0.37]);
  }
  station(0, 0);
  box(dark, 0, 4.58, 0, 11, 0.15, 11);
  for (let j = -4; j <= 4; j += 2) {
    box(metal, 0, 4.33, j, 11, 0.24, 0.13);
    for (const x of [-2.4, 2.4]) {
      box(dark, x, 4.14, j, 2.9, 0.12, 0.42);
      for (const z of [-0.12, 0.12])
        box(
          "#eeffff",
          x,
          4.065,
          j + z,
          2.78,
          0.033,
          0.048,
        ).material.emissive.setScalar(3);
    }
  }
  station(-5, 0, "", pi2);
  box(metal, 0, 1.51, 0, 3.05, 3, 0.08);
  for (let i = 0; i < 23; i++)
    box("#242933", 0, 0.07 + i * 0.128, 0.062, 3, 0.115, 0.05);
  label("01", 0, 1.8, 0.101, 1.15, 0.92, "#242933", "#c0c3c3");
  label("CITY   /   GM2", 0, 0.98, 0.101, 1.2, 0.14, orange, dark);
  station(-3.25, -4.92, "Projects");
  box(wood, 0, 0.82, 0, 2.68, 0.092, 0.87);
  for (const x of [-1.18, 1.18]) box(dark, x, 0.41, 0, 0.08, 0.82, 0.8);
  for (let i = 0; i < 2; i++) {
    const x = i * 1.12 - 0.56;
    box(metal, x, 1.08, 0, 0.07, 0.55, 0.085);
    box(dark, x, 1.32, 0.045, 1.105, 0.644, 0.078, true);
    label(
      projects[i] || "Projects",
      x,
      1.38,
      0.086,
      1.04,
      0.43,
      i ? "#102d40" : "#382052",
      i ? "#64e5ff" : "#f5beff",
    );
    label("SELECTED WORK   /   0" + (i + 1), x, 1.104, 0.086, 1.04, 0.12);
  }
  box(dark, 0, 0.895, 0.29, 0.65, 0.04, 0.21, true);
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 4; j++)
      box(
        metal,
        i * 0.041 - 0.289,
        0.92,
        0.219 + j * 0.046,
        0.036,
        0.015,
        0.04,
      );
  obj(sphere, dark, 0.46, 0.889, 0.28, 0.046, 0.034, 0.079);
  obj(new T.CylinderGeometry(0.065, 0.053, 0.163), chrome, -0.92, 0.949, 0.307);
  ring(-0.85, 0.955, 0.307, 0.042, 0.011, chrome);
  label("JHON   /   DEV", 0, 2.18, 0.02, 2.35, 0.43, dark, "#ab9bff");
  station(0, -5, "Experience");
  box(wood, 0, 1.65, 0, 2.78, 1.63, 0.1);
  jobs.slice(0, 8).forEach((j, i) => {
    const x = (i % 4) * 0.658 - 0.99,
      y = 1.89 - Math.floor(i / 4) * 0.64;
    box("#eee5cd", x, y, 0.07, 0.568, 0.48, 0.02).rotation.z =
      0.04 * Math.sin(i);
    label(j, x, y + 0.08, 0.09, 0.53, 0.109, "#eee5cd", dark);
    for (let k = 0; k < 4; k++)
      box(metal, x, y - 0.037 * k - 0.046, 0.09, 0.41, 0.009, 0.005);
    obj(sphere, red, x, y + 0.2, 0.101, 0.017, 0.017, 0.017);
  });
  label("WORK HISTORY", 0, 2.34, 0.1, 1.61, 0.17);
  const drawers: T.Mesh[] = [];
  for (const x of [3.24, -3.18]) {
    station(x, -4.84, x > 0 ? "Skills" : "Services", x > 0 ? 0 : pi2);
    if (x < 0) group.position.set(-4.85, 0, -3.19);
    box(x > 0 ? red : metal, 0, 0.49, 0, 2.57, 0.93, 0.68, true);
    box(wood, 0, 0.98, 0, 2.73, 0.079, 0.82);
    for (let j = 0; j < 6; j++)
      for (const a of [-0.63, 0.63]) {
        const y = 0.162 + j * 0.135;
        const drawer = box(
          x > 0 ? "#ca3322" : dark,
          a,
          y,
          0.353,
          1.22,
          0.118,
          0.06,
          true,
        );
        const handle = box(chrome, a, y + 0.031, 0.39, 1.14, 0.018, 0.017);
        if (x > 0 && j === 5) drawers.push(drawer, handle);
      }
    box("#292c30", 0, 1.75, -0.284, 2.76, 1.41, 0.08);
    for (let i = 0; i < 15; i++) {
      const a = i * 0.165 - 1.18,
        b = 2.119 - 0.01 * i;
      box(i > 9 ? red : chrome, a, b - 0.19, -0.194, 0.041, 0.31, 0.034, true);
      ring(a, b, -0.19, 0.041, 0.013, chrome);
      if (i > 9) box(chrome, a, b - 0.407, -0.19, 0.013, 0.25, 0.013);
    }
    for (let i = 0; i < 5; i++)
      obj(
        new T.CylinderGeometry(0.034, 0.034, 0.094),
        chrome,
        -0.1 + i * 0.086,
        1.07,
        0.15,
      );
    box(
      "#ffe6aa",
      0,
      2.4,
      -0.12,
      2.34,
      0.036,
      0.13,
    ).material.emissive.setScalar(2);
    for (let j = 0; j < 3; j++) {
      box(dark, -1.12 + j * 0.207, 1.18, 0.03, 0.189, 0.32, 0.129, true);
      box(red, -1.15 + j * 0.207, 1.36, 0.03, 0.067, 0.05, 0.07);
      label("OIL", -1.12 + j * 0.207, 1.17, 0.101, 0.158, 0.096, orange);
    }
  }
  station(-4.83, 3.21, "About", pi2);
  for (const x of [-0.6, 0.6]) {
    ring(x, 0.38, 0.14, 0.35, 0.035);
    ring(x, 0.38, 0.14, 0.317, 0.014, chrome);
    for (let i = 0; i < 12; i++)
      line(
        chrome,
        0.003,
        [x, 0.38, 0.14],
        [
          x + 0.32 * Math.cos(i * 0.524),
          0.38 + 0.32 * Math.sin(i * 0.524),
          0.14,
        ],
      );
  }
  for (const [a, b, c, d] of [
    [-0.6, 0.38, -0.21, 0.92],
    [-0.6, 0.38, 0, 0.33],
    [0, 0.33, -0.25, 1.017],
    [0, 0.33, 0.46, 0.91],
    [-0.21, 0.92, 0.46, 0.91],
    [0.6, 0.38, 0.4, 1.128],
    [0.4, 1.128, 0.62, 1.128],
  ])
    line(orange, 0.022, [a, b, 0.14], [c, d, 0.14]);
  box(dark, -0.26, 1.046, 0.14, 0.26, 0.067, 0.14, true);
  box(wood, 1.195, 0.507, 0.4, 0.53, 0.079, 0.54);
  box(wood, 1.195, 0.838, 0.181, 0.53, 0.69, 0.074);
  for (const x of [0.997, 1.39])
    for (const z of [0.21, 0.6]) box(metal, x, 0.25, z, 0.04, 0.5, 0.04);
  label("TACLOBAN   /   PH", 0, 1.94, 0.03, 2.14, 0.52, red);
  station(-4.08, 2.76, "Aramyaw");
  obj(sphere, "#c55720", 0, 0.224, 0, 0.222, 0.222, 0.222);
  for (let i = 0; i < 3; i++)
    ring(0, 0.224, 0, 0.221, 0.005).rotation.y = (i * pi2) / 1.5;
  ring(0, 0.224, 0, 0.221, 0.005).rotation.x = pi2;
  station(2.86, 4.68, "Contact", Math.PI);
  box(wood, 0, 0.87, 0, 1.58, 0.076, 0.72);
  box(metal, 0, 0.432, 0, 1.4, 0.864, 0.54);
  box(dark, 0, 0.93, 0, 0.84, 0.034, 0.46);
  box(dark, 0, 1.19, -0.198, 0.84, 0.51, 0.039);
  label("Get in touch", 0, 1.19, -0.171, 0.791, 0.462, "#163944", "#53dbff");
  station(-2.13, 4.87, "Solar", Math.PI);
  box("#dddddc", 0, 1.6, 0, 0.78, 0.93, 0.28, true);
  label("SOLAR   /   DC", 0, 1.67, 0.146, 0.6, 0.144);
  for (const x of [-0.21, 0.21])
    line(
      x < 0 ? red : dark,
      0.025,
      [x, 1.19, 0],
      [x, 0.83, 0.13],
      [x, 0.5, 0.21],
    );
  box(dark, 0, 0.27, 0.17, 1, 0.54, 0.57, true);
  station(4.9, 0, "", -pi2);
  for (const y of [0.13, 1.04, 2.01, 2.91]) box(metal, 0, y, 0, 4.5, 0.07, 0.8);
  for (const x of [-2.21, 0, 2.21])
    for (const z of [-0.36, 0.36]) box(metal, x, 1.5, z, 0.069, 3, 0.069);
  for (let i = 0; i < 5; i++) ring(i * 0.72 - 1.52, 0.51, 0, 0.252, 0.094);
  for (let i = 0; i < 10; i++) {
    const x = (i % 5) * 0.84 - 1.69,
      y = i < 5 ? 1.38 : 2.35;
    box(wood, x, y, 0, 0.786, 0.576, 0.67);
    box("#c7a575", x, y, 0, 0.112, 0.579, 0.677);
  }
  station(-2.43, -1.69);
  for (let i = 0; i < 3; i++)
    ring(0, 0.11 + 0.201 * i, 0, 0.263, 0.104).rotation.x = pi2;
  ring(0, 0.65, 0.005, 0.198, 0.017, chrome).rotation.x = pi2;
  station(3.47, -1.82);
  box(red, 0, 0.139, 0, 0.32, 0.159, 0.827, true);
  line(metal, 0.035, [0, 0.14, -0.32], [0, 1.07, -0.63]);
  for (const x of [-0.162, 0.162])
    for (const z of [-0.31, 0.31])
      ring(x, 0.082, z, 0.058, 0.022).rotation.y = pi2;
  for (const x of [0.52, 0.93]) {
    for (const s of [-1, 1])
      line(red, 0.027, [x + 0.14 * s, 0.023, 0], [x, 0.324, 0]);
    box(chrome, x, 0.345, 0, 0.16, 0.047, 0.114);
  }
  station(-3.65, -1.67);
  obj(sphere, red, 0, 0.317, 0, 0.278, 0.24, 0.492);
  box(dark, 0, 0.62, 0, 0.32, 0.238, 0.434, true);
  line(
    orange,
    0.014,
    [0, 0.61, 0.12],
    [0.61, 0.038, 0.81],
    [0.04, 0.021, 1.53],
    [0.31, 0.025, 1.97],
    [0.96, 0.026, 1.15],
    [0.36, 0.025, 1.35],
  );
  station(-4.83, 1.78, "Lights", pi2);
  box(orange, 0, 1.4, 0, 0.18, 0.26, 0.09);
  box(dark, 0, 1.4, 0.061, 0.079, 0.128, 0.036);

  // Tools, leads and fabric on the service bench
  station(-4.85, -3.19, "Services", pi2);
  for (const x of [0.62, 0.69, 0.76])
    ring(x, 1.48, 0.02, 0.23, 0.016, x === 0.69 ? red : dark);
  for (const sign of [-1, 1])
    box(
      sign === 1 ? red : dark,
      0.69 + 0.15 * sign,
      1.16,
      0.02,
      0.048,
      0.17,
      0.045,
      true,
    ).rotation.z = sign * 0.27;
  line(chrome, 0.013, [-0.89, 1.043, 0.32], [-0.11, 1.043, 0.19]);
  ring(-0.09, 1.045, 0.19, 0.037, 0.014, chrome).rotation.x = pi2;
  line(dark, 0.027, [-0.9, 1.045, 0.32], [-0.66, 1.045, 0.28]);
  for (let i = 0; i < 9; i++) {
    const x = 0.29 + 0.21 * Math.sin(i * 16),
      z = 0.22 + 0.1 * Math.cos(i * 5);
    obj(new T.CylinderGeometry(0.022, 0.022, 0.018, 6), chrome, x, 1.031, z);
    obj(new T.CylinderGeometry(0.011, 0.011, 0.033, 8), metal, x, 1.05, z);
  }
  const rag = new T.PlaneGeometry(0.38, 0.43, 15, 15);
  const attr = rag.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i);
    attr.setXYZ(
      i,
      x,
      Math.sin(63 * x + y * 5) * 0.013 + Math.min(0, 0.063 - y),
      Math.min(y, 0.063),
    );
  }
  const cloth = obj(rag, "#64403c", 0.953, 1.05, 0.352);
  cloth.material.side = T.DoubleSide;
  rag.computeVertexNormals();
  station(-5.01, 2.14, "About", pi2);
  for (let i = 0; i < 3; i++) {
    box("#dfd7c6", i * 0.46, 1.457, 0.051, 0.417, 0.372, 0.017);
    label(
      ["RIDE", "CODE", "PLAY"][i],
      i * 0.46,
      1.48,
      0.064,
      0.363,
      0.271,
      ["#2c7483", red, "#383a61"][i],
    );
  }
  station(4.6, 2.907, "", -pi2);
  label("GM2", 0, 1.78, 0.02, 1.06, 1.21, red);
  label("HONDA    /    CITY", 0, 1.28, 0.03, 1.05, 0.19);
  station(2.53, -2.76);
  box(dark, 0, 0.186, 0, 0.52, 0.34, 0.31, true);
  for (const x of [-0.16, 0.16])
    obj(
      new T.CylinderGeometry(0.033, 0.035, 0.061),
      x < 0 ? red : chrome,
      x,
      0.375,
      0,
    );
  label("12 V", 0, 0.18, 0.158, 0.4, 0.167, "#c29128", dark);
  for (const s of [-1, 1])
    line(
      s === 1 ? red : dark,
      0.011,
      [s * 0.17, 0.4, 0],
      [s * 0.36, 0.16, 0.15],
      [s * 0.46, 0.025, 0.51],
      [s * 0.29, 0.02, 0.68],
      [s * 0.1, 0.02, 0.43],
    );
  // Batch static repetitions without losing their station hit targets.
  for (const g of scene.children) {
    const batches = new Map<string, T.Mesh[]>();
    for (const o of g.children)
      if (o instanceof T.Mesh && !drawers.includes(o)) {
        const key = o.geometry.uuid + o.material.uuid;
        if (!batches.has(key)) batches.set(key, []);
        batches.get(key)!.push(o);
      }
    for (const list of batches.values())
      if (list.length > 2) {
        const inst = new T.InstancedMesh(
          list[0].geometry,
          list[0].material,
          list.length,
        );
        list.forEach((o, i) => {
          o.updateMatrix();
          inst.setMatrixAt(i, o.matrix);
          g.remove(o);
        });
        g.add(inst);
      }
  }
  return drawers;
}
const pi2 = Math.PI / 2;
