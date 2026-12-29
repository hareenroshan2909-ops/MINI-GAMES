import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Bell,
  Compass,
  Crown,
  Feather,
  Flame,
  Gem,
  KeyRound,
  Lamp,
  Moon,
  RotateCcw,
  Shield,
  Star,
} from 'lucide-react';
import { GameShell } from '../../components/GameShell';
import { getGameById, type GameRoute } from '../../data/games';
import { sfx } from '../../lib/audio';
import { formatTime, type ParlorStats } from '../../lib/storage';

interface MemoryPageProps {
  stats: ParlorStats;
  soundOn: boolean;
  onToggleSound: () => void;
  onNavigate: (route: GameRoute) => void;
  onRecordWin: (sizeKey: string, moves: number) => void;
}

type DeckKey = '4x3' | '4x4' | '6x4';

interface DeckConfig {
  key: DeckKey;
  label: string;
  pairs: number;
  colsClass: string;
}

const DECKS: DeckConfig[] = [
  { key: '4x3', label: 'Quick (4×3)', pairs: 6, colsClass: 'grid-cols-4' },
  { key: '4x4', label: 'Classic (4×4)', pairs: 8, colsClass: 'grid-cols-4' },
  { key: '6x4', label: 'Master (6×4)', pairs: 12, colsClass: 'grid-cols-4 sm:grid-cols-6' },
];

const EMBLEMS = [
  { id: 'crown', label: 'Crown', Icon: Crown, color: '#9C6B19' },
  { id: 'compass', label: 'Compass', Icon: Compass, color: '#1F5642' },
  { id: 'key', label: 'Key', Icon: KeyRound, color: '#7D4E2D' },
  { id: 'anchor', label: 'Anchor', Icon: Anchor, color: '#27435A' },
  { id: 'gem', label: 'Gem', Icon: Gem, color: '#8F2E2B' },
  { id: 'bell', label: 'Bell', Icon: Bell, color: '#A1711B' },
  { id: 'feather', label: 'Quill', Icon: Feather, color: '#3F4B43' },
  { id: 'moon', label: 'Moon', Icon: Moon, color: '#36415E' },
  { id: 'star', label: 'Star', Icon: Star, color: '#B07419' },
  { id: 'shield', label: 'Shield', Icon: Shield, color: '#1E4D3B' },
  { id: 'flame', label: 'Flame', Icon: Flame, color: '#A84122' },
  { id: 'lamp', label: 'Lamp', Icon: Lamp, color: '#6E5020' },
];

interface CardItem {
  uid: string;
  emblemId: string;
  matched: boolean;
}

