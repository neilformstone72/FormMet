import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coffee,
  Crosshair,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ArcadeGameMode,
  ArcadeHighScores,
  ArcadeSoundEvent,
  BenchInvadersState,
  createBenchInvadersState,
  createMazeDashState,
  INVADERS_H,
  INVADERS_W,
  InvadersControls,
  loadArcadeHighScores,
  MAZE_COLS,
  MAZE_ROWS,
  MAZE_TILE_PX,
  MazeDashState,
  MazeDir,
  saveArcadeHighScore,
  stepBenchInvaders,
  stepMazeDash,
} from '../utils/toolArcadeEngine';

function playWebAudioTone(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  ev: ArcadeSoundEvent,
  muted: boolean
) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    switch (ev) {
      case 'shoot':
        osc.type = 'square';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.085);
        break;
      case 'hit-tool':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
        break;
      case 'hit-ufo':
      case 'eat-hazard':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.linearRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
        break;
      case 'chomp':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(490, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.045);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.055);
        break;
      case 'powerup':
      case 'wave-clear':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.07);
        osc.frequency.setValueAtTime(783.99, now + 0.14);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.29);
        break;
      case 'player-hit':
      case 'game-over':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.28);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.31);
        break;
    }
  } catch {
    // Ignore browser audio autoplay restrictions cleanly
  }
}

// ============================================================================
// CUSTOM VECTOR WORKSHOP SPRITE RENDERING (60 FPS CANVAS)
// ============================================================================

function drawSpannerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: 0 | 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(frame === 0 ? -0.09 : 0.09);
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;

  // Wrench beam
  ctx.fillRect(-10, -2.5, 20, 5);
  // Left C-jaw
  ctx.beginPath();
  ctx.arc(-11, 0, 5.5, 0.55, Math.PI * 2 - 0.55, false);
  ctx.lineTo(-10, -2.5);
  ctx.lineTo(-10, 2.5);
  ctx.closePath();
  ctx.fill();
  // Right C-jaw
  ctx.beginPath();
  ctx.arc(11, 0, 5.5, Math.PI + 0.55, Math.PI - 0.55, false);
  ctx.closePath();
  ctx.fill();

  // Size stamp
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('10', 0, 0.5);
  ctx.restore();
}

function drawDrillBitSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: 0 | 1
) {
  ctx.save();
  ctx.translate(x, y);
  // Cobalt-gold flute body
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.lineTo(4, -9);
  ctx.lineTo(4, 5);
  ctx.lineTo(0, 10);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();

  // Spiral flutes alternating on animation frame
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.6;
  const offset = frame === 0 ? 0 : 2.5;
  for (let fy = -6 + offset; fy <= 3; fy += 4.5) {
    ctx.beginPath();
    ctx.moveTo(-3.5, fy);
    ctx.lineTo(3.5, fy + 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHexNutSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: 0 | 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(frame === 0 ? 0 : Math.PI / 6);
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const vx = Math.cos(a) * 9.5;
    const vy = Math.sin(a) * 9.5;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawViceCannon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  twinActive: boolean,
  blinking: boolean
) {
  if (blinking) return;
  ctx.save();
  ctx.translate(x, y);

  // Base slide plate
  ctx.fillStyle = '#475569';
  ctx.fillRect(-24, 3, 48, 8);
  // Twin steel vice jaws
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-18, -6, 12, 10);
  ctx.fillRect(6, -6, 12, 10);
  // Center TIG torch barrel
  ctx.fillStyle = twinActive ? '#fbbf24' : '#e2e8f0';
  if (twinActive) {
    ctx.fillRect(-13, -12, 5, 10);
    ctx.fillRect(8, -12, 5, 10);
  } else {
    ctx.fillRect(-3.5, -13, 7, 13);
  }
  // Leadscrew handle bar
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-28, 6, 6, 3);
  ctx.fillRect(22, 6, 6, 3);
  ctx.restore();
}

