/* eslint-env browser */
import "./assets/styles/home.css";
const $ = (selector) => document.querySelector(selector);
const cat = $("#cat"),
  art = $("#painting"),
  secret = $("#secret"),
  answer = $(".answer"),
  sound = $("#sound");
const buttons = [...document.querySelectorAll("#places button")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
// Percentages in the uncropped drawing. Each scene has a touch area and one detail to find.
const scenes = [
  [
    "TATA 踩著柔軟的藍衣服",
    [38, 14, 55, 70],
    [86, 48],
    "紅毯子",
    "踩好囉，換你抱我。",
  ],
  [
    "TATA 縮在針織毯裡",
    [46, 21, 49, 64],
    [86, 29],
    "鯨魚刺繡",
    "噓，夢裡有鯨魚。",
  ],
  ["TATA 靠過來蹭你", [31, 3, 65, 87], [40, 78], "棉被", "再靠近一點點。"],
  [
    "TATA 在鯨魚抱枕前抬頭",
    [47, 3, 42, 92],
    [48, 52],
    "藍鯨抱枕",
    "找到我的大朋友了！",
  ],
  [
    "TATA 在窗邊曬太陽",
    [42, 14, 53, 72],
    [85, 83],
    "茶杯",
    "你的茶要涼了，我還很暖。",
  ],
];
let current = 4,
  request = 0,
  notice,
  idle,
  audio,
  lastSound = 0;
function say(message, duration = 2600) {
  clearTimeout(notice);
  answer.textContent = message;
  notice = setTimeout(() => (answer.textContent = ""), duration);
}
function rest() {
  clearTimeout(idle);
  if (!reduced.matches && current !== 1)
    idle = setTimeout(() => {
      if (!document.hidden) show(1, "陪我窩一下。");
    }, 90000);
}
async function show(id, msg) {
  const ticket = ++request;
  const [alt, box, spot, detail] = scenes[id];
  if (id !== current) {
    const next = new Image();
    next.src = "/pao-assets/tata/" + id + ".webp";
    try {
      await next.decode();
    } catch {
      if (ticket === request) say("這張還沒載入，再試一次。");
      return;
    }
    if (ticket !== request) return;
    art.src = next.src;
    document.body.dataset.place = id;
    art.alt = alt;
    current = id;
    if (!reduced.matches)
      art.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 450 });
  }
  [cat.style.left, cat.style.top, cat.style.width, cat.style.height] = box.map(
    (v) => v + "%"
  );
  secret.style.left = spot[0] + "%";
  secret.style.top = spot[1] + "%";
  secret.setAttribute("aria-label", "探索" + detail);
  cat.setAttribute("aria-label", alt + "，摸摸 TATA");
  buttons.forEach((b) =>
    b.setAttribute("aria-pressed", Number(b.dataset.id) === id)
  );
  say(msg, 4000);
  rest();
}
function purr() {
  if (
    !audio ||
    sound.getAttribute("aria-pressed") !== "true" ||
    performance.now() - lastSound < 900
  )
    return;
  lastSound = performance.now();
  const wave = audio.createOscillator(),
    volume = audio.createGain(),
    t = audio.currentTime;
  wave.frequency.value = 54;
  wave.type = "triangle";
  volume.gain.value = 0;
  for (let i = 0; i < 36; i++) {
    const beat = t + i * 0.045;
    volume.gain.linearRampToValueAtTime(
      0.12 * Math.sin((i * Math.PI) / 36),
      beat + 0.012
    );
    volume.gain.linearRampToValueAtTime(0.008, beat + 0.044);
  }
  volume.gain.linearRampToValueAtTime(0, t + 1.7);
  wave.connect(volume).connect(audio.destination);
  wave.start();
  wave.stop(t + 1.72);
}
sound.onclick = async () => {
  audio ??= new AudioContext();
  const on = sound.getAttribute("aria-pressed") !== "true";
  sound.setAttribute("aria-pressed", on);
  sound.querySelector("span").textContent = on ? "關閉聲音" : "開啟聲音";
  if (on) {
    await audio.resume();
    lastSound = -1000;
    purr();
  } else await audio.suspend();
};
function heart(x, y) {
  if (reduced.matches) return;
  const mark = document.createElement("span");
  mark.className = "heart";
  mark.textContent = "♥";
  mark.setAttribute("aria-hidden", "true");
  mark.style.left = x - 12 + "px";
  mark.style.top = y - 30 + "px";
  document.body.append(mark);
  mark.animate(
    [
      { transform: "translateY(0)" },
      { transform: "translate(12px,-72px)", opacity: 0 },
    ],
    { duration: 980 }
  ).onfinish = () => mark.remove();
}
let pats = 0,
  stroke,
  last = 0;
