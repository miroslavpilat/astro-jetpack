import './style.css';
import { Game, GAME_HEIGHT, GAME_WIDTH } from './game';
import { Input } from './input';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Could not find the #app element');

const canvas = document.createElement('canvas');
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;
canvas.setAttribute(
  'aria-label',
  'Astro Jetpack game. Use left and right arrows to move and up arrow or space to thrust.',
);
app.append(canvas);

const context = canvas.getContext('2d');
if (!context) throw new Error('Could not create a 2D canvas context');
const ctx: CanvasRenderingContext2D = context;

const input = new Input();
const game = new Game(input);

const fixedStep = 1 / 60;
const maxFrameTime = 0.05;
let accumulator = 0;
let lastTime = performance.now();

function loop(timestamp: number): void {
  // Cap dt so a stalled tab cannot cause the astronaut to jump through platforms.
  const frameTime = Math.min((timestamp - lastTime) / 1000, maxFrameTime);
  lastTime = timestamp;
  accumulator += frameTime;

  // Run the same small physics step repeatedly to keep motion frame-rate independent.
  while (accumulator >= fixedStep) {
    game.update(fixedStep);
    accumulator -= fixedStep;
  }

  game.render(ctx);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