function renderBenchInvaders(ctx: CanvasRenderingContext2D, st: BenchInvadersState) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, INVADERS_W, INVADERS_H);

  // Subtle blueprint grid
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= INVADERS_W; gx += 36) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, INVADERS_H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= INVADERS_H; gy += 36) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(INVADERS_W, gy);
    ctx.stroke();
  }

  // Workbench ground rail
  ctx.fillStyle = '#334155';
  ctx.fillRect(14, INVADERS_H - 22, INVADERS_W - 28, 3);

  // Copper Weld-Backer Shields
  for (const sh of st.shields) {
    for (let r = 0; r < sh.rows; r++) {
      for (let c = 0; c < sh.cols; c++) {
        if (!sh.cells[r * sh.cols + c]) continue;
        ctx.fillStyle = r <= 1 ? '#fb923c' : '#ea580c';
        ctx.fillRect(
          sh.x + c * sh.cellSize,
          sh.y + r * sh.cellSize,
          sh.cellSize - 0.5,
          sh.cellSize - 0.5
        );
      }
    }
  }

  // Lost 10mm Socket Mystery UFO
  if (st.ufo.active) {
    ctx.save();
    ctx.translate(st.ufo.x, st.ufo.y);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-17, -7, 34, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-17, -1, 34, 3);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('10mm', 0, -4);
    ctx.restore();
  }

  // Invader Tools
  for (const inv of st.invaders) {
    if (!inv.alive) continue;
    if (inv.kind === 'cobalt-drill') drawDrillBitSprite(ctx, inv.x, inv.y, st.invaderAnimFrame);
    else if (inv.kind === 'spanner-10mm') drawSpannerSprite(ctx, inv.x, inv.y, st.invaderAnimFrame);
    else drawHexNutSprite(ctx, inv.x, inv.y, st.invaderAnimFrame);
  }

  // Power-Up Drops
  for (const drop of st.powerUps) {
    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.fillStyle = drop.kind === 'twin-tig' ? '#f59e0b' : '#ea580c';
    ctx.fillRect(-11, -7, 22, 14);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-11, -7, 22, 14);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(drop.kind === 'twin-tig' ? 'TIG' : 'CU+', 0, 0.5);
    ctx.restore();
  }

  // Projectiles
  for (const p of st.projectiles) {
    if (p.fromPlayer) {
      ctx.fillStyle = st.twinTigTimer > 0 ? '#fbbf24' : '#38bdf8';
      ctx.fillRect(p.x - 1.8, p.y - 7, 3.6, 14);
    } else {
      ctx.fillStyle = p.style === 'burr-zig' ? '#f43f5e' : '#fb7185';
      ctx.beginPath();
      ctx.moveTo(p.x - 3, p.y - 5);
      ctx.lineTo(p.x + 3, p.y);
      ctx.lineTo(p.x - 3, p.y + 5);
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Sparks
  for (const sp of st.particles) {
    ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
    ctx.fillStyle = sp.color;
    ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;

  // Player Bench Vice
  const blinkOff = st.invulnerableTimer > 0 && Math.floor(st.invulnerableTimer * 14) % 2 === 0;
  drawViceCannon(ctx, st.playerX, st.playerY, st.twinTigTimer > 0, blinkOff);

  // Brief in-canvas banner
  if (st.bannerTimer > 0 && st.lastBannerText) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(INVADERS_W / 2 - 120, 8, 240, 22);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.lastBannerText, INVADERS_W / 2, 19);
  }
}

