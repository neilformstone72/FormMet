import { safeStorageGetJson, safeStorageSetJson } from './safeStorage';

export type ArcadeGameMode = 'bench-invaders' | 'maze-dash';
export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type ArcadeSoundEvent =
  | 'shoot'
  | 'hit-tool'
  | 'hit-ufo'
  | 'player-hit'
  | 'powerup'
  | 'chomp'
  | 'eat-hazard'
  | 'wave-clear'
  | 'game-over';

export interface ArcadeHighScores {
  benchInvadersBest: number;
  mazeDashBest: number;
  totalCoffeeBreaksPlayed: number;
}

const ARCADE_STORAGE_KEY = 'formmet.coffeeArcadeScores.v1';

export function loadArcadeHighScores(): ArcadeHighScores {
  const stored = safeStorageGetJson<Partial<ArcadeHighScores>>(ARCADE_STORAGE_KEY);
  return {
    benchInvadersBest: typeof stored?.benchInvadersBest === 'number' ? stored.benchInvadersBest : 0,
    mazeDashBest: typeof stored?.mazeDashBest === 'number' ? stored.mazeDashBest : 0,
    totalCoffeeBreaksPlayed:
      typeof stored?.totalCoffeeBreaksPlayed === 'number' ? stored.totalCoffeeBreaksPlayed : 0,
  };
}

export function saveArcadeHighScore(
  mode: ArcadeGameMode,
  score: number,
  incrementSessions = false
): ArcadeHighScores {
  const cur = loadArcadeHighScores();
  const next: ArcadeHighScores = {
    benchInvadersBest:
      mode === 'bench-invaders' ? Math.max(cur.benchInvadersBest, score) : cur.benchInvadersBest,
    mazeDashBest: mode === 'maze-dash' ? Math.max(cur.mazeDashBest, score) : cur.mazeDashBest,
    totalCoffeeBreaksPlayed: cur.totalCoffeeBreaksPlayed + (incrementSessions ? 1 : 0),
  };
  safeStorageSetJson(ARCADE_STORAGE_KEY, next);
  return next;
}

// ============================================================================
// 1. BENCH INVADERS (WORKSHOP SPACE INVADERS)
// ============================================================================

export const INVADERS_W = 720;
export const INVADERS_H = 480;

export type InvaderKind = 'cobalt-drill' | 'spanner-10mm' | 'hex-nut';

export interface InvaderEntity {
  id: number;
  row: number;
  col: number;
  kind: InvaderKind;
  x: number;
  y: number;
  w: number;
  h: number;
  points: number;
  alive: boolean;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vy: number;
  vx: number;
  fromPlayer: boolean;
  style: 'tig-arc' | 'swarf-bolt' | 'burr-zig';
}

export interface CopperShield {
  id: number;
  x: number; // top-left X
  y: number; // top-left Y
  cols: number;
  rows: number;
  cellSize: number;
  cells: boolean[]; // cols * rows
}

export interface PowerUpDrop {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: 'twin-tig' | 'copper-patch';
}

export interface MysterySocketUfo {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  w: number;
  h: number;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface BenchInvadersState {
  phase: GameState;
  score: number;
  wave: number;
  lives: number;
  playerX: number;
  playerY: number;
  playerW: number;
  playerH: number;
  shootCooldown: number;
  twinTigTimer: number;
  invulnerableTimer: number;
  invaders: InvaderEntity[];
  invaderDir: 1 | -1;
  invaderStepTimer: number;
  invaderAnimFrame: 0 | 1;
  projectiles: Projectile[];
  shields: CopperShield[];
  powerUps: PowerUpDrop[];
  ufo: MysterySocketUfo;
  ufoSpawnTimer: number;
  enemyFireTimer: number;
  shotCount: number;
  nextEntityId: number;
  particles: SparkParticle[];
  events: ArcadeSoundEvent[];
  lastBannerText: string;
  bannerTimer: number;
}

export interface InvadersControls {
  left: boolean;
  right: boolean;
  fire: boolean;
}

function createShieldGrid(x: number, y: number, id: number): CopperShield {
  const cols = 11;
  const rows = 6;
  const cellSize = 6;
  const cells: boolean[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Chamfered top corners + carved lower arch like classic copper weld backer block
      const topChamfer = r === 0 && (c === 0 || c === cols - 1);
      const bottomArch = r >= 4 && c >= 3 && c <= 7;
      const midArch = r === 3 && c >= 4 && c <= 6;
      cells.push(!(topChamfer || bottomArch || midArch));
    }
  }
  return { id, x, y, cols, rows, cellSize, cells };
}

function buildInvaderWave(wave: number, startId = 1): InvaderEntity[] {
  const list: InvaderEntity[] = [];
  let id = startId;
  const startX = 112;
  const startY = 74 + Math.min(48, (wave - 1) * 8);
  const gapX = 54;
  const gapY = 36;
  for (let r = 0; r < 5; r++) {
    const kind: InvaderKind =
      r === 0 ? 'cobalt-drill' : r <= 2 ? 'spanner-10mm' : 'hex-nut';
    const points = r === 0 ? 30 : r <= 2 ? 20 : 10;
    const w = kind === 'spanner-10mm' ? 34 : kind === 'cobalt-drill' ? 28 : 26;
    const h = 22;
    for (let c = 0; c < 10; c++) {
      list.push({
        id: id++,
        row: r,
        col: c,
        kind,
        x: startX + c * gapX,
        y: startY + r * gapY,
        w,
        h,
        points,
        alive: true,
      });
    }
  }
  return list;
}

