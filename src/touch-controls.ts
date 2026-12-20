import type { Input } from './input';

export function createTouchControls(input: Input): HTMLElement {
  const container = document.createElement('div');
  container.className = 'touch-controls';
  container.setAttribute('aria-label', 'Touch game controls');

  // Enable touch controls on hybrid devices upon first touch.
  window.addEventListener(
    'touchstart',
    () => {
      document.documentElement.classList.add('touch-active');
    },
    { passive: true, once: true },
  );

  // Left cluster: slide-friendly directional pad for Left / Right.
  const dpad = document.createElement('div');
  dpad.className = 'touch-dpad';

  const leftBtn = document.createElement('button');
  leftBtn.type = 'button';
  leftBtn.className = 'touch-btn touch-btn-dir';
  leftBtn.setAttribute('aria-label', 'Move left');
  leftBtn.textContent = '◀';

  const rightBtn = document.createElement('button');
  rightBtn.type = 'button';
  rightBtn.className = 'touch-btn touch-btn-dir';
  rightBtn.setAttribute('aria-label', 'Move right');
  rightBtn.textContent = '▶';

  dpad.append(leftBtn, rightBtn);

  let dpadPointerId: number | null = null;
  let activeDirection: 'left' | 'right' | null = null;

  const setDirection = (dir: 'left' | 'right' | null): void => {
    if (activeDirection === dir) return;
    activeDirection = dir;
    input.setVirtualKey('ArrowLeft', dir === 'left');
    input.setVirtualKey('ArrowRight', dir === 'right');
    leftBtn.classList.toggle('is-active', dir === 'left');
    rightBtn.classList.toggle('is-active', dir === 'right');
  };

  const directionFromPoint = (clientX: number): 'left' | 'right' => {
    const rect = dpad.getBoundingClientRect();
    return clientX < rect.left + rect.width / 2 ? 'left' : 'right';
  };

  dpad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dpadPointerId = e.pointerId;
    dpad.setPointerCapture(e.pointerId);
    setDirection(directionFromPoint(e.clientX));
  });

  dpad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dpadPointerId) return;
    e.preventDefault();
    setDirection(directionFromPoint(e.clientX));
  });

  const releaseDpad = (e: PointerEvent): void => {
    if (e.pointerId !== dpadPointerId) return;
    dpadPointerId = null;
    setDirection(null);
  };

  dpad.addEventListener('pointerup', releaseDpad);
  dpad.addEventListener('pointercancel', releaseDpad);
  dpad.addEventListener('lostpointercapture', releaseDpad);
  dpad.addEventListener('contextmenu', (e) => e.preventDefault());

  // Right cluster: Drop and Thrust buttons with independent multi-touch.
  const actions = document.createElement('div');
  actions.className = 'touch-actions';

  const dropBtn = createActionButton('DROP', 'Drop carried item', 'touch-btn touch-btn-drop', 'KeyX', input);
  const thrustBtn = createActionButton('THRUST', 'Jetpack thrust', 'touch-btn touch-btn-thrust', 'Space', input);

  actions.append(dropBtn.element, thrustBtn.element);
  container.append(dpad, actions);

  const resetVisuals = (): void => {
    dpadPointerId = null;
    setDirection(null);
    dropBtn.reset();
    thrustBtn.reset();
    input.clearVirtualKeys();
  };

  window.addEventListener('blur', resetVisuals);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetVisuals();
  });

  return container;
}

function createActionButton(
  label: string,
  ariaLabel: string,
  className: string,
  keyCode: string,
  input: Input,
): { element: HTMLButtonElement; reset: () => void } {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', ariaLabel);
  button.textContent = label;

  const activePointers = new Set<number>();

  const sync = (): void => {
    const down = activePointers.size > 0;
    input.setVirtualKey(keyCode, down);
    button.classList.toggle('is-active', down);
  };

  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    activePointers.add(e.pointerId);
    button.setPointerCapture(e.pointerId);
    sync();
  });

  const release = (e: PointerEvent): void => {
    if (!activePointers.delete(e.pointerId)) return;
    sync();
  };

  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    element: button,
    reset: () => {
      activePointers.clear();
      sync();
    },
  };
}