function renderMazeDash(ctx: CanvasRenderingContext2D, st: MazeDashState) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, INVADERS_W, INVADERS_H);

  const offsetX = Math.floor((INVADERS_W - MAZE_COLS * MAZE_TILE_PX) / 2);
  const offsetY = Math.floor((INVADERS_H - MAZE_ROWS * MAZE_TILE_PX) / 2);

  // Subtle pegboard holes background
  ctx.fillStyle = 'rgba(51, 65, 85, 0.45)';
  for (let r = 0; r < MAZE_ROWS; r++) {
    for (let c = 0; c < MAZE_COLS; c++) {
      ctx.fillRect(
        offsetX + c * MAZE_TILE_PX + MAZE_TILE_PX / 2 - 1,
        offsetY + r * MAZE_TILE_PX + MAZE_TILE_PX / 2 - 1,
        2,
        2
      );
    }
  }

  // Maze walls, pen door, washers & magnets
  for (let r = 0; r < MAZE_ROWS; r++) {
    for (let c = 0; c < MAZE_COLS; c++) {
      const ch = st.grid[r][c];
      const cx = offsetX + c * MAZE_TILE_PX;
      const cy = offsetY + r * MAZE_TILE_PX;

      if (ch === '#') {
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(cx + 2, cy + 2, MAZE_TILE_PX - 4, MAZE_TILE_PX - 4);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx + 3, cy + 3, MAZE_TILE_PX - 6, MAZE_TILE_PX - 6);
      } else if (ch === 'D') {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(cx + 2, cy + MAZE_TILE_PX / 2 - 2, MAZE_TILE_PX - 4, 4);
      } else if (ch === '.') {
        // Brass M8 Washer
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx + MAZE_TILE_PX / 2, cy + MAZE_TILE_PX / 2, 3.2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ch === 'O') {
        // Neodymium Magnet Power-Up
        const mx = cx + MAZE_TILE_PX / 2;
        const my = cy + MAZE_TILE_PX / 2;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(mx, my + 1, 6, Math.PI, 0, false);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(mx - 7.5, my + 1, 3, 4);
        ctx.fillRect(mx + 4.5, my + 1, 3, 4);
      }
    }
  }

  // Fresh Brew Bonus Mug
  if (st.teaBonusActive) {
    const bx = offsetX + 9 * MAZE_TILE_PX + MAZE_TILE_PX / 2;
    const by = offsetY + 10 * MAZE_TILE_PX + MAZE_TILE_PX / 2;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx - 6, by - 5, 11, 11);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 5, by - 2, 4, 5);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(bx - 4.5, by - 3.5, 8, 3);
  }

  // Player: The 10 mm Chrome Socket
  const blinkOff = st.invulnerableTimer > 0 && Math.floor(st.invulnerableTimer * 14) % 2 === 0;
  if (!blinkOff) {
    const px = offsetX + st.playerX * MAZE_TILE_PX + MAZE_TILE_PX / 2;
    const py = offsetY + st.playerY * MAZE_TILE_PX + MAZE_TILE_PX / 2;
    const dirAngle =
      st.playerDir === 'RIGHT'
        ? 0
        : st.playerDir === 'DOWN'
          ? Math.PI / 2
          : st.playerDir === 'LEFT'
            ? Math.PI
            : -Math.PI / 2;
    const mouth = 0.28 + Math.abs(Math.sin(st.mouthPhase)) * 0.42;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(dirAngle);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 11, mouth, Math.PI * 2 - mouth, false);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // Workshop Hazards
  for (const h of st.hazards) {
    const hx = offsetX + h.x * MAZE_TILE_PX + MAZE_TILE_PX / 2;
    const hy = offsetY + h.y * MAZE_TILE_PX + MAZE_TILE_PX / 2;
    ctx.save();
    ctx.translate(hx, hy);

    if (h.mode === 'returning') {
      // Returning floating eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4, -1, 3, 0, Math.PI * 2);
      ctx.arc(4, -1, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-4, -1, 1.4, 0, Math.PI * 2);
      ctx.arc(4, -1, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }

    const flashWhite =
      h.mode === 'frightened' &&
      st.frightenedTimer < 2.0 &&
      Math.floor(st.frightenedTimer * 8) % 2 === 0;
    const bodyColor =
      h.mode === 'frightened' ? (flashWhite ? '#f8fafc' : '#2563eb') : h.color;

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(0, -1, 10, Math.PI, 0, false);
    ctx.lineTo(10, 9);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 9);
    ctx.lineTo(-5, 6);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3.5, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(3.5, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-3.5, -2, 1.1, 0, Math.PI * 2);
    ctx.arc(3.5, -2, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Banner inside canvas
  if (st.bannerTimer > 0 && st.bannerText) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(INVADERS_W / 2 - 125, 4, 250, 20);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.bannerText, INVADERS_W / 2, 14);
  }
}

function formatBreakTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ============================================================================
// MAIN COFFEE-BREAK TOOL ARCADE WORKSPACE
// ============================================================================

