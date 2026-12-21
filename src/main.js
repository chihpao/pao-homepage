/* eslint-env browser */
import "./assets/styles/home.css";
import { createTataRig } from "./home/tata";
import { createAtmosphere, detectLocalMood } from "./home/atmosphere";
import { createSoundEngine } from "./home/sound";
import { understand } from "./home/commands";

const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const BOND_KEY = "pao_tata_bond";
const LAYER_PATHS = {
  body: "/pao-assets/tata/body.webp",
  tail: "/pao-assets/tata/tail.webp",
  paw: "/pao-assets/tata/paw.webp",
  head: "/pao-assets/tata/head.webp",
  earL: "/pao-assets/tata/ear-l.webp",
  earR: "/pao-assets/tata/ear-r.webp",
};

const MOOD_LABELS = {
  morning: "清晨",
  afternoon: "午後",
  dusk: "黃昏",
  night: "夜晚",
};

const RESPONSES = {
  paw: ["小白手借你握。", "碰一下肉球。"],
  rub: ["蹭蹭你。", "靠過來一點。"],
  chin: ["呼嚕嚕……就是那裡。", "踏踏踏，好舒服。"],
  pet: ["呼嚕嚕……", "背摸起來軟軟的。"],
  boop: ["咪！鼻尖被點到了。", "鼻子濕濕的喔。"],
  tail: ["尾巴甩一下，別偷抓。", "尾尖勾住你。"],
  ear: ["耳朵轉過去聽你。", "抖了一下。"],
  blink: ["慢慢眨眼給你。", "貓咪的飛吻。"],
  play: ["逗貓棒來了！", "瞳孔放大中……"],
  swat: ["拍到了！", "叮鈴。"],
  sleep: ["呼……縮成一球了。", "午睡一下。"],
  wake: ["伸個懶腰，睡醒了。", "嗯？你還在啊。"],
  look: ["喵？", "看窗外嗎？"],
  meow: ["喵～", "brrrp～"],
  teacup: ["熱茶冒煙了。", "聞到茶香了。"],
  pothos: ["有小飛蛾飛出來了！", "盯著黃金葛。"],
  breeze: ["風吹進窗簾了。", "花瓣飄進來了。"],
  nudge: ["欸，摸我一下嘛。", "在旁邊陪你。"],
  slowblink: ["偷偷對你眨眼。", "今天也好喜歡你。"],
  welcomeBack: ["你又來了，坐一下吧。", "認得你的腳步聲。"],
  secret: ["被你叫到名字了！", "brrrp！TATA 在這裡。"],
};

function pick(list) {
  return Array.isArray(list)
    ? list[Math.floor(Math.random() * list.length)]
    : list;
}

function loadBond() {
  try {
    const raw = localStorage.getItem(BOND_KEY);
    if (!raw) return { visits: 1, affection: 0 };
    const parsed = JSON.parse(raw);
    return {
      visits: Number(parsed.visits || 0) + 1,
      affection: Math.min(100, Math.max(0, Number(parsed.affection || 0))),
    };
  } catch {
    return { visits: 1, affection: 0 };
  }
}

