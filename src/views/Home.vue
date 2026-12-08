<template>
  <div class="hub">
    <a href="#main-content" class="skip">跳到內容</a>
    <header class="mast wrap">
      <a href="/" class="wordmark" aria-label="Pao Link 首頁"
        ><i aria-hidden="true">p.</i> PAO LINK</a
      >
      <nav aria-label="主要導覽">
        <a href="#projects">作品</a><a href="#elsewhere">關於我</a>
        <button type="button" :aria-pressed="isDark" @click="toggleTheme">
          <span aria-hidden="true">{{ isDark ? "☀" : "◐" }}</span>
          {{ isDark ? "淺色" : "深色" }}
        </button>
      </nav>
    </header>
    <main id="main-content" class="wrap" tabindex="-1">
      <section class="hero" aria-labelledby="page-title">
        <div class="hero-copy">
          <p class="eyebrow"><span></span> 個人索引 ／ 01</p>
          <h1 id="page-title">阿保保<span>。</span></h1>
          <p class="lead">我的數位工作桌</p>
          <p class="bio">
            從專案管理、前端設計到社工，我把日常遇到的問題，做成可以打開來用的東西。
          </p>
          <a href="#projects" class="primary"
            >翻看作品 <b aria-hidden="true">↓</b></a
          >
        </div>
        <div class="hero-visual">
          <svg
            class="cross"
            viewBox="0 0 80 80"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="7"
            stroke-linecap="round"
          >
            <path d="M40 5v70M5 40h70M15 15l50 50M15 65l50-50" />
          </svg>
          <div class="portrait">
            <img
              :src="portrait"
              width="1024"
              height="1024"
              alt="阿保保的像素風頭像"
              fetchpriority="high"
            />
          </div>
          <p>PAO CHANG <span>FIG. 01</span></p>
        </div>
      </section>

      <section id="projects" class="section" aria-labelledby="project-title">
        <div class="section-head">
          <div>
            <p class="eyebrow"><span></span> SELECTED WORK</p>
            <h2 id="project-title">桌上的四件作品</h2>
          </div>
          <p class="counter">01–04 ／ PROJECTS</p>
        </div>
        <div class="cards">
          <a
            v-for="(project, index) in projects"
            :key="project.url"
            class="project"
            :class="project.key"
            :href="project.url"
          >
            <div class="project-visual">
              <span>FIG. 0{{ index + 1 }}</span>
              <svg
                v-if="project.key === 'portfolio'"
                viewBox="0 0 300 150"
                aria-hidden="true"
              >
                <path
                  class="thin"
                  d="M-10 130 315 40M-10 38l325 67M30 0v150M270 0v150"
                />
                <path
                  d="M87 106 176 119 208 64 120 51zM94 91l90 13 31-55-88-13zM101 76l90 13 31-55-88-13z"
                />
                <path class="heavy" d="m127 53 55 8m-60 2 33 5" />
              </svg>
              <svg
                v-else-if="project.key === 'flow'"
                viewBox="0 0 300 150"
                aria-hidden="true"
              >
                <path class="thin" d="M12 75h276M150 5v140" />
                <circle cx="150" cy="77" r="54" />
                <circle cx="150" cy="77" r="44" class="dotted" />
                <path class="heavy" d="M150 41v38l27 16" />
                <path d="M87 41 58 57l29 16m126 4 29 16-29 16" />
              </svg>
              <svg
                v-else-if="project.key === 'dinner'"
                viewBox="0 0 300 150"
                aria-hidden="true"
              >
                <path class="thin" d="M0 130h300M0 24h300" />
                <path d="M79 77h142c-6 32-34 48-71 48S85 109 79 77Zm66 48h28" />
                <path class="heavy" d="m94 57 111-35m-104 42 110-22" />
                <path d="M129 20c-14 11 7 16-2 27m37-33c-14 11 7 16-2 27" />
              </svg>
              <svg v-else viewBox="0 0 300 150" aria-hidden="true">
                <path
                  class="thin"
                  d="M0 106 Q75 35 150 106T300 106M0 63 Q75 5 150 63T300 63"
                />
                <path
                  d="M92 96q-11-11-6-29l8-41 35 20q21-7 44 0l31-20 10 41q8 18-6 29-20 22-58 22T92 96z"
                />
                <path
                  class="heavy"
                  d="M119 77h12m39 0h12m-39 15 7 3 7-3m-65-10-22-4m22 15-23 3m140-14 22-4m-23 15 23 3"
                />
              </svg>
            </div>
            <div class="project-copy">
              <p>{{ project.type }}</p>
              <h3>{{ project.title }}</h3>
              <p class="project-text">{{ project.description }}</p>
              <span class="go" aria-hidden="true"
                ><svg class="glyph" viewBox="0 0 16 16">
                  <path d="M4 12l8-8M5 4h7v7" /></svg
              ></span>
            </div>
          </a>
        </div>
      </section>

      <section
        id="elsewhere"
        class="section elsewhere"
        aria-labelledby="elsewhere-title"
      >
        <div>
          <p class="eyebrow"><span></span> ELSEWHERE</p>
          <h2 id="elsewhere-title">其他角落</h2>
        </div>
        <ul>
          <li v-for="item in outside" :key="item.url">
            <a
              :href="item.url"
              :target="item.external ? '_blank' : undefined"
              :rel="item.external ? 'noopener noreferrer' : undefined"
            >
              <span
                >{{ item.label }} <small>{{ item.subtitle }}</small></span
              ><span aria-hidden="true"
                ><svg class="glyph" viewBox="0 0 16 16">
                  <path d="M4 12l8-8M5 4h7v7" /></svg
              ></span>
            </a>
          </li>
        </ul>
      </section>
    </main>
    <footer class="wrap footer">
      <p>PAO LINK ／ © {{ new Date().getFullYear() }} 阿保保</p>
      <a href="#main-content">回到頂部 ↑</a>
    </footer>
  </div>