export const CoffeeArcadeWorkspace: React.FC = () => {
  const [mode, setMode] = useState<ArcadeGameMode>('bench-invaders');
  const [muted, setMuted] = useState<boolean>(false);
  const [highScores, setHighScores] = useState<ArcadeHighScores>(() => loadArcadeHighScores());
  const [breakElapsedSec, setBreakElapsedSec] = useState<number>(0);

  // Sync UI state snapshots cleanly from simulation refs without extra React re-renders per frame
  const [invadersUi, setInvadersUi] = useState<BenchInvadersState>(() =>
    createBenchInvadersState('TITLE_MENU')
  );
  const [mazeUi, setMazeUi] = useState<MazeDashState>(() => createMazeDashState('TITLE_MENU'));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const invadersRef = useRef<BenchInvadersState>(invadersUi);
  const mazeRef = useRef<MazeDashState>(mazeUi);
  const controlsRef = useRef<InvadersControls>({ left: false, right: false, fire: false });
  const requestedMazeDirRef = useRef<MazeDir | null>(null);
  const modeRef = useRef<ArcadeGameMode>(mode);
  const mutedRef = useRef<boolean>(muted);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const activeState = mode === 'bench-invaders' ? invadersUi : mazeUi;
  const activePhase = activeState.phase;
  const activeScore = activeState.score;
  const activeLives = activeState.lives;
  const activeRound =
    mode === 'bench-invaders' ? invadersUi.wave : mazeUi.level;
  const activeBest =
    mode === 'bench-invaders' ? highScores.benchInvadersBest : highScores.mazeDashBest;

  // Coffee-break stopwatch ticks only while actively playing
  useEffect(() => {
    if (activePhase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      setBreakElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activePhase]);

  const syncUiFromRefs = useCallback(() => {
    if (modeRef.current === 'bench-invaders') {
      setInvadersUi(invadersRef.current);
    } else {
      setMazeUi(mazeRef.current);
    }
  }, []);

  const focusCanvas = useCallback(() => {
    window.requestAnimationFrame(() => {
      canvasRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const startNewGame = useCallback(
    (targetMode: ArcadeGameMode = modeRef.current) => {
      controlsRef.current = { left: false, right: false, fire: false };
      requestedMazeDirRef.current = null;
      if (targetMode === 'bench-invaders') {
        const fresh = createBenchInvadersState('PLAYING', 1, 0, 3);
        invadersRef.current = fresh;
        setInvadersUi(fresh);
      } else {
        const fresh = createMazeDashState('PLAYING', 1, 0, 3);
        mazeRef.current = fresh;
        setMazeUi(fresh);
      }
      setHighScores(saveArcadeHighScore(targetMode, 0, true));
      focusCanvas();
    },
    [focusCanvas]
  );

  const togglePause = useCallback(() => {
    if (modeRef.current === 'bench-invaders') {
      const cur = invadersRef.current;
      if (cur.phase === 'PLAYING' || cur.phase === 'PAUSED') {
        const nextPhase = cur.phase === 'PLAYING' ? ('PAUSED' as const) : ('PLAYING' as const);
        const next = {
          ...cur,
          phase: nextPhase,
        };
        invadersRef.current = next;
        setInvadersUi(next);
        if (nextPhase === 'PLAYING') focusCanvas();
      }
    } else {
      const cur = mazeRef.current;
      if (cur.phase === 'PLAYING' || cur.phase === 'PAUSED') {
        const nextPhase = cur.phase === 'PLAYING' ? ('PAUSED' as const) : ('PLAYING' as const);
        const next = {
          ...cur,
          phase: nextPhase,
        };
        mazeRef.current = next;
        setMazeUi(next);
        if (nextPhase === 'PLAYING') focusCanvas();
      }
    }
  }, [focusCanvas]);

  const advanceNextRound = useCallback(() => {
    controlsRef.current = { left: false, right: false, fire: false };
    requestedMazeDirRef.current = null;
    if (modeRef.current === 'bench-invaders') {
      const cur = invadersRef.current;
      const next = createBenchInvadersState(
        'PLAYING',
        cur.wave + 1,
        cur.score,
        Math.min(5, cur.lives + (cur.wave % 2 === 0 ? 1 : 0)),
        cur.shields
      );
      invadersRef.current = next;
      setInvadersUi(next);
    } else {
      const cur = mazeRef.current;
      const next = createMazeDashState(
        'PLAYING',
        cur.level + 1,
        cur.score,
        Math.min(5, cur.lives)
      );
      mazeRef.current = next;
      setMazeUi(next);
    }
    focusCanvas();
  }, [focusCanvas]);

  const handleSelectMode = (nextMode: ArcadeGameMode) => {
    setMode(nextMode);
    controlsRef.current = { left: false, right: false, fire: false };
    requestedMazeDirRef.current = null;
    if (invadersRef.current.phase === 'PLAYING') {
      invadersRef.current = { ...invadersRef.current, phase: 'PAUSED' };
      setInvadersUi(invadersRef.current);
    }
    if (mazeRef.current.phase === 'PLAYING') {
      mazeRef.current = { ...mazeRef.current, phase: 'PAUSED' };
      setMazeUi(mazeRef.current);
    }
    focusCanvas();
  };

  // Keyboard Listeners (Arrows / WASD / Space / P / M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      if (k === 'm') {
        setMuted((prev) => !prev);
        return;
      }
      if (k === 'p') {
        e.preventDefault();
        togglePause();
        return;
      }

      const currentPhase =
        modeRef.current === 'bench-invaders'
          ? invadersRef.current.phase
          : mazeRef.current.phase;

      if (k === ' ' && currentPhase === 'ROUND_SUMMARY') {
        e.preventDefault();
        advanceNextRound();
        return;
      }
      if (k === ' ' && (currentPhase === 'TITLE_MENU' || currentPhase === 'GAME_OVER')) {
        e.preventDefault();
        startNewGame(modeRef.current);
        return;
      }

      if (
        ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k) &&
        currentPhase === 'PLAYING'
      ) {
        e.preventDefault();
      }

      if (k === 'arrowleft' || k === 'a') {
        controlsRef.current.left = true;
        requestedMazeDirRef.current = 'LEFT';
      } else if (k === 'arrowright' || k === 'd') {
        controlsRef.current.right = true;
        requestedMazeDirRef.current = 'RIGHT';
      } else if (k === 'arrowup' || k === 'w') {
        requestedMazeDirRef.current = 'UP';
      } else if (k === 'arrowdown' || k === 's') {
        requestedMazeDirRef.current = 'DOWN';
      } else if (k === ' ') {
        controlsRef.current.fire = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') controlsRef.current.left = false;
      else if (k === 'arrowright' || k === 'd') controlsRef.current.right = false;
      else if (k === ' ') controlsRef.current.fire = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [advanceNextRound, startNewGame, togglePause]);

  // 60 fps Animation & Simulation Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (modeRef.current === 'bench-invaders') {
        const prev = invadersRef.current;
        if (prev.phase === 'PLAYING') {
          const next = stepBenchInvaders(prev, dt, controlsRef.current);
          invadersRef.current = next;
          for (const ev of next.events) {
            playWebAudioTone(audioCtxRef, ev, mutedRef.current);
          }
          if (next.phase !== prev.phase || next.score !== prev.score || next.lives !== prev.lives) {
            if (next.phase === 'GAME_OVER' || next.phase === 'ROUND_SUMMARY') {
              setHighScores(saveArcadeHighScore('bench-invaders', next.score));
            }
            setInvadersUi(next);
          } else {
            uiSyncAccum += dt;
            if (uiSyncAccum >= 0.2) {
              uiSyncAccum = 0;
              setInvadersUi(next);
            }
          }
        }
      } else {
        const prev = mazeRef.current;
        if (prev.phase === 'PLAYING') {
          const reqDir = requestedMazeDirRef.current;
          requestedMazeDirRef.current = null;
          const next = stepMazeDash(prev, dt, reqDir);
          mazeRef.current = next;
          for (const ev of next.events) {
            playWebAudioTone(audioCtxRef, ev, mutedRef.current);
          }
          if (next.phase !== prev.phase || next.score !== prev.score || next.lives !== prev.lives) {
            if (next.phase === 'GAME_OVER' || next.phase === 'ROUND_SUMMARY') {
              setHighScores(saveArcadeHighScore('maze-dash', next.score));
            }
            setMazeUi(next);
          } else {
            uiSyncAccum += dt;
            if (uiSyncAccum >= 0.2) {
              uiSyncAccum = 0;
              setMazeUi(next);
            }
          }
        }
      }

      // Draw active canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (modeRef.current === 'bench-invaders') {
            renderBenchInvaders(ctx, invadersRef.current);
          } else {
            renderMazeDash(ctx, mazeRef.current);
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [syncUiFromRefs]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Clean Header & Mode Switcher */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Workshop Break</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Break Timer {formatBreakTimer(breakElapsedSec)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{highScores.totalCoffeeBreaksPlayed} Sessions</span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Coffee className="w-5 h-5 text-amber-600" />
            Coffee-Break Tool Arcade
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleSelectMode('bench-invaders')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'bench-invaders'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bench Invaders
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode('maze-dash')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'maze-dash'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              10 mm Maze Dash
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {muted ? 'Muted' : 'Sound On'}
          </button>
        </div>
      </div>

      {/* Main Split: Dominant 60% Arcade Screen + Right Rules/Scoreboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-3">
          {/* Unobtrusive Top HUD */}
          <div className="bg-slate-900 text-slate-100 rounded-t-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border border-slate-800">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-mono tabular-nums">
              <span className="font-bold text-amber-400">
                Score {String(activeScore).padStart(5, '0')}
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>
                {mode === 'bench-invaders' ? `Wave ${activeRound}` : `Level ${activeRound}`}
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>Lives: {activeLives}</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-sky-400">Best {String(activeBest).padStart(5, '0')}</span>
            </div>

            <div className="flex items-center gap-2">
              {(activePhase === 'PLAYING' || activePhase === 'PAUSED') && (
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer whitespace-nowrap shrink-0"
                >
                  {activePhase === 'PAUSED' ? (
                    <>
                      <Play className="w-3 h-3" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3" />
                      Pause
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => startNewGame(mode)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Restart
              </button>
            </div>
          </div>

          {/* Interactive Canvas + State Machine Overlay */}
          <div className="relative bg-slate-950 rounded-b-lg border-x border-b border-slate-800 overflow-hidden">
            <canvas
              ref={canvasRef}
              width={INVADERS_W}
              height={INVADERS_H}
              tabIndex={0}
              className="w-full h-auto block aspect-[3/2] select-none focus:outline-none"
            />

            {activePhase === 'TITLE_MENU' && (
              <div className="absolute inset-0 bg-slate-950/85 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-lg p-6 text-center space-y-4">
                  <div className="flex items-center justify-center gap-2 text-xs text-amber-400 font-medium">
                    <Gamepad2 className="w-4 h-4" />
                    <span>{mode === 'bench-invaders' ? 'Space Invaders Edition' : 'Pac-Man Maze Edition'}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white text-balance">
                    {mode === 'bench-invaders' ? 'Bench Invaders' : '10 mm Maze Dash'}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {mode === 'bench-invaders'
                      ? 'Slide your Bench Vice TIG torch along the workbench rail, hide behind C11000 copper shields, and clear invading spanners, cobalt drills, and stripped nuts.'
                      : 'Roll the elusive 10 mm chrome socket through the pegboard maze, scoop up M8 brass washers, and grab magnet cans to demagnetize rogue shop hazards.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => startNewGame(mode)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md cursor-pointer transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Start Game
                  </button>
                </div>
              </div>
            )}

            {activePhase === 'PAUSED' && (
              <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center p-6">
                <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 text-center space-y-4 max-w-xs w-full">
                  <h2 className="text-xl font-bold text-white">Game Paused</h2>
                  <p className="text-xs text-slate-300">
                    Press P or click Resume when your coffee is cool enough to drink.
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={togglePause}
                      className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => startNewGame(mode)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      Restart
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activePhase === 'ROUND_SUMMARY' && (
              <div className="absolute inset-0 bg-slate-950/82 flex items-center justify-center p-6">
                <div className="bg-slate-900 border border-emerald-700 rounded-lg p-6 text-center space-y-4 max-w-sm w-full">
                  <div className="text-xs font-semibold text-emerald-400">Workbench Cleared</div>
                  <h2 className="text-2xl font-bold text-white">
                    {mode === 'bench-invaders' ? `Wave ${invadersUi.wave} Complete` : `Level ${mazeUi.level} Complete`}
                  </h2>
                  <div className="text-sm font-mono tabular-nums text-slate-200">
                    Current Score: {activeScore} · Lives Remaining: {activeLives}
                  </div>
                  <button
                    type="button"
                    onClick={advanceNextRound}
                    className="px-5 py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    {mode === 'bench-invaders' ? 'Next Wave' : 'Next Level'}
                  </button>
                </div>
              </div>
            )}

            {activePhase === 'GAME_OVER' && (
              <div className="absolute inset-0 bg-slate-950/85 flex items-center justify-center p-6">
                <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 text-center space-y-4 max-w-sm w-full">
                  <div className="text-xs font-semibold text-rose-400">
                    {activeScore >= activeBest && activeScore > 0 ? 'New Workshop Record' : 'Break Over'}
                  </div>
                  <h2 className="text-2xl font-bold text-white">Game Over</h2>
                  <div className="text-sm font-mono tabular-nums text-slate-200 space-y-1">
                    <div>Final Score: {activeScore}</div>
                    <div className="text-slate-400">
                      {mode === 'bench-invaders' ? `Reached Wave ${invadersUi.wave}` : `Reached Level ${mazeUi.level}`} · Best {activeBest}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startNewGame(mode)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Play Again
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mouse / Touch One-Hand Coffee Controls */}
          <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
            {mode === 'bench-invaders' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onMouseDown={() => (controlsRef.current.left = true)}
                  onMouseUp={() => (controlsRef.current.left = false)}
                  onMouseLeave={() => (controlsRef.current.left = false)}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    controlsRef.current.left = true;
                  }}
                  onTouchEnd={() => (controlsRef.current.left = false)}
                  aria-label="Move left"
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 active:bg-blue-100 border border-slate-300 rounded-md text-slate-800 cursor-pointer select-none"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={() => (controlsRef.current.right = true)}
                  onMouseUp={() => (controlsRef.current.right = false)}
                  onMouseLeave={() => (controlsRef.current.right = false)}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    controlsRef.current.right = true;
                  }}
                  onTouchEnd={() => (controlsRef.current.right = false)}
                  aria-label="Move right"
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 active:bg-blue-100 border border-slate-300 rounded-md text-slate-800 cursor-pointer select-none"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={() => (controlsRef.current.fire = true)}
                  onMouseUp={() => (controlsRef.current.fire = false)}
                  onMouseLeave={() => (controlsRef.current.fire = false)}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    controlsRef.current.fire = true;
                  }}
                  onTouchEnd={() => (controlsRef.current.fire = false)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold rounded-md cursor-pointer select-none"
                >
                  <Crosshair className="w-4 h-4" />
                  Fire TIG Arc
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {(['LEFT', 'UP', 'DOWN', 'RIGHT'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      requestedMazeDirRef.current = dir;
                      focusCanvas();
                    }}
                    onClick={(e) => {
                      if (e.detail === 0) {
                        requestedMazeDirRef.current = dir;
                        focusCanvas();
                      }
                    }}
                    aria-label={`Turn ${dir.toLowerCase()}`}
                    className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 active:bg-blue-100 border border-slate-300 rounded-md text-slate-800 cursor-pointer select-none"
                  >
                    {dir === 'LEFT' && <ArrowLeft className="w-4 h-4" />}
                    {dir === 'UP' && <ArrowUp className="w-4 h-4" />}
                    {dir === 'DOWN' && <ArrowDown className="w-4 h-4" />}
                    {dir === 'RIGHT' && <ArrowRight className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            )}

            <div className="text-xs text-slate-500">
              {mode === 'bench-invaders'
                ? 'Keys: A/D or ←/→ Move · Space Fire · P Pause · M Mute'
                : 'Keys: WASD or Arrow Keys Steer · P Pause · M Mute'}
            </div>
          </div>
        </div>

        {/* Right Reference Column */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              Local High Scores
            </h2>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex items-center justify-between">
                <span className="text-slate-600">Bench Invaders</span>
                <span className="font-mono font-bold tabular-nums text-slate-900">
                  {String(highScores.benchInvadersBest).padStart(5, '0')}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-slate-600">10 mm Maze Dash</span>
                <span className="font-mono font-bold tabular-nums text-slate-900">
                  {String(highScores.mazeDashBest).padStart(5, '0')}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              {mode === 'bench-invaders' ? 'Invader Scoring & Drops' : 'Maze Collectibles & Hazards'}
            </h2>
            {mode === 'bench-invaders' ? (
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Lost 10 mm Socket (Top Rail)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">50–300 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>Broken Cobalt Drill (Row 1)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">30 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>10 mm Spanner (Rows 2–3)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">20 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>Stripped M10 Nut (Rows 4–5)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">10 pts</span>
                </div>
                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <div>
                    <strong className="text-slate-800">TIG Drop:</strong> Twin-beam rapid TIG arc for 8 s.
                  </div>
                  <div>
                    <strong className="text-slate-800">CU+ Drop:</strong> Repairs most-damaged copper weld backer shield.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>M8 Brass Washer</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">10 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>Neodymium Magnet Can</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">50 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>Fresh Tea Mug Bonus</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">250 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>Demagnetized Shop Hazards</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">200–1600 pts</span>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  Side corridors on the middle row wrap seamlessly across the bench. Hazards are Angle Grinder, Broken Tap, Swarf Burr, and Weld Spatter.
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