export function createBenchInvadersState(
  phase: GameState = 'TITLE_MENU',
  wave = 1,
  carryScore = 0,
  carryLives = 3,
  prevShields?: CopperShield[]
): BenchInvadersState {
  const shields = prevShields
    ? prevShields.map((s) => ({
        ...s,
        // Slightly patch 25% of missing cells between waves
        cells: s.cells.map((alive, idx) => {
          if (alive) return true;
          const r = Math.floor(idx / s.cols);
          const c = idx % s.cols;
          const topChamfer = r === 0 && (c === 0 || c === s.cols - 1);
          const bottomArch = r >= 4 && c >= 3 && c <= 7;
          const midArch = r === 3 && c >= 4 && c <= 6;
          if (topChamfer || bottomArch || midArch) return false;
          return r <= 1; // rebuild top rim between waves
        }),
      }))
    : [93, 249, 405, 561].map((sx, idx) => createShieldGrid(sx, 366, idx + 1));

  return {
    phase,
    score: carryScore,
    wave,
    lives: carryLives,
    playerX: INVADERS_W / 2,
    playerY: 438,
    playerW: 48,
    playerH: 22,
    shootCooldown: 0,
    twinTigTimer: 0,
    invulnerableTimer: 0,
    invaders: buildInvaderWave(wave, 100),
    invaderDir: 1,
    invaderStepTimer: 0.48,
    invaderAnimFrame: 0,
    projectiles: [],
    shields,
    powerUps: [],
    ufo: { active: false, x: -50, y: 34, vx: 135, w: 42, h: 20 },
    ufoSpawnTimer: 12,
    enemyFireTimer: 1.0,
    shotCount: 0,
    nextEntityId: 500,
    particles: [],
    events: [],
    lastBannerText: wave > 1 ? `Wave ${wave}` : '',
    bannerTimer: wave > 1 ? 1.8 : 0,
  };
}

function addSparks(
  state: BenchInvadersState,
  x: number,
  y: number,
  color: string,
  count = 8
) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + ((i % 2) * 0.25);
    const speed = 55 + ((i * 29) % 95);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.32,
      maxLife: 0.32,
      color,
    });
  }
}

function damageShieldAt(shield: CopperShield, px: number, py: number): boolean {
  const relX = px - shield.x;
  const relY = py - shield.y;
  if (
    relX < 0 ||
    relY < 0 ||
    relX >= shield.cols * shield.cellSize ||
    relY >= shield.rows * shield.cellSize
  ) {
    return false;
  }
  const col = Math.floor(relX / shield.cellSize);
  const row = Math.floor(relY / shield.cellSize);
  const idx = row * shield.cols + col;
  if (!shield.cells[idx]) return false;

  // Erode hit cell + small adjacent crater
  shield.cells[idx] = false;
  const neighbors = [
    [col - 1, row],
    [col + 1, row],
    [col, row - 1],
    [col, row + 1],
  ];
  for (const [nc, nr] of neighbors) {
    if (nc >= 0 && nc < shield.cols && nr >= 0 && nr < shield.rows && (nc + nr) % 2 === 0) {
      shield.cells[nr * shield.cols + nc] = false;
    }
  }
  return true;
}

