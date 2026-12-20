# Astro Jetpack — Game Spec

## Tech Stack
- Vanilla HTML5 Canvas + TypeScript + Vite (no game engine libraries).
- Goal: Learn core 2D game loop (`requestAnimationFrame` with capped `dt`), input handling, AABB collision, and Circle-vs-Rect collision.

## Core Loop & Rules
- Player: Astronaut with a jetpack (moves left/right, thrusts upward against gravity, horizontal screen wrap-around).
- Objective Phase 1 (Assemble): Pick up 3 rocket parts (base, middle, nose) scattered on platforms and carry them to the launchpad to assemble the rocket.
- Objective Phase 2 (Fuel): Pick up fuel tanks and bring them to the assembled rocket. When full, play a liftoff animation.
- Hazards: Hairy-ball aliens fly horizontally from the left/right edges at random heights (with slight vertical wobble). Touching one costs a life (3 lives total, brief invincibility frames after hit).

## Folder Structure
- `src/main.ts` — Canvas setup, `requestAnimationFrame` loop with capped `dt`.
- `src/types.ts` — Shared interfaces (`Player`, `Platform`, `RocketPart`, `FuelTank`, `Alien`, `GameState`).
- `src/input.ts` — Keyboard state tracker (`Set<string>`).
- `src/collision.ts` — Pure math helpers (`rectsOverlap`, `circleRectOverlap`).
- `src/game.ts` — State machine, `update(dt)`, and `render(ctx)`.

## Conventions
- Build incrementally by milestone; keep physics/math readable and commented for learning.
- Use `pnpm dev` to run locally and `pnpm build` / `tsc` to verify types.