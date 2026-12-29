import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { GameShell } from '../../components/GameShell';
import { getGameById, type GameRoute } from '../../data/games';
import { sfx } from '../../lib/audio';
import type { ParlorStats } from '../../lib/storage';

interface SnakesLaddersPageProps {
  stats: ParlorStats;
  soundOn: boolean;
  onToggleSound: () => void;
  onNavigate: (route: GameRoute) => void;
  onRecordResult: (playerWon: boolean) => void;
}

type Mode = 'cpu' | 'local';

interface PlayerState {
  name: string;
  pos: number;
  color: string;
  accent: string;
  short: string;
}

const LADDERS: Record<number, number> = {
  4: 25,
  13: 46,
  27: 53,
  33: 49,
  42: 63,
  50: 69,
  62: 81,
  74: 92,
};

const SNAKES: Record<number, number> = {
  99: 41,
  94: 75,
  89: 51,
  76: 58,
  66: 45,
  54: 31,
  40: 3,
  24: 5,
};

// Returns center coordinates in SVG 0..1000 space for a 10x10 serpentine board
function getSquareCenter(sq: number): { x: number; y: number } {
  const zero = sq - 1;
  const rowFromBottom = Math.floor(zero / 10);
  const colInRow = zero % 10;
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const rowFromTop = 9 - rowFromBottom;
  return {
    x: col * 100 + 50,
    y: rowFromTop * 100 + 50,
  };
}

// Ordered array of square numbers rendered top-to-bottom, left-to-right
function buildBoardSquares(): number[] {
  const squares: number[] = [];
  for (let rowFromTop = 0; rowFromTop < 10; rowFromTop++) {
    const rowFromBottom = 9 - rowFromTop;
    for (let col = 0; col < 10; col++) {
      const colInRow = rowFromBottom % 2 === 0 ? col : 9 - col;
      squares.push(rowFromBottom * 10 + colInRow + 1);
    }
  }
  return squares;
}

const BOARD_SQUARES = buildBoardSquares();

function DieFace({ value, rolling }: { value: number; rolling: boolean }) {
  const pips: Record<number, [number, number][]> = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
  };

  return (
    <svg
      viewBox="0 0 100 100"
      className={`h-20 w-20 rounded-2xl shadow-lg ${rolling ? 'animate-dice-tumble' : ''}`}
      aria-label={`Die showing ${value}`}
    >
      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="18"
        fill="#F6F1E7"
        stroke="#C88A2E"
        strokeWidth="3"
      />
      {(pips[value] ?? pips[1]).map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="9" fill="#1C2823" />
      ))}
    </svg>
  );
}

function LadderSvg({ from, to }: { from: number; to: number }) {
  const start = getSquareCenter(from);
  const end = getSquareCenter(to);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * 14;
  const ny = (dx / len) * 14;
  const rungCount = Math.max(3, Math.floor(len / 44));

  return (
    <g opacity="0.92">
      {/* Subtle drop shadow */}
      <line
        x1={start.x + nx + 2}
        y1={start.y + ny + 4}
        x2={end.x + nx + 2}
        y2={end.y + ny + 4}
        stroke="#0F1B16"
        strokeOpacity="0.28"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <line
        x1={start.x - nx + 2}
        y1={start.y - ny + 4}
        x2={end.x - nx + 2}
        y2={end.y - ny + 4}
        stroke="#0F1B16"
        strokeOpacity="0.28"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {/* Rungs */}
      {Array.from({ length: rungCount }, (_, i) => {
        const t = (i + 0.5) / rungCount;
        const rx = start.x + dx * t;
        const ry = start.y + dy * t;
        return (
          <line
            key={i}
            x1={rx + nx}
            y1={ry + ny}
            x2={rx - nx}
            y2={ry - ny}
            stroke="#E5BC6E"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        );
      })}
      {/* Rails */}
      <line
        x1={start.x + nx}
        y1={start.y + ny}
        x2={end.x + nx}
        y2={end.y + ny}
        stroke="#9B6620"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <line
        x1={start.x - nx}
        y1={start.y - ny}
        x2={end.x - nx}
        y2={end.y - ny}
        stroke="#9B6620"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <line
        x1={start.x + nx}
        y1={start.y + ny}
        x2={end.x + nx}
        y2={end.y + ny}
        stroke="#C88A2E"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <line
        x1={start.x - nx}
        y1={start.y - ny}
        x2={end.x - nx}
        y2={end.y - ny}
        stroke="#C88A2E"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </g>
  );
}