export function stepBenchInvaders(
  prev: BenchInvadersState,
  dtRaw: number,
  controls: InvadersControls,
  randFn: () => number = Math.random
): BenchInvadersState {
  if (prev.phase !== 'PLAYING') {
    return { ...prev, events: [] };
  }

  const dt = Math.min(0.05, Math.max(0.001, dtRaw));
  const next: BenchInvadersState = {
    ...prev,
    invaders: prev.invaders.map((inv) => ({ ...inv })),
    projectiles: prev.projectiles.map((p) => ({ ...p })),
    shields: prev.shields.map((s) => ({ ...s, cells: [...s.cells] })),
    powerUps: prev.powerUps.map((p) => ({ ...p })),
    ufo: { ...prev.ufo },
    particles: prev.particles
      .map((pt) => ({
        ...pt,
        x: pt.x + pt.vx * dt,
        y: pt.y + pt.vy * dt,
        life: pt.life - dt,
      }))
      .filter((pt) => pt.life > 0),
    events: [],
  };

  if (next.bannerTimer > 0) next.bannerTimer = Math.max(0, next.bannerTimer - dt);
  if (next.shootCooldown > 0) next.shootCooldown = Math.max(0, next.shootCooldown - dt);
  if (next.twinTigTimer > 0) next.twinTigTimer = Math.max(0, next.twinTigTimer - dt);
  if (next.invulnerableTimer > 0) next.invulnerableTimer = Math.max(0, next.invulnerableTimer - dt);

  // 1. Player Bench Vice Movement
  const playerSpeed = 320;
  if (controls.left && !controls.right) {
    next.playerX -= playerSpeed * dt;
  } else if (controls.right && !controls.left) {
    next.playerX += playerSpeed * dt;
  }
  const margin = next.playerW / 2 + 12;
  next.playerX = Math.max(margin, Math.min(INVADERS_W - margin, next.playerX));

  // 2. Player Firing (single or Twin TIG)
  const playerActiveShots = next.projectiles.filter((p) => p.fromPlayer).length;
  const maxPlayerShots = next.twinTigTimer > 0 ? 4 : 2;
  if (controls.fire && next.shootCooldown <= 0 && playerActiveShots < maxPlayerShots) {
    if (next.twinTigTimer > 0) {
      next.projectiles.push(
        {
          id: next.nextEntityId++,
          x: next.playerX - 11,
          y: next.playerY - 14,
          vx: 0,
          vy: -470,
          fromPlayer: true,
          style: 'tig-arc',
        },
        {
          id: next.nextEntityId++,
          x: next.playerX + 11,
          y: next.playerY - 14,
          vx: 0,
          vy: -470,
          fromPlayer: true,
          style: 'tig-arc',
        }
      );
      next.shootCooldown = 0.22;
    } else {
      next.projectiles.push({
        id: next.nextEntityId++,
        x: next.playerX,
        y: next.playerY - 14,
        vx: 0,
        vy: -450,
        fromPlayer: true,
        style: 'tig-arc',
      });
      next.shootCooldown = 0.26;
    }
    next.shotCount++;
    next.events.push('shoot');
  }

  // 3. Mystery Lost 10mm Socket UFO
  if (next.ufo.active) {
    next.ufo.x += next.ufo.vx * dt;
    if (next.ufo.x < -70 || next.ufo.x > INVADERS_W + 70) {
      next.ufo.active = false;
      next.ufoSpawnTimer = 15 + randFn() * 6;
    }
  } else {
    next.ufoSpawnTimer -= dt;
    if (next.ufoSpawnTimer <= 0) {
      const fromLeft = randFn() < 0.5;
      next.ufo = {
        active: true,
        x: fromLeft ? -30 : INVADERS_W + 30,
        y: 34,
        vx: fromLeft ? 135 : -135,
        w: 44,
        h: 20,
      };
    }
  }

  // 4. Invader March Timing (classic discrete step-cadence that accelerates as fewer remain)
  const aliveInvaders = next.invaders.filter((i) => i.alive);
  if (aliveInvaders.length > 0) {
    next.invaderStepTimer -= dt;
    if (next.invaderStepTimer <= 0) {
      const ratio = aliveInvaders.length / 50;
      const wavePenalty = Math.min(0.18, (next.wave - 1) * 0.035);
      next.invaderStepTimer = Math.max(0.055, 0.06 + ratio * 0.44 - wavePenalty);
      next.invaderAnimFrame = next.invaderAnimFrame === 0 ? 1 : 0;

      const stepX = 11 * next.invaderDir;
      let hitEdge = false;
      for (const inv of aliveInvaders) {
        const nextX = inv.x + stepX;
        if (nextX - inv.w / 2 < 20 || nextX + inv.w / 2 > INVADERS_W - 20) {
          hitEdge = true;
          break;
        }
      }

      if (hitEdge) {
        next.invaderDir = next.invaderDir === 1 ? -1 : 1;
        for (const inv of aliveInvaders) {
          inv.y += 16;
        }
      } else {
        for (const inv of aliveInvaders) {
          inv.x += stepX;
        }
      }

      // Erode shields if invaders descend into them
      for (const inv of aliveInvaders) {
        for (const sh of next.shields) {
          if (
            inv.x + inv.w / 2 >= sh.x &&
            inv.x - inv.w / 2 <= sh.x + sh.cols * sh.cellSize &&
            inv.y + inv.h / 2 >= sh.y
          ) {
            damageShieldAt(sh, inv.x, inv.y + inv.h / 2);
          }
        }
      }
    }
  }

  // 5. Enemy Firing from bottom-most invader in random columns
  next.enemyFireTimer -= dt;
  const enemyShots = next.projectiles.filter((p) => !p.fromPlayer).length;
  const maxEnemyShots = 2 + Math.min(4, next.wave);
  if (next.enemyFireTimer <= 0 && aliveInvaders.length > 0 && enemyShots < maxEnemyShots) {
    const byCol = new Map<number, InvaderEntity>();
    for (const inv of aliveInvaders) {
      const existing = byCol.get(inv.col);
      if (!existing || inv.row > existing.row) {
        byCol.set(inv.col, inv);
      }
    }
    const shooters = Array.from(byCol.values());
    const chosen = shooters[Math.floor(randFn() * shooters.length) % shooters.length];
    if (chosen) {
      next.projectiles.push({
        id: next.nextEntityId++,
        x: chosen.x,
        y: chosen.y + chosen.h / 2 + 4,
        vx: 0,
        vy: 185 + Math.min(95, (next.wave - 1) * 18),
        fromPlayer: false,
        style: chosen.kind === 'cobalt-drill' ? 'burr-zig' : 'swarf-bolt',
      });
    }
    next.enemyFireTimer = Math.max(0.32, 1.05 - Math.min(0.6, (next.wave - 1) * 0.1));
  }

  // 6. Move Projectiles & Resolve Collisions
  const removedProjIds = new Set<number>();

  for (const p of next.projectiles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.y < -16 || p.y > INVADERS_H + 16) {
      removedProjIds.add(p.id);
      continue;
    }

    // Shield hit check
    let hitShield = false;
    for (const sh of next.shields) {
      if (damageShieldAt(sh, p.x, p.y)) {
        addSparks(next, p.x, p.y, '#fb923c', 5);
        removedProjIds.add(p.id);
        hitShield = true;
        break;
      }
    }
    if (hitShield) continue;

    if (p.fromPlayer) {
      // Check vs Lost 10mm Socket UFO
      if (
        next.ufo.active &&
        Math.abs(p.x - next.ufo.x) <= next.ufo.w / 2 + 4 &&
        Math.abs(p.y - next.ufo.y) <= next.ufo.h / 2 + 6
      ) {
        const bonusTable = [100, 150, 300, 50, 150];
        const pts = bonusTable[next.shotCount % bonusTable.length];
        next.score += pts;
        next.ufo.active = false;
        next.ufoSpawnTimer = 16;
        next.lastBannerText = `Found 10 mm Socket! +${pts}`;
        next.bannerTimer = 1.8;
        addSparks(next, next.ufo.x, next.ufo.y, '#38bdf8', 14);
        next.events.push('hit-ufo');
        removedProjIds.add(p.id);
        continue;
      }

      // Check vs Invaders
      for (const inv of aliveInvaders) {
        if (
          Math.abs(p.x - inv.x) <= inv.w / 2 + 3 &&
          Math.abs(p.y - inv.y) <= inv.h / 2 + 5
        ) {
          inv.alive = false;
          next.score += inv.points;
          addSparks(
            next,
            inv.x,
            inv.y,
            inv.kind === 'cobalt-drill' ? '#f59e0b' : '#cbd5e1',
            9
          );
          next.events.push('hit-tool');
          removedProjIds.add(p.id);

          // 11% chance to drop workshop power-up
          if (randFn() < 0.11) {
            next.powerUps.push({
              id: next.nextEntityId++,
              x: inv.x,
              y: inv.y,
              vy: 95,
              kind: randFn() < 0.65 ? 'twin-tig' : 'copper-patch',
            });
          }
          break;
        }
      }
    } else if (next.invulnerableTimer <= 0) {
      // Enemy projectile vs player vice cannon
      if (
        Math.abs(p.x - next.playerX) <= next.playerW / 2 - 2 &&
        Math.abs(p.y - next.playerY) <= next.playerH / 2 + 2
      ) {
        removedProjIds.add(p.id);
        next.lives -= 1;
        next.invulnerableTimer = 1.5;
        addSparks(next, next.playerX, next.playerY, '#ef4444', 14);
        if (next.lives <= 0) {
          next.phase = 'GAME_OVER';
          next.events.push('game-over');
        } else {
          next.events.push('player-hit');
        }
      }
    }
  }

  // Player bullet vs Enemy bullet mid-air spark cancellation
  const playerShots = next.projectiles.filter((p) => p.fromPlayer && !removedProjIds.has(p.id));
  const foeShots = next.projectiles.filter((p) => !p.fromPlayer && !removedProjIds.has(p.id));
  for (const ps of playerShots) {
    for (const fs of foeShots) {
      if (Math.abs(ps.x - fs.x) < 6 && Math.abs(ps.y - fs.y) < 10) {
        removedProjIds.add(ps.id);
        removedProjIds.add(fs.id);
        addSparks(next, ps.x, ps.y, '#fde047', 6);
      }
    }
  }

  next.projectiles = next.projectiles.filter((p) => !removedProjIds.has(p.id));

  // 7. Update & Collect Power-ups
  const activeDrops: PowerUpDrop[] = [];
  for (const drop of next.powerUps) {
    drop.y += drop.vy * dt;
    if (
      Math.abs(drop.x - next.playerX) <= next.playerW / 2 + 10 &&
      Math.abs(drop.y - next.playerY) <= next.playerH / 2 + 10
    ) {
      if (drop.kind === 'twin-tig') {
        next.twinTigTimer = 8.0;
        next.lastBannerText = 'Twin TIG Arc (8s)!';
      } else {
        // Repair most damaged copper shield
        const target = [...next.shields].sort(
          (a, b) => a.cells.filter(Boolean).length - b.cells.filter(Boolean).length
        )[0];
        if (target) {
          const fresh = createShieldGrid(target.x, target.y, target.id);
          target.cells = fresh.cells;
        }
        next.lastBannerText = 'Copper Backer Patched!';
      }
      next.bannerTimer = 1.6;
      next.events.push('powerup');
      continue;
    }
    if (drop.y < INVADERS_H + 10) activeDrops.push(drop);
  }
  next.powerUps = activeDrops;

  // 8. Check Breach or Wave Clear
  const remaining = next.invaders.filter((i) => i.alive);
  if (remaining.some((inv) => inv.y + inv.h / 2 >= next.playerY - 12)) {
    next.lives = 0;
    next.phase = 'GAME_OVER';
    next.events.push('game-over');
  } else if (remaining.length === 0 && next.phase === 'PLAYING') {
    next.phase = 'ROUND_SUMMARY';
    next.events.push('wave-clear');
  }

  return next;
}

