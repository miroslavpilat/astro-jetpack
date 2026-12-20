import { circleRectOverlap, rectsOverlap } from './collision';
import alienSpriteSheetUrl from './assets/alien-sprites.webp';
import rocketSpriteSheetUrl from './assets/rocket.webp';
import astronautSpriteSheetUrl from './assets/astronaut.webp';
import type { Input } from './input';
import type { Alien, FuelTank, Platform, Player, RocketPart } from './types';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

const DIFFICULTIES = [
  { name: 'Easy', alienCount: 3, alienSpeed: 55 },
  { name: 'Middle', alienCount: 5, alienSpeed: 90 },
  { name: 'Expert', alienCount: 8, alienSpeed: 135 },
] as const;

type SpriteSource = { x: number; y: number; width: number; height: number };

const ROCKET_PART_STARTS: Record<RocketPart['type'], SpriteSource> = {
  base: { x: 105, y: 320, width: 80, height: 70 },
  middle: { x: 405, y: 235, width: 30, height: 65 },
  nose: { x: 699, y: 160, width: 32, height: 70 },
};

const ROCKET_PART_SPRITES: Record<RocketPart['type'], SpriteSource> = {
  nose: { x: 320, y: 1445, width: 178, height: 436 },
  middle: { x: 726, y: 1473, width: 154, height: 421 },
  base: { x: 1043, y: 1475, width: 454, height: 435 },
};

const ROCKET_FULL_SPRITE: SpriteSource = {
  x: 301,
  y: 141,
  width: 450,
  height: 1152,
};

const ROCKET_FLYING_SPRITE: SpriteSource = {
  x: 976,
  y: 57,
  width: 450,
  height: 1336,
};

const ROCKET_FUEL_TANK_SPRITE: SpriteSource = {
  x: 300,
  y: 2013,
  width: 140,
  height: 208,
};

const ROCKET_DRAW_POSITION = { x: 820, y: 295, width: 80, height: 205 };

const FUEL_TANK_STARTS = [
  { x: 130, y: -40 },
  { x: 350, y: -110 },
  { x: 560, y: -180 },
  { x: 750, y: -250 },
];

const ALIEN_COLOR_SPRITES = [
  { x: 203, y: 960, width: 188, height: 183 },
  { x: 821, y: 960, width: 189, height: 183 },
  { x: 1379, y: 959, width: 184, height: 184 },
  { x: 1726, y: 960, width: 185, height: 184 },
  { x: 2071, y: 960, width: 187, height: 182 },
];

const ASTRONAUT_SPRITES = {
  idle: {
    right: { x: 128, y: 88, width: 157, height: 258 },
    left: { x: 128, y: 413, width: 157, height: 256 },
  },
  walk: {
    right: [
      { x: 514, y: 88, width: 170, height: 257 },
      { x: 781, y: 88, width: 179, height: 261 },
      { x: 1041, y: 88, width: 179, height: 258 },
      { x: 1298, y: 88, width: 197, height: 260 },
      { x: 1578, y: 87, width: 163, height: 258 },
    ],
    left: [
      { x: 517, y: 413, width: 173, height: 257 },
      { x: 775, y: 413, width: 180, height: 258 },
      { x: 1039, y: 413, width: 174, height: 259 },
      { x: 1293, y: 412, width: 198, height: 259 },
      { x: 1561, y: 413, width: 191, height: 259 },
    ],
  },
  thrustSide: {
    right: [
      { x: 96, y: 743, width: 212, height: 249 },
      { x: 351, y: 743, width: 212, height: 250 },
      { x: 601, y: 743, width: 214, height: 249 },
    ],
    left: [
      { x: 981, y: 742, width: 216, height: 250 },
      { x: 1237, y: 742, width: 214, height: 250 },
      { x: 1489, y: 743, width: 215, height: 248 },
    ],
  },
  thrustUp: [
    { x: 1828, y: 727, width: 170, height: 337 },
    { x: 2045, y: 727, width: 171, height: 322 },
  ],
} satisfies {
  idle: Record<'left' | 'right', SpriteSource>;
  walk: Record<'left' | 'right', SpriteSource[]>;
  thrustSide: Record<'left' | 'right', SpriteSource[]>;
  thrustUp: SpriteSource[];
};

