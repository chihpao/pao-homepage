/* eslint-env browser */
import "./assets/styles/home.css";

const home = document.querySelector("[data-home]");
const sceneElement = home.querySelector("[data-scene]");
const motionControl = home.querySelector("[data-motion-control]");
const motionLabel = home.querySelector("[data-motion-label]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// The host serves the other sites before its fallback to this entry.
if (window.location.pathname !== "/") {
  window.history.replaceState(
    window.history.state,
    "",
    "/" + window.location.search + window.location.hash
  );
}

let scene;
let foldScene;
let loading = false;
let unavailable = false;
let paused = false;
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
    !paused &&
    !disposed &&
    !pageInactive &&
    inView &&
    document.visibilityState === "visible";

  motionControl.hidden = !preferenceAllowsMotion;
  home.toggleAttribute("data-paused", paused);
  home.toggleAttribute("data-motion", moving);
  motionLabel.textContent = paused ? "播放動態" : "暫停動態";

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

  if (foldScene) {
    try {
      scene = foldScene.mountFoldScene(sceneElement, handleUnavailable);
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
        foldScene = await import(
          /* webpackChunkName: "fold-scene" */ "./home/fold-scene"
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

function toggleMotion() {
  paused = !paused;
  syncMotion();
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

  // A page in the back-forward cache resumes with the same controls and scene.
  if (event.persisted) return;

  disposed = true;
  observer?.disconnect();
  scene?.dispose();
  document.removeEventListener("visibilitychange", syncMotion);
  reducedMotion.removeEventListener("change", syncMotion);
  motionControl.removeEventListener("click", toggleMotion);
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
motionControl.addEventListener("click", toggleMotion);
window.addEventListener("pagehide", onPageHide);
window.addEventListener("pageshow", onPageShow);
syncMotion();