// ============================================================================
// 2. 10 MM MAZE DASH (WORKSHOP PAC-MAN)
// ============================================================================

export const MAZE_COLS = 19;
export const MAZE_ROWS = 17;
export const MAZE_TILE_PX = 28; // 532 x 476 centered in 720 x 480 cabinet

// Verified 19 x 17 symmetric workshop pegboard maze
export const MAZE_TEMPLATE: readonly string[] = [
  '###################', // 0
  '#O.......#.......O#', // 1
  '#.###.##.#.##.###.#', // 2
  '#.................#', // 3
  '#.###.#.###.#.###.#', // 4
  '#.....#..#..#.....#', // 5
  '###.#.       .#.###', // 6
  '###.#. ##D## .#.###', // 7
  '       #HHH#       ', // 8 (side wraparound tunnel + hazard pen)
  '###.#. ##### .#.###', // 9
  '###.#.       .#.###', // 10
  '#.................#', // 11
  '#.###.##.#.##.###.#', // 12
  '#..#..... .....#..#', // 13 (player spawn at 9, 13)
  '##.#.#.#####.#.#.##', // 14
  '#O.......#.......O#', // 15
  '###################', // 16
];

export type MazeDir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type HazardKind = 'angle-grinder' | 'broken-tap' | 'burr-gremlin' | 'weld-spatter';

