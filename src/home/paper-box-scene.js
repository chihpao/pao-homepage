/* eslint-env browser */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";

const FRAME_INTERVAL = 1000 / 30;

const boxPoints = [
  [-1.65, 1.18, 0.65],
  [1.33, 1.05, 0.65],
  [1.54, -1.15, 0.65],
  [-1.45, -1.34, 0.65],
  [-1.15, 1.48, -0.68],
  [1.61, 1.29, -0.68],
  [1.64, -0.97, -0.68],
  [-0.65, 1.14, 0.652],
  [-1.6, 0.05, 0.652],
  [-1.47, -1.03, 0.652],
  [1.51, -0.85, 0.652],
  [0.66, 1.41, -0.66],
  [0.46, 1.09, 0.66],
];

const boxFaces = [
  [[0, 1, 2], "face"],
  [[0, 2, 3], "face"],
  [[0, 4, 5], "light"],
  [[0, 5, 1], "light"],
  [[1, 5, 6], "mid"],
  [[1, 6, 2], "mid"],
  [[0, 7, 8], "light"],
  [[9, 10, 2], "shadow"],
  [[9, 2, 3], "shadow"],
  [[11, 5, 12], "edge"],
  [[12, 5, 1], "edge"],
];

function rectangleGeometry(rectangles, colors) {
  const points = [];
  const faces = [];
  for (const [x, y, width, height, depth, shade] of rectangles) {
    const index = points.length;
    points.push(
      [x, y, depth],
      [x + width, y, depth],
      [x + width, y + height, depth],
      [x, y + height, depth]
    );
    faces.push(
      [[index, index + 1, index + 2], shade],
      [[index, index + 2, index + 3], shade]
    );
  }
  return foldGeometry(points, faces, colors);
}

function gesture(phase, start, end) {
  if (phase <= start || phase >= end) return 0;
  return Math.sin((Math.PI * (phase - start)) / (end - start)) ** 2;
}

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

export function mountPaperBoxScene(container, onUnavailable) {
  const styles = getComputedStyle(container);
  const colors = Object.fromEntries(
    ["dark", "shadow", "mid", "face", "light", "edge"].map((name) => [
      name,
      new Color(styles.getPropertyValue("--fold-" + name).trim()),
    ])
  );
  colors.paper = new Color(styles.getPropertyValue("--paper").trim());
  colors.ink = new Color(styles.getPropertyValue("--deep-ink").trim());
  colors.orange = new Color(styles.getPropertyValue("--action").trim());

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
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
  const character = new Group();
  const body = new Mesh(foldGeometry(boxPoints, boxFaces, colors), material);
  const flap = new Mesh(
    foldGeometry(
      [
        [0, -0.48, 0],
        [0, 0.18, 0],
        [0.73, 0.5, 0.08],
        [0.91, -0.14, 0.12],
        [0.67, 0.09, 0.12],
      ],
      [
        [[0, 1, 2], "orange"],
        [[0, 2, 4], "orange"],
        [[0, 4, 3], "light"],
        [[2, 3, 4], "edge"],
      ],
      colors
    ),
    material
  );
  flap.position.set(1.4, 0.47, 0.68);

  const eyes = new Group();
  eyes.position.y = 0.24;
  const whites = new Mesh(
    rectangleGeometry(
      [
        [-1.26, -0.39, 0.83, 0.76, 0.67, "paper"],
        [0.21, -0.38, 0.62, 0.55, 0.67, "paper"],
      ],
      colors
    ),
    material
  );
  const pupils = new Mesh(
    rectangleGeometry(
      [
        [-0.96, -0.27, 0.28, 0.34, 0.68, "ink"],
        [0.41, -0.26, 0.2, 0.27, 0.68, "ink"],
      ],
      colors
    ),
    material
  );
  const mouth = new Mesh(
    rectangleGeometry([[-0.48, -0.78, 0.76, 0.1, 0.67, "ink"]], colors),
    material
  );
  eyes.add(whites, pupils);
  character.add(body, flap, eyes, mouth);
  world.add(character);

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
    const phase = (seconds % 9) / 9;
    const sway = Math.sin(phase * Math.PI * 2);
    const bob = Math.sin(phase * Math.PI * 4);
    const surprise = gesture(phase, 0.2, 0.49);
    const glance = gesture(phase, 0.28, 0.65);
    const blink = gesture(phase, 0.7, 0.744);

    character.position.y = bob * 0.1 + surprise * 0.15;
    character.rotation.set(
      0.04 + sway * 0.07 - surprise * 0.12,
      -0.2 + sway * 0.11 - glance * 0.12,
      -0.035 + sway * 0.035 + surprise * 0.13
    );
    flap.rotation.y = 0.22 - surprise * 1.46;
    flap.rotation.z = sway * 0.07 - surprise * 0.24;
    pupils.position.x = glance * 0.17 - 0.055;
    eyes.scale.y = 1 - blink * 0.94;
    mouth.scale.x = 1 - glance * 0.34;
    renderer.render(world, camera);
    container.dataset.scene = "ready";
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    hasSize = width > 0 && height > 0;
    if (!hasSize) return;

    const isPhone = landscape.matches || (portrait.matches && width < 590);
    const pixelBudget = isPhone ? 46_000 : 130_000;
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      isPhone ? 0.65 : 0.8,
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
      camera.position.set(0.12, 0.32, 12.4);
      camera.lookAt(0.16, -0.27, 0);
    } else if (landscape.matches) {
      camera.fov = 34;
      camera.position.set(0.37, 0.48, 10.2);
      camera.lookAt(0.27, 0.06, 0);
    } else {
      camera.fov = 31;
      camera.position.set(0.55, 0.46, 14.4);
      camera.lookAt(-0.35, 0.05, 0);
    }
    camera.updateProjectionMatrix();
    if (active) draw();
  }

  function tick(now) {
    frame = 0;
    if (!active || disposed) return;

    const delta = now - lastDraw;
    if (hasSize && now >= nextDraw - 1) {
      // Ignore time spent suspended, so the character resumes at its previous phase.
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
    for (const mesh of [body, flap, whites, pupils, mouth]) {
      mesh.geometry.dispose();
    }
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return { setActive, dispose };
}
