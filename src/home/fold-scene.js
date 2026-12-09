/* eslint-env browser */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";

const FRAME_INTERVAL = 1000 / 30;

const mainFold = [
  [-2.14, -0.18, 0.12],
  [-1.22, 0.78, -0.15],
  [-0.05, 1.32, -0.44],
  [0.86, 1.58, 0.05],
  [2.18, 1.06, -0.6],
  [1.56, 0.42, 0.36],
  [1.89, -0.29, -0.06],
  [0.84, -1.04, -0.35],
  [-0.62, -1.37, 0.24],
  [-0.53, -0.24, 0.9],
  [0.24, 0.49, 1.07],
  [-1.07, -0.59, 0.25],
];

const mainFaces = [
  [[0, 1, 9], "shadow"],
  [[1, 2, 10], "face"],
  [[1, 10, 9], "face"],
  [[2, 3, 10], "mid"],
  [[3, 4, 5], "light"],
  [[3, 5, 10], "light"],
  [[10, 5, 9], "face"],
  [[9, 5, 6], "shadow"],
  [[9, 6, 7], "mid"],
  [[9, 7, 8], "light"],
  [[0, 9, 11], "mid"],
  [[11, 9, 8], "mid"],
];

function foldGeometry(points, faces, colors) {
  const positions = [];
  const shades = [];

  for (const [corners, shade] of faces) {
    const { r, g, b } = colors[shade];
    for (const index of corners) {
      positions.push(...points[index]);
      shades.push(r, g, b);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(shades, 3));
  return geometry;
}

export function mountFoldScene(container, onUnavailable) {
  const styles = getComputedStyle(container);
  const colors = Object.fromEntries(
    ["dark", "shadow", "mid", "face", "light", "edge"].map((name) => [
      name,
      new Color(styles.getPropertyValue("--fold-" + name).trim()),
    ])
  );
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    depth: true,
    powerPreference: "low-power",
  });

  if (!context) throw new Error("WebGL 2 unavailable");
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.setClearColor(0x000000, 0);

  const world = new Scene();
  const camera = new PerspectiveCamera(33, 1, 0.1, 30);
  const material = new MeshBasicMaterial({
    vertexColors: true,
    side: DoubleSide,
  });
  const centerpiece = new Group();
  const main = new Mesh(foldGeometry(mainFold, mainFaces, colors), material);
  centerpiece.add(main);

  const crease = new BufferGeometry();
  const ridges = [2, 10, 10, 9, 10, 5, 9, 7];
  crease.setAttribute(
    "position",
    new Float32BufferAttribute(
      ridges.flatMap((index) => {
        const [x, y, z] = mainFold[index];
        return [x, y, z + 0.014];
      }),
      3
    )
  );
  const creaseMaterial = new LineBasicMaterial({
    color: colors.edge,
    transparent: true,
    opacity: 0.63,
  });
  centerpiece.add(new LineSegments(crease, creaseMaterial));

  const rear = new Mesh(
    foldGeometry(
      [
        [-1.5, 0.12, -0.1],
        [-0.35, 0.7, 0.06],
        [0.12, 1.37, -0.5],
        [1.4, 0.94, -0.2],
        [0.36, 0.19, 0.18],
      ],
      [
        [[0, 1, 4], "dark"],
        [[1, 2, 3], "shadow"],
        [[1, 3, 4], "mid"],
      ],
      colors
    ),
    material
  );
  rear.position.set(-0.33, 0.96, -1.28);

  const foreground = new Mesh(
    foldGeometry(
      [
        [-1.31, 0.18, -0.31],
        [0.1, -0.21, 0.02],
        [1.23, 0.69, -0.37],
        [0.65, -0.45, 0.22],
        [-0.09, -0.59, 0],
      ],
      [
        [[0, 1, 4], "shadow"],
        [[1, 2, 3], "mid"],
        [[1, 3, 4], "dark"],
      ],
      colors
    ),
    material
  );
  foreground.position.set(0.74, -1.22, -0.54);
  world.add(rear, centerpiece, foreground);

  const portrait = window.matchMedia(
    "(orientation: portrait) and (max-width: 820px)"
  );
  const landscape = window.matchMedia(
    "(orientation: landscape) and (max-height: 510px)"
  );

  let active = false;
  let disposed = false;
  let frame = 0;
  let lastDraw = 0;
  let nextDraw = 0;
  let seconds = 0;
  let hasSize = false;
  let drawingWidth = 0;
  let drawingHeight = 0;

  function draw() {
    const sway = Math.sin((seconds * Math.PI * 2) / 19);
    const breathe = Math.sin((seconds * Math.PI * 2) / 27);
    centerpiece.position.y = 0.06 + breathe * 0.17;
    centerpiece.rotation.set(
      -0.06 + sway * 0.12,
      -0.19 + breathe * 0.22,
      -0.07 + sway * 0.054
    );
    rear.rotation.z = -0.13 + breathe * 0.13;
    rear.position.y = 0.98 + sway * 0.13;
    foreground.rotation.z = 0.12 - sway * 0.12;
    foreground.position.y = -1.17 - breathe * 0.13;
    renderer.render(world, camera);
    container.dataset.scene = "ready";
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    hasSize = width > 0 && height > 0;
    if (!hasSize) return;

    const isPhone = landscape.matches || (portrait.matches && width < 590);
    const pixelBudget = isPhone ? 130_000 : 330_000;
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      isPhone ? 1.25 : 2,
      Math.sqrt(pixelBudget / (width * height))
    );
    const nextWidth = Math.max(1, Math.floor(width * dpr));
    const nextHeight = Math.max(1, Math.floor(height * dpr));

    if (nextWidth !== drawingWidth || nextHeight !== drawingHeight) {
      drawingWidth = nextWidth;
      drawingHeight = nextHeight;
      renderer.setSize(drawingWidth, drawingHeight, false);
    }

    camera.aspect = width / height;
    if (portrait.matches) {
      camera.fov = 33;
      camera.position.set(0.24, 0.16, 10.8);
      camera.lookAt(0.04, -0.32, 0.08);
    } else if (landscape.matches) {
      camera.fov = 34;
      camera.position.set(0.45, 0.47, 9.8);
      camera.lookAt(-0.28, 0.06, 0);
    } else {
      camera.fov = 31;
      camera.position.set(0.58, 0.38, 9.8);
      camera.lookAt(-0.1, 0.02, 0);
    }
    camera.updateProjectionMatrix();
    if (active) draw();
  }

  function tick(now) {
    frame = 0;
    if (!active || disposed) return;

    const delta = now - lastDraw;
    if (hasSize && now >= nextDraw - 1) {
      // Ignore time spent suspended, so the fold resumes at its previous phase.
      if (lastDraw) seconds += Math.min(delta, 80) / 1000;
      lastDraw = now;
      nextDraw = Math.max(nextDraw + FRAME_INTERVAL, now + 4);
      draw();
    }
    frame = window.requestAnimationFrame(tick);
  }

  function setActive(value) {
    if (value === active || disposed) return;
    active = value;
    lastDraw = 0;
    nextDraw = 0;

    if (active) {
      frame = window.requestAnimationFrame(tick);
    } else {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function handleContextLost(event) {
    event.preventDefault();
    onUnavailable();
  }

  const resizeObserver = new ResizeObserver(resize);
  canvas.addEventListener("webglcontextlost", handleContextLost);
  container.appendChild(canvas);
  resizeObserver.observe(container);
  resize();

  function dispose() {
    if (disposed) return;
    setActive(false);
    disposed = true;
    resizeObserver.disconnect();
    canvas.removeEventListener("webglcontextlost", handleContextLost);
    for (const geometry of [
      main.geometry,
      crease,
      rear.geometry,
      foreground.geometry,
    ]) {
      geometry.dispose();
    }
    material.dispose();
    creaseMaterial.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return { setActive, dispose };
}
