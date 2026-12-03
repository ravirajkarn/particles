import { ParticlesEngine } from "./engine.ts";
import type { ParticlesParams } from "./types.ts";

export { createDefaultConfig } from "./defaults.ts";
export { ParticlesEngine } from "./engine.ts";
export type { ParticleRecord } from "./particle.ts";
export type * from "./types.ts";
export { WasmKernel } from "./wasm-bridge.ts";

export const pJSDom: ParticlesEngine[] = [];

const CANVAS_CLASS = "particles-js-canvas-el";

async function initParticles(
  tagIdOrParams?: string | ParticlesParams,
  params?: ParticlesParams,
): Promise<ParticlesEngine | null> {
  let tagId = "particles-js";
  let resolvedParams = params;

  if (typeof tagIdOrParams !== "string") {
    resolvedParams = tagIdOrParams;
  } else if (tagIdOrParams) {
    tagId = tagIdOrParams;
  }

  const container = document.getElementById(tagId);
  if (!container) {
    console.warn(`particles.js: container "#${tagId}" not found`);
    return null;
  }

  // Clean up any previous engine attached to the same container
  for (let i = pJSDom.length - 1; i >= 0; i--) {
    if (pJSDom[i].canvasEl.parentElement === container) {
      pJSDom[i].destroy();
    }
  }

  const existing = container.getElementsByClassName(CANVAS_CLASS);
  while (existing.length > 0) {
    existing[0].remove();
  }

  const canvasEl = document.createElement("canvas");
  canvasEl.className = CANVAS_CLASS;
  canvasEl.style.width = "100%";
  canvasEl.style.height = "100%";
  canvasEl.style.display = "block";
  container.appendChild(canvasEl);

  let engineRef: ParticlesEngine | null = null;
  engineRef = await ParticlesEngine.create(canvasEl, resolvedParams, () => {
    if (!engineRef) return;
    const idx = pJSDom.indexOf(engineRef);
    if (idx !== -1) {
      pJSDom.splice(idx, 1);
    }
  });

  pJSDom.push(engineRef);
  return engineRef;
}

export async function particlesJS(
  tagIdOrParams?: string | ParticlesParams,
  params?: ParticlesParams,
): Promise<void> {
  await initParticles(tagIdOrParams, params);
}