</template>
<script>
import { mapActions, mapGetters } from "vuex";
import portrait from "@/assets/Pao_avatar_small.png";

const projects = [
  {
    key: "portfolio",
    title: "作品集",
    type: "01 ／ 需求規劃・專案管理",
    description: "把需求、規劃與驗測，整理成能看懂的專案案例。",
    url: "/portfolio",
  },
  {
    key: "flow",
    title: "FlowNest",
    type: "02 ／ 專注計時",
    description: "開始一段專注，結束後留下紀錄。",
    url: "/flownest",
  },
  {
    key: "dinner",
    title: "Dinner Picker",
    type: "03 ／ 吃飯工具",
    description: "還沒決定吃什麼？讓它從餐廳或飲料清單幫你抽一個。",
    url: "/dinnerpicker",
  },
  {
    key: "cat",
    title: "Stupid Cat",
    type: "04 ／ 貓與隨機樂趣",
    description: "TaTa 的角落，收藏貓照片、迷因和一點隨機驚喜。",
    url: "/stupidcat",
  },
];
const outside = [
  {
    label: "GitHub",
    subtitle: "程式碼與實驗",
    url: "https://github.com/chihpao",
    external: true,
  },
  {
    label: "Notion",
    subtitle: "我的學習歷程",
    url: "https://chihpao.notion.site/120daaa899518090a0e8ffef49017ccc",
    external: true,
  },
  {
    label: "Instagram",
    subtitle: "生活紀實",
    url: "https://www.instagram.com/chihpaoo/",
    external: true,
  },
  {
    label: "在咖啡廳轉生成為冰美",
    subtitle: "我的 Podcast",
    url: "https://open.spotify.com/show/2gMSpNkgeKlE2Nyu8Ru4gw",
    external: true,
  },
  {
    label: "聯絡我",
    subtitle: "寫信給阿保保",
    url: "mailto:chihpaoo@gmail.com",
    external: false,
  },
];
export default {
  name: "HomeView",
  data: () => ({ portrait, projects, outside }),
  computed: { ...mapGetters({ isDark: "theme/isDarkMode" }) },
  methods: { ...mapActions({ toggleTheme: "theme/toggleDarkMode" }) },
};
</script>
<style scoped>
.hub {
  --paper: #f5f0e5;
  --ink: #25231e;
  --sub: #5c594f;
  --edge: #bdb5a5;
  --pop: #b52d16;
  --hero: #282523;
  --hero-text: #fff4d9;
  --hot: #ff6543;
  --tile: #fff9ed;
  background: var(--paper);
  color: var(--ink);
  font-family: system-ui, "Noto Sans TC", "Microsoft JhengHei", sans-serif;
  min-height: 100vh;
  padding: 0 0 20px;
}
:global([data-theme="dark"]) .hub {
  --paper: #21201d;
  --ink: #f5eedf;
  --sub: #d3cabc;
  --edge: #6e6558;
  --pop: #ff947c;
  --tile: #2e2a24;
  --hero: #2d2923;
}
* {
  box-sizing: border-box;
}
.hub a {
  color: inherit;
  text-decoration: none;
}
.hub :focus-visible {
  outline: 3px solid var(--pop);
  outline-offset: 5px;
}
.wrap {
  width: min(100% - 40px, 1060px);
  margin: 0 auto;
}
.mast {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--edge);
  min-height: 70px;
  gap: 12px;
}
.wordmark {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  font-size: 0.82rem;
  font-weight: 850;
  letter-spacing: 0.16em;
  white-space: nowrap;
}
.wordmark i {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #2a2721;
  color: #fff4dc;
  font: italic 750 1.25rem Georgia, serif;
  letter-spacing: 0;
}
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: clamp(8px, 2.7vw, 30px);
  font-size: 0.84rem;
  font-weight: 690;
}
nav a:hover,
.footer a:hover {
  text-decoration: underline;
}
nav button {
  color: var(--ink);
  border: 1px solid var(--edge);
  background: transparent;
  border-radius: 30px;
  padding: 5px 11px;
  min-height: 40px;
  cursor: pointer;
  font: inherit;
  white-space: nowrap;
}
.skip {
  position: absolute;
  z-index: 5;
  top: 8px;
  left: 8px;
  transform: translateY(-140%);
  background: var(--tile);
  padding: 8px 16px;
}
.skip:focus {
  transform: none;
}
.hero {
  margin: 22px 0 0;
  min-height: 430px;
  display: grid;
  grid-template-columns: 1.1fr 0.85fr;
  background: var(--hero);
  color: var(--hero-text);
  padding: clamp(24px, 5vw, 63px);
  overflow: hidden;
  position: relative;
  border-radius: 3px;
}
.hero-copy {
  align-self: center;
  z-index: 1;
}
.eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 9px;
  color: var(--sub);
  font-size: 0.68rem;
  font-weight: 760;
  letter-spacing: 0.16em;
}
.eyebrow span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--pop);
}
.hero .eyebrow {
  color: #e9cfc2;
}
.hero .eyebrow span {
  background: var(--hot);
}
h1,
h2,
h3,
p {
  margin: 0;
}
h1 {
  font-size: clamp(3rem, 8.7vw, 7rem);
  line-height: 1.02;
  font-weight: 900;
  letter-spacing: -0.085em;
}
h1 span {
  color: var(--hot);
  margin-left: 0.02em;
}
.lead {
  margin-top: 14px;
  font-size: clamp(1.12rem, 2.5vw, 1.85rem);
  font-weight: 750;
  letter-spacing: 0.035em;
}
.bio {
  margin-top: 10px;
  max-width: 23em;
  color: #f2dbc5;
  font-size: clamp(0.92rem, 1.7vw, 1.04rem);
}
.hub .primary {
  display: inline-flex;
  align-items: center;
  gap: 22px;
  margin-top: 26px;
  padding: 9px 16px 9px 18px;
  min-height: 45px;
  background: #ff754e;
  color: #26190e;
  font-weight: 800;
  border-radius: 2px;
}
.primary b {
  font-size: 1.15rem;
}
.primary:hover {
  filter: brightness(1.12);
}
.hero-visual {
  position: relative;
  align-self: center;
  max-width: 370px;
  width: 100%;
  justify-self: center;
}
.portrait {
  position: relative;
  margin-left: auto;
  width: min(88%, 310px);
  aspect-ratio: 0.96;
  overflow: hidden;
  transform: rotate(4deg);
  border: 7px solid #f3e4c6;
  background: #d9b98e;
  box-shadow: 14px 15px 0 #12100f;
}
.portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hero-visual > p {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  width: 88%;
  margin: 20px 0 0 auto;
  font: 700 0.66rem system-ui;
  letter-spacing: 0.15em;
  color: #e9cfc2;
}
.cross {
  position: absolute;
  top: -24px;
  left: -0.12em;
  width: clamp(4rem, 11vw, 7rem);
  height: auto;
  line-height: 1.1;
  color: #ff754e;
  z-index: 1;
  transform: rotate(-15deg);
  pointer-events: none;
}
.section {
  margin-top: clamp(36px, 6vw, 72px);
  scroll-margin-top: 18px;
}
.section-head {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--edge);
}
h2 {
  font-size: clamp(1.6rem, 4vw, 2.6rem);
  letter-spacing: -0.07em;
  line-height: 1.15;
}
.counter,
.footer {
  color: var(--sub);
  font-weight: 700;
  font-size: 0.69rem;
  letter-spacing: 0.12em;
}
.cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 13px;
}
.project {
  display: block;
  min-width: 0;
  border: 1px solid var(--edge);
  background: var(--tile);
  border-radius: 3px;
  overflow: hidden;
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}
.project:hover {
  transform: translateY(-3px);
  box-shadow: 4px 6px 0 var(--edge);
}
.project-visual {
  height: clamp(104px, 20vw, 165px);
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: #241b32;
  background: #e5d3ed;
}
.project-visual > span {
  position: absolute;
  top: 9px;
  left: 12px;
  font-size: 0.62rem;
  font-weight: 850;
  letter-spacing: 0.15em;
}
.flow .project-visual {
  background: #d9e8d7;
  color: #29443d;
}
.dinner .project-visual {
  background: #f5cf9b;
  color: #53291a;
}
.cat .project-visual {
  background: #ecc9c6;
  color: #522246;
}
.project-visual svg {
  width: 100%;
  height: 100%;
  max-width: 400px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.1;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.project .thin {
  opacity: 0.3;
  stroke-width: 0.7;
}
.project .heavy {
  stroke-width: 3;
}
.project .dotted {
  stroke-dasharray: 1 5;
}
.project-copy {
  position: relative;
  padding: 14px 46px 15px 15px;
}
.project-copy p {
  color: var(--sub);
  font-size: 0.7rem;
  font-weight: 650;
}
.project-copy h3 {
  font-size: clamp(1.02rem, 2.5vw, 1.61rem);
  line-height: 1.25;
  margin: 6px 0;
  letter-spacing: -0.045em;
}
.project-copy .project-text {
  font-size: 0.88rem;
  font-weight: 500;
}
.go {
  position: absolute;
  right: 13px;
  top: 14px;
  border: 1px solid var(--edge);
  width: 29px;
  height: 29px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-weight: 800;
}
.glyph {
  width: 15px;
  height: 15px;
  display: block;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.45;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.project:hover .go {
  background: var(--ink);
  color: var(--paper);
}
.elsewhere {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.6fr);
  gap: 20px;
  border-top: 1px solid var(--edge);
  padding-top: 20px;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
li a {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 46px;
  padding: 8px 4px;
  border-bottom: 1px solid var(--edge);
  font-size: 0.98rem;
  font-weight: 750;
  gap: 12px;
}
li a:hover {
  color: var(--pop);
}
li small {
  color: var(--sub);
  font-size: 0.73rem;
  font-weight: 500;
  margin-left: 5px;
}
.footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 42px;
  border-top: 1px solid var(--edge);
  padding-top: 15px;
}
@media (max-width: 650px) {
  .wrap {
    width: calc(100% - 28px);
  }
  .mast {
    min-height: 58px;
  }
  nav {
    gap: 10px;
  }
  nav a {
    font-size: 0.78rem;
  }
  nav button {
    padding: 3px 8px;
    font-size: 0.78rem;
  }
  .wordmark {
    letter-spacing: 0.08em;
    gap: 7px;
    font-size: 0.7rem;
  }
  .wordmark i {
    width: 26px;
    height: 26px;
    font-size: 1rem;
  }
  .hero {
    padding: 24px;
    margin-top: 13px;
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .hero-visual {
    max-width: 260px;
    justify-self: end;
    width: 82%;
  }
  .portrait {
    width: 88%;
    aspect-ratio: 1.23;
    transform: rotate(3deg);
    border-width: 5px;
    box-shadow: 8px 8px 0 #12100f;
  }
  .hero-visual > p {
    margin-top: 12px;
  }
  .cross {
    left: -0.11em;
    top: -11px;
  }
  .counter {
    display: none;
  }
  .project-copy {
    padding: 11px 28px 12px 9px;
  }
  .project-copy .project-text {
    font-size: 0.8rem;
  }
  .go {
    right: 5px;
    top: 10px;
    width: 20px;
    height: 20px;
    font-size: 0.75rem;
  }
  .project-visual > span {
    font-size: 0.54rem;
    left: 6px;
  }
  .elsewhere {
    grid-template-columns: 1fr;
    gap: 9px;
  }
}
@media (max-width: 365px) {
  .cards {
    grid-template-columns: 1fr;
  }
  .project-visual {
    height: 107px;
  }
  .hero {
    padding: 21px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .hub,
  .hub *,
  .hub *::before,
  .hub *::after {
    transition: none !important;
    animation: none !important;
  }
}
</style>
