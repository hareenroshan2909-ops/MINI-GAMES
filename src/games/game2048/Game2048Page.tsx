import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { GameShell } from '../../components/GameShell';
import { getGameById, type GameRoute } from '../../data/games';
import { sfx } from '../../lib/audio';
import type { ParlorStats } from '../../lib/storage';

interface Game2048PageProps {
  stats: ParlorStats;
  soundOn: boolean;
  onToggleSound: () => void;
  onNavigate: (route: GameRoute) => void;
  onUpdateBest: (score: number) => void;
}

type Direction = 'up' | 'down' | 'left' | 'right';
type Grid = number[][];

function emptyGrid(): Grid {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function cloneGrid(g: Grid): Grid {
  return g.map((r) => [...r]);
}

function spawnTile(grid: Grid): Grid {
  const next = cloneGrid(grid);
  const empties: [number, number][] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (next[r][c] === 0) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return next;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function initGrid(): Grid {
  return spawnTile(spawnTile(emptyGrid()));
}

function slideRowLeft(row: number[]): { row: number[]; gained: number } {
  const filtered = row.filter((v) => v !== 0);
  const result: number[] = [];
  let gained = 0;
  let i = 0;
  while (i < filtered.length) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const merged = filtered[i] * 2;
      result.push(merged);
      gained += merged;
      i += 2;
    } else {
      result.push(filtered[i]);
      i += 1;
    }
  }
  while (result.length < 4) result.push(0);
  return { row: result, gained };
}

function rotateGridCW(g: Grid): Grid {
  const out = emptyGrid();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      out[c][3 - r] = g[r][c];
    }
  }
  return out;
}

function moveGrid(grid: Grid, dir: Direction): { grid: Grid; moved: boolean; gained: number } {
  const rotationsMap: Record<Direction, number> = {
    left: 0,
    down: 1,
    right: 2,
    up: 3,
  };
  const rot = rotationsMap[dir];
  let work = cloneGrid(grid);
  for (let i = 0; i < rot; i++) work = rotateGridCW(work);

  let totalGained = 0;
  let moved = false;
  for (let r = 0; r < 4; r++) {
    const before = work[r];
    const { row: after, gained } = slideRowLeft(before);
    totalGained += gained;
    if (after.some((v, idx) => v !== before[idx])) moved = true;
    work[r] = after;
  }

  for (let i = 0; i < (4 - rot) % 4; i++) work = rotateGridCW(work);
  return { grid: work, moved, gained: totalGained };
}

function canMove(grid: Grid): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) return true;
      if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
      if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
    }
  }
  return false;
}

function getTileStyle(val: number): string {
  switch (val) {
    case 0:
      return 'bg-[#1A2426] text-transparent';
    case 2:
      return 'bg-[#F4EFE4] text-[#222826]';
    case 4:
      return 'bg-[#E9DEC6] text-[#222826]';
    case 8:
      return 'bg-[#DFB975] text-[#1E1911]';
    case 16:
      return 'bg-[#D69B46] text-[#1B150D]';
    case 32:
      return 'bg-[#C46B3C] text-[#FBF7F0]';
    case 64:
      return 'bg-[#A63F34] text-[#FBF7F0]';
    case 128:
      return 'bg-[#28614A] text-[#F6F1E7]';
    case 256:
      return 'bg-[#1E4F3D] text-[#F6F1E7]';
    case 512:
      return 'bg-[#163D30] text-[#E9C170]';
    case 1024:
      return 'bg-[#2A2319] text-[#E9C170] ring-1 ring-[#D89B3F]/60';
    default:
      return 'bg-[#C88A2E] text-[#131715] ring-2 ring-[#F6F1E7]/70';
  }
}

