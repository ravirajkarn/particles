import "./style.css";
import { particlesJS, pJSDom } from "./index.ts";
import type { HoverMode, ParticlesParams } from "./types.ts";

const isCompactScreen =
  typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;

const baseConfig: ParticlesParams = {
  particles: {
    number: {
      value: isCompactScreen ? 55 : 90,
      density: {
        enable: true,
        value_area: 800,
      },
    },
    color: { value: "#ffffff" },
    shape: {
      type: "circle",
      stroke: { width: 0, color: "#000000" },
      polygon: { nb_sides: 5 },
    },
    opacity: {
      value: 0.55,
      random: false,
      anim: { enable: false, speed: 1, opacity_min: 0.1, sync: false },
    },
    size: {
      value: 4,
      random: true,
      anim: { enable: false, speed: 40, size_min: 0.1, sync: false },
    },
    line_linked: {
      enable: true,
      distance: isCompactScreen ? 120 : 150,
      color: "#ffffff",
      opacity: 0.4,
      width: 1,
    },
    move: {
      enable: true,
      speed: isCompactScreen ? 4 : 6,
      direction: "none",
      random: false,
      straight: false,
      out_mode: "out",
      bounce: false,
      attract: { enable: false, rotateX: 600, rotateY: 1200 },
    },
  },
  interactivity: {
    detect_on: "canvas",
    events: {
      onhover: { enable: true, mode: "repulse" },
      onclick: { enable: true, mode: "push" },
      resize: true,
    },
    modes: {
      grab: { distance: 200, line_linked: { opacity: 1 } },
      bubble: { distance: 240, size: 12, duration: 2, opacity: 0.9, speed: 3 },
      repulse: { distance: isCompactScreen ? 120 : 180, duration: 0.4 },
      push: { particles_nb: 4 },
      remove: { particles_nb: 2 },
    },
  },
  retina_detect: true,
  max_dpr: 2,
};

function launch(mode: HoverMode): void {
  const cfg: ParticlesParams = {
    ...baseConfig,
    interactivity: {
      ...baseConfig.interactivity,
      events: {
        ...baseConfig.interactivity?.events,
        onhover: { enable: true, mode },
      },
    },
  };
  void particlesJS("particles-js", cfg);
}

launch("repulse");

const countEl = document.querySelector<HTMLElement>("[data-count]");
const fpsEl = document.querySelector<HTMLElement>("[data-fps]");
const modeButtons = document.querySelectorAll<HTMLButtonElement>("[data-mode]");

for (const btn of modeButtons) {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode as HoverMode | undefined;
    if (!mode) return;
    for (const other of modeButtons) {
      other.classList.toggle("active", other === btn);
    }
    launch(mode);
  });
}

let frames = 0;
let lastFpsTime = performance.now();
let lastCount = -1;
let lastFps = -1;

function updateHud(now: number): void {
  frames++;
  const delta = now - lastFpsTime;
  if (delta >= 500) {
    const fps = Math.round((frames * 1000) / delta);
    if (fpsEl && fps !== lastFps) {
      lastFps = fps;
      fpsEl.textContent = String(fps);
    }
    if (countEl) {
      const count = pJSDom[0]?.records.length ?? 0;
      if (count !== lastCount) {
        lastCount = count;
        countEl.textContent = String(count);
      }
    }
    frames = 0;
    lastFpsTime = now;
  }
  requestAnimationFrame(updateHud);
}

requestAnimationFrame(updateHud);
