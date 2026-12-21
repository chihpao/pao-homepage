/* eslint-env browser */
// Live2D-grade layered feline rig for TATA (1448x1086 virtual coordinates).
// Features spring physics, anchored ribcage breathing, spline S-wave tail mesh,
// 2.5D head parallax, dynamic pupils, slow-blink cat kisses, kneading paws,
// and an autonomous life state machine so TATA feels truly alive at rest.

import { createSpring, clamp, lerp, drawSplineMesh } from "./physics";

const W = 1448;
const H = 1086;

// Source tail spine from rump root (1182, 772) around to striped tip (558, 892)
const TAIL_SPINE = [
  [1182, 772],
  [1124, 820],
  [1048, 864],
  [962, 897],
  [874, 918],
  [788, 927],
  [706, 926],
  [638, 916],
  [588, 902],
  [558, 888],
];

// Asymmetric half-widths matching the organic tapered curve of TATA's tail
const TAIL_HALF_W = [
  [68, 86],
  [66, 78],
  [64, 72],
  [62, 70],
  [60, 68],
  [58, 66],
  [56, 62],
  [52, 56],
  [44, 48],
  [34, 38],
];

// Key anatomical pivots (matched to TATA-04-1plus4.png 1448x1086)
const PIVOT = {
  head: [478, 468],
  earL: [345, 212],
  earR: [622, 210],
  paw: [604, 728],
  nose: [482, 456],
  eyeL: [397, 370],
  eyeR: [558, 360],
};

