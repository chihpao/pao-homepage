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
const FULL_TURN = Math.PI * 2;

function tiltStrength(degrees) {
  return (
    Math.sign(degrees) * Math.min(1, Math.max(0, Math.abs(degrees) - 4) / 24)
  );
}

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
  [-1.27, -1.27, -0.68],
  [-0.18, 1.31, -0.691],
  [0.28, 1.33, -0.691],
  [0.46, -0.85, -0.691],
  [-0.01, -0.89, -0.691],
  [0.62, -0.45, -0.694],
  [1.31, -0.37, -0.694],
  [1.33, -0.74, -0.694],
  [0.64, -0.83, -0.694],
];

const boxFaces = [
  [[0, 1, 2], "face"],
  [[0, 2, 3], "face"],
  [[0, 4, 5], "light"],
  [[0, 5, 1], "light"],
  [[1, 5, 6], "mid"],
  [[1, 6, 2], "mid"],
  [[0, 3, 13], "mid"],
  [[0, 13, 4], "mid"],
  [[4, 13, 6], "face"],
  [[4, 6, 5], "face"],
  [[3, 2, 6], "shadow"],
  [[3, 6, 13], "shadow"],
  [[0, 7, 8], "light"],
  [[9, 10, 2], "shadow"],
  [[9, 2, 3], "shadow"],
  [[11, 5, 12], "edge"],
  [[12, 5, 1], "edge"],
  [[14, 15, 16], "light"],
  [[14, 16, 17], "light"],
  [[18, 19, 20], "orange"],
  [[18, 20, 21], "orange"],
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
  const smile = new Mesh(
    rectangleGeometry(
      [
        [-0.53, -0.69, 0.17, 0.17, 0.673, "ink"],
        [-0.36, -0.86, 0.63, 0.17, 0.673, "ink"],
        [0.27, -0.69, 0.17, 0.17, 0.673, "ink"],
      ],
      colors
    ),
    material
  );
  smile.visible = false;
  eyes.add(whites, pupils);
  character.add(body, flap, eyes, mouth, smile);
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
  let greetingAt = -Infinity;
  let parcelMood = 0;
  let parcelFocused = false;
  let parcelHovered = false;
  let hasSize = false;
  let drawingWidth = 0;
  let drawingHeight = 0;
  let yaw = 0;
  let pitch = 0;
  let targetYaw = 0;
  let targetPitch = 0;
  let mouseTurn = 0;
  let followingMouse = false;
  let neutralTilt;
  let turnRate = 0;
  let eyeTargetX = 0;
  let eyeTargetY = 0;
  let dragPointer;
  let dragOrigin;
  let dragged = false;
  const home = container.parentElement;
  const inputEvents = new AbortController();
  const options = { signal: inputEvents.signal };
  let permissionButton;

  function draw(elapsed = 0) {
    targetYaw += turnRate * elapsed;
    const smoothing = 1 - Math.exp(-elapsed * 11);
    parcelMood +=
      (Number(parcelFocused || parcelHovered) - parcelMood) * smoothing;

    const phase = (seconds % 9) / 9;
    const sway = Math.sin(phase * FULL_TURN);
    const bob = Math.sin(phase * FULL_TURN * 2);
    const greetingTime = Math.min(1, (seconds - greetingAt) / 1.65);
    const greeting = gesture(greetingTime, 0, 1);
    const surprise = Math.max(gesture(phase, 0.2, 0.49) * 0.55, parcelMood);
    const glance = gesture(phase, 0.28, 0.65);
    const blink = gesture(phase, 0.7, 0.744);
    const response = Math.max(greeting, parcelMood * 0.8);
    const front = Math.round(yaw / FULL_TURN) * FULL_TURN;
    const desiredYaw = targetYaw + (front - targetYaw) * response;
    yaw += (desiredYaw - yaw) * smoothing;
    pitch += (targetPitch * (1 - response) - pitch) * smoothing;
    const wave = greeting * Math.sin(greetingTime * FULL_TURN * 2.5);
    const hop = greeting * 0.46 - gesture(greetingTime, 0, 0.18) * 0.15;
    const lift = bob * 0.1 + surprise * 0.12 + hop;

    character.position.y = lift;
    character.scale.set(1 - greeting * 0.025, 1 + greeting * 0.035, 1);
    character.rotation.set(
      pitch + 0.04 + sway * 0.07 - surprise * 0.12 - greeting * 0.11,
      yaw - 0.2 + sway * 0.11 - glance * 0.12 + greeting * 0.1,
      -0.035 + sway * 0.035 + surprise * 0.1 + wave * 0.12,
      "YXZ"
    );
    flap.rotation.y = 0.22 - Math.max(surprise, greeting) * 1.46;
    flap.rotation.z = sway * 0.07 - surprise * 0.24 + wave * 0.62;
    const desiredEyeX = (eyeTargetX + glance * 0.1) * (1 - greeting);
    pupils.position.x += (desiredEyeX - pupils.position.x) * smoothing;
    pupils.position.y +=
      (eyeTargetY * (1 - greeting) - pupils.position.y) * smoothing;
    eyes.scale.y = 1 - blink * 0.94 * (1 - response) + response * 0.08;
    mouth.scale.x = 1 - glance * 0.34;
    smile.visible = response > 0.28;
    mouth.visible = !smile.visible;
    container.style.setProperty("--shadow-scale", (1 + lift * 0.4).toFixed(3));
    container.style.setProperty(
      "--shadow-opacity",
      (0.75 - lift * 0.3).toFixed(3)
    );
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
      const elapsed = lastDraw ? Math.min(delta, 80) / 1000 : 0;
      seconds += elapsed;
      lastDraw = now;
      nextDraw = Math.max(nextDraw + FRAME_INTERVAL, now + 4);
      draw(elapsed);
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
      neutralTilt = undefined;
      turnRate = 0;
      targetPitch = 0;
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function handleContextLost(event) {
    event.preventDefault();
    onUnavailable();
  }

  function followMouse(event) {
    if (!active || dragPointer !== undefined || event.pointerType !== "mouse")
      return;
    const { left, top, width, height } = home.getBoundingClientRect();
    const pointerYaw = ((event.clientX - left) / width - 0.5) * FULL_TURN;
    if (!followingMouse) {
      mouseTurn = Math.round((yaw - pointerYaw) / FULL_TURN) * FULL_TURN;
      followingMouse = true;
    }
    turnRate = 0;
    targetYaw = mouseTurn + pointerYaw;
    targetPitch = ((event.clientY - top) / height - 0.5) * 0.45;
    eyeTargetX = ((event.clientX - left) / width - 0.5) * 0.25;
    eyeTargetY = (0.5 - (event.clientY - top) / height) * 0.14;
  }

  function resetMouse(event) {
    if (event.pointerType !== "mouse" || !followingMouse) return;
    followingMouse = false;
    targetYaw = Math.round(yaw / FULL_TURN) * FULL_TURN;
    targetPitch = 0;
    eyeTargetX = 0;
    eyeTargetY = 0;
    neutralTilt = undefined;
  }

  function followTilt({ beta, gamma }) {
    if (!active || followingMouse || dragPointer !== undefined) return;
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) {
      turnRate = 0;
      targetPitch = 0;
      return;
    }

    // The sensor axes are fixed to the device, so rotate them with the display.
    const angle = window.screen.orientation?.angle ?? window.orientation ?? 0;
    const screenRadians = (angle * Math.PI) / 180;
    const betaRadians = (beta * Math.PI) / 180;
    const gammaRadians = (gamma * Math.PI) / 180;
    const gravityX = Math.cos(betaRadians) * Math.sin(gammaRadians);
    const gravityY = Math.sin(betaRadians);
    const gravityZ = Math.cos(betaRadians) * Math.cos(gammaRadians);
    const sideways =
      gravityX * Math.cos(screenRadians) - gravityY * Math.sin(screenRadians);
    const forward =
      gravityY * Math.cos(screenRadians) + gravityX * Math.sin(screenRadians);
    const roll =
      (Math.asin(Math.max(-1, Math.min(1, sideways))) * 180) / Math.PI;
    const incline = (Math.atan2(forward, gravityZ) * 180) / Math.PI;
    if (neutralTilt?.angle !== angle) neutralTilt = { angle, roll, incline };
    const frontBack = ((incline - neutralTilt.incline + 540) % 360) - 180;
    turnRate = tiltStrength(roll - neutralTilt.roll) * 2.8;
    targetPitch = tiltStrength(frontBack) * 0.42;
  }

  function enableTilt() {
    const orientation = window.DeviceOrientationEvent;
    if (
      !window.isSecureContext ||
      !orientation ||
      (!navigator.maxTouchPoints &&
        !window.matchMedia("(any-pointer: coarse)").matches)
    )
      return;

    if (typeof orientation.requestPermission !== "function") {
      window.addEventListener("deviceorientation", followTilt, options);
      return;
    }

    permissionButton = document.createElement("button");
    permissionButton.type = "button";
    permissionButton.className = "scene-permission";
    permissionButton.textContent = "啟用傾斜控制";
    permissionButton.addEventListener(
      "click",
      async () => {
        permissionButton.disabled = true;
        try {
          const permission = await orientation.requestPermission();
          if (permission === "granted" && !disposed) {
            window.addEventListener("deviceorientation", followTilt, options);
          }
        } catch {
          // The idle animation remains available when the browser blocks sensors.
        } finally {
          permissionButton.remove();
        }
      },
      options
    );
    container.after(permissionButton);
  }

  const parcelLink = home.querySelector(".portfolio-link");
  const helloButton = home.querySelector("[data-hello]");

  const setParcelHover = (event) => {
    if (event.pointerType === "mouse")
      parcelHovered = event.type === "pointerenter";
  };
  parcelLink?.addEventListener("pointerenter", setParcelHover, options);
  parcelLink?.addEventListener("pointerleave", setParcelHover, options);
  parcelLink?.addEventListener(
    "focus",
    () => {
      parcelFocused = true;
    },
    options
  );
  parcelLink?.addEventListener(
    "blur",
    () => {
      parcelFocused = false;
    },
    options
  );
  home.addEventListener(
    "pao:hello",
    () => {
      greetingAt = seconds;
    },
    options
  );

  function startDrag(event) {
    if (!active || !event.isPrimary || event.button !== 0) return;
    dragged = false;
    dragPointer = event.pointerId;
    dragOrigin = { x: event.clientX, y: event.clientY, yaw, pitch };
    helloButton.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (event.pointerId !== dragPointer) return;
    const dx = event.clientX - dragOrigin.x;
    const dy = event.clientY - dragOrigin.y;
    if (Math.hypot(dx, dy) < 8 && !dragged) return;
    dragged = true;
    container.setAttribute("data-dragging", "");
    turnRate = 0;
    followingMouse = false;
    targetYaw = dragOrigin.yaw + (dx / 190) * FULL_TURN;
    targetPitch = Math.max(-0.55, Math.min(0.55, dragOrigin.pitch + dy / 260));
  }

  function finishDrag(event) {
    if (event.pointerId !== dragPointer) return;
    dragPointer = undefined;
    container.removeAttribute("data-dragging");
    neutralTilt = undefined;
    if (dragged) targetPitch = 0;
  }

  helloButton?.addEventListener("pointerdown", startDrag, options);
  helloButton?.addEventListener("pointermove", moveDrag, options);
  helloButton?.addEventListener("pointerup", finishDrag, options);
  helloButton?.addEventListener("pointercancel", finishDrag, options);
  helloButton?.addEventListener("lostpointercapture", finishDrag, options);
  helloButton?.addEventListener(
    "click",
    (event) => {
      if (dragged && event.detail !== 0) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      dragged = false;
    },
    { ...options, capture: true }
  );
  home.addEventListener("pointermove", followMouse, options);
  home.addEventListener("pointerleave", resetMouse, options);
  enableTilt();

  const resizeObserver = new ResizeObserver(resize);
  canvas.addEventListener("webglcontextlost", handleContextLost);
  container.appendChild(canvas);
  resizeObserver.observe(container);
  resize();

  function dispose() {
    if (disposed) return;
    setActive(false);
    disposed = true;
    inputEvents.abort();
    permissionButton?.remove();
    resizeObserver.disconnect();
    canvas.removeEventListener("webglcontextlost", handleContextLost);
    for (const mesh of [body, flap, whites, pupils, mouth, smile]) {
      mesh.geometry.dispose();
    }
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return { setActive, dispose };
}