export class Game {
  readonly platforms: Platform[] = [
    { x: 0, y: 500, width: 960, height: 40 },
    { x: 90, y: 390, width: 110, height: 24 },
    { x: 375, y: 300, width: 90, height: 24 },
    { x: 600, y: 390, width: 110, height: 24 },
    { x: 660, y: 230, width: 110, height: 24 },
    { x: 190, y: 200, width: 110, height: 24 },
  ];

  readonly player: Player = {
    x: 464,
    y: 456,
    width: 32,
    height: 44,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 'right',
  };

  readonly rocketParts: RocketPart[] = [
    { type: 'base', ...ROCKET_PART_STARTS.base, collected: false, assembled: false, vy: 0 },
    { type: 'middle', ...ROCKET_PART_STARTS.middle, collected: false, assembled: false, vy: 0 },
    { type: 'nose', ...ROCKET_PART_STARTS.nose, collected: false, assembled: false, vy: 0 },
  ];

  readonly fuelTanks: FuelTank[] = FUEL_TANK_STARTS.map(({ x, y }) => ({
    x,
    y,
    width: 28,
    height: 36,
    active: false,
    collected: false,
    delivered: false,
    vy: 0,
  }));

  private readonly assemblyZone: Platform = {
    x: 810,
    y: 410,
    width: 100,
    height: 90,
  };

  private readonly gravity = 900;
  private readonly thrust = 1500;
  private readonly moveAcceleration = 900;
  private readonly maxHorizontalSpeed = 240;
  private readonly friction = 0.82;
  private readonly liftoffSpeed = 260;

  private readonly input: Input;
  private readonly alienSpriteSheet = new Image();
  private readonly rocketSpriteSheet = new Image();
  private readonly astronautSpriteSheet = new Image();
  private astronautAnimationTime = 0;
  private astronautThrusting = false;
  private readonly maxLives = 3;
  private lives = this.maxLives;
  private invulnerabilityTimer = 0;
  private levelIndex = 0;
  private aliens: Alien[] = [];
  private gameOver = false;
  private gameWon = false;
  private fuelTanksSpawned = false;
  private liftoffStarted = false;
  private liftoffOffset = 0;

  constructor(input: Input) {
    this.input = input;
    this.alienSpriteSheet.addEventListener('error', () => {
      console.error(`Failed to load alien sprites: ${alienSpriteSheetUrl}`);
    });
    this.alienSpriteSheet.src = alienSpriteSheetUrl;
    this.rocketSpriteSheet.addEventListener('error', () => {
      console.error(`Failed to load rocket sprites: ${rocketSpriteSheetUrl}`);
    });
    this.rocketSpriteSheet.src = rocketSpriteSheetUrl;
    this.astronautSpriteSheet.addEventListener('error', () => {
      console.error(`Failed to load astronaut sprites: ${astronautSpriteSheetUrl}`);
    });
    this.astronautSpriteSheet.src = astronautSpriteSheetUrl;
    this.resetAliensForLevel();
  }

  private resetAliensForLevel(): void {
    const difficulty = DIFFICULTIES[this.levelIndex];
    this.aliens = Array.from({ length: difficulty.alienCount }, (_, index) => {
      const baseY = 90 + ((index * 83 + this.levelIndex * 31) % 300);
      return {
        x: (GAME_WIDTH * (index + 1)) / (difficulty.alienCount + 1),
        y: baseY,
        baseY,
        radius: 12,
        vx: difficulty.alienSpeed * (index % 2 === 0 ? 1 : -1),
        phase: index * 1.7,
        spriteVariant: (index + this.levelIndex) % ALIEN_COLOR_SPRITES.length,
      };
    });
  }

  get isEnded(): boolean {
    return this.gameOver || this.gameWon;
  }

  restart(): void {
    this.lives = this.maxLives;
    this.levelIndex = 0;
    this.gameOver = false;
    this.gameWon = false;
    this.resetRound();
  }