export function Game2048Page({
  stats,
  soundOn,
  onToggleSound,
  onNavigate,
  onUpdateBest,
}: Game2048PageProps) {
  const game = getGameById('2048');

  const [grid, setGrid] = useState<Grid>(() => initGrid());
  const [score, setScore] = useState(0);
  const [prevState, setPrevState] = useState<{ grid: Grid; score: number } | null>(null);
  const [won2048, setWon2048] = useState(false);
  const [dismissedWin, setDismissedWin] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleRestart = useCallback(() => {
    setGrid(initGrid());
    setScore(0);
    setPrevState(null);
    setWon2048(false);
    setDismissedWin(false);
    setGameOver(false);
    sfx.click();
  }, []);

  const handleUndo = useCallback(() => {
    if (!prevState) return;
    setGrid(prevState.grid);
    setScore(prevState.score);
    setPrevState(null);
    setGameOver(false);
    sfx.click();
  }, [prevState]);

  const handleMove = useCallback(
    (dir: Direction) => {
      if (gameOver) return;
      const { grid: nextBase, moved, gained } = moveGrid(grid, dir);
      if (!moved) return;

      setPrevState({ grid: cloneGrid(grid), score });
      const withNew = spawnTile(nextBase);
      const nextScore = score + gained;
      setGrid(withNew);
      setScore(nextScore);

      if (gained > 0) {
        sfx.place();
      } else {
        sfx.slide();
      }

      if (nextScore > stats.game2048Best) {
        onUpdateBest(nextScore);
      }

      if (!won2048 && withNew.some((r) => r.includes(2048))) {
        setWon2048(true);
        sfx.win();
      }

      if (!canMove(withNew)) {
        setGameOver(true);
        sfx.error();
      }
    },
    [gameOver, grid, onUpdateBest, score, stats.game2048Best, won2048]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const map: Record<string, Direction> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        W: 'up',
        s: 'down',
        S: 'down',
        a: 'left',
        A: 'left',
        d: 'right',
        D: 'right',
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        handleMove(dir);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMove]);

  const displayBest = Math.max(stats.game2048Best, score);

  return (
    <GameShell
      game={game}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onNavigate={onNavigate}
      pattern="felt"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-1 items-start gap-8 md:grid-cols-[minmax(0,460px)_1fr]">
        {/* Board */}
        <div
          className="relative mx-auto aspect-square w-full max-w-[460px] touch-none select-none rounded-2xl border border-[#C88A2E]/30 bg-[#11191B] p-3.5 shadow-2xl"
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            const start = touchStartRef.current;
            if (!start) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - start.x;
            const dy = t.clientY - start.y;
            touchStartRef.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
            if (Math.abs(dx) > Math.abs(dy)) {
              handleMove(dx > 0 ? 'right' : 'left');
            } else {
              handleMove(dy > 0 ? 'down' : 'up');
            }
          }}
        >
          <div className="grid h-full w-full grid-cols-4 grid-rows-4 gap-3">
            {grid.map((row, r) =>
              row.map((val, c) => (
                <div
                  key={`${r}-${c}-${val}`}
                  className={`flex items-center justify-center rounded-xl font-mono font-bold tabular-nums transition-colors ${getTileStyle(
                    val
                  )} ${val > 0 ? 'animate-tile-pop' : ''} ${
                    val >= 1024 ? 'text-2xl sm:text-3xl' : val >= 128 ? 'text-3xl' : 'text-3xl sm:text-4xl'
                  }`}
                >
                  {val > 0 ? val : ''}
                </div>
              ))
            )}
          </div>

          {won2048 && !dismissedWin && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-[#101C18]/85 p-6 text-center backdrop-blur-sm">
              <p className="font-display text-3xl font-semibold text-[#E7B562]">
                2048 Reached!
              </p>
              <p className="mt-2 text-sm text-[#D5CFC2]">
                Keep sliding to climb higher or start a fresh slate board.
              </p>
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => setDismissedWin(true)}
                  className="h-10 rounded-md border border-[#F6F1E7]/25 px-4 text-xs font-semibold text-[#F6F1E7] hover:bg-[#F6F1E7]/10"
                >
                  Keep Playing
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="h-10 rounded-md bg-[#C88A2E] px-4 text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F]"
                >
                  New Game
                </button>
              </div>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-[#10191A]/88 p-6 text-center backdrop-blur-sm">
              <p className="font-display text-3xl font-semibold text-[#F6F1E7]">
                No Moves Left
              </p>
              <p className="mt-2 text-sm text-[#C7C2B5]">
                Final Score:{' '}
                <span className="font-mono font-semibold tabular-nums text-[#E7B562]">
                  {score.toLocaleString()}
                </span>
              </p>
              <button
                type="button"
                onClick={handleRestart}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-[#C88A2E] px-5 text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="flex flex-col gap-6 rounded-xl border border-[#F6F1E7]/12 bg-[#142022]/90 p-6 backdrop-blur-sm">
          <div className="grid grid-cols-2 divide-x divide-[#F6F1E7]/12 border-b border-[#F6F1E7]/12 pb-5">
            <div className="pr-4">
              <p className="text-xs text-[#AEA99C]">Score</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F6F1E7]">
                {score.toLocaleString()}
              </p>
            </div>
            <div className="pl-4">
              <p className="text-xs text-[#AEA99C]">Best</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#E7B562]">
                {displayBest.toLocaleString()}
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#C7C2B5]">
            Use arrow keys, WASD, touch swipes, or the buttons below to merge matching tiles until you reach 2048.
          </p>

          {/* On-screen directional pad */}
          <div className="mx-auto grid w-44 grid-cols-3 gap-2">
            <div />
            <button
              type="button"
              onClick={() => handleMove('up')}
              aria-label="Move up"
              className="flex h-12 items-center justify-center rounded-lg border border-[#F6F1E7]/16 bg-[#1C2A2D] text-[#F6F1E7] hover:bg-[#273B3F]"
            >
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </button>
            <div />
            <button
              type="button"
              onClick={() => handleMove('left')}
              aria-label="Move left"
              className="flex h-12 items-center justify-center rounded-lg border border-[#F6F1E7]/16 bg-[#1C2A2D] text-[#F6F1E7] hover:bg-[#273B3F]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleMove('down')}
              aria-label="Move down"
              className="flex h-12 items-center justify-center rounded-lg border border-[#F6F1E7]/16 bg-[#1C2A2D] text-[#F6F1E7] hover:bg-[#273B3F]"
            >
              <ArrowDown className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleMove('right')}
              aria-label="Move right"
              className="flex h-12 items-center justify-center rounded-lg border border-[#F6F1E7]/16 bg-[#1C2A2D] text-[#F6F1E7] hover:bg-[#273B3F]"
            >
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!prevState}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md border border-[#F6F1E7]/18 text-xs font-semibold text-[#F6F1E7] hover:bg-[#F6F1E7]/10 disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#C88A2E] text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New Game
            </button>
          </div>
        </aside>
      </div>
    </GameShell>
  );
}