function saveBond(bond) {
  try {
    localStorage.setItem(BOND_KEY, JSON.stringify(bond));
  } catch {
    // Storage unavailable in private contexts; ignore gracefully.
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function init() {
  const stage = $(".stage");
  const atmoCanvas = $("#atmosphere");
  const toyCanvas = $("#toy-layer");
  const catBtn = $("#cat");
  const catCanvas = $("#tata-canvas");
  const fallbackImg = $("#painting");
  const whisper = $(".whisper");
  const whisperText = $(".whisper span");
  const soundBtn = $("#sound");
  const moodBtn = $("#mood");
  const portfolioBtn = $(".portfolio-cta");
  const dock = $(".dock");
  const napLabel = $("#btn-nap span");
  const playBtn = $("#btn-play");

  const sound = createSoundEngine();
  const bond = loadBond();
  saveBond(bond);

  let whisperTimer = null;
  let previousAction = "pet";
  let tata = null;
  let atmo = null;
  let keyBuffer = "";
  let keyTimer = null;

  function showWhisper(keyOrText, duration = 2900) {
    const msg = RESPONSES[keyOrText] ? pick(RESPONSES[keyOrText]) : keyOrText;
    whisperText.textContent = msg;
    whisper.classList.add("is-visible");
    clearTimeout(whisperTimer);
    whisperTimer = setTimeout(() => {
      whisper.classList.remove("is-visible");
    }, duration);
  }

  function updateControlsUI() {
    if (!tata) return;
    const { sleeping, playMode } = tata.state;
    napLabel.textContent = sleeping ? "叫醒" : "午睡";
    $("#btn-nap").setAttribute("aria-pressed", String(sleeping));
    playBtn.setAttribute("aria-pressed", String(playMode));
    stage.classList.toggle("is-play", playMode);
  }

  function updateMoodUI(mood) {
    stage.dataset.mood = mood;
    const label = MOOD_LABELS[mood] || "午後";
    moodBtn.setAttribute("aria-label", `切換光線，目前：${label}`);
    moodBtn.setAttribute("title", `目前光線：${label}（點擊切換或按 D）`);
    if (tata) tata.setMood(mood);
  }

  function addAffection(amount = 2) {
    bond.affection = Math.min(100, bond.affection + amount);
    saveBond(bond);
    if (tata) tata.setAffection(bond.affection);
  }

  function performAction(name, opts = {}) {
    if (!tata) return;
    if (name !== "stop" && name !== "idle") previousAction = name;
    tata.play(name);
    catBtn.dataset.action = name;
    if (!opts.silent) {
      showWhisper(name);
    }
    if (["pet", "rub", "chin", "sleep", "paw"].includes(name)) {
      sound.purr(name === "chin" ? 1.15 : 0.9);
      addAffection(name === "chin" ? 3 : 2);
    } else if (["boop", "look", "wake"].includes(name)) {
      sound.chirp();
      addAffection(1);
    } else if (name === "meow") {
      sound.meow();
      addAffection(1);
    }
    updateControlsUI();
  }

  // Initialize atmosphere immediately so lighting & steam appear before rig finishes decoding
  atmo = createAtmosphere(atmoCanvas, stage, reduced, {
    toyCanvas,
    onMoodChange: updateMoodUI,
    onToyMove(tx, ty, isMoth) {
      if (!tata) return;
      const r = catBtn.getBoundingClientRect();
      const nx = (tx - (r.left + r.width * 0.34)) / (r.width * 0.48);
      const ny = (ty - (r.top + r.height * 0.35)) / (r.height * 0.45);
      tata.setLookTarget(nx, ny, { excited: true });
      // Check playful swat reach!
      const dist = Math.hypot(
        tx - (r.left + r.width * 0.38),
        ty - (r.top + r.height * 0.62)
      );
      if (dist < r.width * (isMoth ? 0.34 : 0.28)) {
        const swatted = tata.triggerSwat(nx);
        if (swatted) {
          sound.bell();
          if (!isMoth) showWhisper("swat", 1600);
          addAffection(2);
        }
      }
    },
    onToyEnd() {
      if (tata && !tata.state.playMode) tata.clearLookTarget();
    },
  });
  updateMoodUI(detectLocalMood());

  // Sound button setup
  soundBtn.hidden = !sound.supported;
  soundBtn.addEventListener("click", async () => {
    const on = await sound.toggle();
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.querySelector("span").textContent = on ? "音效開" : "開啟音效";
    soundBtn.setAttribute("aria-label", on ? "關閉音效" : "開啟音效");
  });

  // Time-of-day toggle button
  moodBtn.hidden = false;
  moodBtn.addEventListener("click", () => {
    const next = atmo.cycleMood();
    showWhisper(`窗外換成${MOOD_LABELS[next]}的光線了。`, 2200);
  });

  // Load all 6 zero-seam RGBA layers in parallel
  try {
    const entries = await Promise.all(
      Object.entries(LAYER_PATHS).map(async ([k, src]) => [
        k,
        await loadImage(src),
      ])
    );
    const layers = Object.fromEntries(entries);
    tata = createTataRig(catCanvas, layers, reduced, {
      onAction(a) {
        catBtn.dataset.action = a;
        if (a === "sleep" || a === "wake") updateControlsUI();
      },
      onSettle() {
        catBtn.dataset.action = "idle";
      },
      onSpontaneous(type) {
        if (!whisper.classList.contains("is-visible")) {
          showWhisper(type, 2600);
        }
      },
      onSwat() {
        sound.bell();
      },
    });
    tata.setMood(atmo.mood);
    tata.setAffection(bond.affection);
    catBtn.classList.add("ready");
    catBtn.dataset.action = "idle";
    dock.hidden = false;
    fallbackImg.style.visibility = "hidden";

    if (bond.visits > 1) {
      setTimeout(() => showWhisper("welcomeBack", 3000), 1100);
    }
  } catch (err) {
    // Graceful fallback: keep static RGBA tata.webp visible if a layer fails to load
    catBtn.classList.add("fallback");
    void err;
  }

  // Portfolio hover/focus makes TATA glance up with curiosity
  const glanceAtPortfolio = () => {
    if (!tata) return;
    const r = catBtn.getBoundingClientRect();
    const pr = portfolioBtn.getBoundingClientRect();
    tata.setLookTarget(
      (pr.left + pr.width / 2 - (r.left + r.width * 0.34)) / (r.width * 0.45),
      -0.8
    );
  };
  portfolioBtn.addEventListener("pointerenter", glanceAtPortfolio);
  portfolioBtn.addEventListener("focus", glanceAtPortfolio);
  portfolioBtn.addEventListener("pointerleave", () => tata?.clearLookTarget());
  portfolioBtn.addEventListener("blur", () => tata?.clearLookTarget());

  // Room hotspots (teacup, pothos, curtains, sky)
  const teacupBtn = stage.querySelector('[data-hotspot="teacup"]');
  if (teacupBtn) {
    teacupBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      atmo.puffSteam();
      sound.teacup();
      if (tata) {
        tata.setLookTarget(-0.9, 0.25);
        showWhisper("teacup", 2400);
      }
    });
  }

  const pothosBtn = stage.querySelector('[data-hotspot="pothos"]');
  if (pothosBtn) {
    pothosBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      atmo.releaseMoth();
      sound.rustle();
      showWhisper("pothos", 2600);
      if (tata && tata.state.sleeping) tata.play("wake");
    });
  }

  for (const side of ["curtainL", "curtainR"]) {
    const cBtn = stage.querySelector(`[data-hotspot="${side}"]`);
    if (cBtn) {
      cBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        atmo.triggerBreeze(side === "curtainL" ? "left" : "right");
        sound.rustle();
        showWhisper("breeze", 2300);
      });
    }
  }

  const skyBtn = stage.querySelector('[data-hotspot="sky"]');
  if (skyBtn) {
    skyBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = atmo.cycleMood();
      showWhisper(`窗外換成${MOOD_LABELS[next]}的光線了。`, 2200);
    });
  }

  // Interactive dock buttons (using offline intent router so future Gemini hook stays clean)
  for (const btn of dock.querySelectorAll("button")) {
    btn.addEventListener("click", async () => {
      const id = btn.id;
      if (id === "btn-play") {
        const nextPlay = !tata?.state.playMode;
        tata?.setPlayMode(nextPlay);
        atmo.setPlayMode(nextPlay);
        if (nextPlay) {
          sound.bell();
          showWhisper("play", 2400);
        }
        updateControlsUI();
        return;
      }
      if (id === "btn-nap") {
        const nextAction = tata?.state.sleeping ? "wake" : "sleep";
        if (tata?.state.playMode && nextAction === "sleep") {
          tata.setPlayMode(false);
          atmo.setPlayMode(false);
        }
        performAction(nextAction);
        return;
      }
      const query = btn.dataset.intent || btn.textContent.trim();
      const [action] = await understand(query, previousAction);
      if (action) {
        if (tata?.state.playMode && action !== "play") {
          tata.setPlayMode(false);
          atmo.setPlayMode(false);
        }
        performAction(action);
      }
    });
  }

  // Smooth pointer gaze tracking & feather wand tracking across stage
  stage.addEventListener("pointermove", (e) => {
    atmo.setPointer(e.clientX, e.clientY, true);
    if (!tata || tata.state.playMode) return;
    const r = catBtn.getBoundingClientRect();
    const nx = (e.clientX - (r.left + r.width * 0.34)) / (r.width * 0.55);
    const ny = (e.clientY - (r.top + r.height * 0.35)) / (r.height * 0.5);
    tata.setLookTarget(nx, ny);
  });

  stage.addEventListener("pointerleave", () => {
    atmo.setPointer(window.innerWidth * 0.5, window.innerHeight * 0.4, false);
    if (tata && !tata.state.playMode) tata.clearLookTarget();
  });

  // Clean drag-vs-click disambiguation directly on TATA!
  let downX = 0;
  let downY = 0;
  let lastMoveX = 0;
  let lastMoveTime = 0;
  let pointerDown = false;
  let didDrag = false;
  let suppressClick = false;

  catBtn.addEventListener("pointerdown", (e) => {
    if (!tata) return;
    pointerDown = true;
    didDrag = false;
    downX = e.clientX;
    downY = e.clientY;
    lastMoveX = e.clientX;
    lastMoveTime = performance.now();
    try {
      catBtn.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
  });

  catBtn.addEventListener("pointermove", (e) => {
    if (!pointerDown || !tata || tata.state.playMode) return;
    const travel = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (travel > 14) {
      didDrag = true;
      const now = performance.now();
      const dt = Math.max(8, now - lastMoveTime);
      const speed = Math.abs(e.clientX - lastMoveX) / (dt / 1000);
      const dir = Math.sign(e.clientX - lastMoveX);
      lastMoveX = e.clientX;
      lastMoveTime = now;
      tata.setStroking(true, speed, dir);
      catBtn.dataset.action = "rub";
      if (!whisper.classList.contains("is-visible")) {
        showWhisper("chin", 1800);
      }
      sound.purr(1.0);
    }
  });

  function endStroke() {
    if (!pointerDown) return;
    pointerDown = false;
    if (didDrag) {
      suppressClick = true;
      tata?.setStroking(false);
      addAffection(3);
      setTimeout(() => {
        suppressClick = false;
      }, 60);
    }
  }

  catBtn.addEventListener("pointerup", endStroke);
  catBtn.addEventListener("pointercancel", endStroke);
  catBtn.addEventListener("lostpointercapture", endStroke);

  catBtn.addEventListener("click", (e) => {
    if (!tata || suppressClick) return;
    if (tata.state.playMode) {
      const r = catBtn.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width * 0.34)) / (r.width * 0.45);
      tata.triggerSwat(nx);
      sound.bell();
      showWhisper("swat", 1600);
      return;
    }
    if (e.detail === 0) {
      // Keyboard Enter / Space activation
      performAction(tata.state.sleeping ? "wake" : "rub");
      return;
    }
    const r = catBtn.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width;
    const v = (e.clientY - r.top) / r.height;
    const zone = tata.hitZone(u, v);

    if (tata.state.sleeping) {
      performAction("wake");
      return;
    }

    switch (zone) {
      case "nose":
        performAction("boop");
        break;
      case "ear":
        performAction("ear");
        break;
      case "chin":
        performAction("chin");
        break;
      case "head":
        performAction("rub");
        break;
      case "paw":
        performAction("paw");
        break;
      case "tail":
        performAction("tail");
        break;
      case "back":
      default:
        performAction("pet");
        break;
    }
  });

  // Clicking empty window bench / background calls TATA softly
  stage.addEventListener("click", (e) => {
    if (e.target.closest("button, a, header, footer, .dock")) return;
    if (!tata) return;
    const r = catBtn.getBoundingClientRect();
    const nx = (e.clientX - (r.left + r.width * 0.34)) / (r.width * 0.5);
    tata.setLookTarget(nx, -0.15);
    performAction(tata.state.sleeping ? "wake" : "look");
  });

  // Keyboard shortcuts + hidden "tata" name-call Easter egg!
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    const k = e.key.toLowerCase();

    if (e.key === "ArrowLeft") tata?.setLookTarget(-0.9, 0);
    else if (e.key === "ArrowRight") tata?.setLookTarget(0.9, 0);
    else if (e.key === "ArrowUp") tata?.setLookTarget(0, -0.8);
    else if (e.key === "ArrowDown") tata?.setLookTarget(0, 0.7);
    else if (k === "1") playBtn.click();
    else if (k === "2") performAction("paw");
    else if (k === "3") performAction("rub");
    else if (k === "4") performAction(tata?.state.sleeping ? "wake" : "sleep");
    else if (k === "d") moodBtn.click();
    else if (k === "m" && !soundBtn.hidden) soundBtn.click();
    else if (k === "escape" && tata?.state.playMode) {
      tata.setPlayMode(false);
      atmo.setPlayMode(false);
      updateControlsUI();
    }

    if (/^[a-z]$/.test(k)) {
      keyBuffer = (keyBuffer + k).slice(-4);
      clearTimeout(keyTimer);
      keyTimer = setTimeout(() => {
        keyBuffer = "";
      }, 1600);
      if (keyBuffer === "tata") {
        keyBuffer = "";
        sound.chirp();
        performAction("paw", { silent: true });
        showWhisper("secret", 3200);
        addAffection(5);
      }
    }
  });
}

init();
