import './style.css'
import heroImg from './assets/hero.png'
import typescriptLogo from './assets/typescript.svg'
import viteLogo from './assets/vite.svg'
import { Input } from './input.ts'

let lastTime = 0;

function loop(timestamp: number) {
  // Convert ms to seconds, cap at 0.05s (20 FPS min) to prevent huge jumps
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  update(dt);
  render(ctx);

  requestAnimationFrame(loop);
}

requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  loop(timestamp);
});