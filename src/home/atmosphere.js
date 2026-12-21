/* eslint-env browser */
// Living sunlit window studio atmosphere, circadian time-of-day lighting,
// pixel-locked scene hotspots, fluttering sun-moth, teacup steam, and bamboo feather wand.

import { createSpring, clamp, lerp } from "./physics";

const IMG_W = 1672;
const IMG_H = 941;
const POS_X = 0.5;
const POS_Y = 0.62;

// Normalized hotspot boxes inside window.webp (1672x941)
export const HOTSPOTS = {
  sky: { x0: 0.16, y0: 0.0, x1: 0.84, y1: 0.52 },
  teacup: { x0: 0.025, y0: 0.6, x1: 0.135, y1: 0.725 },
  books: { x0: 0.005, y0: 0.695, x1: 0.17, y1: 0.87 },
  pothos: { x0: 0.77, y0: 0.51, x1: 0.99, y1: 0.84 },
  curtainL: { x0: 0.0, y0: 0.0, x1: 0.15, y1: 0.61 },
  curtainR: { x0: 0.85, y0: 0.0, x1: 1.0, y1: 0.54 },
};

const MOODS = ["morning", "afternoon", "dusk", "night"];

export function detectLocalMood(date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 5.5 && h < 10.5) return "morning";
  if (h >= 10.5 && h < 16.5) return "afternoon";
  if (h >= 16.5 && h < 19.5) return "dusk";
  return "night";
}

// Compute exact rendered rect of object-fit: cover window.webp
export function getCoverRect(viewW, viewH) {
  const viewRatio = viewW / viewH;
  const imgRatio = IMG_W / IMG_H;
  let drawW;
  let drawH;
  if (viewRatio > imgRatio) {
    drawW = viewW;
    drawH = viewW / imgRatio;
  } else {
    drawH = viewH;
    drawW = viewH * imgRatio;
  }
  const x = (viewW - drawW) * POS_X;
  const y = (viewH - drawH) * POS_Y;
  return { x, y, w: drawW, h: drawH };
}