function SnakeSvg({ head, tail, variant }: { head: number; tail: number; variant: number }) {
  const start = getSquareCenter(head);
  const end = getSquareCenter(tail);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  const px = -dy / len;
  const py = dx / len;
  const curveAmp = Math.min(72, len * 0.22) * (variant % 2 === 0 ? 1 : -1);

  const c1x = start.x + dx * 0.3 + px * curveAmp;
  const c1y = start.y + dy * 0.3 + py * curveAmp;
  const c2x = start.x + dx * 0.7 - px * curveAmp;
  const c2y = start.y + dy * 0.7 - py * curveAmp;

  const d = `M ${start.x} ${start.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${end.x} ${end.y}`;
  const isCrimson = variant % 2 === 0;
  const bodyColor = isCrimson ? '#9E342E' : '#1E5B45';
  const stripeColor = isCrimson ? '#DC8A65' : '#65A98A';

  return (
    <g opacity="0.93">
      {/* Shadow */}
      <path
        d={d}
        transform="translate(3, 5)"
        fill="none"
        stroke="#0A1410"
        strokeOpacity="0.28"
        strokeWidth="22"
        strokeLinecap="round"
      />
      {/* Body */}
      <path
        d={d}
        fill="none"
        stroke={bodyColor}
        strokeWidth="19"
        strokeLinecap="round"
      />
      {/* Pattern stripe */}
      <path
        d={d}
        fill="none"
        stroke={stripeColor}
        strokeWidth="6.5"
        strokeDasharray="10 18"
        strokeLinecap="round"
      />
      {/* Head */}
      <circle cx={start.x} cy={start.y} r="16" fill={bodyColor} stroke="#F6F1E7" strokeWidth="2.5" />
      <circle cx={start.x - 5} cy={start.y - 4} r="3" fill="#F6F1E7" />
      <circle cx={start.x + 5} cy={start.y - 4} r="3" fill="#F6F1E7" />
      <circle cx={start.x - 5} cy={start.y - 4} r="1.4" fill="#111A16" />
      <circle cx={start.x + 5} cy={start.y - 4} r="1.4" fill="#111A16" />
      {/* Tail tip */}
      <circle cx={end.x} cy={end.y} r="5" fill={bodyColor} />
    </g>
  );
}

