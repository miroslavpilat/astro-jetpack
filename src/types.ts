export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Player extends Rect {
  vx: number;
  vy: number;
  grounded: boolean;
  facing: 'left' | 'right';
}

export interface Platform extends Rect {}

export interface RocketPart extends Rect {
  type: 'base' | 'middle' | 'nose';
  collected: boolean;
  assembled: boolean;
  vy: number;
}

export interface FuelTank extends Rect {
  active: boolean;
  collected: boolean;
  delivered: boolean;
  vy: number;
}

export interface Alien {
  x: number;
  y: number;
  baseY: number;
  radius: number;
  vx: number;
  phase: number;
  spriteVariant: number;
}

export type GameState = 'playing' | 'liftoff';