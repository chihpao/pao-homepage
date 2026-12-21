/* eslint-env browser */
import "./assets/styles/home.css";

const home = document.querySelector("[data-home]");
const sceneElement = home.querySelector("[data-scene]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// The host serves the other sites before its fallback to this entry.
if (window.location.pathname !== "/") {
  window.history.replaceState(
    window.history.state,
    "",
    "/" + window.location.search + window.location.hash
  );
}

const helloButton = home.querySelector("[data-hello]");
const helloAnswer = home.querySelector("[data-hello-answer]");
let helloTimer;
if (helloButton && helloAnswer) {
  helloButton.hidden = false;
  helloButton.addEventListener("click", () => {
    home.dataset.hello = "sent";
    helloAnswer.textContent = "你好！";
    home.dispatchEvent(new Event("pao:hello"));
    window.clearTimeout(helloTimer);
    helloTimer = window.setTimeout(() => {
      delete home.dataset.hello;
      helloAnswer.textContent = "";
    }, 3000);
  });
}

let scene;
let paperBoxScene;
let loading = false;
let unavailable = false;
let inView = !("IntersectionObserver" in window);
let pageInactive = false;
let disposed = false;
let cancelDeferredLoad;

function handleUnavailable() {
  unavailable = true;
  scene?.dispose();
  scene = undefined;
  sceneElement.dataset.scene = "fallback";
}

function syncMotion() {
  const preferenceAllowsMotion = !reducedMotion.matches;
  const moving =
    preferenceAllowsMotion &&
    !disposed &&
    !pageInactive &&
    inView &&
    document.visibilityState === "visible";

  home.toggleAttribute("data-motion", moving);
  if (moving && !home.hasAttribute("data-entered")) {
    home.setAttribute("data-entered", "");
  }

  if (scene) {
    scene.setActive(moving);
    return;
  }
  if (!moving) {
    cancelDeferredLoad?.();
    cancelDeferredLoad = undefined;
    return;
  }
  if (unavailable || loading || cancelDeferredLoad) return;

  if (paperBoxScene) {
    try {
      scene = paperBoxScene.mountPaperBoxScene(sceneElement, handleUnavailable);
      scene.setActive(true);
    } catch {
      handleUnavailable();
    }
    return;
  }

  const frame = window.requestAnimationFrame(() => {
    const load = async () => {
      cancelDeferredLoad = undefined;
      loading = true;
      try {
        paperBoxScene = await import(
          /* webpackChunkName: "paper-box-scene" */ "./home/paper-box-scene"
        );
      } catch {
        handleUnavailable();
      } finally {
        loading = false;
        if (!disposed) syncMotion();
      }
    };

    if ("requestIdleCallback" in window) {
      const idle = window.requestIdleCallback(load, { timeout: 650 });
      cancelDeferredLoad = () => window.cancelIdleCallback(idle);
    } else {
      const timer = window.setTimeout(load, 80);
      cancelDeferredLoad = () => window.clearTimeout(timer);
    }
  });
  cancelDeferredLoad = () => window.cancelAnimationFrame(frame);
}

const observer = inView
  ? undefined
  : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncMotion();
    });

function onPageHide(event) {
  pageInactive = true;
  syncMotion();

  // A page in the back-forward cache resumes with the same scene.
  if (event.persisted) return;

  disposed = true;
  observer?.disconnect();
  scene?.dispose();
  document.removeEventListener("visibilitychange", syncMotion);
  reducedMotion.removeEventListener("change", syncMotion);
  window.removeEventListener("pagehide", onPageHide);
  window.removeEventListener("pageshow", onPageShow);
}

function onPageShow() {
  pageInactive = false;
  syncMotion();
}

observer?.observe(home);
document.addEventListener("visibilitychange", syncMotion);
reducedMotion.addEventListener("change", syncMotion);
window.addEventListener("pagehide", onPageHide);
window.addEventListener("pageshow", onPageShow);
syncMotion();