export function SnakesLaddersPage({
  stats,
  soundOn,
  onToggleSound,
  onNavigate,
  onRecordResult,
}: SnakesLaddersPageProps) {
  const game = getGameById('snakes-ladders');

  const [mode, setMode] = useState<Mode>('cpu');
  const [players, setPlayers] = useState<PlayerState[]>([
    { name: 'Player 1', pos: 0, color: '#D89B3F', accent: '#1B1A16', short: 'P1' },
    { name: 'Computer', pos: 0, color: '#B43C35', accent: '#F6F1E7', short: 'CPU' },
  ]);
  const [turn, setTurn] = useState<number>(0);
  const [dieValue, setDieValue] = useState<number>(6);
  const [rolling, setRolling] = useState(false);
  const [moving, setMoving] = useState(false);
  const [winner, setWinner] = useState<PlayerState | null>(null);
  const [log, setLog] = useState<string[]>([
    'Board set. Roll the die to enter square 1.',
  ]);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const resetGame = useCallback(
    (nextMode: Mode = mode) => {
      clearTimers();
      setMode(nextMode);
      setPlayers([
        { name: 'Player 1', pos: 0, color: '#D89B3F', accent: '#1B1A16', short: 'P1' },
        {
          name: nextMode === 'cpu' ? 'Computer' : 'Player 2',
          pos: 0,
          color: '#B43C35',
          accent: '#F6F1E7',
          short: nextMode === 'cpu' ? 'CPU' : 'P2',
        },
      ]);
      setTurn(0);
      setDieValue(6);
      setRolling(false);
      setMoving(false);
      setWinner(null);
      setLog(['New match started. Player 1 rolls first.']);
      sfx.click();
    },
    [clearTimers, mode]
  );

  const performRoll = useCallback(
    (activeIndex: number) => {
      if (rolling || moving || winner) return;
      setRolling(true);
      sfx.dice();

      const roll = Math.floor(Math.random() * 6) + 1;
      schedule(() => {
        setDieValue(roll);
        setRolling(false);
        setMoving(true);

        const mover = players[activeIndex];
        const target = mover.pos + roll;

        if (target > 100) {
          setLog((prev) => [
            `${mover.name} rolled ${roll} — needs exact ${100 - mover.pos} to finish.`,
            ...prev.slice(0, 7),
          ]);
          setMoving(false);
          const nextTurn = roll === 6 ? activeIndex : 1 - activeIndex;
          setTurn(nextTurn);
          return;
        }

        // Step-by-step hop animation
        const startPos = mover.pos;
        const steps = target - startPos;
        for (let i = 1; i <= steps; i++) {
          schedule(() => {
            const stepPos = startPos + i;
            setPlayers((prev) =>
              prev.map((p, idx) => (idx === activeIndex ? { ...p, pos: stepPos } : p))
            );
            sfx.step();
          }, i * 135);
        }

        schedule(() => {
          let finalPos = target;
          let eventText = `${mover.name} rolled ${roll} and moved to ${target}.`;

          if (LADDERS[target]) {
            const climbTo = LADDERS[target];
            finalPos = climbTo;
            eventText = `${mover.name} rolled ${roll}, climbed ladder ${target} → ${climbTo}!`;
            sfx.ladder();
            setPlayers((prev) =>
              prev.map((p, idx) => (idx === activeIndex ? { ...p, pos: climbTo } : p))
            );
          } else if (SNAKES[target]) {
            const dropTo = SNAKES[target];
            finalPos = dropTo;
            eventText = `${mover.name} rolled ${roll}, slid down snake ${target} → ${dropTo}.`;
            sfx.snake();
            setPlayers((prev) =>
              prev.map((p, idx) => (idx === activeIndex ? { ...p, pos: dropTo } : p))
            );
          }

          if (finalPos === 100) {
            setWinner({ ...mover, pos: 100 });
            setLog((prev) => [`${mover.name} reached 100 and won the match!`, ...prev.slice(0, 7)]);
            setMoving(false);
            sfx.win();
            onRecordResult(activeIndex === 0);
            return;
          }

          if (roll === 6) {
            eventText += ' Bonus roll!';
          }

          setLog((prev) => [eventText, ...prev.slice(0, 7)]);
          setMoving(false);
          setTurn(roll === 6 ? activeIndex : 1 - activeIndex);
        }, steps * 135 + 180);
      }, 420);
    },
    [moving, onRecordResult, players, rolling, schedule, winner]
  );

  // Automatic computer turn
  useEffect(() => {
    if (mode === 'cpu' && turn === 1 && !rolling && !moving && !winner) {
      const id = window.setTimeout(() => {
        performRoll(1);
      }, 720);
      return () => window.clearTimeout(id);
    }
  }, [mode, moving, performRoll, rolling, turn, winner]);

  const activePlayer = players[turn];
  const isCpuTurn = mode === 'cpu' && turn === 1;

  return (
    <GameShell
      game={game}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onNavigate={onNavigate}
      pattern="felt"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,640px)_1fr]">
        {/* Left: 10x10 Board */}
        <div className="relative mx-auto w-full max-w-[640px] overflow-hidden rounded-xl border-4 border-[#3E2A1C] bg-[#3E2A1C] p-1.5 shadow-2xl">
          <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#F5EFE2]">
            {/* Grid squares */}
            <div className="grid h-full w-full grid-cols-10 grid-rows-10">
              {BOARD_SQUARES.map((num, idx) => {
                const row = Math.floor(idx / 10);
                const col = idx % 10;
                const isAlt = (row + col) % 2 === 0;
                const isFinish = num === 100;
                const isLadderStart = Boolean(LADDERS[num]);
                const isSnakeHead = Boolean(SNAKES[num]);

                return (
                  <div
                    key={num}
                    className={`relative flex items-start justify-start border border-[#D8CEB8]/80 p-1 sm:p-1.5 ${
                      isFinish
                        ? 'bg-[#E5BC6E]'
                        : isAlt
                        ? 'bg-[#F8F3E8]'
                        : 'bg-[#E3ECD8]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[9px] font-semibold leading-none tabular-nums sm:text-[11px] ${
                        isFinish
                          ? 'text-[#1D160B]'
                          : isSnakeHead
                          ? 'text-[#8C2B26]'
                          : isLadderStart
                          ? 'text-[#8A5A12]'
                          : 'text-[#4F5951]'
                      }`}
                    >
                      {num}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* SVG Overlay: Ladders & Snakes */}
            <svg
              viewBox="0 0 1000 1000"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {Object.entries(LADDERS).map(([from, to]) => (
                <LadderSvg key={`l-${from}`} from={Number(from)} to={to} />
              ))}
              {Object.entries(SNAKES).map(([head, tail], idx) => (
                <SnakeSvg
                  key={`s-${head}`}
                  head={Number(head)}
                  tail={tail}
                  variant={idx}
                />
              ))}
            </svg>

            {/* Player pawns rendered over squares */}
            <svg
              viewBox="0 0 1000 1000"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {players.map((p, idx) => {
                if (p.pos <= 0) return null;
                const center = getSquareCenter(p.pos);
                const sameSquare = players[0].pos === players[1].pos;
                const offsetX = sameSquare ? (idx === 0 ? -18 : 18) : 0;
                const offsetY = sameSquare ? (idx === 0 ? -6 : 8) : 0;
                return (
                  <g
                    key={p.short}
                    transform={`translate(${center.x + offsetX}, ${center.y + offsetY})`}
                    style={{
                      transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    <circle cx="0" cy="6" r="22" fill="#0E1814" opacity="0.35" />
                    <circle
                      cx="0"
                      cy="0"
                      r="22"
                      fill={p.color}
                      stroke="#F6F1E7"
                      strokeWidth="4"
                    />
                    <text
                      x="0"
                      y="6"
                      textAnchor="middle"
                      fontSize="16"
                      fontWeight="700"
                      fill={p.accent}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {p.short}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Controls, Die, Standings, Log */}
        <aside className="flex flex-col gap-5 rounded-xl border border-[#F6F1E7]/12 bg-[#12261F]/90 p-6 backdrop-blur-sm">
          {/* Mode selector */}
          <div>
            <p className="mb-2 text-xs font-medium text-[#B8B3A6]">Players</p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0D1B16] p-1">
              <button
                type="button"
                onClick={() => resetGame('cpu')}
                className={`rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'cpu'
                    ? 'bg-[#C88A2E] text-[#111A16]'
                    : 'text-[#C7C2B5] hover:text-[#F6F1E7]'
                }`}
              >
                vs Computer
              </button>
              <button
                type="button"
                onClick={() => resetGame('local')}
                className={`rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'local'
                    ? 'bg-[#C88A2E] text-[#111A16]'
                    : 'text-[#C7C2B5] hover:text-[#F6F1E7]'
                }`}
              >
                2 Players
              </button>
            </div>
          </div>

          {/* Die & Roll action */}
          <div className="flex items-center justify-between gap-4 rounded-lg border border-[#F6F1E7]/12 bg-[#0E1E18] p-4">
            <DieFace value={dieValue} rolling={rolling} />
            <div className="flex flex-1 flex-col items-end gap-2">
              <p className="text-xs text-[#C7C2B5]">
                {winner ? (
                  <span className="font-semibold text-[#E7B562]">
                    {winner.name} Won!
                  </span>
                ) : (
                  <>
                    Turn: <span className="font-semibold text-[#F6F1E7]">{activePlayer.name}</span>
                  </>
                )}
              </p>
              {winner ? (
                <button
                  type="button"
                  onClick={() => resetGame(mode)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#C88A2E] px-5 text-sm font-semibold text-[#111A16] hover:bg-[#D89B3F] whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  Play Again
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => performRoll(turn)}
                  disabled={rolling || moving || isCpuTurn}
                  className="inline-flex h-11 items-center justify-center rounded-md bg-[#C88A2E] px-6 text-sm font-semibold text-[#111A16] transition-colors hover:bg-[#D89B3F] disabled:opacity-45 whitespace-nowrap"
                >
                  {rolling
                    ? 'Rolling...'
                    : isCpuTurn
                    ? 'Computer Turn'
                    : 'Roll Die'}
                </button>
              )}
            </div>
          </div>

          {/* Player positions */}
          <div className="divide-y divide-[#F6F1E7]/10 border-y border-[#F6F1E7]/10">
            {players.map((p, idx) => (
              <div key={p.short} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F6F1E7]/85 text-[10px] font-bold"
                    style={{ backgroundColor: p.color, color: p.accent }}
                  >
                    {p.short}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#F6F1E7]">
                      {p.name}
                    </p>
                    <p className="text-xs text-[#AEA99C]">
                      {turn === idx && !winner ? 'Active turn' : 'Waiting'}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-lg font-semibold tabular-nums text-[#F6F1E7]">
                  {p.pos === 0 ? 'Start' : `${p.pos}/100`}
                </span>
              </div>
            ))}
          </div>

          {/* Turn log */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-[#B8B3A6]">
              <span className="font-medium">Match Log</span>
              <span className="tabular-nums">
                Wins: {stats.snakesWins} / {stats.snakesPlayed}
              </span>
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[#D0CBBF]">
              {log.map((entry, i) => (
                <li
                  key={`${i}-${entry}`}
                  className={i === 0 ? 'font-medium text-[#F6F1E7]' : 'text-[#A8A397]'}
                >
                  {entry}
                </li>
              ))}
            </ul>
          </div>

          {/* Reset button */}
          <button
            type="button"
            onClick={() => resetGame(mode)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#F6F1E7]/18 text-xs font-semibold text-[#F6F1E7] hover:bg-[#F6F1E7]/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart Board
          </button>
        </aside>
      </div>
    </GameShell>
  );
}