export interface MazeHazard {
  id: number;
  kind: HazardKind;
  name: string;
  color: string;
  x: number; // tile units (0..18)
  y: number; // tile units (0..16)
  dir: MazeDir;
  mode: 'pen' | 'chase' | 'frightened' | 'returning';
  penReleaseTimer: number;
}

export interface MazeDashState {
  phase: GameState;
  score: number;
  level: number;
  lives: number;
  /** Mutable row strings representing remaining dots/powerups */
  grid: string[];
  totalCollectibles: number;
  collectedCount: number;
  playerX: number;
  playerY: number;
  playerDir: MazeDir;
  queuedDir: MazeDir;
  mouthPhase: number;
  frightenedTimer: number;
  comboCount: number;
  invulnerableTimer: number;
  teaBonusActive: boolean;
  teaBonusCollected: boolean;
  teaBonusTimer: number;
  hazards: MazeHazard[];
  events: ArcadeSoundEvent[];
  bannerText: string;
  bannerTimer: number;
}

function dirDelta(dir: MazeDir): { dx: number; dy: number } {
  switch (dir) {
    case 'UP':
      return { dx: 0, dy: -1 };
    case 'DOWN':
      return { dx: 0, dy: 1 };
    case 'LEFT':
      return { dx: -1, dy: 0 };
    case 'RIGHT':
      return { dx: 1, dy: 0 };
  }
}

function oppositeDir(dir: MazeDir): MazeDir {
  switch (dir) {
    case 'UP':
      return 'DOWN';
    case 'DOWN':
      return 'UP';
    case 'LEFT':
      return 'RIGHT';
    case 'RIGHT':
      return 'LEFT';
  }
}

export function isMazeTilePassable(
  grid: readonly string[],
  col: number,
  row: number,
  allowPenGate: boolean
): boolean {
  if (row < 0 || row >= MAZE_ROWS) return false;
  // Horizontal wraparound only allowed on tunnel row 8
  const wrappedCol =
    row === 8
      ? ((col % MAZE_COLS) + MAZE_COLS) % MAZE_COLS
      : col;
  if (wrappedCol < 0 || wrappedCol >= MAZE_COLS) return false;
  const ch = grid[row][wrappedCol];
  if (ch === '#') return false;
  if ((ch === 'D' || ch === 'H') && !allowPenGate) return false;
  return true;
}