  private resetRound(): void {
    this.player.x = 464;
    this.player.y = 456;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.grounded = false;
    this.player.facing = 'right';
    this.astronautAnimationTime = 0;
    this.astronautThrusting = false;

    for (const part of this.rocketParts) {
      const start = ROCKET_PART_STARTS[part.type];
      part.x = start.x;
      part.y = start.y;
      part.vy = 0;
      part.collected = false;
      part.assembled = false;
    }

    this.fuelTanks.forEach((tank, index) => {
      const start = FUEL_TANK_STARTS[index];
      tank.x = start.x;
      tank.y = start.y;
      tank.vy = 0;
      tank.active = false;
      tank.collected = false;
      tank.delivered = false;
    });

    this.fuelTanksSpawned = false;
    this.liftoffStarted = false;
    this.liftoffOffset = 0;
    this.invulnerabilityTimer = 1;
    this.resetAliensForLevel();
  }

  private updateAliens(dt: number): void {
    for (const alien of this.aliens) {
      alien.x += alien.vx * dt;
      alien.phase += dt * 3;
      alien.y = alien.baseY + Math.sin(alien.phase) * 8;

      // Wrap at the screen edges; aliens do not collide with platforms.
      if (alien.vx > 0 && alien.x - alien.radius > GAME_WIDTH) {
        alien.x = -alien.radius;
      } else if (alien.vx < 0 && alien.x + alien.radius < 0) {
        alien.x = GAME_WIDTH + alien.radius;
      }

      if (
        this.invulnerabilityTimer <= 0 &&
        circleRectOverlap(alien, this.player)
      ) {
        this.lives--;
        this.invulnerabilityTimer = 1.5;
        if (this.lives <= 0) this.gameOver = true;
        break;
      }
    }
  }

  private snapPartToPlayer(part: RocketPart): void {
    part.x = this.player.x + this.player.width / 2 - part.width / 2;
    part.y = this.player.y - part.height - 6;
    part.vy = 0;
  }

  private snapFuelTankToPlayer(tank: FuelTank): void {
    tank.x = this.player.x + this.player.width / 2 - tank.width / 2;
    tank.y = this.player.y - tank.height - 6;
    tank.vy = 0;
  }

  private spawnFuelTanks(): void {
    if (this.fuelTanksSpawned) return;

    this.fuelTanksSpawned = true;
    for (const tank of this.fuelTanks) {
      tank.active = true;
    }
  }

  private updateLooseRocketParts(dt: number): void {
    for (const part of this.rocketParts) {
      if (part.collected || part.assembled) continue;

      const previousY = part.y;
      part.vy += this.gravity * dt;
      part.y += part.vy * dt;

      for (const platform of this.platforms) {
        const wasAbovePlatform = previousY + part.height <= platform.y;
        if (wasAbovePlatform && rectsOverlap(part, platform)) {
          // Stop the part on the platform instead of letting it sink through.
          part.y = platform.y - part.height;
          part.vy = 0;
          break;
        }
      }
    }
  }

  private updateLooseFuelTanks(dt: number): void {
    for (const tank of this.fuelTanks) {
      if (!tank.active || tank.collected || tank.delivered) continue;

      const previousY = tank.y;
      tank.vy += this.gravity * dt;
      tank.y += tank.vy * dt;

      for (const platform of this.platforms) {
        const wasAbovePlatform = previousY + tank.height <= platform.y;
        if (wasAbovePlatform && rectsOverlap(tank, platform)) {
          tank.y = platform.y - tank.height;
          tank.vy = 0;
          break;
        }
      }
    }
  }

