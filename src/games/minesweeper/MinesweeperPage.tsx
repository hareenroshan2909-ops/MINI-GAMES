import { useCallback, useEffect, useState } from 'react';
import { Bomb, Flag, RotateCcw } from 'lucide-react';
import { GameShell } from '../../components/GameShell';
import { getGameById, type GameRoute } from '../../data/games';
import { sfx } from '../../lib/audio';
import { formatTime, type ParlorStats } from '../../lib/storage';

interface MinesweeperPageProps {
  stats: ParlorStats;
  soundOn: boolean;
  onToggleSound: () => void;
  onNavigate: (route: GameRoute) => void;
  onRecordWin: (difficulty: MineDifficulty, seconds: number) => void;
}

type MineDifficulty = 'beginner' | 'intermediate' | 'expert';

interface LevelConfig {
  id: MineDifficulty;
  label: string;
  rows: number;
  cols: number;
  mines: number;
}

const LEVELS: LevelConfig[] = [
  { id: 'beginner', label: 'Beginner (9×9)', rows: 9, cols: 9, mines: 10 },
  { id: 'intermediate', label: 'Medium (12×12)', rows: 12, cols: 12, mines: 24 },
  { id: 'expert', label: 'Expert (16×12)', rows: 12, cols: 16, mines: 38 },
];

interface CellData {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

const NUMBER_COLORS: Record<number, string> = {
  1: '#1E5288',
  2: '#236B43',
  3: '#A8322D',
  4: '#3F2D6B',
  5: '#7E2B1E',
  6: '#1B686D',
  7: '#1F2320',
  8: '#5C635E',
};

function createEmptyBoard(rows: number, cols: number): CellData[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }))
  );
}

function populateMines(
  rows: number,
  cols: number,
  mines: number,
  safeR: number,
  safeC: number
): CellData[][] {
  const board = createEmptyBoard(rows, cols);
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if (board[r][c].mine) continue;
    if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
    board[r][c].mine = true;
    placed++;
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].mine) {
            count++;
          }
        }
      }
      board[r][c].adjacent = count;
    }
  }
  return board;
}

function floodReveal(board: CellData[][], startR: number, startC: number): CellData[][] {
  const rows = board.length;
  const cols = board[0].length;
  const next = board.map((row) => row.map((cell) => ({ ...cell })));
  const queue: [number, number][] = [[startR, startC]];

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const cell = next[r][c];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.adjacent === 0 && !cell.mine) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (
            nr >= 0 &&
            nr < rows &&
            nc >= 0 &&
            nc < cols &&
            !next[nr][nc].revealed &&
            !next[nr][nc].flagged
          ) {
            queue.push([nr, nc]);
          }
        }
      }
    }
  }
  return next;
}

