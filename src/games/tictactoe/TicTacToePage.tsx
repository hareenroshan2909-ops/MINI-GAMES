import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { GameShell } from '../../components/GameShell';
import { getGameById, type GameRoute } from '../../data/games';
import { sfx } from '../../lib/audio';
import type { ParlorStats } from '../../lib/storage';

interface TicTacToePageProps {
  stats: ParlorStats;
  soundOn: boolean;
  onToggleSound: () => void;
  onNavigate: (route: GameRoute) => void;
  onRecordResult: (outcome: 'win' | 'draw' | 'loss') => void;
}

type Cell = 'X' | 'O' | null;
type Mode = 'hard' | 'easy' | 'local';

const WIN_LINES: [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function evaluateWinner(board: Cell[]): { winner: Cell; line: number[] | null } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return { winner: null, line: null };
}

function minimax(board: Cell[], depth: number, isMax: boolean): number {
  const { winner } = evaluateWinner(board);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (board.every(Boolean)) return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (!board[i]) {
        board[i] = 'O';
        best = Math.max(best, minimax(board, depth + 1, false));
        board[i] = null;
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (!board[i]) {
        board[i] = 'X';
        best = Math.min(best, minimax(board, depth + 1, true));
        board[i] = null;
      }
    }
    return best;
  }
}

function chooseBestMove(board: Cell[], hard: boolean): number {
  const open = board
    .map((v, i) => (v === null ? i : -1))
    .filter((i) => i >= 0);
  if (open.length === 0) return -1;

  if (!hard) {
    return open[Math.floor(Math.random() * open.length)];
  }

  let bestScore = -Infinity;
  let bestMove = open[0];
  for (const idx of open) {
    const copy = [...board];
    copy[idx] = 'O';
    const score = minimax(copy, 0, false);
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }
  return bestMove;
}

function cellCenter(idx: number): [number, number] {
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  return [col * 100 + 50, row * 100 + 50];
}

