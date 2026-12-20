export class Input {
  private keys = new Set<string>();
  private virtualKeys = new Set<string>();
  private pressedKeys = new Set<string>();

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.isDown(e.code)) {
        this.pressedKeys.add(e.code);
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clearAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clearAll();
    });
  }

  setVirtualKey(code: string, down: boolean): void {
    if (down) {
      if (!this.isDown(code)) {
        this.pressedKeys.add(code);
      }
      this.virtualKeys.add(code);
    } else {
      this.virtualKeys.delete(code);
    }
  }

  clearVirtualKeys(): void {
    this.virtualKeys.clear();
  }

  private clearAll(): void {
    this.keys.clear();
    this.virtualKeys.clear();
    this.pressedKeys.clear();
  }

  isDown(code: string): boolean {
    return this.keys.has(code) || this.virtualKeys.has(code);
  }

  wasPressed(code: string): boolean {
    const pressed = this.pressedKeys.has(code);
    this.pressedKeys.delete(code);
    return pressed;
  }
}