export function MinesweeperPage({
  stats,
  soundOn,
  onToggleSound,
  onNavigate,
  onRecordWin,
}: MinesweeperPageProps) {
  const game = getGameById('minesweeper');

  const [levelId, setLevelId] = useState<MineDifficulty>('beginner');
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];

  const [board, setBoard] = useState<CellData[][]>(() =>
    createEmptyBoard(LEVELS[0].rows, LEVELS[0].cols)
  );
  const [initialized, setInitialized] = useState(false);
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [seconds, setSeconds] = useState(0);

  const resetGame = useCallback((nextLevelId: MineDifficulty = levelId) => {
    const cfg = LEVELS.find((l) => l.id === nextLevelId) ?? LEVELS[0];
    setLevelId(nextLevelId);
    setBoard(createEmptyBoard(cfg.rows, cfg.cols));
    setInitialized(false);
    setFlagMode(false);
    setStatus('playing');
    setSeconds(0);
    sfx.click();
  }, [levelId]);

  useEffect(() => {
    if (!initialized || status !== 'playing') return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [initialized, status]);

  const checkVictory = (next: CellData[][]) => {
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        if (!next[r][c].mine && !next[r][c].revealed) return false;
      }
    }
    return true;
  };

  const toggleFlag = (r: number, c: number) => {
    if (status !== 'playing' || board[r][c].revealed) return;
    setBoard((prev) =>
      prev.map((row, ri) =>
        row.map((cell, ci) =>
          ri === r && ci === c ? { ...cell, flagged: !cell.flagged } : cell
        )
      )
    );
    sfx.flag();
  };

  const handleReveal = (r: number, c: number) => {
    if (status !== 'playing') return;
    if (flagMode) {
      toggleFlag(r, c);
      return;
    }

    let current = board;
    if (!initialized) {
      current = populateMines(level.rows, level.cols, level.mines, r, c);
      setInitialized(true);
    }

    const cell = current[r][c];
    if (cell.flagged || cell.revealed) return;

    if (cell.mine) {
      const revealedAll = current.map((row) =>
        row.map((item) => (item.mine ? { ...item, revealed: true } : item))
      );
      setBoard(revealedAll);
      setStatus('lost');
      sfx.mine();
      return;
    }

    const next = floodReveal(current, r, c);
    setBoard(next);
    if (checkVictory(next)) {
      setStatus('won');
      sfx.win();
      onRecordWin(levelId, seconds);
    } else {
      sfx.place();
    }
  };

  const flagCount = board.reduce(
    (sum, row) => sum + row.filter((c) => c.flagged).length,
    0
  );
  const minesLeft = level.mines - flagCount;
  const bestTime = stats.minesweeperBestSeconds[levelId];

  return (
    <GameShell
      game={game}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onNavigate={onNavigate}
      pattern="grid"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_300px]">
        {/* Board */}
        <div className="overflow-x-auto">
          <div className="mx-auto w-fit rounded-xl border-2 border-[#3C4B46] bg-[#212D29] p-3 shadow-2xl">
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${level.cols}, minmax(28px, 38px))`,
              }}
            >
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const baseClass =
                    'flex aspect-square items-center justify-center rounded-sm text-sm font-mono font-bold select-none transition-colors';

                  if (cell.revealed) {
                    if (cell.mine) {
                      return (
                        <div
                          key={`${r}-${c}`}
                          className={`${baseClass} bg-[#B43C35] text-[#F6F1E7]`}
                          aria-label="Mine"
                        >
                          <Bomb className="h-4 w-4" aria-hidden="true" />
                        </div>
                      );
                    }
                    return (
                      <div
                        key={`${r}-${c}`}
                        className={`${baseClass} bg-[#ECE5D5]`}
                        style={{
                          color: cell.adjacent ? NUMBER_COLORS[cell.adjacent] : 'transparent',
                        }}
                      >
                        {cell.adjacent || ''}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleReveal(r, c)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        toggleFlag(r, c);
                      }}
                      aria-label={`Row ${r + 1}, Column ${c + 1}${cell.flagged ? ', flagged' : ''}`}
                      className={`${baseClass} border border-[#5B6E66] bg-[#364943] hover:bg-[#415750]`}
                    >
                      {cell.flagged && (
                        <Flag className="h-3.5 w-3.5 fill-[#C84A42] text-[#C84A42]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {status !== 'playing' && (
            <div
              aria-live="polite"
              className={`mt-5 flex flex-col items-start justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center ${
                status === 'won'
                  ? 'border-[#C88A2E]/60 bg-[#173026]'
                  : 'border-[#B43C35]/60 bg-[#2C1918]'
              }`}
            >
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F6F1E7]">
                  {status === 'won' ? 'Field Cleared!' : 'Hit a Mine'}
                </h2>
                <p className="mt-1 text-sm text-[#D5CFC2]">
                  {status === 'won'
                    ? `All safe tiles uncovered in ${formatTime(seconds)}.`
                    : 'Start a new board and flag suspected mines carefully.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => resetGame(levelId)}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#C88A2E] px-5 text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="flex flex-col gap-5 rounded-xl border border-[#F6F1E7]/12 bg-[#14231F]/90 p-6 backdrop-blur-sm">
          <div>
            <p className="mb-2 text-xs font-medium text-[#B8B3A6]">Difficulty</p>
            <div className="flex flex-col gap-1 rounded-lg bg-[#0E1916] p-1">
              {LEVELS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => resetGame(l.id)}
                  className={`rounded-md px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    levelId === l.id
                      ? 'bg-[#C88A2E] text-[#111A16]'
                      : 'text-[#C7C2B5] hover:text-[#F6F1E7]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#F6F1E7]/10 border-y border-[#F6F1E7]/10 py-4">
            <div className="pr-2">
              <p className="text-xs text-[#AEA99C]">Mines</p>
              <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#F6F1E7]">
                {minesLeft}
              </p>
            </div>
            <div className="px-2">
              <p className="text-xs text-[#AEA99C]">Time</p>
              <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#F6F1E7]">
                {formatTime(seconds)}
              </p>
            </div>
            <div className="pl-2">
              <p className="text-xs text-[#AEA99C]">Best</p>
              <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#E7B562]">
                {bestTime ? formatTime(bestTime) : '--:--'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFlagMode((f) => !f)}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-md border text-xs font-semibold transition-colors ${
              flagMode
                ? 'border-[#C84A42] bg-[#B43C35] text-[#F6F1E7]'
                : 'border-[#F6F1E7]/18 bg-[#1B2F29] text-[#F6F1E7] hover:bg-[#243E36]'
            }`}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            Flag Mode: {flagMode ? 'On' : 'Off'}
          </button>

          <p className="text-xs leading-relaxed text-[#B8B3A6]">
            Left-click to reveal a tile. Right-click or enable Flag Mode to mark suspected mines. Your first click is always safe.
          </p>

          <button
            type="button"
            onClick={() => resetGame(levelId)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#C88A2E] text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New Board
          </button>
        </aside>
      </div>
    </GameShell>
  );
}
