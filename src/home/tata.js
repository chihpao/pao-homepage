/* eslint-env browser */
// Art coordinates are the original 1448 x 1086 sketch. Keep joints behind their overlaps.

const head =
  "M275 260Q283 224 352 203 Q490 115 626 210 C753 281 775 456 610 521 Q455 604 304 492 Q209 394 275 260Z";
const paw =
  "M326 798Q362 716 577 692 Q650 697 677 747 Q636 782 552 808 Q488 829 437 897 Q401 936 346 892Q307 868 326 798Z";
const tail =
  "M555 901Q577 854 648 852 C818 842 1021 796 1113 741Q1150 788 1164 833 C1078 944 690 1039 572 931Q553 918 555 901Z";
const ears = [
  "M279 259Q251 82 289 75Q331 62 431 185L331 243Z",
  "M528 185Q703 56 714 114Q726 181 690 285L592 261Z",
];
const torso =
  "M285 449L603 373L700 271 C909 156 1130 240 1255 451 Q1355 687 1160 833L1082 853L584 891Q525 1004 417 931L414 845 L350 746Q254 604 285 449Z";
const clamp = (x) => Math.max(0, Math.min(1, x));
export function animateCat(canvas, img, reduce) {
  const c = canvas.getContext("2d");
  const paths = new Map();
  function shape(key) {
    if (!paths.has(key)) paths.set(key, new Path2D(key));
    return paths.get(key);
  }
  function fill(key, color) {
    c.fillStyle = color;
    c.fill(shape(key));
  }
  function joint(path, x, y, angle, dx = 0, dy = 0, details) {
    c.save();
    c.translate(x + dx, y + dy);
    c.rotate(angle);
    c.translate(-x, -y);
    c.save();
    c.clip(shape(path));
    c.drawImage(img, 0, 0);
    c.restore();
    if (details) details();
    c.restore();
  }
  // Soft underpainting is visible only where the paw, tail or chin lifts.

  function patch(path, dx, dy) {
    c.save();
    c.clip(shape(path));
    c.drawImage(img, dx, dy);
    c.restore();
  }
  function eye(closed, look) {
    if (closed < 0.02) {
      c.save();
      c.clip(new Path2D("M366 356Q403 359 433 376Q413 402 366 356Z"));
      c.drawImage(img, look * 6, 0);
      c.restore();
      return;
    }
    c.save();
    c.beginPath();
    c.ellipse(401, 371, 60, 26, 0.33, 0, Math.PI * 2);
    c.clip();
    c.globalAlpha = 0.88;
    c.fillStyle = "#f6d5ad";
    c.fillRect(330, 330, 145, 85);
    c.globalAlpha = 1;
    const lid = 1 - closed;
    c.beginPath();
    c.moveTo(355, 352);
    c.quadraticCurveTo(399, 389 - lid * 37, 444, 391);
    c.quadraticCurveTo(390, 398 + lid * 13, 355, 352);
    c.fillStyle = "#573519";
    c.fill();
    if (lid > 0.08) {
      c.clip();
      c.translate(0, 383);
      c.scale(1, lid);
      c.translate(0, -383);
      c.fillStyle = "#a08a4d";
      c.beginPath();
      c.ellipse(401, 372, 40, 15, 0.36, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#382310";
      c.beginPath();
      c.arc(402 + look * 13, 364, 15, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#fff8df";
      c.beginPath();
      c.arc(406 + look * 13, 364, 3, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  let action = "idle",
    start = 0,
    frame,
    prior = -100,
    aim = 0,
    gaze = 0,
    nap = 0;
  function paint(now) {
    const still = reduce.matches;
    const t = still ? 0 : now / 1000,
      elapsed = (now - start) / 1000;
    const progress = still ? 0.5 : clamp(elapsed / 1.65);
    const strength = Math.sin(progress * Math.PI) ** 2;
    const move = (name) => (action === name ? strength : 0);
    const sleep = action === "sleep";
    nap = still ? Number(sleep) : nap + (Number(sleep) - nap) * 0.13;
    gaze += ((sleep || still ? 0 : aim) - gaze) * 0.16;
    const breath = Math.sin(t * 2.6),
      tilt = move("rub"),
      hand = move("paw");
    const blink = still ? 0 : Math.max(0, 1 - Math.abs((t % 5.6) - 4.7) * 7);
    const closed = Math.max(nap, blink, move("blink"), move("pet"), tilt);
    const twitch =
      (move("ear") * 0.14 + 0.065 * Math.max(0, Math.sin(t * 1.45)) ** 16) *
      Math.sin(16 * t + 1);
    const swish =
      move("tail") * (0.073 + 0.05 * Math.cos(elapsed * 9)) +
      0.006 * (1 + Math.sin(t * 2.8)) * (1 - nap);
    c.clearRect(0, 0, 1448, 1086);
    c.save();
    c.clip(shape(torso));
    c.drawImage(img, 0, 0);
    patch("M570 383L686 277 Q733 322 769 430L620 570L524 538Z", -119, -16);
    patch("M333 454L555 492L567 570L349 548Z", 0, -74);
    // Continue the chest under the moving foreleg and tuck the back paw underneath.
    if (hand > 0.001) {
      patch(
        "M342 780Q349 718 416 678L628 697 682 780 510 829 381 834Z",
        -34,
        94
      );
      fill("M406 899Q429 797 546 803L526 889 432 926Z", "#fff2dc");
      c.strokeStyle = "#825437";
      c.lineWidth = 3;
      c.stroke(new Path2D("M408 906Q422 804 551 804"));
    }
    patch("M583 874L719 846L921 805L1077 749L1081 822L896 877L677 908Z", 0, 74);
    c.restore();
    joint(tail, 1082, 814, swish);
    joint(paw, 598, 743, hand * 0.31, -hand * 12, -hand * 6);
    joint(
      head,
      477,
      485,
      gaze * 0.041 + tilt * -0.095 + nap * -0.07,
      gaze * 9 - tilt * 15,
      breath * 3 + nap * 26 + tilt * 20 - move("look") * 12,
      () => {
        for (const [i, key] of ears.entries()) {
          const x = i ? 625 : 342;

          joint(key, x, 203, i ? twitch : -twitch * 0.63);
        }
        eye(closed, gaze);
        c.strokeStyle = "rgba(111,64,30,.65)";
        c.lineWidth = 1.8;
        c.stroke(
          shape(
            "M267 427Q219 417 167 440 M270 445Q206 443 166 478 M283 466Q228 471 202 509"
          )
        );
      }
    );
    if (sleep) {
      c.fillStyle = "#72533b";
      c.font = "italic 46px Georgia";
      c.fillText("z", 755, 202 + breath * 6);
      c.fillText("Z", 797, 160 + breath * 10);
    }
  }
  function tick(now) {
    if (now - prior >= 32) {
      paint(now);
      prior = now;
    }
    if (!reduce.matches) frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    paint(performance.now());
    if (!reduce.matches) frame = requestAnimationFrame(tick);
  }
  reduce.addEventListener("change", refresh);
  refresh();
  return {
    look(x) {
      aim = Math.max(-1, Math.min(1, x));
    },
    play(name) {
      action = name;
      start = performance.now();
      if (reduce.matches) refresh();
    },
  };
}
