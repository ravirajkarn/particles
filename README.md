# particles

A TypeScript and C++20 WebAssembly port of [particles.js](https://github.com/VincentGarreau/particles.js.git), created with the help of Antigravity.

## Demo

| Bubble Mode                                            | Grab Mode                                            |
| ------------------------------------------------------ | ---------------------------------------------------- |
| ![Particles WASM Demo - Bubble Mode](assets/demo1.png) | ![Particles WASM Demo - Grab Mode](assets/demo2.png) |

## Overview

This project reimplements the classic `particles.js` API in modern TypeScript (`src/`) backed by a freestanding C++20 WebAssembly physics and spatial-grid kernel (`wasm/particles.cpp`) and a batched HTML5 Canvas 2D renderer.

### Highlights

- **TypeScript `particles.js`-style API**: Exports `particlesJS`, `pJSDom`, `ParticlesEngine`, `WasmKernel`, `createDefaultConfig`, and full TypeScript configuration types (`ParticlesParams`, `ParticlesConfig`).
- **C++20 WebAssembly Kernel (`wasm/particles.cpp`)**: Compiled with `clang++` (`--target=wasm32 -std=c++20 -nostdlib -O3`) with zero libc/Emscripten runtime dependencies, operating on Structure-of-Arrays (SoA) buffers shared via `TypedArray` views.
- **Spatial Hash Grid**: Contiguous cell-sorted spatial grid with half-neighborhood traversal for pairwise `line_linked`, `attract`, and `bounce` interactions, plus alpha-bucketed line lists.
- **Batched Canvas 2D Rendering**: Fast paths for uniform and alpha-bucketed circles/squares (`edge`), alpha-bucketed `grab` lines, cached polygon unit vertices (`triangle`, `polygon`, `star`), and DPR capping (`max_dpr`).
- **Interactive Demo HUD (`src/main.ts`)**: Live particle count and FPS display with mode switching (`repulse`, `grab`, `bubble`).

## Project Structure

- `wasm/particles.cpp` — C++20 WebAssembly physics, mouse interaction, and spatial-grid kernel
- `scripts/build-wasm.mjs` — Compiles `wasm/particles.cpp` to Wasm and generates `src/wasm/particles-bytes.ts`
- `src/engine.ts` — `ParticlesEngine` lifecycle, event listeners, and Canvas 2D renderer
- `src/wasm-bridge.ts` — `WasmKernel` memory management and `TypedArray` views
- `src/particle.ts` — Particle slot initialization and spawn templates
- `src/defaults.ts` / `src/types.ts` — Default configuration and TypeScript interfaces
- `src/utils.ts` — Color parsing, deep object merge, mode matching, and cached polygon vertex helpers
- `src/index.ts` — Public library entry point (`particlesJS`, `pJSDom`)
- `src/main.ts` — Demo entry point and HUD
- `src/particles.test.ts` — Unit tests for utilities and the Wasm kernel

## Prerequisites

- [Vite+](https://viteplus.dev/) (`vp`) and `pnpm`
- `clang++` with `wasm32` target support (for rebuilding `wasm/particles.cpp`)

## Scripts & Commands

Install dependencies:

```bash
vp install
```

Start the dev server:

```bash
vp run dev
```

Rebuild the WebAssembly module:

```bash
vp run build:wasm
```

Format, lint, and type-check:

```bash
vp check
```

Run tests:

```bash
vp test
```

Production build (rebuilds Wasm, runs `tsc`, and bundles with `vp build`):

```bash
vp run build
```

## Usage

```ts
import { particlesJS } from "./src/index.ts";

await particlesJS("particles-js", {
  particles: {
    number: { value: 90, density: { enable: true, value_area: 800 } },
    color: { value: "#ffffff" },
    shape: { type: "circle" },
    line_linked: { enable: true, distance: 150, color: "#ffffff", opacity: 0.4, width: 1 },
    move: { enable: true, speed: 6 },
  },
  interactivity: {
    events: {
      onhover: { enable: true, mode: "repulse" },
      onclick: { enable: true, mode: "push" },
    },
  },
  retina_detect: true,
  max_dpr: 2,
});
```

## Credits

- Based on [VincentGarreau/particles.js](https://github.com/VincentGarreau/particles.js.git)
- Created with the help of Antigravity

## License

[MIT](LICENSE)
