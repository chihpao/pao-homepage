/* eslint-env browser */
// Second-order spring solver and affine triangle mesh renderer for organic feline motion.

export function createSpring(initial = 0, stiffness = 140, damping = 18) {
  let value = initial;
  let velocity = 0;
  let target = initial;
  return {
    get value() {
      return value;
    },
    get target() {
      return target;
    },
    set(next) {
      target = next;
    },
    snap(next) {
      value = next;
      target = next;
      velocity = 0;
    },
    impulse(v) {
      velocity += v;
    },
    step(dt) {
      const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
      const accel = (target - value) * stiffness - velocity * damping;
      velocity += accel * safeDt;
      value += velocity * safeDt;
      return value;
    },
  };
}

export function clamp(v, min = 0, max = 1) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Compute unit normal perpendicular to spine segment (dx, dy)
function normalAt(pts, i) {
  const prev = pts[Math.max(0, i - 1)];
  const next = pts[Math.min(pts.length - 1, i + 1)];
  const dx = next[0] - prev[0];
  const dy = next[1] - prev[1];
  const len = Math.hypot(dx, dy) || 1;
  return [-dy / len, dx / len];
}

// Exact affine texture map for one triangle with subtle bleed expansion to prevent hairline seams.
export function drawTexturedTriangle(
  ctx,
  img,
  sx0,
  sy0,
  sx1,
  sy1,
  sx2,
  sy2,
  dx0,
  dy0,
  dx1,
  dy1,
  dx2,
  dy2
) {
  const cx = (dx0 + dx1 + dx2) / 3;
  const cy = (dy0 + dy1 + dy2) / 3;
  const expand = (x, y) => {
    const vx = x - cx;
    const vy = y - cy;
    const len = Math.hypot(vx, vy) || 1;
    return [x + (vx / len) * 0.65, y + (vy / len) * 0.65];
  };
  const [ex0, ey0] = expand(dx0, dy0);
  const [ex1, ey1] = expand(dx1, dy1);
  const [ex2, ey2] = expand(dx2, dy2);

  const denom = sx0 * (sy2 - sy1) - sx1 * sy2 + sx2 * sy1 + (sx1 - sx2) * sy0;
  if (Math.abs(denom) < 1e-6) return;

  const m11 =
    -(sy0 * (dx2 - dx1) - sy1 * dx2 + sy2 * dx1 + (sy1 - sy2) * dx0) / denom;
  const m12 =
    (sy1 * dy2 + sy0 * (dy1 - dy2) - sy2 * dy1 + (sy2 - sy1) * dy0) / denom;
  const m21 =
    (sx0 * (dx2 - dx1) - sx1 * dx2 + sx2 * dx1 + (sx1 - sx2) * dx0) / denom;
  const m22 =
    -(sx1 * dy2 + sx0 * (dy1 - dy2) - sx2 * dy1 + (sx2 - sx1) * dy0) / denom;
  const m31 =
    (sx0 * (sy2 * dx1 - sy1 * dx2) +
      sy0 * (sx1 * dx2 - sx2 * dx1) +
      (sx2 * sy1 - sx1 * sy2) * dx0) /
    denom;
  const m32 =
    (sx0 * (sy2 * dy1 - sy1 * dy2) +
      sy0 * (sx1 * dy2 - sx2 * dy1) +
      (sx2 * sy1 - sx1 * sy2) * dy0) /
    denom;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ex0, ey0);
  ctx.lineTo(ex1, ey1);
  ctx.lineTo(ex2, ey2);
  ctx.closePath();
  ctx.clip();
  ctx.transform(m11, m12, m21, m22, m31, m32);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

// Render a smooth curved ribbon mesh along a spine (e.g. TATA's striped tail).
export function drawSplineMesh(ctx, img, srcSpine, dstSpine, halfWidths) {
  const n = srcSpine.length;
  if (n < 2) return;

  const srcTop = [];
  const srcBot = [];
  const dstTop = [];
  const dstBot = [];

  for (let i = 0; i < n; i++) {
    const [snx, sny] = normalAt(srcSpine, i);
    const [dnx, dny] = normalAt(dstSpine, i);
    const hw = halfWidths[i];
    const [sx, sy] = srcSpine[i];
    const [dx, dy] = dstSpine[i];
    srcTop.push([sx + snx * hw[0], sy + sny * hw[0]]);
    srcBot.push([sx - snx * hw[1], sy - sny * hw[1]]);
    dstTop.push([dx + dnx * hw[0], dy + dny * hw[0]]);
    dstBot.push([dx - dnx * hw[1], dy - dny * hw[1]]);
  }

  for (let i = 0; i < n - 1; i++) {
    const s0 = srcTop[i];
    const s1 = srcTop[i + 1];
    const s2 = srcBot[i + 1];
    const s3 = srcBot[i];
    const d0 = dstTop[i];
    const d1 = dstTop[i + 1];
    const d2 = dstBot[i + 1];
    const d3 = dstBot[i];

    drawTexturedTriangle(
      ctx,
      img,
      s0[0],
      s0[1],
      s1[0],
      s1[1],
      s2[0],
      s2[1],
      d0[0],
      d0[1],
      d1[0],
      d1[1],
      d2[0],
      d2[1]
    );
    drawTexturedTriangle(
      ctx,
      img,
      s0[0],
      s0[1],
      s2[0],
      s2[1],
      s3[0],
      s3[1],
      d0[0],
      d0[1],
      d2[0],
      d2[1],
      d3[0],
      d3[1]
    );
  }
}