export function createTataRig(canvas, layers, reduceMotion, callbacks = {}) {
  const ctx = canvas.getContext("2d");

  // Dynamic DPR scaling capped at 2 for crisp retina fur without GPU strain
  function syncResolution() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(
      320,
      Math.min(W, Math.round(rect.width * dpr * 1.15))
    );
    const targetH = Math.round((targetW * H) / W);
    if (Math.abs(canvas.width - targetW) > 32) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }
  syncResolution();

  // Second-order springs for organic feline inertia & follow-through
  const springs = {
    headX: createSpring(0, 95, 14),
    headY: createSpring(0, 95, 14),
    headRot: createSpring(0, 88, 13),
    headScaleX: createSpring(1, 110, 16),
    earL: createSpring(0, 190, 15),
    earR: createSpring(0, 190, 15),
    pawRot: createSpring(0, 145, 13),
    pawX: createSpring(0, 145, 13),
    pawY: createSpring(0, 145, 13),
    tailAmp: createSpring(1, 45, 9),
    tailLift: createSpring(0, 62, 11),
    tailSpeed: createSpring(1.1, 40, 10),
    eyeLClose: createSpring(0, 180, 22),
    eyeRClose: createSpring(1, 155, 19), // Signature gentle resting wink!
    pupilX: createSpring(0, 140, 18),
    pupilY: createSpring(0, 140, 18),
    dilation: createSpring(1, 70, 12),
    drowsy: createSpring(0, 28, 9),
    bodyStretch: createSpring(0, 55, 11),
    purrGlow: createSpring(0, 40, 10),
    noseScrunch: createSpring(0, 240, 18),
  };

  let lifeState = "awake"; // awake | curious | nuzzle | playful | drowsy | sleeping
  let action = "idle";
  let actionTime = 0;
  let actionDuration = 2.0;
  let ambientTime = 0;
  let lastInteractionAt = performance.now();
  let nextBlinkAt = 3.2;
  let blinkPhase = 0;
  let blinkSlow = false;
  let nextEarTwitchAt = 5.5;
  let earTwitchTimer = 0;
  let earTwitchSide = 1;
  let nextSpontaneousAt = 16;
  let nudgedThisCycle = false;
  let nightMode = false;
  let playMode = false;
  let affectionLevel = 0; // 0..100 from visitor bond
  let lookTarget = { x: 0, y: 0, active: false, excited: false };
  let activeStroking = false;
  let strokeIntensity = 0;
  let strokeDir = 0;
  let wakeSequence = 0;
  let pawSwatTimer = 0;
  let pawSwatSide = 0;
  let lastSwatAt = 0;
  let rafId = null;
  let prevFrame = performance.now();
  let paused = false;

  // Sleep sketch arcs drifting gently upward
  const sleepArcs = [
    { x: 748, y: 206, phase: 0, scale: 0.72 },
    { x: 786, y: 158, phase: 0.38, scale: 0.95 },
    { x: 822, y: 108, phase: 0.74, scale: 1.15 },
  ];

  // Track subtle performance timing
  let fpsSampleCount = 0;
  let lastFpsStamp = performance.now();
  let lastFrameMs = 16.7;

  function triggerBlink(slow = false) {
    blinkPhase = slow ? 0.92 : 0.24;
    blinkSlow = slow;
    nextBlinkAt = ambientTime + (slow ? 6.5 : 3.2 + Math.random() * 4.4);
  }

  function setLookTarget(nx, ny, opts = {}) {
    lookTarget.x = clamp(nx, -1, 1);
    lookTarget.y = clamp(ny, -1, 1);
    lookTarget.active = true;
    lookTarget.excited = Boolean(opts.excited);
  }

  function clearLookTarget() {
    lookTarget.active = false;
    lookTarget.excited = false;
  }

  function setMood(mood) {
    nightMode = mood === "night";
  }

  function setPlayMode(on) {
    playMode = Boolean(on);
    if (playMode) {
      lastInteractionAt = performance.now();
      nudgedThisCycle = false;
      if (lifeState === "sleeping" || lifeState === "drowsy") {
        wakeUp();
      } else {
        lifeState = "playful";
        action = "play";
        actionTime = 0;
        actionDuration = 999;
      }
      springs.earL.impulse(-1.4);
      springs.earR.impulse(1.4);
    } else {
      lifeState = "awake";
      if (action === "play") {
        action = "idle";
      }
      clearLookTarget();
    }
    if (reduceMotion.matches) renderFrame(0.016);
  }

  function setStroking(active, speed = 0, dirX = 0) {
    activeStroking = active;
    strokeIntensity = clamp(speed / 1200, 0, 1);
    strokeDir = clamp(dirX, -1, 1);
    if (active) {
      lastInteractionAt = performance.now();
      nudgedThisCycle = false;
      if (lifeState === "sleeping") {
        wakeUp();
      }
    }
  }

  function setAffection(val) {
    affectionLevel = clamp(val, 0, 100);
  }

  function wakeUp() {
    lifeState = "awake";
    action = "wake";
    actionTime = 0;
    actionDuration = 2.0;
    wakeSequence = 1.6;
    nudgedThisCycle = false;
    lastInteractionAt = performance.now();
    springs.drowsy.set(0);
    springs.earL.impulse(-1.9);
    springs.earR.impulse(1.9);
    springs.headY.impulse(-42);
    springs.bodyStretch.set(0.75);
    callbacks.onAction?.("wake");
    if (reduceMotion.matches) renderFrame(0.016);
  }

  function triggerSwat(dirBias = 0) {
    const now = performance.now();
    if (now - lastSwatAt < 520) return false;
    lastSwatAt = now;
    pawSwatTimer = 0.56;
    pawSwatSide = dirBias;
    springs.pawRot.impulse(12.5);
    springs.pawY.impulse(-190);
    springs.pawX.impulse(-90 + dirBias * 55);
    springs.tailLift.impulse(-22);
    springs.dilation.set(1.38);
    callbacks.onSwat?.();
    return true;
  }

  function play(name) {
    lastInteractionAt = performance.now();
    nudgedThisCycle = false;

    if (name === "sleep") {
      playMode = false;
      lifeState = "sleeping";
      action = "sleep";
      actionTime = 0;
      actionDuration = 999;
      if (reduceMotion.matches) {
        springs.drowsy.snap(1);
        springs.eyeLClose.snap(1);
        springs.eyeRClose.snap(1);
        renderFrame(0.016);
      }
      return;
    }

    if (name === "wake") {
      wakeUp();
      return;
    }

    if (name === "play") {
      setPlayMode(true);
      return;
    }

    if (name === "idle" || name === "stop") {
      if (!playMode && lifeState !== "sleeping") {
        lifeState = "awake";
        action = "idle";
      }
      if (reduceMotion.matches) renderFrame(0.016);
      return;
    }

    if (lifeState === "sleeping") {
      wakeUp();
      return;
    }

    action = name;
    actionTime = 0;
    lifeState =
      name === "rub" || name === "chin" || name === "pet" ? "nuzzle" : "awake";

    switch (name) {
      case "paw":
        actionDuration = 2.0;
        springs.pawRot.impulse(10);
        springs.pawY.impulse(-120);
        springs.earL.impulse(-0.9);
        break;
      case "chin":
        actionDuration = 2.4;
        springs.headY.impulse(-38);
        springs.headRot.impulse(-0.45);
        springs.earL.impulse(-0.8);
        springs.earR.impulse(0.8);
        triggerBlink(true);
        break;
      case "boop":
        actionDuration = 1.65;
        springs.noseScrunch.snap(1);
        springs.headY.impulse(-52);
        springs.earL.impulse(-2.2);
        springs.earR.impulse(2.2);
        springs.eyeRClose.impulse(-4.5);
        break;
      case "rub":
        actionDuration = 2.2;
        springs.headRot.impulse(-0.7);
        springs.headX.impulse(-45);
        triggerBlink(true);
        break;
      case "pet":
        actionDuration = 2.2;
        springs.bodyStretch.impulse(2.2);
        springs.tailLift.impulse(-18);
        triggerBlink(true);
        break;
      case "tail":
        actionDuration = 2.1;
        springs.tailAmp.impulse(4.8);
        springs.tailLift.impulse(-32);
        springs.earR.impulse(1.8);
        break;
      case "ear":
        actionDuration = 1.4;
        earTwitchTimer = 0.52;
        earTwitchSide = Math.random() > 0.5 ? 1 : -1;
        springs.earL.impulse(-2.4);
        springs.earR.impulse(2.4);
        break;
      case "blink":
        actionDuration = 1.7;
        triggerBlink(true);
        break;
      case "look":
        actionDuration = 1.9;
        springs.earL.impulse(-1.4);
        springs.earR.impulse(1.4);
        springs.headY.impulse(-35);
        break;
      case "meow":
        actionDuration = 1.9;
        springs.headY.impulse(-42);
        springs.earL.impulse(-1.3);
        springs.earR.impulse(1.3);
        break;
      default:
        actionDuration = 1.8;
    }

    if (reduceMotion.matches) {
      // Snap key pose gently for reduced-motion discrete feedback
      if (name === "paw") {
        springs.pawRot.snap(0.28);
        springs.pawX.snap(-18);
        springs.pawY.snap(-18);
      } else if (name === "rub") {
        springs.headRot.snap(-0.085);
        springs.headX.snap(-12);
        springs.eyeLClose.snap(0.95);
      } else if (name === "tail") {
        springs.tailLift.snap(-18);
      } else {
        springs.pawRot.snap(0);
        springs.pawX.snap(0);
        springs.pawY.snap(0);
        springs.headRot.snap(0);
        springs.headX.snap(0);
        springs.eyeLClose.snap(0);
      }
      renderFrame(0.016);
    }
  }

  // Exact anatomical zone detection adjusted for live head/paw position
  function hitZone(u, v) {
    const x = u * W;
    const y = v * H;
    const hx = x - springs.headX.value;
    const hy = y - springs.headY.value;

    // Hidden sweet spot: pink nose boop!
    if (Math.hypot(hx - PIVOT.nose[0], hy - PIVOT.nose[1]) < 34) {
      return "nose";
    }
    // Ears
    if (
      hy > 55 &&
      hy < 252 &&
      ((hx > 240 && hx < 425) || (hx > 545 && hx < 735))
    ) {
      return "ear";
    }
    // Chin / lower muzzle & cheeks (triggers deep purr + kneading!)
    if (hy >= 460 && hy <= 575 && hx >= 340 && hx <= 605) {
      return "chin";
    }
    // Forehead / head crown
    if (hy >= 160 && hy < 460 && hx >= 235 && hx <= 725) {
      return "head";
    }
    // Crossed front white paws
    if (y >= 680 && y <= 945 && x >= 310 && x <= 620) {
      return "paw";
    }
    // Curved striped tail
    if (y >= 780 && y <= 995 && x >= 560 && x <= 1225) {
      return "tail";
    }
    // Whole cozy back / flank / tummy is pettable!
    if (y >= 220 && y <= 940 && x >= 280 && x <= 1300) {
      return "back";
    }
    return null;
  }

  function updateBehavior(dt) {
    ambientTime += dt;
    actionTime += dt;
    const idleSec = (performance.now() - lastInteractionAt) / 1000;
    const isSleeping = lifeState === "sleeping";

    if (wakeSequence > 0) wakeSequence = Math.max(0, wakeSequence - dt);
    if (pawSwatTimer > 0) pawSwatTimer = Math.max(0, pawSwatTimer - dt);
    if (earTwitchTimer > 0) earTwitchTimer = Math.max(0, earTwitchTimer - dt);
    if (blinkPhase > 0) blinkPhase = Math.max(0, blinkPhase - dt);

    // Autonomous idle lifecycle when not playing or stroking
    if (!playMode && !activeStroking && !isSleeping) {
      const drowsyStart = nightMode ? 36 : 52;
      const sleepStart = nightMode ? 62 : 85;
      if (idleSec > sleepStart) {
        lifeState = "sleeping";
        action = "sleep";
        actionTime = 0;
        callbacks.onAction?.("sleep");
      } else if (idleSec > drowsyStart) {
        lifeState = "drowsy";
      } else if (idleSec > 24 && !nudgedThisCycle && action === "idle") {
        // Proactive gentle attention nudge: perk ear, look at visitor, slight paw reach!
        nudgedThisCycle = true;
        action = "nudge";
        actionTime = 0;
        actionDuration = 2.5;
        springs.earL.impulse(-1.4);
        springs.earR.impulse(1.4);
        springs.pawRot.impulse(4.8);
        springs.pawY.impulse(-42);
        callbacks.onSpontaneous?.("nudge");
      }
    }

    // Spontaneous living moments while awake & idle
    if (
      lifeState === "awake" &&
      action === "idle" &&
      ambientTime >= nextSpontaneousAt
    ) {
      nextSpontaneousAt = ambientTime + 11 + Math.random() * 14;
      const r = Math.random();
      if (r < 0.35 && affectionLevel >= 10) {
        // Affectionate slow-blink cat kiss toward visitor
        triggerBlink(true);
        callbacks.onSpontaneous?.("slowblink");
      } else if (r < 0.7) {
        // Soft ear radar swivel
        earTwitchTimer = 0.45;
        earTwitchSide = Math.random() > 0.5 ? 1 : -1;
      } else {
        // Gentle content stretch/sigh
        springs.bodyStretch.set(0.5);
        setTimeout(() => springs.bodyStretch.set(0), 1100);
      }
    }

    // Auto blinks
    if (!isSleeping && !activeStroking && ambientTime >= nextBlinkAt) {
      triggerBlink(Math.random() < 0.16 + affectionLevel * 0.002);
    }

    // Auto subtle ear twitches
    if (!isSleeping && ambientTime >= nextEarTwitchAt) {
      nextEarTwitchAt = ambientTime + 4.8 + Math.random() * 7.2;
      earTwitchTimer = 0.36;
      earTwitchSide = Math.random() > 0.5 ? 1 : -1;
    }

    // Revert discrete action smoothly back to idle
    if (
      action !== "idle" &&
      action !== "sleep" &&
      action !== "play" &&
      actionTime > actionDuration
    ) {
      action = "idle";
      if (!playMode && lifeState !== "drowsy") lifeState = "awake";
      callbacks.onSettle?.();
    }

    // Compute spring targets based on current state + action + gaze
    const k = clamp(
      Math.sin(clamp(actionTime / actionDuration) * Math.PI),
      0,
      1
    );
    const breathRate = isSleeping
      ? 1.15
      : lifeState === "drowsy"
      ? 1.55
      : playMode
      ? 2.45
      : 1.95;
    const breath = Math.sin(ambientTime * breathRate);

    let tHeadX = 0;
    let tHeadY = breath * 2.2;
    let tHeadRot = 0;
    let tHeadScaleX = 1;
    let tEarL = 0;
    let tEarR = 0;
    let tPawRot = 0;
    let tPawX = 0;
    let tPawY = 0;
    let tTailAmp = 0.65;
    let tTailLift = 0;
    let tTailSpeed = 1.05;
    let tEyeL = 0;
    let tEyeR = 1; // Signature gentle resting wink!
    let tPupilX = 0;
    let tPupilY = 0;
    let tDilation = nightMode ? 1.24 : 0.96;
    let tDrowsy = 0;
    let tPurr = 0;

    // Gaze parallax
    const gx = lookTarget.active && !isSleeping ? lookTarget.x : 0;
    const gy = lookTarget.active && !isSleeping ? lookTarget.y : 0;

    if (!isSleeping) {
      tHeadX += gx * 13;
      tHeadY += gy * 7;
      tHeadRot += gx * 0.042 + (playMode ? gx * 0.025 : 0);
      tHeadScaleX = 1 - Math.abs(gx) * 0.018;
      tPupilX = gx * 10.5;
      tPupilY = gy * 4.5;
      // Ears subtly track horizontal sound/sight direction
      tEarL += gx * 0.055;
      tEarR += gx * 0.055;
    }

    if (playMode) {
      // Alert playful hunter mode: wide round pupils, right eye peeks open, lively sweeping tail!
      tDilation = 1.36;
      tEyeR = 0.18; // Curiously opens both eyes to track the feather!
      tEarL -= 0.06;
      tEarR += 0.06;
      tTailAmp = 1.55;
      tTailSpeed = 2.05;
      tTailLift = -14;
      tHeadY -= 8;
    }

    if (pawSwatTimer > 0) {
      const sp = Math.sin((pawSwatTimer / 0.56) * Math.PI);
      tPawRot = 0.34 * sp;
      tPawX = (-24 + pawSwatSide * 18) * sp;
      tPawY = -36 * sp;
    }

    // Active continuous stroking / rubbing
    if (activeStroking && !isSleeping) {
      tEyeL = 0.92;
      tEyeR = 1;
      tHeadRot = -0.075 + strokeDir * 0.04;
      tHeadX = strokeDir * 14 - 6;
      tHeadY += 8 - strokeIntensity * 4;
      tEarL = -0.14;
      tEarR = 0.14;
      tPurr = 0.9 + strokeIntensity * 0.18;
      tTailAmp = 1.1 + strokeIntensity * 0.35;
      tTailLift = -10 - strokeIntensity * 6;
      // Happy kneading rhythm (踏踏)!
      const knead = Math.sin(ambientTime * (5.0 + strokeIntensity * 1.4));
      tPawRot = 0.08 + knead * 0.075;
      tPawY = -4 - Math.max(0, knead) * 11;
    }

    // Discrete action overlays
    if (action === "paw") {
      tPawRot = 0.44 * k;
      tPawX = -22 * k;
      tPawY = -42 * k;
      tHeadRot += -0.05 * k;
      tEyeR = 1; // Keep signature wink during handshake!
      tPurr = 0.65 * k;
    } else if (action === "rub") {
      tHeadRot += -0.095 * k;
      tHeadX += -18 * k;
      tHeadY += 16 * k;
      tEyeL = Math.max(tEyeL, 0.96 * k);
      tEyeR = 1;
      tEarL -= 0.11 * k;
      tEarR += 0.11 * k;
      tPurr = 0.85 * k;
      tTailAmp = 1.2;
      tTailLift = -12 * k;
    } else if (action === "chin") {
      // Blissful chin scratch: head lifts into scratch + gentle kneading paws!
      const knead = Math.sin(actionTime * 5.8);
      tHeadY -= 16 * k;
      tHeadRot += 0.055 * k;
      tEyeL = Math.max(tEyeL, 0.98 * k);
      tEyeR = 1;
      tEarL -= 0.12 * k;
      tEarR += 0.12 * k;
      tPawRot = 0.09 * k + knead * 0.07 * k;
      tPawY = -Math.max(0, knead) * 13 * k;
      tPurr = 1.0 * k;
      tTailAmp = 1.3;
    } else if (action === "boop") {
      tHeadY -= 14 * k;
      tHeadRot += 0.06 * k;
      tEyeR = lerp(1, 0.2, k); // Cute surprised both-eyes-open!
      tDilation = 1.38;
      tEarL -= 0.16 * k;
      tEarR += 0.16 * k;
      springs.noseScrunch.set(k * 0.85);
    } else if (action === "pet") {
      tEyeL = Math.max(tEyeL, 0.92 * k);
      tHeadY += 8 * k;
      tTailAmp = 1.15;
      tTailLift = -16 * k;
      tPurr = 0.9 * k;
      tEarL -= 0.08 * k;
      tEarR += 0.08 * k;
    } else if (action === "tail") {
      tTailAmp = 2.15 * (0.4 + 0.6 * k);
      tTailSpeed = 2.9;
      tTailLift = -24 * k;
      tHeadRot += 0.05 * k;
      tEyeR = lerp(1, 0.42, k);
    } else if (action === "look" || action === "meow") {
      tHeadY -= 12 * k;
      tEyeR = lerp(1, 0.25, k * 0.85);
      tDilation = 1.2;
      tEarL -= 0.08 * k;
      tEarR += 0.08 * k;
    } else if (action === "nudge") {
      tHeadY -= 8 * k;
      tPawRot = 0.11 * k;
      tPawY = -8 * k;
      tEyeR = lerp(1, 0.35, k);
    }

    if (action !== "boop") {
      springs.noseScrunch.set(0);
    }

    // Drowsy nodding & deep sleep
    if (lifeState === "drowsy") {
      tDrowsy = 0.52;
      const nod = Math.max(0, Math.sin(ambientTime * 1.1)) ** 3;
      tHeadY += 12 + nod * 18;
      tHeadRot -= 0.045 + nod * 0.035;
      tEyeL = Math.max(tEyeL, 0.62 + nod * 0.32);
      tEyeR = 1;
      tTailAmp = 0.32;
      tTailSpeed = 0.62;
    } else if (isSleeping) {
      tDrowsy = 1;
      tHeadY = 26 + breath * 3.8;
      tHeadRot = -0.072;
      tHeadX = -6;
      tEyeL = 1;
      tEyeR = 1;
      tTailAmp = 0.18;
      tTailSpeed = 0.45;
      tTailLift = 6;
      tPurr = 0.32;
      tEarL = -0.05;
      tEarR = 0.05;
    }

    // Natural wake stretch release
    if (wakeSequence < 0.9 && wakeSequence > 0) {
      springs.bodyStretch.set(0);
    }

    // Blink overlay
    if (blinkPhase > 0 && !isSleeping) {
      const total = blinkSlow ? 0.92 : 0.24;
      const p = 1 - blinkPhase / total;
      const lid = blinkSlow
        ? p < 0.25
          ? p / 0.25
          : p < 0.72
          ? 1
          : (1 - p) / 0.28
        : Math.sin(p * Math.PI);
      tEyeL = Math.max(tEyeL, clamp(lid));
      if (blinkSlow) tEyeR = 1;
    }

    // Ear twitch impulse overlay
    if (earTwitchTimer > 0) {
      const flick =
        Math.sin(earTwitchTimer * 44) * (earTwitchTimer / 0.52) * 0.16;
      if (earTwitchSide < 0) tEarL += flick;
      else tEarR += flick;
    }

    // Push targets & step springs
    springs.headX.set(tHeadX);
    springs.headY.set(tHeadY);
    springs.headRot.set(tHeadRot);
    springs.headScaleX.set(tHeadScaleX);
    springs.earL.set(tEarL);
    springs.earR.set(tEarR);
    springs.pawRot.set(tPawRot);
    springs.pawX.set(tPawX);
    springs.pawY.set(tPawY);
    springs.tailAmp.set(tTailAmp);
    springs.tailLift.set(tTailLift);
    springs.tailSpeed.set(tTailSpeed);
    springs.eyeLClose.set(tEyeL);
    springs.eyeRClose.set(tEyeR);
    springs.pupilX.set(tPupilX);
    springs.pupilY.set(tPupilY);
    springs.dilation.set(tDilation);
    springs.drowsy.set(tDrowsy);
    springs.purrGlow.set(tPurr);

    for (const s of Object.values(springs)) {
      s.step(dt);
    }
  }

  // Draw expressive colored-pencil eye matching TATA's exact fur palette (no hard oval clip!)
  function drawLeftEye(closed, px, py, dilation, happySquint) {
    if (
      closed < 0.04 &&
      Math.abs(px) < 0.8 &&
      Math.abs(py) < 0.5 &&
      dilation < 1.08
    ) {
      return; // Pure original illustration eye!
    }
    const cx = PIVOT.eyeL[0];
    const cy = PIVOT.eyeL[1];

    ctx.save();
    // Soft feathered cheek/lid wash matching TATA's exact warm grey-peach pencil fur
    const wash = ctx.createRadialGradient(cx, cy + 1, 14, cx, cy + 1, 56);
    wash.addColorStop(0, "rgba(232, 206, 174, 0.99)");
    wash.addColorStop(0.58, "rgba(226, 198, 162, 0.94)");
    wash.addColorStop(0.84, "rgba(218, 190, 152, 0.45)");
    wash.addColorStop(1, "rgba(218, 190, 152, 0)");
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 56, 28, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Subtle colored-pencil fur hatch strokes so closed lid merges seamlessly into fur!
    if (closed > 0.3) {
      ctx.save();
      ctx.globalAlpha = clamp((closed - 0.3) / 0.5) * 0.28;
      ctx.strokeStyle = "#7c5838";
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      for (const [x0, y0, x1, y1] of [
        [366, 353, 378, 344],
        [384, 354, 396, 345],
        [403, 358, 415, 349],
        [419, 365, 429, 356],
        [374, 379, 386, 386],
        [395, 384, 408, 390],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();
    }

    const openness = clamp(1 - closed);
    if (openness > 0.14) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(357, 353 + (1 - openness) * 14);
      ctx.quadraticCurveTo(398, 345 + (1 - openness) * 28, 438, 378);
      ctx.quadraticCurveTo(
        394,
        395 - (1 - openness) * 14,
        357,
        353 + (1 - openness) * 14
      );
      ctx.closePath();
      ctx.clip();

      // Warm olive-amber feline iris
      ctx.fillStyle = "#a7914c";
      ctx.fillRect(350, 342, 95, 60);

      // Subtle upper iris shadow for living depth
      const ig = ctx.createLinearGradient(0, 348, 0, 390);
      ig.addColorStop(0, "rgba(58, 38, 18, 0.48)");
      ig.addColorStop(0.45, "rgba(182, 162, 86, 0.1)");
      ig.addColorStop(1, "rgba(210, 192, 112, 0.3)");
      ctx.fillStyle = ig;
      ctx.fillRect(350, 342, 95, 60);

      // Feline slit pupil dilates wide in playful/night/boop states!
      const pw = lerp(5.2, 13.5, clamp((dilation - 0.85) / 0.55));
      const ph = lerp(12.5, 16.5, clamp((dilation - 0.85) / 0.55));
      const pxc = cx + px * 0.9;
      const pyc = cy + py * 0.65 - 1;
      ctx.fillStyle = "#2b1c10";
      ctx.beginPath();
      ctx.ellipse(pxc, pyc, pw, ph, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Crisp warm ivory catchlight
      ctx.fillStyle = "rgba(255, 250, 234, 0.94)";
      ctx.beginPath();
      ctx.arc(
        pxc + 4.2,
        pyc - 4.5,
        dilation > 1.15 ? 3.5 : 2.6,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    // Hand-drawn sepia pencil upper eyelid / happy closed crescent
    ctx.strokeStyle = "#482b16";
    ctx.lineWidth = lerp(4.2, 5.2, closed);
    ctx.lineCap = "round";
    ctx.beginPath();
    if (happySquint && closed > 0.72) {
      // Blissful smiling arc ^
      ctx.moveTo(356, 368);
      ctx.quadraticCurveTo(397, 351, 437, 378);
    } else {
      ctx.moveTo(357, 353 + closed * 17);
      ctx.quadraticCurveTo(397, 346 + closed * 36, 437, 378);
    }
    ctx.stroke();

    // Subtle lower contour when awake
    if (openness > 0.25) {
      ctx.strokeStyle = "rgba(72, 43, 22, 0.55)";
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(361, 359 + (1 - openness) * 10);
      ctx.quadraticCurveTo(395, 392 - (1 - openness) * 12, 435, 379);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Right eye is softly winking at rest; gently peeks open when curious, alert, or booped!
  function drawRightEyePeek(closed, px, py, dilation) {
    if (closed > 0.85) return; // Keep signature original winking pencil stroke!
    const openness = clamp(1 - closed);
    const cx = PIVOT.eyeR[0];
    const cy = PIVOT.eyeR[1];

    ctx.save();
    // Soft feathered peach cheek wash (NO hard oval edge!)
    const bg = ctx.createRadialGradient(cx, cy + 1, 10, cx, cy + 1, 52);
    bg.addColorStop(0, "rgba(246, 206, 156, 0.96)");
    bg.addColorStop(0.62, "rgba(242, 194, 140, 0.78)");
    bg.addColorStop(1, "rgba(242, 194, 140, 0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 52, 26, -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Peek olive iris + pupil
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(517, 377);
    ctx.quadraticCurveTo(
      558,
      344 + (1 - openness) * 28,
      600,
      346 + (1 - openness) * 10
    );
    ctx.quadraticCurveTo(560, 384 - (1 - openness) * 16, 517, 377);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = "#a7914c";
    ctx.fillRect(514, 340, 92, 48);
    const pw = lerp(4.8, 12.2, clamp((dilation - 0.85) / 0.55));
    const pxc = cx + px * 0.85;
    const pyc = cy + py * 0.55;
    ctx.fillStyle = "#2b1c10";
    ctx.beginPath();
    ctx.ellipse(pxc, pyc, pw, 13.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 250, 234, 0.92)";
    ctx.beginPath();
    ctx.arc(pxc + 3.8, pyc - 3.6, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp upper lid line
    ctx.strokeStyle = "#482b16";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(518, 377);
    ctx.quadraticCurveTo(
      558,
      344 + (1 - openness) * 28,
      600,
      346 + (1 - openness) * 10
    );
    ctx.stroke();
    ctx.restore();
  }

  function renderFrame(dt) {
    if (!reduceMotion.matches) {
      updateBehavior(dt);
    }

    const sx = canvas.width / W;
    const sy = canvas.height / H;
    const isSleeping = lifeState === "sleeping";
    const breathRate = isSleeping
      ? 1.15
      : lifeState === "drowsy"
      ? 1.55
      : playMode
      ? 2.45
      : 1.95;
    const breath = Math.sin(ambientTime * breathRate);
    const purrVib =
      springs.purrGlow.value > 0.25 && !reduceMotion.matches
        ? Math.sin(ambientTime * 26 * Math.PI * 2) *
          0.55 *
          springs.purrGlow.value
        : 0;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(sx, sy);

    // 1. Soft grounded contact shadow on the linen cushion (subtle warm sepia)
    const shadowAlpha = nightMode ? 0.34 : 0.24;
    const shGrad = ctx.createRadialGradient(745, 922, 60, 745, 922, 495);
    shGrad.addColorStop(0, `rgba(92, 56, 30, ${shadowAlpha})`);
    shGrad.addColorStop(0.55, `rgba(110, 70, 38, ${shadowAlpha * 0.45})`);
    shGrad.addColorStop(1, "rgba(110, 70, 38, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(
      745,
      926 + breath * 1.2,
      495 + breath * 4,
      82,
      -0.02,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // 2. Body rendered with anchored vertical ribcage breathing warp (cushion line stays 100% locked!)
    const stretch = springs.bodyStretch.value;
    const inhale = breath * 0.011 + stretch * 0.032;
    const bodySlices = 6;
    const yStart = 180;
    const yEnd = 1000;
    for (let i = 0; i < bodySlices; i++) {
      const f0 = i / bodySlices;
      const f1 = (i + 1) / bodySlices;
      const sy0 = yStart + (yEnd - yStart) * f0;
      const sy1 = yStart + (yEnd - yStart) * f1;
      // Weight is 1.0 at upper back/ribcage, tapering smoothly to 0.0 at bottom paws!
      const w0 = Math.sin((1 - f0) * Math.PI * 0.5) ** 1.6;
      const w1 = Math.sin((1 - f1) * Math.PI * 0.5) ** 1.6;
      const dy0 = sy0 - w0 * inhale * 210 + purrVib * w0;
      const dy1 = sy1 - w1 * inhale * 210 + purrVib * w1;
      const dxExpand = w0 * inhale * 18;
      ctx.drawImage(
        layers.body,
        0,
        sy0,
        W,
        sy1 - sy0 + 1,
        -dxExpand,
        dy0,
        W + dxExpand * 2,
        dy1 - dy0 + 1.5
      );
    }

    // 3. Curved striped tail rendered via spline mesh (fluid traveling S-wave!)
    const tAmp = springs.tailAmp.value;
    const tSpd = springs.tailSpeed.value;
    const tLift = springs.tailLift.value;
    const dstSpine = TAIL_SPINE.map(([bx, by], i) => {
      const u = i / (TAIL_SPINE.length - 1); // 0 at rump root -> 1 at tip
      const flex = u ** 1.55;
      const wave =
        Math.sin(ambientTime * 2.15 * tSpd - i * 0.52) * 14 * tAmp * flex;
      const curl =
        Math.cos(ambientTime * 1.1 * tSpd - i * 0.35) * 6.5 * tAmp * flex;
      return [
        bx + curl * 0.35,
        by + wave + tLift * flex + purrVib * 0.5 * flex,
      ];
    });
    drawSplineMesh(ctx, layers.tail, TAIL_SPINE, dstSpine, TAIL_HALF_W);

    // 4. Front-left foreleg & plump white paw (handshake / kneading / feather swat)
    ctx.save();
    ctx.translate(
      PIVOT.paw[0] + springs.pawX.value,
      PIVOT.paw[1] + springs.pawY.value
    );
    ctx.rotate(springs.pawRot.value);
    ctx.translate(-PIVOT.paw[0], -PIVOT.paw[1]);
    ctx.drawImage(layers.paw, 0, 0);
    ctx.restore();

    // 5. Head with 2.5D parallax, ears, expressive eyes, whiskers & nose scrunch
    ctx.save();
    ctx.translate(
      PIVOT.head[0] + springs.headX.value,
      PIVOT.head[1] + springs.headY.value + purrVib * 0.65
    );
    ctx.rotate(springs.headRot.value);
    ctx.scale(springs.headScaleX.value, 1 + springs.noseScrunch.value * 0.018);
    ctx.translate(-PIVOT.head[0], -PIVOT.head[1]);

    // Ears mounted on head crown (zero gap on swivel!)
    const earParallax = lookTarget.active && !isSleeping ? lookTarget.x * 4 : 0;
    ctx.save();
    ctx.translate(PIVOT.earL[0] + earParallax, PIVOT.earL[1]);
    ctx.rotate(springs.earL.value);
    ctx.translate(-PIVOT.earL[0], -PIVOT.earL[1]);
    ctx.drawImage(layers.earL, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(PIVOT.earR[0] + earParallax, PIVOT.earR[1]);
    ctx.rotate(springs.earR.value);
    ctx.translate(-PIVOT.earR[0], -PIVOT.earR[1]);
    ctx.drawImage(layers.earR, 0, 0);
    ctx.restore();

    // Main head painting (includes delicate whiskers, pink nose + signature dark spot!)
    ctx.drawImage(layers.head, 0, 0);

    // Expressive eyes
    const happySquint =
      action === "rub" ||
      action === "chin" ||
      action === "pet" ||
      activeStroking;
    drawLeftEye(
      springs.eyeLClose.value,
      springs.pupilX.value,
      springs.pupilY.value,
      springs.dilation.value,
      happySquint
    );
    drawRightEyePeek(
      springs.eyeRClose.value,
      springs.pupilX.value,
      springs.pupilY.value,
      springs.dilation.value
    );

    ctx.restore();

    // 6. Delicate hand-sketched sleep arcs drifting softly when sleeping
    if (isSleeping && !reduceMotion.matches) {
      ctx.save();
      ctx.strokeStyle = nightMode
        ? "rgba(255, 244, 224, 0.72)"
        : "rgba(104, 72, 48, 0.62)";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      for (const a of sleepArcs) {
        const p = (ambientTime * 0.34 + a.phase) % 1;
        const alpha = Math.sin(p * Math.PI) * 0.85;
        ctx.globalAlpha = alpha;
        const ox = a.x + Math.sin(p * Math.PI * 2) * 14;
        const oy = a.y - p * 44;
        const s = 14 * a.scale;
        ctx.beginPath();
        // Minimal hand-drawn "z" stroke (much warmer than Georgia serif font!)
        ctx.moveTo(ox - s * 0.6, oy - s * 0.45);
        ctx.lineTo(ox + s * 0.55, oy - s * 0.45);
        ctx.lineTo(ox - s * 0.55, oy + s * 0.5);
        ctx.lineTo(ox + s * 0.62, oy + s * 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(now) {
    if (paused || reduceMotion.matches) return;
    const dt = Math.min((now - prevFrame) / 1000, 0.05);
    lastFrameMs = now - prevFrame;
    prevFrame = now;
    renderFrame(dt);

    fpsSampleCount++;
    if (now - lastFpsStamp > 1000) {
      fpsSampleCount = 0;
      lastFpsStamp = now;
    }
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(rafId);
    paused = false;
    prevFrame = performance.now();
    renderFrame(0.016);
    if (!reduceMotion.matches) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function setPaused(p) {
    paused = p;
    if (p) {
      cancelAnimationFrame(rafId);
    } else {
      start();
    }
  }

  const onVis = () => setPaused(document.hidden);
  const onResize = () => {
    syncResolution();
    if (reduceMotion.matches) renderFrame(0.016);
  };
  document.addEventListener("visibilitychange", onVis);
  window.addEventListener("resize", onResize, { passive: true });
  reduceMotion.addEventListener("change", start);

  start();

  return {
    play,
    setLookTarget,
    clearLookTarget,
    setMood,
    setPlayMode,
    setStroking,
    setAffection,
    triggerSwat,
    hitZone,
    get state() {
      return {
        lifeState,
        action,
        playMode,
        sleeping: lifeState === "sleeping",
        lastFrameMs,
        fpsSampleCount,
      };
    },
    destroy() {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      reduceMotion.removeEventListener("change", start);
    },
  };
}
