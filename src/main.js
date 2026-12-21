/* eslint-env browser */
import "./assets/styles/home.css";
import { animateCat } from "./home/tata";
import { understand } from "./home/commands";
const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const sound = $("#sound"),
  cat = $("#cat"),
  art = $("#painting"),
  answer = $(".answer span");
let audio,
  lastSound = 0;
const responses = {
  paw: "小白手借你握。",
  rub: "蹭蹭。",
  tail: "尾巴搖一搖。",
  sleep: "呼……",
  wake: "睡醒了！",
  ear: "耳朵動了一下。",
  pet: "呼嚕嚕……",
  blink: "慢慢眨眼。",
  look: "喵？",
  stop: "安靜陪你。",
  meow: "喵～",
};
async function init() {
  await art.decode();
  const tata = animateCat($("canvas"), art, reduced);
  cat.classList.add("ready");
  $(".tricks").hidden = false;
  sound.hidden = !window.AudioContext;
  const napButton = $(".tricks button:last-child span");
  let timer,
    idle,
    sleeping = false,
    previous;
  function idleTimer() {
    clearTimeout(idle);
    if (!sleeping && !reduced.matches && !document.hidden)
      idle = setTimeout(() => play("sleep"), 90000);
  }
  function play(name) {
    clearTimeout(timer);
    sleeping = name === "sleep";
    if (name !== "stop") previous = name;
    napButton.textContent = sleeping ? "起床" : "睡覺";
    cat.dataset.action = name;
    document.querySelector(".companion").dataset.action = name;
    tata.play(name);
    answer.textContent = responses[name];
    if (["pet", "rub", "sleep", "paw"].includes(name)) purr();
    if (!sleeping)
      timer = setTimeout(() => {
        tata.play("idle");
        cat.dataset.action = "idle";
        document.querySelector(".companion").dataset.action = "idle";
        answer.textContent = "摸摸 TATA";
      }, 2000);
    idleTimer();
  }
  document.addEventListener("visibilitychange", idleTimer);
  reduced.addEventListener("change", idleTimer);
  idleTimer();
  for (const btn of document.querySelectorAll(".tricks button")) {
    btn.onclick = async () => {
      const [action] = await understand(btn.textContent, previous);
      if (action) play(action);
    };
  }
  document.addEventListener("pointermove", (e) => {
    const r = cat.getBoundingClientRect();
    tata.look((e.clientX - r.left - r.width * 0.3) / (r.width * 0.5));
  });
  function touch(x, y) {
    const r = cat.getBoundingClientRect(),
      u = (x - r.left) / r.width,
      v = (y - r.top) / r.height;
    heart(x, y);
    play(
      sleeping
        ? "wake"
        : v < 0.23
        ? "ear"
        : v > 0.72
        ? u < 0.4
          ? "paw"
          : "tail"
        : u < 0.48
        ? "rub"
        : "pet"
    );
  }
  let start,
    last = 0;
  cat.onpointerdown = (e) => {
    start = [e.clientX, e.clientY];
    cat.setPointerCapture(e.pointerId);
  };
  cat.onpointermove = (e) => {
    if (
      !start ||
      performance.now() - last < 200 ||
      Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 18
    )
      return;
    start = [e.clientX, e.clientY];
    last = performance.now();
    heart(...start);
    if (cat.dataset.action !== "rub") play("rub");
  };
  cat.onlostpointercapture = () => (start = null);
  cat.onclick = (e) => {
    if (e.detail) touch(e.clientX, e.clientY);
    else play(sleeping ? "wake" : "rub");
  };
  $(".home").onclick = (e) => {
    if (e.target.closest("button,a,main,footer,header,.tricks")) return;
    tata.look(e.clientX < innerWidth / 2 ? -1 : 1);
    play(sleeping ? "wake" : "look");
  };
}
init();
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