/** BFS verification helper for unit tests & AI sanity */
export function getAllReachableTilesFrom(
  startCol: number,
  startRow: number,
  allowPenGate = false
): Set<string> {
  const visited = new Set<string>();
  const queue: Array<[number, number]> = [[startCol, startRow]];
  visited.add(`${startCol},${startRow}`);

  while (queue.length > 0) {
    const [c, r] = queue.shift()!;
    for (const d of ['UP', 'DOWN', 'LEFT', 'RIGHT'] as const) {
      const { dx, dy } = dirDelta(d);
      let nc = c + dx;
      const nr = r + dy;
      if (nr === 8) nc = ((nc % MAZE_COLS) + MAZE_COLS) % MAZE_COLS;
      if (isMazeTilePassable(MAZE_TEMPLATE, nc, nr, allowPenGate)) {
        const key = `${nc},${nr}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push([nc, nr]);
        }
      }
    }
  }
  return visited;
}

function createInitialHazards(level: number): MazeHazard[] {
  const speedReduction = Math.min(1.5, (level - 1) * 0.35);
  return [
    {
      id: 1,
      kind: 'angle-grinder',
      name: 'Angle Grinder',
      color: '#ef4444',
      x: 9,
      y: 6,
      dir: 'LEFT',
      mode: 'chase',
      penReleaseTimer: 0,
    },
    {
      id: 2,
      kind: 'broken-tap',
      name: 'Broken Tap',
      color: '#f59e0b',
      x: 8,
      y: 8,
      dir: 'UP',
      mode: 'pen',
      penReleaseTimer: Math.max(0.5, 2.0 - speedReduction),
    },
    {
      id: 3,
      kind: 'burr-gremlin',
      name: 'Swarf Burr',
      color: '#06b6d4',
      x: 9,
      y: 8,
      dir: 'UP',
      mode: 'pen',
      penReleaseTimer: Math.max(1.0, 4.5 - speedReduction),
    },
    {
      id: 4,
      kind: 'weld-spatter',
      name: 'Weld Spatter',
      color: '#ec4899',
      x: 10,
      y: 8,
      dir: 'UP',
      mode: 'pen',
      penReleaseTimer: Math.max(1.5, 7.0 - speedReduction),
    },
  ];
}

export function createMazeDashState(
  phase: GameState = 'TITLE_MENU',
  level = 1,
  carryScore = 0,
  carryLives = 3
): MazeDashState {
  const grid = [...MAZE_TEMPLATE];
  let totalCollectibles = 0;
  for (const row of grid) {
    for (const ch of row) {
      if (ch === '.' || ch === 'O') totalCollectibles++;
    }
  }

  return {
    phase,
    score: carryScore,
    level,
    lives: carryLives,
    grid,
    totalCollectibles,
    collectedCount: 0,
    playerX: 9,
    playerY: 13,
    playerDir: 'LEFT',
    queuedDir: 'LEFT',
    mouthPhase: 0,
    frightenedTimer: 0,
    comboCount: 0,
    invulnerableTimer: 0,
    teaBonusActive: false,
    teaBonusCollected: false,
    teaBonusTimer: 0,
    hazards: createInitialHazards(level),
    events: [],
    bannerText: level > 1 ? `Level ${level}` : '',
    bannerTimer: level > 1 ? 1.8 : 0,
  };
}

function chooseHazardDir(
  hazard: MazeHazard,
  grid: readonly string[],
  playerX: number,
  playerY: number,
  playerDir: MazeDir,
  randFn: () => number
): MazeDir {
  const dirs: MazeDir[] = ['UP', 'LEFT', 'DOWN', 'RIGHT'];
  const allowPen = hazard.mode === 'pen' || hazard.mode === 'returning';
  const curCol = Math.round(hazard.x);
  const curRow = Math.round(hazard.y);
  const opp = oppositeDir(hazard.dir);

  const valid = dirs.filter((d) => {
    const { dx, dy } = dirDelta(d);
    // Prevent entering pen unless returning or already exiting pen
    const ch =
      grid[curRow + dy]?.[
        curRow + dy === 8
          ? (((curCol + dx) % MAZE_COLS) + MAZE_COLS) % MAZE_COLS
          : curCol + dx
      ];
    if (!allowPen && (ch === 'D' || ch === 'H')) return false;
    return isMazeTilePassable(grid, curCol + dx, curRow + dy, allowPen);
  });

  if (valid.length === 0) return opp;
  const nonReverse = valid.filter((d) => d !== opp);
  const choices = nonReverse.length > 0 ? nonReverse : valid;

  if (hazard.mode === 'frightened') {
    return choices[Math.floor(randFn() * choices.length) % choices.length];
  }

  let targetX = playerX;
  let targetY = playerY;
  if (hazard.mode === 'returning') {
    targetX = 9;
    targetY = 8;
  } else if (hazard.mode === 'pen') {
    targetX = 9;
    targetY = 6;
  } else if (hazard.kind === 'broken-tap') {
    const pd = dirDelta(playerDir);
    targetX = playerX + pd.dx * 3;
    targetY = playerY + pd.dy * 3;
  } else if (hazard.kind === 'burr-gremlin') {
    targetX = Math.max(1, Math.min(17, 18 - playerX));
    targetY = playerY;
  } else if (hazard.kind === 'weld-spatter' && Math.hypot(hazard.x - playerX, hazard.y - playerY) < 4) {
    // Scatters toward corner when close
    targetX = 1;
    targetY = 15;
  }

  let bestDir = choices[0];
  let bestDist = Infinity;
  for (const d of choices) {
    const { dx, dy } = dirDelta(d);
    const dist = Math.hypot(curCol + dx - targetX, curRow + dy - targetY);
    if (dist < bestDist) {
      bestDist = dist;
      bestDir = d;
    }
  }
  return bestDir;
}

function wrapTunnelXIfRow8(x: number, y: number): number {
  if (Math.round(y) !== 8) return x;
  if (x < -0.5) return x + MAZE_COLS;
  if (x >= MAZE_COLS - 0.5) return x - MAZE_COLS;
  return x;
}

export function stepMazeDash(
  prev: MazeDashState,
  dtRaw: number,
  requestedDir: MazeDir | null,
  randFn: () => number = Math.random
): MazeDashState {
  if (prev.phase !== 'PLAYING') {
    return { ...prev, events: [] };
  }

  const dt = Math.min(0.05, Math.max(0.001, dtRaw));
  const next: MazeDashState = {
    ...prev,
    grid: [...prev.grid],
    hazards: prev.hazards.map((h) => ({ ...h })),
    queuedDir: requestedDir ?? prev.queuedDir,
    events: [],
    mouthPhase: prev.mouthPhase + dt * 10,
  };

  if (next.bannerTimer > 0) next.bannerTimer = Math.max(0, next.bannerTimer - dt);
  if (next.invulnerableTimer > 0) next.invulnerableTimer = Math.max(0, next.invulnerableTimer - dt);
  if (next.frightenedTimer > 0) {
    next.frightenedTimer = Math.max(0, next.frightenedTimer - dt);
    if (next.frightenedTimer === 0) {
      next.comboCount = 0;
      for (const h of next.hazards) {
        if (h.mode === 'frightened') h.mode = 'chase';
      }
    }
  }

  const EPS = 1e-4;

  // 1. Move Player (10 mm Socket) smoothly along tile lanes with responsive cornering & clean wall stops
  const playerSpeed = 5.4; // tiles/sec
  const cornerSnapThresh = 0.28;
  let px = next.playerX;
  let py = next.playerY;
  let playerRem = playerSpeed * dt;

  for (let iter = 0; iter < 4 && playerRem > EPS; iter++) {
    const nearCol = Math.round(px);
    const nearRow = Math.round(py);
    const wrappedNearCol =
      nearRow === 8 ? ((nearCol % MAZE_COLS) + MAZE_COLS) % MAZE_COLS : nearCol;
    const distToCenter = Math.hypot(px - nearCol, py - nearRow);

    // Instant reversal allowed anywhere; perpendicular turn allowed near or right at tile centers
    if (next.queuedDir === oppositeDir(next.playerDir)) {
      next.playerDir = next.queuedDir;
    } else if (next.queuedDir !== next.playerDir && distToCenter <= cornerSnapThresh) {
      const qd = dirDelta(next.queuedDir);
      if (isMazeTilePassable(next.grid, wrappedNearCol + qd.dx, nearRow + qd.dy, false)) {
        px = nearCol;
        py = nearRow;
        next.playerDir = next.queuedDir;
      }
    }

    const md = dirDelta(next.playerDir);
    if (md.dx !== 0) py = Math.round(py);
    if (md.dy !== 0) px = Math.round(px);

    const atXCenter = Math.abs(px - Math.round(px)) < EPS;
    const atYCenter = Math.abs(py - Math.round(py)) < EPS;

    if (atXCenter && atYCenter) {
      const curCol = Math.round(px);
      const curRow = Math.round(py);
      px = curCol;
      py = curRow;
      const wCol = curRow === 8 ? ((curCol % MAZE_COLS) + MAZE_COLS) % MAZE_COLS : curCol;
      if (!isMazeTilePassable(next.grid, wCol + md.dx, curRow + md.dy, false)) {
        // Blocked ahead: stay cleanly parked at tile center with zero wall jitter
        playerRem = 0;
        break;
      }
      const step = Math.min(playerRem, 1.0);
      px += md.dx * step;
      py += md.dy * step;
      playerRem -= step;
    } else if (md.dx !== 0) {
      const targetCol = md.dx > 0 ? Math.ceil(px + EPS) : Math.floor(px - EPS);
      const curRow = Math.round(py);
      if (!isMazeTilePassable(next.grid, targetCol, curRow, false)) {
        px = md.dx > 0 ? Math.floor(px) : Math.ceil(px);
        playerRem = 0;
        break;
      }
      const distNext = md.dx > 0 ? targetCol - px : px - targetCol;
      const step = Math.min(playerRem, distNext);
      px += md.dx * step;
      playerRem -= step;
      if (Math.abs(px - targetCol) < EPS) px = targetCol;
    } else {
      const curCol = Math.round(px);
      const targetRow = md.dy > 0 ? Math.ceil(py + EPS) : Math.floor(py - EPS);
      if (!isMazeTilePassable(next.grid, curCol, targetRow, false)) {
        py = md.dy > 0 ? Math.floor(py) : Math.ceil(py);
        playerRem = 0;
        break;
      }
      const distNext = md.dy > 0 ? targetRow - py : py - targetRow;
      const step = Math.min(playerRem, distNext);
      py += md.dy * step;
      playerRem -= step;
      if (Math.abs(py - targetRow) < EPS) py = targetRow;
    }

    px = wrapTunnelXIfRow8(px, py);
  }

  next.playerX = px;
  next.playerY = py;

  // 2. Collect Brass Washers (.) and Magnet Power-Ups (O)
  const pCol = ((Math.round(next.playerX) % MAZE_COLS) + MAZE_COLS) % MAZE_COLS;
  const pRow = Math.round(next.playerY);
  if (pRow >= 0 && pRow < MAZE_ROWS) {
    const ch = next.grid[pRow][pCol];
    if (ch === '.' || ch === 'O') {
      const rowChars = next.grid[pRow].split('');
      rowChars[pCol] = ' ';
      next.grid[pRow] = rowChars.join('');
      next.collectedCount += 1;

      if (ch === '.') {
        next.score += 10;
        next.events.push('chomp');
      } else {
        next.score += 50;
        next.frightenedTimer = Math.max(4.5, 7.0 - (next.level - 1) * 0.4);
        next.comboCount = 0;
        for (const h of next.hazards) {
          if (h.mode === 'chase') {
            h.mode = 'frightened';
            h.dir = oppositeDir(h.dir);
          }
        }
        next.bannerText = 'Neodymium Magnet Active!';
        next.bannerTimer = 1.6;
        next.events.push('powerup');
      }

      // Spawn Hot Tea Mug bonus once halfway through washers
      if (
        !next.teaBonusCollected &&
        !next.teaBonusActive &&
        next.collectedCount >= Math.floor(next.totalCollectibles * 0.45)
      ) {
        next.teaBonusActive = true;
        next.teaBonusTimer = 10.0;
      }
    }
  }

  // Hot Tea Mug Bonus pickup at (9, 10) below pen
  if (next.teaBonusActive) {
    next.teaBonusTimer -= dt;
    if (Math.hypot(next.playerX - 9, next.playerY - 10) < 0.6) {
      next.teaBonusActive = false;
      next.teaBonusCollected = true;
      next.score += 250;
      next.bannerText = 'Fresh Brew Bonus! +250';
      next.bannerTimer = 1.6;
      next.events.push('powerup');
    } else if (next.teaBonusTimer <= 0) {
      next.teaBonusActive = false;
    }
  }

  // 3. Level Complete Check
  if (next.collectedCount >= next.totalCollectibles) {
    next.phase = 'ROUND_SUMMARY';
    next.events.push('wave-clear');
    return next;
  }

  // 4. Move Hazards (Ghosts) smoothly from tile center to tile center with zero stutter
  for (const h of next.hazards) {
    if (h.mode === 'pen' && h.penReleaseTimer > 0) {
      h.penReleaseTimer = Math.max(0, h.penReleaseTimer - dt);
      continue;
    }

    const baseSpeed = 4.2 + Math.min(1.6, (next.level - 1) * 0.28);
    const speed =
      h.mode === 'frightened'
        ? 2.65
        : h.mode === 'returning'
          ? 6.6
          : baseSpeed;

    let rem = speed * dt;
    for (let iter = 0; iter < 4 && rem > EPS; iter++) {
      const atX = Math.abs(h.x - Math.round(h.x)) < EPS;
      const atY = Math.abs(h.y - Math.round(h.y)) < EPS;

      if (atX && atY) {
        h.x = Math.round(h.x);
        h.y = Math.round(h.y);
        if (h.y === 8) {
          h.x = ((h.x % MAZE_COLS) + MAZE_COLS) % MAZE_COLS;
        }

        if (h.mode === 'pen' && h.y <= 6) {
          h.mode = next.frightenedTimer > 0 ? 'frightened' : 'chase';
        } else if (h.mode === 'returning' && h.x === 9 && h.y === 8) {
          h.mode = 'pen';
          h.penReleaseTimer = 0.6;
          rem = 0;
          break;
        }

        h.dir = chooseHazardDir(h, next.grid, next.playerX, next.playerY, next.playerDir, randFn);
        const hd = dirDelta(h.dir);
        const allowPen = h.mode === 'pen' || h.mode === 'returning';
        if (!isMazeTilePassable(next.grid, h.x + hd.dx, h.y + hd.dy, allowPen)) {
          rem = 0;
          break;
        }
        const step = Math.min(rem, 1.0);
        h.x += hd.dx * step;
        h.y += hd.dy * step;
        rem -= step;
      } else {
        const hd = dirDelta(h.dir);
        if (hd.dx !== 0) {
          h.y = Math.round(h.y);
          const targetCol = hd.dx > 0 ? Math.ceil(h.x + EPS) : Math.floor(h.x - EPS);
          const distNext = hd.dx > 0 ? targetCol - h.x : h.x - targetCol;
          const step = Math.min(rem, distNext);
          h.x += hd.dx * step;
          rem -= step;
          if (Math.abs(h.x - targetCol) < EPS) h.x = targetCol;
        } else {
          h.x = Math.round(h.x);
          const targetRow = hd.dy > 0 ? Math.ceil(h.y + EPS) : Math.floor(h.y - EPS);
          const distNext = hd.dy > 0 ? targetRow - h.y : h.y - targetRow;
          const step = Math.min(rem, distNext);
          h.y += hd.dy * step;
          rem -= step;
          if (Math.abs(h.y - targetRow) < EPS) h.y = targetRow;
        }
      }

      h.x = wrapTunnelXIfRow8(h.x, h.y);
    }

    // Check Collision with Player
    if (h.mode !== 'returning' && Math.hypot(h.x - next.playerX, h.y - next.playerY) < 0.62) {
      if (h.mode === 'frightened') {
        next.comboCount += 1;
        const pts = 200 * Math.pow(2, Math.min(3, next.comboCount - 1));
        next.score += pts;
        h.mode = 'returning';
        next.bannerText = `Demagnetized ${h.name}! +${pts}`;
        next.bannerTimer = 1.3;
        next.events.push('eat-hazard');
      } else if (next.invulnerableTimer <= 0) {
        next.lives -= 1;
        if (next.lives <= 0) {
          next.phase = 'GAME_OVER';
          next.events.push('game-over');
        } else {
          // Reset positions neatly without clearing eaten washers
          next.playerX = 9;
          next.playerY = 13;
          next.playerDir = 'LEFT';
          next.queuedDir = 'LEFT';
          next.invulnerableTimer = 1.5;
          next.hazards = createInitialHazards(next.level);
          next.bannerText = `${h.name} Caught You!`;
          next.bannerTimer = 1.4;
          next.events.push('player-hit');
        }
        break;
      }
    }
  }

  return next;
}