function buildDeck(pairs: number): CardItem[] {
  const chosen = EMBLEMS.slice(0, pairs);
  const items: CardItem[] = [];
  chosen.forEach((emblem) => {
    items.push({ uid: `${emblem.id}-a`, emblemId: emblem.id, matched: false });
    items.push({ uid: `${emblem.id}-b`, emblemId: emblem.id, matched: false });
  });
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function MemoryPage({
  stats,
  soundOn,
  onToggleSound,
  onNavigate,
  onRecordWin,
}: MemoryPageProps) {
  const game = getGameById('memory');

  const [deckKey, setDeckKey] = useState<DeckKey>('4x4');
  const currentDeck = DECKS.find((d) => d.key === deckKey) ?? DECKS[1];

  const [cards, setCards] = useState<CardItem[]>(() => buildDeck(DECKS[1].pairs));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const timerRef = useRef<number | null>(null);

  const resetDeck = useCallback((nextKey: DeckKey = deckKey) => {
    const cfg = DECKS.find((d) => d.key === nextKey) ?? DECKS[1];
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setDeckKey(nextKey);
    setCards(buildDeck(cfg.pairs));
    setFlipped([]);
    setLocked(false);
    setMoves(0);
    setStreak(0);
    setSeconds(0);
    setStarted(false);
    setWon(false);
    sfx.click();
  }, [deckKey]);

  useEffect(() => {
    if (!started || won) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, won]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCardClick = (index: number) => {
    if (locked || won) return;
    if (cards[index].matched || flipped.includes(index)) return;
    if (!started) setStarted(true);

    sfx.flip();
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const [firstIdx, secondIdx] = nextFlipped;
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (cards[firstIdx].emblemId === cards[secondIdx].emblemId) {
        const updated = cards.map((card, i) =>
          i === firstIdx || i === secondIdx ? { ...card, matched: true } : card
        );
        setCards(updated);
        setFlipped([]);
        setStreak((s) => s + 1);
        sfx.match();

        if (updated.every((c) => c.matched)) {
          setWon(true);
          sfx.win();
          onRecordWin(deckKey, nextMoves);
        }
      } else {
        setLocked(true);
        setStreak(0);
        timerRef.current = window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  const matchedPairs = cards.filter((c) => c.matched).length / 2;
  const bestMoves = stats.memoryBestMoves[deckKey];

  return (
    <GameShell
      game={game}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onNavigate={onNavigate}
      pattern="felt"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_300px]">
        {/* Card table */}
        <div>
          <div className="rounded-2xl border border-[#C88A2E]/25 bg-[#12261E]/80 p-4 shadow-2xl sm:p-6">
            <div className={`grid ${currentDeck.colsClass} gap-3 sm:gap-4`}>
              {cards.map((card, idx) => {
                const isFlipped = card.matched || flipped.includes(idx);
                const emblem = EMBLEMS.find((e) => e.id === card.emblemId) ?? EMBLEMS[0];
                const { Icon } = emblem;

                return (
                  <button
                    key={card.uid}
                    type="button"
                    onClick={() => handleCardClick(idx)}
                    aria-label={isFlipped ? `${emblem.label} card` : 'Face-down card'}
                    className="card-perspective aspect-[3/4] w-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D89B3F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12261E]"
                  >
                    <div
                      className={`card-inner relative h-full w-full ${
                        isFlipped ? 'is-flipped' : ''
                      }`}
                    >
                      {/* Card back: forest green with gold foil diamond */}
                      <div className="card-face absolute inset-0 flex items-center justify-center rounded-xl border-2 border-[#C88A2E]/70 bg-[#153428] p-2 shadow-md transition-colors hover:border-[#E5BC6E]">
                        <div className="flex h-full w-full items-center justify-center rounded-lg border border-[#C88A2E]/40">
                          <svg
                            viewBox="0 0 40 40"
                            className="h-7 w-7 text-[#C88A2E]/75"
                            aria-hidden="true"
                          >
                            <polygon
                              points="20,4 36,20 20,36 4,20"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                            />
                            <circle cx="20" cy="20" r="3" fill="currentColor" />
                          </svg>
                        </div>
                      </div>

                      {/* Card front: warm ivory emblem */}
                      <div
                        className={`card-face card-face-back absolute inset-0 flex flex-col items-center justify-center rounded-xl border-2 p-2 shadow-md ${
                          card.matched
                            ? 'border-[#C88A2E] bg-[#ECE3CE]'
                            : 'border-[#D7CBB0] bg-[#F7F2E7]'
                        }`}
                      >
                        <Icon
                          className="h-7 w-7 sm:h-9 sm:w-9"
                          style={{ color: emblem.color }}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span className="mt-2 text-[11px] font-medium text-[#3C372F]">
                          {emblem.label}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {won && (
            <div
              aria-live="polite"
              className="mt-5 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#C88A2E]/60 bg-[#173026] p-5 sm:flex-row sm:items-center"
            >
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#E7B562]">
                  All Pairs Matched!
                </h2>
                <p className="mt-1 text-sm text-[#D5CFC2]">
                  Cleared in <span className="font-mono tabular-nums">{moves}</span> moves ({formatTime(seconds)}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => resetDeck(deckKey)}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#C88A2E] px-5 text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <aside className="flex flex-col gap-5 rounded-xl border border-[#F6F1E7]/12 bg-[#14231D]/90 p-6 backdrop-blur-sm">
          <div>
            <p className="mb-2 text-xs font-medium text-[#B8B3A6]">Table Size</p>
            <div className="flex flex-col gap-1 rounded-lg bg-[#0D1A15] p-1">
              {DECKS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => resetDeck(d.key)}
                  className={`rounded-md px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    deckKey === d.key
                      ? 'bg-[#C88A2E] text-[#111A16]'
                      : 'text-[#C7C2B5] hover:text-[#F6F1E7]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-y-4 divide-x divide-[#F6F1E7]/10 border-y border-[#F6F1E7]/10 py-4">
            <div className="pr-3">
              <p className="text-xs text-[#AEA99C]">Pairs</p>
              <p className="mt-1 font-mono text-xl font-medium tabular-nums text-[#F6F1E7]">
                {matchedPairs}/{currentDeck.pairs}
              </p>
            </div>
            <div className="pl-4">
              <p className="text-xs text-[#AEA99C]">Moves</p>
              <p className="mt-1 font-mono text-xl font-medium tabular-nums text-[#F6F1E7]">
                {moves}
              </p>
            </div>
            <div className="pr-3">
              <p className="text-xs text-[#AEA99C]">Time</p>
              <p className="mt-1 font-mono text-xl font-medium tabular-nums text-[#F6F1E7]">
                {formatTime(seconds)}
              </p>
            </div>
            <div className="pl-4">
              <p className="text-xs text-[#AEA99C]">Best Moves</p>
              <p className="mt-1 font-mono text-xl font-medium tabular-nums text-[#E7B562]">
                {bestMoves ?? '--'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#C7C2B5]">
            <span>Current Streak</span>
            <span className="font-mono font-semibold tabular-nums text-[#F6F1E7]">
              {streak}
            </span>
          </div>

          <button
            type="button"
            onClick={() => resetDeck(deckKey)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#C88A2E] text-xs font-semibold text-[#111A16] hover:bg-[#D89B3F]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Shuffle New Deck
          </button>
        </aside>
      </div>
    </GameShell>
  );
}