export function createAtmosphere(
  canvas,
  stageEl,
  reduceMotion,
  callbacks = {}
) {
  const ctx = canvas.getContext("2d");
  const toyCanvas = callbacks.toyCanvas || null;
  const tctx = toyCanvas ? toyCanvas.getContext("2d") : null;
  let viewW = stageEl.clientWidth || window.innerWidth;
  let viewH = stageEl.clientHeight || window.innerHeight;
  let cover = getCoverRect(viewW, viewH);

  let currentMood = detectLocalMood();
  let moodBlend = MOODS.reduce((acc, m) => {
    acc[m] = m === currentMood ? 1 : 0;
    return acc;
  }, {});

  let time = 0;
  let prevFrame = performance.now();
  let rafId = null;
  let paused = false;
  let playMode = false;
  let steamBoost = 0;
  let breezeBoost = 0;
  let pointerX = viewW * 0.5;
  let pointerY = viewH * 0.4;
  let pointerInside = false;

  // Feather wand spring physics
  const wandTipX = createSpring(viewW * 0.5, 110, 12);
  const wandTipY = createSpring(viewH * 0.35, 110, 12);
  const featherX = createSpring(viewW * 0.5, 42, 6.2);
  const featherY = createSpring(viewH * 0.42, 42, 6.2);

  // Floating sunlit dust motes
  const motes = Array.from({ length: 24 }, () => ({
    u: Math.random(),
    v: Math.random() * 0.88,
    r: 1.1 + Math.random() * 2.1,
    spd: 0.008 + Math.random() * 0.015,
    phase: Math.random() * Math.PI * 2,
  }));

  // Rising teacup steam wisps
  const steam = Array.from({ length: 7 }, (_, i) => ({
    life: i / 7,
    drift: (Math.random() - 0.5) * 0.6,
    scale: 0.75 + Math.random() * 0.5,
  }));

  // Drifting white window-blossom petals
  const petals = [];

  // Fluttering sun-moth (released from pothos Easter egg!)
  let moth = null;

  // Twinkling twilight stars in window opening
  const stars = Array.from({ length: 28 }, () => ({
    u: 0.18 + Math.random() * 0.64,
    v: 0.04 + Math.random() * 0.36,
    r: 0.9 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
  }));

  // Gentle night fireflies outside window
  const fireflies = Array.from({ length: 4 }, () => ({
    u: 0.25 + Math.random() * 0.5,
    v: 0.34 + Math.random() * 0.16,
    phase: Math.random() * Math.PI * 2,
  }));

  function toScreen(u, v) {
    return [cover.x + u * cover.w, cover.y + v * cover.h];
  }

  function toWorld(sx, sy) {
    return [(sx - cover.x) / cover.w, (sy - cover.y) / cover.h];
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = stageEl.clientWidth || window.innerWidth;
    viewH = stageEl.clientHeight || window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (toyCanvas && tctx) {
      toyCanvas.width = Math.round(viewW * dpr);
      toyCanvas.height = Math.round(viewH * dpr);
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    cover = getCoverRect(viewW, viewH);
    positionHotspots();
  }

  // Keep DOM hotspot buttons (books link, teacup, pothos) pixel-locked to window.webp!
  function positionHotspots() {
    for (const [key, box] of Object.entries(HOTSPOTS)) {
      const el = stageEl.querySelector(`[data-hotspot="${key}"]`);
      if (!el) continue;
      const [x0, y0] = toScreen(box.x0, box.y0);
      const [x1, y1] = toScreen(box.x1, box.y1);
      // Clamp strictly inside viewport so browser focus-scroll never shifts the stage!
      const lx = Math.max(0, x0);
      const ty = Math.max(0, y0);
      const rx = Math.min(viewW, x1);
      const by = Math.min(viewH, y1);
      el.style.left = `${lx}px`;
      el.style.top = `${ty}px`;
      el.style.width = `${Math.max(0, rx - lx)}px`;
      el.style.height = `${Math.max(0, by - ty)}px`;
      const offscreen = rx - lx < 12 || by - ty < 12;
      el.style.pointerEvents = offscreen ? "none" : "";
      el.style.opacity = offscreen ? "0" : "";
    }
  }

  function setMood(mood) {
    if (!MOODS.includes(mood)) return currentMood;
    currentMood = mood;
    stageEl.dataset.mood = mood;
    callbacks.onMoodChange?.(mood);
    if (reduceMotion.matches) {
      for (const m of MOODS) moodBlend[m] = m === mood ? 1 : 0;
      renderFrame(0.016);
    }
    return currentMood;
  }

  function cycleMood() {
    const idx = MOODS.indexOf(currentMood);
    return setMood(MOODS[(idx + 1) % MOODS.length]);
  }

  function puffSteam() {
    steamBoost = 1.0;
    if (reduceMotion.matches) renderFrame(0.016);
  }

  function triggerBreeze(origin = "right") {
    breezeBoost = 1.0;
    const count = origin === "left" ? 4 : 3;
    for (let i = 0; i < count; i++) {
      petals.push({
        x:
          origin === "left"
            ? cover.x + cover.w * 0.14
            : cover.x + cover.w * 0.86,
        y: cover.y + cover.h * (0.08 + Math.random() * 0.34),
        vx: (origin === "left" ? 1 : -1) * (42 + Math.random() * 38),
        vy: 18 + Math.random() * 24,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 2.2,
        size: 5 + Math.random() * 4.5,
        life: 0,
        maxLife: 5.5 + Math.random() * 3,
      });
    }
  }

  function releaseMoth() {
    const [sx, sy] = toScreen(0.86, 0.58);
    moth = {
      x: sx,
      y: sy,
      vx: -78,
      vy: -36,
      life: 0,
      maxLife: 9.5,
      wing: 0,
    };
    triggerBreeze("right");
  }

  function setPlayMode(on) {
    playMode = Boolean(on);
    if (playMode) {
      wandTipX.snap(pointerX);
      wandTipY.snap(pointerY);
      featherX.snap(pointerX);
      featherY.snap(pointerY + 48);
    }
    if (reduceMotion.matches) renderFrame(0.016);
  }

  function setPointer(x, y, inside = true) {
    pointerX = x;
    pointerY = y;
    pointerInside = inside;
  }

  function hitHotspot(x, y) {
    const [u, v] = toWorld(x, y);
    for (const key of [
      "teacup",
      "books",
      "pothos",
      "curtainL",
      "curtainR",
      "sky",
    ]) {
      const b = HOTSPOTS[key];
      if (u >= b.x0 && u <= b.x1 && v >= b.y0 && v <= b.y1) return key;
    }
    return null;
  }

  function drawSkyLighting() {
    const mMorning = moodBlend.morning;
    const mDusk = moodBlend.dusk;
    const mNight = moodBlend.night;

    // 1. Morning pale sunlit warmth
    if (mMorning > 0.01) {
      ctx.save();
      ctx.globalAlpha = mMorning * 0.16;
      const mg = ctx.createLinearGradient(0, 0, viewW * 0.8, viewH * 0.7);
      mg.addColorStop(0, "#fff8e0");
      mg.addColorStop(1, "rgba(255, 224, 170, 0)");
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    // 2. Golden-apricot dusk wash
    if (mDusk > 0.01) {
      ctx.save();
      ctx.globalAlpha = mDusk * 0.42;
      const dg = ctx.createLinearGradient(0, 0, 0, viewH);
      dg.addColorStop(0, "#d86b42");
      dg.addColorStop(0.42, "#f0a45a");
      dg.addColorStop(0.75, "rgba(244, 190, 128, 0.35)");
      dg.addColorStop(1, "rgba(110, 56, 38, 0.35)");
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    // 3. Cozy twilight night glaze + stars + fireflies + warm indoor lamp pool!
    if (mNight > 0.01) {
      ctx.save();
      // Deep indigo night veil across room
      ctx.globalAlpha = mNight * 0.72;
      const ng = ctx.createLinearGradient(0, 0, 0, viewH);
      ng.addColorStop(0, "#101b33");
      ng.addColorStop(0.55, "#192642");
      ng.addColorStop(1, "#1e1a20");
      ctx.fillStyle = ng;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();

      // Twinkling stars inside the window sky
      ctx.save();
      for (const s of stars) {
        const [sx, sy] = toScreen(s.u, s.v);
        if (sx < 0 || sx > viewW || sy < 0 || sy > viewH) continue;
        const tw = 0.45 + 0.55 * Math.sin(time * 2.1 + s.phase);
        ctx.globalAlpha = mNight * tw * 0.85;
        ctx.fillStyle = "#fff8e6";
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle glowing crescent moon in upper-right window sky (pure bezier, no destination-out!)
      const [mx, my] = toScreen(0.73, 0.14);
      if (mx > 30 && mx < viewW - 30) {
        const mr = Math.max(13, Math.min(26, cover.h * 0.028));
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(-0.35);
        ctx.globalAlpha = mNight * 0.94;
        // Soft moonlight halo
        const mg = ctx.createRadialGradient(0, 0, mr * 0.3, 0, 0, mr * 2.4);
        mg.addColorStop(0, "rgba(255, 242, 198, 0.32)");
        mg.addColorStop(1, "rgba(255, 242, 198, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(0, 0, mr * 2.4, 0, Math.PI * 2);
        ctx.fill();
        // Clean crescent path
        ctx.fillStyle = "#fff4d2";
        ctx.beginPath();
        ctx.arc(0, 0, mr, 0.32 * Math.PI, 1.68 * Math.PI, false);
        ctx.quadraticCurveTo(
          -mr * 0.25,
          0,
          Math.cos(0.32 * Math.PI) * mr,
          Math.sin(0.32 * Math.PI) * mr
        );
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Gentle outdoor fireflies
      ctx.save();
      for (const f of fireflies) {
        const u = f.u + Math.sin(time * 0.45 + f.phase) * 0.03;
        const v = f.v + Math.cos(time * 0.58 + f.phase) * 0.025;
        const [fx, fy] = toScreen(u, v);
        const glow = 0.35 + 0.65 * Math.sin(time * 1.8 + f.phase);
        ctx.globalAlpha = mNight * glow * 0.85;
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 12);
        fg.addColorStop(0, "rgba(255, 240, 165, 0.95)");
        fg.addColorStop(1, "rgba(255, 224, 120, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Cozy warm amber indoor lamp glow gently pooling around TATA, teacup & books!
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = mNight * 0.48;
      const lx = viewW * 0.48;
      const ly = viewH * 0.72;
      const lr = Math.max(viewW, viewH) * 0.48;
      const lg = ctx.createRadialGradient(lx, ly, 40, lx, ly, lr);
      lg.addColorStop(0, "rgba(255, 204, 132, 0.65)");
      lg.addColorStop(0.45, "rgba(240, 164, 92, 0.28)");
      lg.addColorStop(1, "rgba(240, 164, 92, 0)");
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    // 4. Translucent diagonal sunlight shafts during daytime & dusk
    const dayStrength = clamp(1 - mNight * 0.95);
    if (dayStrength > 0.05) {
      ctx.save();
      const sway = Math.sin(time * 0.22) * 28;
      ctx.globalAlpha = dayStrength * (mDusk > 0.2 ? 0.17 : 0.12);
      const beamColor = mDusk > 0.35 ? "255, 198, 128" : "255, 248, 218";
      const bg = ctx.createLinearGradient(
        viewW * 0.15,
        0,
        viewW * 0.58,
        viewH * 0.88
      );
      bg.addColorStop(0, `rgba(${beamColor}, 0.85)`);
      bg.addColorStop(1, `rgba(${beamColor}, 0)`);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(viewW * 0.12 + sway, 0);
      ctx.lineTo(viewW * 0.38 + sway, 0);
      ctx.lineTo(viewW * 0.68 + sway * 0.6, viewH * 0.92);
      ctx.lineTo(viewW * 0.3 + sway * 0.6, viewH * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSteam(dt) {
    const [cupX, cupY] = toScreen(0.079, 0.638);
    if (cupX < -20 || cupX > viewW + 20) return;

    const rate = 0.24 + steamBoost * 0.35;
    steamBoost = Math.max(0, steamBoost - dt * 0.55);

    ctx.save();
    ctx.lineCap = "round";
    for (const s of steam) {
      s.life = (s.life + dt * rate * s.scale) % 1;
      const p = s.life;
      const alpha = Math.sin(p * Math.PI) * (0.28 + steamBoost * 0.28);
      const baseX =
        cupX + s.drift * 16 + Math.sin(time * 1.4 + s.drift * 8) * 6;
      const topY = cupY - 8 - p * (58 + steamBoost * 34);
      const h = 24 + p * 18;
      ctx.strokeStyle =
        moodBlend.night > 0.5
          ? `rgba(255, 246, 228, ${alpha})`
          : `rgba(255, 253, 246, ${alpha * 1.25})`;
      ctx.lineWidth = 2.4 + p * 3.8;
      ctx.beginPath();
      ctx.moveTo(baseX, topY + h);
      ctx.bezierCurveTo(
        baseX + Math.sin(p * 5 + s.drift * 4) * 11,
        topY + h * 0.6,
        baseX - Math.cos(p * 4.2 + s.drift * 5) * 10,
        topY + h * 0.25,
        baseX + Math.sin(p * 6) * 5,
        topY
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMotesAndPetals(dt) {
    breezeBoost = Math.max(0, breezeBoost - dt * 0.4);
    const dayAlpha = clamp(1 - moodBlend.night * 0.72);
    // Floating dust motes catching sunlight
    ctx.save();
    for (const m of motes) {
      m.u = (m.u + m.spd * dt * (1 + breezeBoost * 1.8) + 1) % 1;
      const x = m.u * viewW;
      const y = m.v * viewH + Math.sin(time * 0.8 + m.phase) * 14;
      const pulse = 0.35 + 0.65 * Math.sin(time * 1.3 + m.phase);
      ctx.fillStyle = `rgba(255, 250, 232, ${pulse * 0.45 * dayAlpha})`;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Drifting blossom petals
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.life += dt;
      if (p.life > p.maxLife || p.y > viewH + 20) {
        petals.splice(i, 1);
        continue;
      }
      p.x += (p.vx + Math.sin(time * 1.8 + i) * 26) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const fade = clamp(Math.sin((p.life / p.maxLife) * Math.PI) * 1.4);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = fade * 0.88;
      ctx.fillStyle = "#fffaf0";
      ctx.strokeStyle = "rgba(182, 152, 118, 0.35)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawMoth(dt) {
    if (!moth) return;
    moth.life += dt;
    moth.wing += dt * 24;
    // Gentle fluttering loop right across TATA's gaze!
    const targetX = viewW * (0.48 + Math.sin(moth.life * 0.92) * 0.28);
    const targetY = viewH * (0.46 + Math.cos(moth.life * 1.35) * 0.14);
    moth.vx += (targetX - moth.x) * 2.2 * dt;
    moth.vy += (targetY - moth.y) * 2.2 * dt;
    moth.vx *= 0.95;
    moth.vy *= 0.95;
    moth.x += moth.vx * dt;
    moth.y += moth.vy * dt;

    callbacks.onToyMove?.(moth.x, moth.y, true);

    const fade = clamp(
      Math.min(moth.life * 1.8, (moth.maxLife - moth.life) * 0.8, 1)
    );
    const flap = Math.abs(Math.sin(moth.wing));
    ctx.save();
    ctx.translate(moth.x, moth.y);
    ctx.rotate(clamp(moth.vx * 0.003, -0.4, 0.4));
    ctx.globalAlpha = fade;
    // Warm sunlit butterfly/moth glow
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    g.addColorStop(0, "rgba(255, 240, 178, 0.65)");
    g.addColorStop(1, "rgba(255, 240, 178, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    // Delicate hand-sketched wings
    ctx.fillStyle = "#ffe5a8";
    ctx.strokeStyle = "#8a5c32";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-6 * flap, -2, 8 * flap + 1.5, 5.2, -0.35, 0, Math.PI * 2);
    ctx.ellipse(6 * flap, -2, 8 * flap + 1.5, 5.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (moth.life >= moth.maxLife) {
      moth = null;
      callbacks.onToyEnd?.();
    }
  }

  function drawFeatherWand(dt) {
    const out = tctx || ctx;
    if (!playMode) return;
    const tx = pointerInside
      ? pointerX
      : viewW * (0.5 + Math.sin(time * 1.4) * 0.16);
    const ty = pointerInside
      ? pointerY
      : viewH * (0.44 + Math.cos(time * 1.8) * 0.06);

    wandTipX.set(tx);
    wandTipY.set(ty);
    wandTipX.step(dt);
    wandTipY.step(dt);

    featherX.set(wandTipX.value);
    featherY.set(wandTipY.value + 58);
    featherX.step(dt);
    featherY.step(dt);

    callbacks.onToyMove?.(featherX.value, featherY.value, false);

    // Subtle hand-drawn bamboo handle from upper-right edge toward cursor tip
    const baseX = Math.min(viewW + 40, wandTipX.value + 165);
    const baseY = Math.max(-20, wandTipY.value - 125);
    const swingAngle = clamp(
      (wandTipX.value - featherX.value) * 0.015,
      -0.75,
      0.75
    );

    out.save();
    // Bamboo wand rod
    out.strokeStyle = "#8c6138";
    out.lineWidth = 5;
    out.lineCap = "round";
    out.beginPath();
    out.moveTo(baseX, baseY);
    out.quadraticCurveTo(
      lerp(baseX, wandTipX.value, 0.5),
      lerp(baseY, wandTipY.value, 0.42),
      wandTipX.value,
      wandTipY.value
    );
    out.stroke();

    // Soft cream twine string
    out.strokeStyle = "#6e5138";
    out.lineWidth = 1.6;
    out.beginPath();
    out.moveTo(wandTipX.value, wandTipY.value);
    out.quadraticCurveTo(
      lerp(wandTipX.value, featherX.value, 0.5),
      lerp(wandTipY.value, featherY.value, 0.55),
      featherX.value,
      featherY.value
    );
    out.stroke();

    // Tiny brass bell
    out.fillStyle = "#e8be63";
    out.strokeStyle = "#7a5320";
    out.lineWidth = 1.5;
    out.beginPath();
    out.arc(featherX.value, featherY.value - 6, 5.5, 0, Math.PI * 2);
    out.fill();
    out.stroke();

    // Fluffy terracotta & cream feather charm
    out.translate(featherX.value, featherY.value);
    out.rotate(swingAngle);
    for (const [rot, col, len, wid] of [
      [-0.36, "#c95f3c", 28, 7.5],
      [0.34, "#f4e5c8", 24, 6.8],
      [0.02, "#e39d5c", 32, 8.2],
    ]) {
      out.save();
      out.rotate(rot);
      out.fillStyle = col;
      out.strokeStyle = "#613c24";
      out.lineWidth = 1.2;
      out.beginPath();
      out.ellipse(0, len * 0.5, wid, len * 0.55, 0, 0, Math.PI * 2);
      out.fill();
      out.stroke();
      out.restore();
    }
    out.restore();
  }

  function renderFrame(dt) {
    time += dt;
    // Smooth mood lerp
    for (const m of MOODS) {
      const target = m === currentMood ? 1 : 0;
      moodBlend[m] = lerp(moodBlend[m], target, Math.min(1, dt * 2.8));
    }
    ctx.clearRect(0, 0, viewW, viewH);
    if (tctx) tctx.clearRect(0, 0, viewW, viewH);
    drawSkyLighting();
    drawSteam(dt);
    drawMotesAndPetals(dt);
    drawMoth(dt);
    drawFeatherWand(dt);
  }

  function loop(now) {
    if (paused || reduceMotion.matches) return;
    const dt = Math.min((now - prevFrame) / 1000, 0.05);
    prevFrame = now;
    renderFrame(dt);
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

  const onVis = () => {
    paused = document.hidden;
    if (paused) cancelAnimationFrame(rafId);
    else start();
  };

  stageEl.dataset.mood = currentMood;
  resize();
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", onVis);
  reduceMotion.addEventListener("change", start);
  start();

  return {
    get mood() {
      return currentMood;
    },
    get cover() {
      return cover;
    },
    setMood,
    cycleMood,
    puffSteam,
    triggerBreeze,
    releaseMoth,
    setPlayMode,
    setPointer,
    hitHotspot,
    resize,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
      reduceMotion.removeEventListener("change", start);
    },
  };
}
