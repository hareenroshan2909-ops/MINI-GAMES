import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Eraser,
  Lightbulb,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { GameShell } from '../../components/GameShell';
import { getGameById, type GameRoute } from '../../data/games';
import { sfx } from '../../lib/audio';
import { formatTime, type ParlorStats } from '../../lib/storage';
import {
  findConflicts,
  generateSudoku,
  isBoardSolved,
  type SudokuDifficulty,
} from './generator';

interface SudokuPageProps {
  stats: ParlorStats;
  soundOn: boolean;
  onToggleSound: () => void;
  onNavigate: (route: GameRoute) => void;
  onRecordWin: (difficulty: SudokuDifficulty, seconds: number) => void;
}

interface HistoryEntry {
  board: number[][];
  notes: number[][][];
}

const DIFFICULTIES: { id: SudokuDifficulty; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

function createEmptyNotes(): number[][][] {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));
}

function cloneBoard(b: number[][]): number[][] {
  return b.map((row) => [...row]);
}

function cloneNotes(n: number[][][]): number[][][] {
  return n.map((row) => row.map((cell) => [...cell]));
}

export function SudokuPage({
  stats,
  soundOn,
  onToggleSound,
  onNavigate,
  onRecordWin,
}: SudokuPageProps) {
  const game = getGameById('sudoku');

  const [difficulty, setDifficulty] = useState<SudokuDifficulty>('easy');
  const [puzzle, setPuzzle] = useState(() => generateSudoku('easy'));
  const [board, setBoard] = useState<number[][]>(() => cloneBoard(puzzle.initial));
  const [notes, setNotes] = useState<number[][][]>(() => createEmptyNotes());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selected, setSelected] = useState<[number, number] | null>([0, 0]);
  const [notesMode, setNotesMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [solved, setSolved] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Select any open square and enter a number from 1 to 9.'
  );

  const startNewGame = useCallback((diff: SudokuDifficulty) => {
    const next = generateSudoku(diff);
    setDifficulty(diff);
    setPuzzle(next);
    setBoard(cloneBoard(next.initial));
    setNotes(createEmptyNotes());
    setHistory([]);
    setSelected([0, 0]);
    setMistakes(0);
    setHintsUsed(0);
    setSeconds(0);
    setPaused(false);
    setSolved(false);
    setNotesMode(false);
    setStatusMessage(`Fresh ${diff} grid ready.`);
    sfx.click();
  }, []);

  useEffect(() => {
    if (paused || solved) return;
    const id = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, solved]);

  const conflicts = useMemo(() => findConflicts(board), [board]);

  const digitCounts = useMemo(() => {
    const counts = Array(10).fill(0);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] > 0) counts[board[r][c]]++;
      }
    }
    return counts;
  }, [board]);

  const pushHistory = useCallback(() => {
    setHistory((prev) => [
      ...prev.slice(-29),
      { board: cloneBoard(board), notes: cloneNotes(notes) },
    ]);
  }, [board, notes]);

  const applyDigit = useCallback(
    (num: number) => {
      if (paused || solved || !selected) return;
      const [r, c] = selected;
      if (puzzle.initial[r][c] !== 0) {
        setStatusMessage('That clue is fixed on the board.');
        return;
      }

      if (notesMode) {
        pushHistory();
        const nextNotes = cloneNotes(notes);
        const cellNotes = nextNotes[r][c];
        const idx = cellNotes.indexOf(num);
        if (idx >= 0) {
          cellNotes.splice(idx, 1);
        } else {
          cellNotes.push(num);
          cellNotes.sort((a, b) => a - b);
        }
        setNotes(nextNotes);
        sfx.flip();
        return;
      }

      if (board[r][c] === num) return;

      pushHistory();
      const nextBoard = cloneBoard(board);
      nextBoard[r][c] = num;

      const nextNotes = cloneNotes(notes);
      nextNotes[r][c] = [];
      // Clear matching pencil note in same row/col/box when placing
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let i = 0; i < 9; i++) {
        nextNotes[r][i] = nextNotes[r][i].filter((n) => n !== num);
        nextNotes[i][c] = nextNotes[i][c].filter((n) => n !== num);
      }
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          nextNotes[br + dr][bc + dc] = nextNotes[br + dr][bc + dc].filter(
            (n) => n !== num
          );
        }
      }

      setBoard(nextBoard);
      setNotes(nextNotes);

      if (num !== puzzle.solution[r][c]) {
        setMistakes((m) => m + 1);
        setStatusMessage(`${num} conflicts with this puzzle's solution.`);
        sfx.error();
      } else {
        setStatusMessage(`Placed ${num}.`);
        sfx.place();
      }

      if (isBoardSolved(nextBoard, puzzle.solution)) {
        setSolved(true);
        setStatusMessage('Puzzle solved cleanly!');
        sfx.win();
        onRecordWin(difficulty, seconds);
      }
    },
    [board, difficulty, notes, notesMode, onRecordWin, paused, puzzle, pushHistory, seconds, selected, solved]
  );

  const eraseCell = useCallback(() => {
    if (paused || solved || !selected) return;
    const [r, c] = selected;
    if (puzzle.initial[r][c] !== 0) return;
    if (board[r][c] === 0 && notes[r][c].length === 0) return;
    pushHistory();
    const nextBoard = cloneBoard(board);
    nextBoard[r][c] = 0;
    const nextNotes = cloneNotes(notes);
    nextNotes[r][c] = [];
    setBoard(nextBoard);
    setNotes(nextNotes);
    sfx.click();
  }, [board, notes, paused, puzzle, pushHistory, selected, solved]);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || paused || solved) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev.board);
    setNotes(prev.notes);
    setStatusMessage('Undid last move.');
    sfx.click();
  }, [history, paused, solved]);

  const handleHint = useCallback(() => {
    if (paused || solved) return;
    let target = selected;
    if (!target || board[target[0]][target[1]] === puzzle.solution[target[0]][target[1]]) {
      // Find first empty or incorrect cell
      outer: for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (board[r][c] !== puzzle.solution[r][c]) {
            target = [r, c];
            break outer;
          }
        }
      }
    }
    if (!target) return;
    const [r, c] = target;
    pushHistory();
    const nextBoard = cloneBoard(board);
    nextBoard[r][c] = puzzle.solution[r][c];
    const nextNotes = cloneNotes(notes);
    nextNotes[r][c] = [];
    setBoard(nextBoard);
    setNotes(nextNotes);
    setSelected([r, c]);
    setHintsUsed((h) => h + 1);
    setStatusMessage(`Hint filled row ${r + 1}, column ${c + 1}.`);
    sfx.match();

    if (isBoardSolved(nextBoard, puzzle.solution)) {
      setSolved(true);
      setStatusMessage('Puzzle solved!');
      sfx.win();
      onRecordWin(difficulty, seconds);
    }
  }, [board, difficulty, notes, onRecordWin, paused, puzzle, pushHistory, seconds, selected, solved]);

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (paused || solved) return;
      if (e.key >= '1' && e.key <= '9') {
        applyDigit(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        eraseCell();
      } else if (e.key.toLowerCase() === 'n') {
        setNotesMode((m) => !m);
      } else if (selected) {
        const [r, c] = selected;
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelected([(r + 8) % 9, c]);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelected([(r + 1) % 9, c]);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setSelected([r, (c + 8) % 9]);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          setSelected([r, (c + 1) % 9]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyDigit, eraseCell, paused, selected, solved]);

  const selectedValue = selected ? board[selected[0]][selected[1]] : 0;
  const bestTime = stats.sudokuBestSeconds[difficulty];

  return (
    <GameShell
      game={game}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onNavigate={onNavigate}
      pattern="grid"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,560px)_1fr]">
        {/* Left: Warm ivory Sudoku grid */}
        <div className="relative mx-auto w-full max-w-[560px]">
          <div className="overflow-hidden rounded-xl border-2 border-[#3E3125] bg-[#F6F1E7] p-2 shadow-2xl sm:p-3">
            <div
              role="grid"
              aria-label="Sudoku 9 by 9 grid"
              className={`grid aspect-square w-full grid-cols-9 border-2 border-[#2A211A] bg-[#F6F1E7] select-none transition-opacity ${
                paused ? 'opacity-20 blur-sm' : 'opacity-100'
              }`}
            >
              {board.map((row, r) =>
                row.map((val, c) => {
                  const isGiven = puzzle.initial[r][c] !== 0;
                  const isSelected = selected && selected[0] === r && selected[1] === c;
                  const isSameRowCol =
                    selected && (selected[0] === r || selected[1] === c);
                  const isSameBox =
                    selected &&
                    Math.floor(selected[0] / 3) === Math.floor(r / 3) &&
                    Math.floor(selected[1] / 3) === Math.floor(c / 3);
                  const isSameDigit = val !== 0 && val === selectedValue;
                  const isConflict = conflicts.has(`${r},${c}`);
                  const isWrong = !isGiven && val !== 0 && val !== puzzle.solution[r][c];
                  const cellNotes = notes[r][c];

                  const borderRight =
                    c === 8
                      ? ''
                      : c % 3 === 2
                      ? 'border-r-2 border-r-[#2A211A]'
                      : 'border-r border-r-[#CBBFA8]';
                  const borderBottom =
                    r === 8
                      ? ''
                      : r % 3 === 2
                      ? 'border-b-2 border-b-[#2A211A]'
                      : 'border-b border-b-[#CBBFA8]';

                  let bgClass = 'bg-[#FBF8F1] hover:bg-[#EFE7D5]';
                  if (isSameRowCol || isSameBox) bgClass = 'bg-[#ECE4D2]';
                  if (isSameDigit) bgClass = 'bg-[#DECFA8]';
                  if (isSelected) bgClass = 'bg-[#D3B06C]/70';
                  if (isConflict || isWrong) {
                    bgClass = isSelected ? 'bg-[#E5B8B4]' : 'bg-[#F3D8D5]';
                  }

                  let textClass = 'text-[#1E3B2F] font-semibold';
                  if (isGiven) textClass = 'text-[#1D1A16] font-bold';
                  if (isConflict || isWrong) textClass = 'text-[#9F2922] font-bold';

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => setSelected([r, c])}
                      aria-label={`Row ${r + 1}, Column ${c + 1}${
                        val ? `, value ${val}` : ', empty'
                      }${isGiven ? ' (clue)' : ''}`}
                      className={`relative flex aspect-square items-center justify-center transition-colors focus:z-10 ${borderRight} ${borderBottom} ${bgClass} ${textClass}`}
                    >
                      {val !== 0 ? (
                        <span className="font-mono text-lg sm:text-2xl tabular-nums leading-none">
                          {val}
                        </span>
                      ) : cellNotes.length > 0 ? (
                        <span className="grid h-full w-full grid-cols-3 grid-rows-3 p-0.5 text-[9px] font-medium leading-none text-[#5F584D] sm:text-[10px]">
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                            <span
                              key={n}
                              className="flex items-center justify-center tabular-nums"
                            >
                              {cellNotes.includes(n) ? n : ''}
                            </span>
                          ))}
                        </span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {paused && !solved && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-[#13201B]/80 backdrop-blur-sm">
              <p className="font-display text-2xl font-semibold text-[#F6F1E7]">
                Game Paused
              </p>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-md bg-[#C88A2E] px-5 text-sm font-semibold text-[#111A16] hover:bg-[#D89B3F]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Resume Puzzle
              </button>
            </div>
          )}

          {solved && (
            <div className="mt-4 rounded-xl border border-[#C88A2E]/60 bg-[#173026] p-5 text-[#F6F1E7]">
              <h2 className="font-display text-2xl font-semibold text-[#E7B562]">
                Well Solved!
              </h2>
              <p className="mt-1 text-sm text-[#D5CFC2]">
                Completed <span className="capitalize">{difficulty}</span> Sudoku in{' '}
                <span className="font-mono tabular-nums">{formatTime(seconds)}</span> with{' '}
                <span className="font-mono tabular-nums">{mistakes}</span> mistake
                {mistakes === 1 ? '' : 's'} and{' '}
                <span className="font-mono tabular-nums">{hintsUsed}</span> hint
                {hintsUsed === 1 ? '' : 's'}.
              </p>
              <button
                type="button"
                onClick={() => startNewGame(difficulty)}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-[#C88A2E] px-5 text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Right: Controls, stats, number pad */}
        <aside className="flex flex-col gap-6 rounded-xl border border-[#F6F1E7]/12 bg-[#14231D]/88 p-6 backdrop-blur-sm">
          {/* Difficulty selector */}
          <div>
            <p className="mb-2 text-xs font-medium text-[#B8B3A6]">Difficulty</p>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0E1915] p-1">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => startNewGame(d.id)}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    difficulty === d.id
                      ? 'bg-[#C88A2E] text-[#111A16]'
                      : 'text-[#C7C2B5] hover:text-[#F6F1E7]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Key metrics strip */}
          <div className="grid grid-cols-3 divide-x divide-[#F6F1E7]/12 border-y border-[#F6F1E7]/12 py-4">
            <div className="pr-3">
              <p className="text-xs text-[#AEA99C]">Time</p>
              <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#F6F1E7]">
                {formatTime(seconds)}
              </p>
            </div>
            <div className="px-3">
              <p className="text-xs text-[#AEA99C]">Mistakes</p>
              <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#F6F1E7]">
                {mistakes}
              </p>
            </div>
            <div className="pl-3">
              <p className="text-xs text-[#AEA99C]">Best</p>
              <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#E7B562]">
                {bestTime ? formatTime(bestTime) : '--:--'}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
            <button
              type="button"
              onClick={() => setNotesMode((m) => !m)}
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-md border text-xs font-semibold transition-colors ${
                notesMode
                  ? 'border-[#C88A2E] bg-[#C88A2E] text-[#111A16]'
                  : 'border-[#F6F1E7]/16 bg-[#1A2F27] text-[#F6F1E7] hover:bg-[#223C32]'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Notes: {notesMode ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0 || paused || solved}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#F6F1E7]/16 bg-[#1A2F27] text-xs font-semibold text-[#F6F1E7] transition-colors hover:bg-[#223C32] disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              onClick={eraseCell}
              disabled={paused || solved}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#F6F1E7]/16 bg-[#1A2F27] text-xs font-semibold text-[#F6F1E7] transition-colors hover:bg-[#223C32] disabled:opacity-40"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              Erase
            </button>
            <button
              type="button"
              onClick={handleHint}
              disabled={paused || solved}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#F6F1E7]/16 bg-[#1A2F27] text-xs font-semibold text-[#E7B562] transition-colors hover:bg-[#223C32] disabled:opacity-40"
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              Hint
            </button>
          </div>

          {/* Number pad */}
          <div>
            <p className="mb-2 text-xs font-medium text-[#B8B3A6]">Number Pad</p>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                const remaining = 9 - digitCounts[num];
                const isComplete = remaining <= 0;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => applyDigit(num)}
                    disabled={paused || solved}
                    className={`flex h-12 flex-col items-center justify-center rounded-lg border transition-colors ${
                      isComplete
                        ? 'border-[#F6F1E7]/8 bg-[#0E1915]/60 text-[#6F7570]'
                        : 'border-[#F6F1E7]/16 bg-[#F6F1E7] text-[#18211D] hover:bg-[#E7D8B6]'
                    }`}
                  >
                    <span className="font-mono text-lg font-semibold leading-none tabular-nums">
                      {num}
                    </span>
                    <span className="mt-0.5 text-[10px] opacity-70 tabular-nums">
                      {isComplete ? 'Done' : `${remaining} left`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pause & New game */}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              disabled={solved}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md border border-[#F6F1E7]/20 text-xs font-semibold text-[#F6F1E7] hover:bg-[#F6F1E7]/10 disabled:opacity-40"
            >
              {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() => startNewGame(difficulty)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#C88A2E] text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New Puzzle
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[#B8B3A6]" aria-live="polite">
            {statusMessage}
          </p>
        </aside>
      </div>
    </GameShell>
  );
}
