import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BenchInvadersState,
  createBenchInvadersState,
  createMazeDashState,
  getAllReachableTilesFrom,
  loadArcadeHighScores,
  MAZE_COLS,
  MAZE_ROWS,
  MAZE_TEMPLATE,
  MazeDashState,
  saveArcadeHighScore,
  stepBenchInvaders,
  stepMazeDash,
} from '../toolArcadeEngine';

describe('toolArcadeEngine (Coffee-Break Tool Arcade)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('spawns 50 tool invaders across 3 tiers with 4 copper shields and scores hits accurately', () => {
    const start = createBenchInvadersState('PLAYING');
    expect(start.invaders.length).toBe(50);
    expect(start.shields.length).toBe(4);
    expect(start.invaders.filter((i) => i.kind === 'cobalt-drill').length).toBe(10);
    expect(start.invaders.filter((i) => i.kind === 'spanner-10mm').length).toBe(20);
    expect(start.invaders.filter((i) => i.kind === 'hex-nut').length).toBe(20);

    // Fire a TIG bolt directly under a specific hex nut
    const targetInv = start.invaders.find((i) => i.row === 4 && i.col === 5)!;
    let st: BenchInvadersState = {
      ...start,
      shields: [], // clear shield for direct shot test
      playerX: targetInv.x,
    };
    st = stepBenchInvaders(st, 0.016, { left: false, right: false, fire: true }, () => 0.99);
    expect(st.projectiles.some((p) => p.fromPlayer)).toBe(true);
    expect(st.events).toContain('shoot');

    // Step frames until bolt reaches targetInv
    for (let f = 0; f < 40 && st.score === 0; f++) {
      st = stepBenchInvaders(st, 0.016, { left: false, right: false, fire: false }, () => 0.99);
    }
    expect(st.score).toBe(10);
    expect(st.invaders.find((i) => i.id === targetInv.id)?.alive).toBe(false);

    // Clearing the final invader triggers ROUND_SUMMARY + wave-clear event
    const almostWon: BenchInvadersState = {
      ...start,
      shields: [],
      invaders: start.invaders.map((inv, idx) => ({ ...inv, alive: idx === 0 })),
      playerX: start.invaders[0].x,
      projectiles: [
        {
          id: 999,
          x: start.invaders[0].x,
          y: start.invaders[0].y + 8,
          vx: 0,
          vy: -450,
          fromPlayer: true,
          style: 'tig-arc',
        },
      ],
    };
    const won = stepBenchInvaders(almostWon, 0.02, { left: false, right: false, fire: false }, () => 0.99);
    expect(won.phase).toBe('ROUND_SUMMARY');
    expect(won.events).toContain('wave-clear');
  });

  it('transitions Bench Invaders to GAME_OVER on final life loss', () => {
    const start = createBenchInvadersState('PLAYING', 1, 120, 1);
    const doomed: BenchInvadersState = {
      ...start,
      invulnerableTimer: 0,
      projectiles: [
        {
          id: 888,
          x: start.playerX,
          y: start.playerY - 2,
          vx: 0,
          vy: 200,
          fromPlayer: false,
          style: 'swarf-bolt',
        },
      ],
    };
    const afterHit = stepBenchInvaders(doomed, 0.02, { left: false, right: false, fire: false }, () => 0.99);
    expect(afterHit.lives).toBe(0);
    expect(afterHit.phase).toBe('GAME_OVER');
    expect(afterHit.events).toContain('game-over');
  });

  it('verifies 19x17 Maze geometry and 100% BFS reachability of every washer, magnet, and pen exit', () => {
    expect(MAZE_TEMPLATE.length).toBe(MAZE_ROWS);
    for (const row of MAZE_TEMPLATE) {
      expect(row.length).toBe(MAZE_COLS);
    }

    const reachableFromPlayer = getAllReachableTilesFrom(9, 13, false);
    for (let r = 0; r < MAZE_ROWS; r++) {
      for (let c = 0; c < MAZE_COLS; c++) {
        const ch = MAZE_TEMPLATE[r][c];
        if (ch === '.' || ch === 'O') {
          expect(reachableFromPlayer.has(`${c},${r}`), `Collectible at ${c},${r} reachable`).toBe(true);
        }
      }
    }

    // Also verify pen exit through D (9,7) -> (9,6)
    const reachableFromPen = getAllReachableTilesFrom(9, 8, true);
    expect(reachableFromPen.has('9,6')).toBe(true);
  });

  it('eats brass washers and magnet cans, demagnetizing hazards and wrapping through side tunnels', () => {
    let st = createMazeDashState('PLAYING');
    expect(st.totalCollectibles).toBeGreaterThan(80);

    // Move left along row 13 to eat adjacent washer at (8, 13)
    for (let i = 0; i < 15; i++) {
      st = stepMazeDash(st, 0.03, 'LEFT', () => 0.5);
    }
    expect(st.score).toBeGreaterThanOrEqual(10);

    // Place player next to corner Magnet 'O' at (1, 1) -> walk left from (2, 1)
    let magState: MazeDashState = {
      ...createMazeDashState('PLAYING'),
      playerX: 2.0,
      playerY: 1.0,
      playerDir: 'LEFT',
      queuedDir: 'LEFT',
    };
    for (let i = 0; i < 12; i++) {
      magState = stepMazeDash(magState, 0.03, 'LEFT', () => 0.5);
    }
    expect(magState.frightenedTimer).toBeGreaterThan(4);
    expect(magState.hazards.some((h) => h.mode === 'frightened')).toBe(true);

    // Tunnel wraparound on row 8 left edge
    let tunnelState: MazeDashState = {
      ...createMazeDashState('PLAYING'),
      playerX: 0.0,
      playerY: 8.0,
      playerDir: 'LEFT',
      queuedDir: 'LEFT',
    };
    for (let i = 0; i < 8; i++) {
      tunnelState = stepMazeDash(tunnelState, 0.03, 'LEFT', () => 0.5);
    }
    expect(tunnelState.playerX).toBeGreaterThan(15);
  });

  it('parks cleanly at Maze walls without oscillating, buffers corners, and turns immediately', () => {
    // Walk all the way left from (9, 13) to wall at col 3 -> must stop at exact (4, 13)
    let st = createMazeDashState('PLAYING');
    const xs: number[] = [];
    for (let f = 0; f < 90; f++) {
      st = stepMazeDash(st, 1 / 60, null, () => 0.5);
      xs.push(st.playerX);
    }
    expect(st.playerX).toBe(4);
    expect(st.playerY).toBe(13);
    // Once at (4, 13), every subsequent frame must stay at 4 (no 3.55 <-> 4.0 bounce)
    const lastTen = xs.slice(-10);
    for (const x of lastTen) {
      expect(x).toBe(4);
    }

    // Pressing DOWN once from (4, 13) must immediately turn DOWN and descend
    st = stepMazeDash(st, 1 / 60, 'DOWN', () => 0.5);
    expect(st.playerDir).toBe('DOWN');
    expect(st.playerX).toBe(4);
    expect(st.playerY).toBeGreaterThan(13);

    // Buffered cornering: approaching col 5 from (5.45, 13) with UP queued must enter (5, < 13)
    let corner: MazeDashState = {
      ...createMazeDashState('PLAYING'),
      playerX: 5.45,
      playerY: 13,
      playerDir: 'LEFT',
      queuedDir: 'LEFT',
    };
    corner = stepMazeDash(corner, 1 / 60, 'UP', () => 0.5);
    for (let f = 0; f < 10; f++) {
      corner = stepMazeDash(corner, 1 / 60, null, () => 0.5);
    }
    expect(corner.playerDir).toBe('UP');
    expect(corner.playerX).toBe(5);
    expect(corner.playerY).toBeLessThan(13);
  });

  it('moves Maze hazards smoothly across tile centers at 60fps without stop-start stutter', () => {
    let st = createMazeDashState('PLAYING');
    const grinderXs: number[] = [];
    for (let f = 0; f < 30; f++) {
      st = stepMazeDash(st, 1 / 60, 'RIGHT', () => 0.5);
      const grinder = st.hazards.find((h) => h.id === 1)!;
      grinderXs.push(grinder.x);
    }

    // Grinder starts at x=9 moving LEFT (speed 4.2 tiles/s -> 0.07/frame, ~2.1 tiles in 30 frames)
    // Along row 6 (cols 6..9 open), x must decrease strictly monotonically every single frame!
    for (let i = 1; i < grinderXs.length; i++) {
      expect(grinderXs[i]).toBeLessThan(grinderXs[i - 1]);
    }
    expect(grinderXs[grinderXs.length - 1]).toBeLessThan(7.2);
  });

  it('persists arcade high scores in localStorage safely without regressing higher scores', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
      dispatchEvent: () => true,
    });

    const s1 = saveArcadeHighScore('bench-invaders', 420, true);
    expect(s1.benchInvadersBest).toBe(420);
    expect(s1.totalCoffeeBreaksPlayed).toBe(1);

    const s2 = saveArcadeHighScore('bench-invaders', 150, false);
    expect(s2.benchInvadersBest).toBe(420);

    const loaded = loadArcadeHighScores();
    expect(loaded.benchInvadersBest).toBe(420);
    expect(loaded.totalCoffeeBreaksPlayed).toBe(1);
  });
});