  update(dt: number): void {
    if (this.gameOver || this.gameWon) {
      if (this.input.wasPressed('Enter') || this.input.wasPressed('KeyR')) {
        this.restart();
      }
      return;
    }

    if (this.liftoffStarted) {
      this.liftoffOffset += this.liftoffSpeed * dt;
      if (this.liftoffOffset >= GAME_HEIGHT) {
        if (this.levelIndex < DIFFICULTIES.length - 1) {
          this.levelIndex++;
          this.resetRound();
        } else {
          this.gameWon = true;
        }
      }
      return;
    }

    this.invulnerabilityTimer = Math.max(0, this.invulnerabilityTimer - dt);
    const left = this.input.isDown('ArrowLeft') || this.input.isDown('KeyA');
    const right = this.input.isDown('ArrowRight') || this.input.isDown('KeyD');
    const thrusting =
      this.input.isDown('ArrowUp') ||
      this.input.isDown('KeyW') ||
      this.input.isDown('Space');
    if (left) this.player.facing = 'left';
    else if (right) this.player.facing = 'right';
    this.astronautThrusting = thrusting;
    this.astronautAnimationTime += dt;

    // Acceleration makes movement feel smoother than snapping to a fixed speed.
    if (left) this.player.vx -= this.moveAcceleration * dt;
    if (right) this.player.vx += this.moveAcceleration * dt;

    if (!left && !right) {
      // Friction only affects horizontal motion while no direction is held.
      this.player.vx *= Math.pow(this.friction, dt * 60);
      if (Math.abs(this.player.vx) < 1) this.player.vx = 0;
    }

    // Carrying a rocket part or fuel tank adds drag and reduces maximum speed.
    const carryingObject =
      this.rocketParts.some((part) => part.collected) ||
      this.fuelTanks.some((tank) => tank.collected);
    const speedLimit = carryingObject
      ? this.maxHorizontalSpeed * 0.62
      : this.maxHorizontalSpeed;
    this.player.vx = Math.max(-speedLimit, Math.min(speedLimit, this.player.vx));

    this.player.vy += this.gravity * dt;
    if (thrusting) {
      // Thrust opposes gravity; both acceleration values use px/s^2.
      this.player.vy -= this.thrust * dt;
    }

    // Move on the x-axis first, then wrap only after the complete rectangle.
    this.player.x += this.player.vx * dt;
    if (this.player.x > GAME_WIDTH) {
      this.player.x = -this.player.width;
    } else if (this.player.x + this.player.width < 0) {
      this.player.x = GAME_WIDTH;
    }
    this.resolvePlatformCollision('x');

    // Move on the y-axis second. previousY lets us decide landing vs. ceiling.
    const previousY = this.player.y;
    this.player.y += this.player.vy * dt;
    this.player.grounded = false;
    this.resolvePlatformCollision('y', previousY);

    if (this.player.y + this.player.height > GAME_HEIGHT) {
      this.player.y = GAME_HEIGHT - this.player.height;
      this.player.vy = 0;
      this.player.grounded = true;
    }

    const dropPressed = this.input.wasPressed('KeyX');
    this.updateLooseRocketParts(dt);
    this.updateLooseFuelTanks(dt);
    this.updateRocketParts(dropPressed);
    this.updateFuelTanks(dropPressed);
    this.updateAliens(dt);

    if (
      !this.gameOver &&
      this.fuelTanks.every((tank) => tank.delivered) &&
      rectsOverlap(this.player, this.assemblyZone)
    ) {
      this.liftoffStarted = true;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, '#08142f');
    gradient.addColorStop(1, '#172c55');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = '#73839d';
    for (const platform of this.platforms) {
      ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
      ctx.fillStyle = '#aeb9ca';
      ctx.fillRect(platform.x, platform.y, platform.width, 4);
      ctx.fillStyle = '#73839d';
    }

    if (!this.liftoffStarted) this.renderAliens(ctx);

    const showPlayer =
      this.invulnerabilityTimer <= 0 ||
      Math.floor(this.invulnerabilityTimer * 12) % 2 === 0;
    if (!this.liftoffStarted) {
      // Hide the static assembly marker once the rocket leaves its pad.
      ctx.fillStyle = 'rgba(94, 180, 200, 0.12)';
      ctx.fillRect(
        this.assemblyZone.x,
        this.assemblyZone.y,
        this.assemblyZone.width,
        this.assemblyZone.height,
      );
      ctx.strokeStyle = '#74c9d8';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(
        this.assemblyZone.x,
        this.assemblyZone.y,
        this.assemblyZone.width,
        this.assemblyZone.height,
      );
      ctx.setLineDash([]);
    }

    for (const part of this.rocketParts) {
      if (part.collected || part.assembled) continue;
      this.renderRocketPart(ctx, part);
    }

    for (const tank of this.fuelTanks) {
      if (!tank.active || tank.collected || tank.delivered) continue;
      this.renderFuelTank(ctx, tank);
    }

    ctx.save();
    ctx.translate(0, -this.liftoffOffset);
    this.renderAssembledRocket(ctx);
    ctx.restore();

    if (!this.liftoffStarted && showPlayer) {
      // Hide the astronaut as the rocket lifts off; they are aboard.
      this.renderAstronaut(ctx);

      const carriedPart = this.rocketParts.find((part) => part.collected);
      if (carriedPart) {
        // Snapping is just a fixed offset: the part follows the astronaut exactly.
        this.renderRocketPart(ctx, carriedPart);
      }
      const carriedTank = this.fuelTanks.find((tank) => tank.collected);
      if (carriedTank) this.renderFuelTank(ctx, carriedTank);
    }

    const assembledCount = this.rocketParts.filter((part) => part.assembled).length;
    const deliveredFuel = this.fuelTanks.filter((tank) => tank.delivered).length;
    ctx.fillStyle = '#dce7f5';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Rocket parts: ${assembledCount} / 3`, 16, 28);
    ctx.fillText('X: drop carried item', 16, 76);
    ctx.fillText(`Level: ${DIFFICULTIES[this.levelIndex].name}`, 780, 28);
    ctx.fillText(`Lives: ${this.lives} / ${this.maxLives}`, 780, 52);
    if (this.liftoffStarted && this.liftoffOffset === 0) {
      ctx.fillText('Liftoff!', 16, 124);
    }
    if (this.fuelTanksSpawned) {
      ctx.fillText(`Fuel: ${deliveredFuel} / ${this.fuelTanks.length}`, 16, 100);
    }
    const nextPart = this.rocketParts.find((part) => !part.assembled);
    if (nextPart) {
      ctx.fillText(`Assemble next: ${nextPart.type}`, 16, 52);
    } else {
      ctx.fillText('Rocket assembled!', 16, 52);
    }

    if (this.gameOver || this.gameWon) {
      ctx.fillStyle = 'rgba(5, 10, 24, 0.78)';
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      ctx.fillStyle = '#eef3ff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 36px system-ui, sans-serif';
      ctx.fillText(
        this.gameOver ? 'Game Over' : 'Mission Complete!',
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 - 12,
      );
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillStyle = '#b9cbe8';
      ctx.fillText(
        'Tap or press R / Enter to play again',
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 28,
      );
      ctx.textAlign = 'left';
    }
  }

  private updateRocketParts(dropPressed: boolean): void {
    const carriedPart = this.rocketParts.find((part) => part.collected);

    if (carriedPart && dropPressed) {
      carriedPart.collected = false;
      carriedPart.x = this.player.x + this.player.width + 2;
      carriedPart.y = this.player.y + this.player.height - carriedPart.height;
      carriedPart.vy = 0;
      return;
    }

    if (this.fuelTanks.some((tank) => tank.collected)) return;

    if (!carriedPart) {
      const touchedPart = this.rocketParts.find(
        (part) => !part.assembled && rectsOverlap(this.player, part),
      );
      if (touchedPart) {
        touchedPart.collected = true;
        this.snapPartToPlayer(touchedPart);
      }
      return;
    }

    this.snapPartToPlayer(carriedPart);

    // The rocket is built from its base upward: base, then middle, then nose.
    const nextPart = this.rocketParts.find((part) => !part.assembled);
    if (
      rectsOverlap(this.player, this.assemblyZone) &&
      carriedPart === nextPart
    ) {
      carriedPart.collected = false;
      carriedPart.assembled = true;
      if (this.rocketParts.every((part) => part.assembled)) {
        this.spawnFuelTanks();
      }
    }
  }

  private updateFuelTanks(dropPressed: boolean): void {
    const carriedTank = this.fuelTanks.find((tank) => tank.collected);

    if (carriedTank && dropPressed) {
      carriedTank.collected = false;
      carriedTank.x = this.player.x + this.player.width + 2;
      carriedTank.y = this.player.y + this.player.height - carriedTank.height;
      carriedTank.vy = 0;
      return;
    }

    if (this.rocketParts.some((part) => part.collected)) return;

    if (!carriedTank) {
      const touchedTank = this.fuelTanks.find(
        (tank) => tank.active && !tank.delivered && rectsOverlap(this.player, tank),
      );
      if (touchedTank) {
        touchedTank.collected = true;
        this.snapFuelTankToPlayer(touchedTank);
      }
      return;
    }

    this.snapFuelTankToPlayer(carriedTank);
    if (rectsOverlap(this.player, this.assemblyZone)) {
      carriedTank.collected = false;
      carriedTank.delivered = true;
    }
  }

  private renderAstronaut(ctx: CanvasRenderingContext2D): void {
    const facing = this.player.facing;
    let sprite: SpriteSource;
    let width = 34;
    let height = 48;
    let y = this.player.y - 2;

    if (this.astronautThrusting && Math.abs(this.player.vx) > 35) {
      const frames = ASTRONAUT_SPRITES.thrustSide[facing];
      sprite = frames[Math.floor(this.astronautAnimationTime * 8) % frames.length];
      width = 44;
      height = 50;
      y = this.player.y - 3;
    } else if (this.astronautThrusting) {
      const frames = ASTRONAUT_SPRITES.thrustUp;
      sprite = frames[Math.floor(this.astronautAnimationTime * 5) % frames.length];
      width = 32;
      height = 56;
      y = this.player.y + this.player.height - height - 4;
    } else if (this.player.grounded && Math.abs(this.player.vx) > 20) {
      const frames = ASTRONAUT_SPRITES.walk[facing];
      sprite = frames[Math.floor(this.astronautAnimationTime * 10) % frames.length];
    } else {
      sprite = ASTRONAUT_SPRITES.idle[facing];
    }

    if (this.astronautSpriteSheet.naturalWidth === 0) {
      ctx.fillStyle = '#e8edf5';
      ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
      ctx.fillStyle = '#76c7e8';
      ctx.fillRect(this.player.x + 7, this.player.y + 6, 18, 12);
      return;
    }

    ctx.drawImage(
      this.astronautSpriteSheet,
      sprite.x,
      sprite.y,
      sprite.width,
      sprite.height,
      this.player.x + this.player.width / 2 - width / 2,
      y,
      width,
      height,
    );
  }

  private renderRocketPart(
    ctx: CanvasRenderingContext2D,
    part: RocketPart,
  ): void {
    if (
      this.drawRocketSprite(
        ctx,
        ROCKET_PART_SPRITES[part.type],
        part.x,
        part.y,
        part.width,
        part.height,
      )
    ) {
      return;
    }

    if (part.type === 'base') {
      ctx.fillStyle = '#e8a04a';
      ctx.fillRect(part.x, part.y, part.width, part.height);
      ctx.fillStyle = '#9d5c28';
      ctx.fillRect(part.x + 8, part.y + part.height - 8, 8, 8);
      ctx.fillRect(part.x + part.width - 16, part.y + part.height - 8, 8, 8);
    } else if (part.type === 'middle') {
      ctx.fillStyle = '#dce3ed';
      ctx.fillRect(part.x, part.y, part.width, part.height);
      ctx.fillStyle = '#52b2cf';
      ctx.fillRect(part.x + 6, part.y + 10, part.width - 12, 10);
    } else {
      ctx.fillStyle = '#e95f68';
      ctx.beginPath();
      ctx.moveTo(part.x + part.width / 2, part.y);
      ctx.lineTo(part.x + part.width, part.y + part.height);
      ctx.lineTo(part.x, part.y + part.height);
      ctx.closePath();
      ctx.fill();
    }
  }

  private renderAssembledRocket(ctx: CanvasRenderingContext2D): void {
    const base = this.rocketParts.find((part) => part.type === 'base')?.assembled;
    const middle = this.rocketParts.find((part) => part.type === 'middle')?.assembled;
    const nose = this.rocketParts.find((part) => part.type === 'nose')?.assembled;

    if (base && middle && nose) {
      const fullRocket = this.liftoffStarted
        ? ROCKET_FLYING_SPRITE
        : ROCKET_FULL_SPRITE;
      const spriteDrawn = this.drawRocketSprite(
        ctx,
        fullRocket,
        ROCKET_DRAW_POSITION.x,
        ROCKET_DRAW_POSITION.y,
        ROCKET_DRAW_POSITION.width,
        ROCKET_DRAW_POSITION.height,
      );
      if (!spriteDrawn) this.renderAssembledRocketParts(ctx);
    } else {
      this.renderAssembledRocketParts(ctx);
    }

    if (base && !this.liftoffStarted) {
      const fuelCount = this.fuelTanks.filter((tank) => tank.delivered).length;
      const fuelColors = ['#52d273', '#75d85f', '#c4df4c', '#f0d44b'];
      for (let i = 0; i < this.fuelTanks.length; i++) {
        // Canvas y increases downward, so reverse the row position to fill from the bottom.
        const y = 426 + (this.fuelTanks.length - 1 - i) * 18;
        ctx.fillStyle = i < fuelCount ? fuelColors[i] : '#34465d';
        ctx.fillRect(904, y, 14, 14);
        ctx.strokeStyle = '#dce7f5';
        ctx.lineWidth = 1;
        ctx.strokeRect(904, y, 14, 14);
      }
    }
  }

  private renderAssembledRocketParts(ctx: CanvasRenderingContext2D): void {
    const base = this.rocketParts.find((part) => part.type === 'base')?.assembled;
    const middle = this.rocketParts.find((part) => part.type === 'middle')?.assembled;
    const nose = this.rocketParts.find((part) => part.type === 'nose')?.assembled;

    if (base) this.renderAssembledPart(ctx, 'base', 820, 430, 80, 70);
    if (middle) this.renderAssembledPart(ctx, 'middle', 845, 365, 30, 65);
    if (nose) this.renderAssembledPart(ctx, 'nose', 844, 295, 32, 70);
  }

  private renderAssembledPart(
    ctx: CanvasRenderingContext2D,
    type: RocketPart['type'],
    x: number,
    y: number,
    width: number,
    height: number,
  ): void {
    if (this.drawRocketSprite(ctx, ROCKET_PART_SPRITES[type], x, y, width, height)) {
      return;
    }

    ctx.fillStyle = type === 'base' ? '#e8a04a' : type === 'middle' ? '#dce3ed' : '#e95f68';
    ctx.fillRect(x, y, width, height);
  }

  private drawRocketSprite(
    ctx: CanvasRenderingContext2D,
    source: SpriteSource,
    x: number,
    y: number,
    width: number,
    height: number,
  ): boolean {
    if (this.rocketSpriteSheet.naturalWidth === 0) return false;

    ctx.drawImage(
      this.rocketSpriteSheet,
      source.x,
      source.y,
      source.width,
      source.height,
      x,
      y,
      width,
      height,
    );
    return true;
  }

  private renderFuelTank(ctx: CanvasRenderingContext2D, tank: FuelTank): void {
    if (
      this.drawRocketSprite(
        ctx,
        ROCKET_FUEL_TANK_SPRITE,
        tank.x,
        tank.y,
        tank.width,
        tank.height,
      )
    ) {
      return;
    }

    ctx.fillStyle = '#55b6cf';
    ctx.fillRect(tank.x, tank.y + 4, tank.width, tank.height - 8);
    ctx.fillStyle = '#d3eaf0';
    ctx.fillRect(tank.x + 5, tank.y, tank.width - 10, 5);
    ctx.fillRect(tank.x + 5, tank.y + tank.height - 5, tank.width - 10, 5);
    ctx.fillStyle = '#26748a';
    ctx.fillRect(tank.x + 6, tank.y + 12, tank.width - 12, 4);
  }

  private renderAliens(ctx: CanvasRenderingContext2D): void {
    if (this.alienSpriteSheet.naturalWidth === 0) return;

    for (const alien of this.aliens) {
      const sprite = ALIEN_COLOR_SPRITES[alien.spriteVariant];
      const size = alien.radius * 3;
      ctx.save();
      ctx.translate(alien.x, alien.y);
      if (alien.vx > 0) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(
        this.alienSpriteSheet,
        sprite.x,
        sprite.y,
        sprite.width,
        sprite.height,
        -size / 2,
        -size / 2,
        size,
        size,
      );
      ctx.restore();
    }
  }

  private resolvePlatformCollision(
    axis: 'x' | 'y',
    previousY?: number,
  ): void {
    for (const platform of this.platforms) {
      if (!rectsOverlap(this.player, platform)) continue;

      if (axis === 'x') {
        const playerCenter = this.player.x + this.player.width / 2;
        const platformCenter = platform.x + platform.width / 2;
        if (playerCenter < platformCenter) {
          this.player.x = platform.x - this.player.width;
        } else {
          this.player.x = platform.x + platform.width;
        }
        this.player.vx = 0;
      } else if (previousY !== undefined) {
        if (previousY + this.player.height <= platform.y) {
          // Landing on top: place the astronaut exactly on the platform.
          this.player.y = platform.y - this.player.height;
          this.player.vy = 0;
          this.player.grounded = true;
        } else if (previousY >= platform.y + platform.height) {
          // Hitting from below: place the astronaut under the platform.
          this.player.y = platform.y + platform.height;
          this.player.vy = 0;
        }
      }
    }
  }
}