function pet(x, y) {
  rest();
  purr();
  heart(x, y);
  const r = cat.getBoundingClientRect(),
    u = (x - r.left) / r.width,
    v = (y - r.top) / r.height;
  const response =
    v > 0.78
      ? "小白手借你握。"
      : v < 0.35
      ? "再摸摸頭嘛。"
      : u > 0.62
      ? "背背也喜歡。"
      : "呼嚕嚕……";
  if (current === 1) {
    show(3, "你回來啦！");
    return;
  }
  if (++pats % 3 === 0) {
    show(current === 2 ? 0 : 2, "還要黏著你。");
    return;
  }
  say(response);
}
cat.onpointerdown = (e) => {
  stroke = [e.clientX, e.clientY];
  cat.setPointerCapture(e.pointerId);
};
cat.onpointermove = (e) => {
  if (!stroke || performance.now() - last < 160) return;
  if (Math.hypot(e.clientX - stroke[0], e.clientY - stroke[1]) > 16) {
    last = performance.now();
    stroke = [e.clientX, e.clientY];
    heart(...stroke);
    purr();
    rest();
  }
};
cat.onlostpointercapture = () => (stroke = null);
cat.onclick = (e) => {
  const r = cat.getBoundingClientRect();
  pet(
    e.detail ? e.clientX : r.left + r.width / 2,
    e.detail ? e.clientY : r.top + r.height / 2
  );
};
secret.onclick = () => {
  say(scenes[current][4]);
  rest();
};
buttons.forEach(
  (b) =>
    (b.onclick = () => {
      pats = 0;
      show(Number(b.dataset.id), scenes[b.dataset.id][0]);
    })
);
document.addEventListener("visibilitychange", rest);
reduced.addEventListener("change", rest);
for (const el of [cat, secret, $("#places")]) el.hidden = false;
sound.hidden = !window.AudioContext;
show(4, "摸摸 TATA");
$(".home").addEventListener("click", (event) => {
  if (event.target.closest("a,button,nav,main,header,footer")) return;
  const r = cat.getBoundingClientRect();
  if (!reduced.matches) {
    const dx = event.clientX - (r.left + r.width / 2);
    const dy = event.clientY - (r.top + r.height / 2);
    for (let i = 0; i < 6; i++) {
      const paw = document.createElement("span");
      paw.className = "trail";
      paw.setAttribute("aria-hidden", "true");
      paw.append($('#places [data-id="0"] svg').cloneNode(true));
      paw.style.left = event.clientX - (dx * i) / 6 + "px";
      paw.style.top = event.clientY - (dy * i) / 6 + (i % 2 ? 6 : -6) + "px";
      paw.style.rotate = Math.atan2(-dy, -dx) + Math.PI / 2 + "rad";
      document.body.append(paw);
      paw.animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 0 }],
        { duration: 800, delay: i * 75, fill: "both" }
      ).onfinish = () => paw.remove();
    }
  }
  pats = 0;
  show(current === 2 ? 3 : 2, "你叫我嗎？");
  purr();
});