export function TicTacToePage({
  stats,
  soundOn,
  onToggleSound,
  onNavigate,
  onRecordResult,
}: TicTacToePageProps) {
  const game = getGameById('tic-tac-toe');

  const [mode, setMode] = useState<Mode>('hard');
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [xTurn, setXTurn] = useState(true);
  const [sessionScore, setSessionScore] = useState({ x: 0, o: 0, draws: 0 });
  const [finished, setFinished] = useState<{ winner: Cell; draw: boolean; line: number[] | null } | null>(null);

  const resetRound = useCallback((nextMode: Mode = mode) => {
    setMode(nextMode);
    setBoard(Array(9).fill(null));
    setXTurn(true);
    setFinished(null);
    sfx.click();
  }, [mode]);

  const applyMove = useCallback(
    (idx: number, mark: 'X' | 'O') => {
      setBoard((prev) => {
        if (prev[idx] || finished) return prev;
        const next = [...prev];
        next[idx] = mark;

        const { winner, line } = evaluateWinner(next);
        if (winner) {
          setFinished({ winner, draw: false, line });
          setSessionScore((s) => ({
            ...s,
            x: winner === 'X' ? s.x + 1 : s.x,
            o: winner === 'O' ? s.o + 1 : s.o,
          }));
          if (mode !== 'local') {
            onRecordResult(winner === 'X' ? 'win' : 'loss');
          }
          sfx.win();
        } else if (next.every(Boolean)) {
          setFinished({ winner: null, draw: true, line: null });
          setSessionScore((s) => ({ ...s, draws: s.draws + 1 }));
          if (mode !== 'local') {
            onRecordResult('draw');
          }
          sfx.match();
        } else {
          setXTurn(mark === 'O');
          sfx.place();
        }
        return next;
      });
    },
    [finished, mode, onRecordResult]
  );

  // Computer move
  useEffect(() => {
    if (mode !== 'local' && !xTurn && !finished) {
      const id = window.setTimeout(() => {
        const move = chooseBestMove(board, mode === 'hard');
        if (move >= 0) applyMove(move, 'O');
      }, 420);
      return () => window.clearTimeout(id);
    }
  }, [applyMove, board, finished, mode, xTurn]);

  const handleCellClick = (idx: number) => {
    if (finished || board[idx]) return;
    if (mode !== 'local' && !xTurn) return;
    applyMove(idx, xTurn ? 'X' : 'O');
  };

  const statusText = finished
    ? finished.draw
      ? 'Round ended in a draw.'
      : mode === 'local'
      ? `Player ${finished.winner} wins this round.`
      : finished.winner === 'X'
      ? 'You won this round!'
      : 'Computer wins this round.'
    : mode === 'local'
    ? `Player ${xTurn ? 'X' : 'O'} to move.`
    : xTurn
    ? 'Your turn (X).'
    : 'Computer is thinking...';

  return (
    <GameShell
      game={game}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onNavigate={onNavigate}
      pattern="grid"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-1 items-start gap-8 md:grid-cols-[minmax(0,440px)_1fr]">
        {/* Chalk-slate 3x3 grid */}
        <div className="relative mx-auto aspect-square w-full max-w-[440px] overflow-hidden rounded-2xl border-2 border-[#C88A2E]/35 bg-[#121D19] p-5 shadow-2xl">
          <div className="grid h-full w-full grid-cols-3 grid-rows-3">
            {board.map((cell, idx) => {
              const col = idx % 3;
              const row = Math.floor(idx / 3);
              const borderR = col < 2 ? 'border-r-2 border-r-[#F6F1E7]/22' : '';
              const borderB = row < 2 ? 'border-b-2 border-b-[#F6F1E7]/22' : '';
              const isWinCell = finished?.line?.includes(idx);

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCellClick(idx)}
                  aria-label={`Cell ${idx + 1}${cell ? `, ${cell}` : ', empty'}`}
                  className={`flex items-center justify-center transition-colors hover:bg-[#F6F1E7]/5 ${borderR} ${borderB} ${
                    isWinCell ? 'bg-[#C88A2E]/12' : ''
                  }`}
                >
                  {cell === 'X' && (
                    <svg viewBox="0 0 64 64" className="h-16 w-16 sm:h-20 sm:w-20" aria-hidden="true">
                      <line x1="14" y1="14" x2="50" y2="50" stroke="#D89B3F" strokeWidth="6" strokeLinecap="round" />
                      <line x1="50" y1="14" x2="14" y2="50" stroke="#D89B3F" strokeWidth="6" strokeLinecap="round" />
                    </svg>
                  )}
                  {cell === 'O' && (
                    <svg viewBox="0 0 64 64" className="h-16 w-16 sm:h-20 sm:w-20" aria-hidden="true">
                      <circle cx="32" cy="32" r="20" fill="none" stroke="#F6F1E7" strokeWidth="5.5" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>

          {finished?.line && (
            <svg
              viewBox="0 0 300 300"
              className="pointer-events-none absolute inset-5 h-[calc(100%-2.5rem)] w-[calc(100%-2.5rem)]"
              aria-hidden="true"
            >
              {(() => {
                const [x1, y1] = cellCenter(finished.line[0]);
                const [x2, y2] = cellCenter(finished.line[2]);
                return (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#E7B562"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                );
              })()}
            </svg>
          )}
        </div>

        {/* Controls */}
        <aside className="flex flex-col gap-6 rounded-xl border border-[#F6F1E7]/12 bg-[#14231D]/90 p-6 backdrop-blur-sm">
          <div>
            <p className="mb-2 text-xs font-medium text-[#B8B3A6]">Opponent</p>
            <div className="flex flex-col gap-1 rounded-lg bg-[#0D1A15] p-1">
              {[
                { id: 'hard' as Mode, label: 'Unbeatable AI' },
                { id: 'easy' as Mode, label: 'Relaxed AI' },
                { id: 'local' as Mode, label: '2 Players Local' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => resetRound(m.id)}
                  className={`rounded-md px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    mode === m.id
                      ? 'bg-[#C88A2E] text-[#111A16]'
                      : 'text-[#C7C2B5] hover:text-[#F6F1E7]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <p className="font-display text-xl font-medium text-[#F6F1E7]" aria-live="polite">
            {statusText}
          </p>

          <div className="grid grid-cols-3 divide-x divide-[#F6F1E7]/12 border-y border-[#F6F1E7]/12 py-4">
            <div className="pr-3">
              <p className="text-xs text-[#AEA99C]">X Wins</p>
              <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#E7B562]">
                {sessionScore.x}
              </p>
            </div>
            <div className="px-3">
              <p className="text-xs text-[#AEA99C]">Draws</p>
              <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F6F1E7]">
                {sessionScore.draws}
              </p>
            </div>
            <div className="pl-3">
              <p className="text-xs text-[#AEA99C]">O Wins</p>
              <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F6F1E7]">
                {sessionScore.o}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#AEA99C] tabular-nums">
            Lifetime vs AI — Wins: {stats.tictactoeWins} · Draws: {stats.tictactoeDraws} · Losses: {stats.tictactoeLosses}
          </p>

          <button
            type="button"
            onClick={() => resetRound(mode)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#C88A2E] text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {finished ? 'Play Again' : 'Restart Round'}
          </button>
        </aside>
      </div>
    </GameShell>
  );
}
