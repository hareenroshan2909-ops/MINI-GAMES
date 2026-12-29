import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  GAMES,
  HERO_PARLOR_IMAGE,
  type GameCategory,
  type GameRoute,
} from '../data/games';
import type { ParlorStats } from '../lib/storage';
import { TicTacToeArtwork } from '../components/TicTacToeArtwork';

interface HomePageProps {
  stats: ParlorStats;
  onNavigate: (route: GameRoute) => void;
}

const FILTER_TABS: { id: GameCategory; label: string }[] = [
  { id: 'all', label: 'All Games' },
  { id: 'board', label: 'Board' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'mini', label: 'Mini Games' },
];

export function HomePage({ stats, onNavigate }: HomePageProps) {
  const [filter, setFilter] = useState<GameCategory>('all');
  const [heroError, setHeroError] = useState(false);

  const featuredGames = GAMES.filter((g) => g.featured);
  const filteredGames =
    filter === 'all' ? GAMES : GAMES.filter((g) => g.category === filter);

  const totalWins =
    stats.snakesWins + stats.memoryWins + stats.tictactoeWins + stats.minesweeperWins;

  return (
    <main id="main-content" className="animate-view-enter">
      {/* Hero section with full-bleed parlor table photograph */}
      <section className="relative overflow-hidden border-b border-[#F6F1E7]/10">
        <div className="absolute inset-0 -z-10">
          {!heroError ? (
            <img
              src={HERO_PARLOR_IMAGE}
              alt="Emerald green felt games parlor table with wooden dice and warm brass lamp"
              width={1600}
              height={900}
              fetchPriority="high"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#163329] via-[#0F211B] to-[#0A1713]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1914]/94 via-[#0E2019]/80 to-[#0B1914]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F211B] via-transparent to-[#0B1914]/40" />
        </div>

        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28 lg:py-32">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#E7B562]">
              Six classic games · Ready to play in your browser
            </p>
            <h1
              className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#F6F1E7] sm:text-5xl lg:text-[3.75rem]"
              style={{ textWrap: 'balance' }}
            >
              A quiet parlor for timeless tabletop &amp; puzzle games.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#D8D3C7] sm:text-lg">
              Settle in with a fresh Sudoku grid, roll the dice on Snakes &amp; Ladders, or unwind with four handcrafted mini-games—each set on its own dedicated table with no accounts or clutter.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('sudoku')}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#C88A2E] px-6 text-sm font-semibold text-[#111A16] transition-colors hover:bg-[#D89B3F] whitespace-nowrap"
              >
                Play Sudoku
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href="#collection"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex h-12 items-center text-sm font-medium text-[#F6F1E7] underline underline-offset-8 decoration-[#F6F1E7]/35 transition-colors hover:decoration-[#D89B3F] whitespace-nowrap"
              >
                Explore all six games
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column parlor summary strip */}
      <section className="border-b border-[#F6F1E7]/10 bg-[#12261F]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-y divide-[#F6F1E7]/10 px-0 sm:grid-cols-4 sm:divide-y-0">
          <div className="px-6 py-6">
            <p className="text-xs text-[#AEA99C]">Games in Parlor</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F6F1E7]">
              {GAMES.length}
            </p>
          </div>
          <div className="px-6 py-6">
            <p className="text-xs text-[#AEA99C]">Sudokus Solved</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F6F1E7]">
              {stats.sudokuSolved}
            </p>
          </div>
          <div className="px-6 py-6">
            <p className="text-xs text-[#AEA99C]">Matches Won</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F6F1E7]">
              {totalWins}
            </p>
          </div>
          <div className="px-6 py-6">
            <p className="text-xs text-[#AEA99C]">Best 2048 Score</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F6F1E7]">
              {stats.game2048Best.toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      {/* Featured Tables: Sudoku & Snakes and Ladders */}
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#D89B3F]">Featured Tables</p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F6F1E7]">
              Signature Classics
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#B8B3A6]">
            Our two centerpiece rooms, built with tactile boards, clear rules, and dedicated soundscapes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {featuredGames.map((game) => (
            <a
              key={game.id}
              href={`#/${game.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(game.id);
              }}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#F6F1E7]/12 bg-[#142921] transition-colors hover:border-[#C88A2E]/60"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E1E18]">
                {game.image && (
                  <img
                    src={game.image}
                    alt={game.imageAlt ?? game.title}
                    width={800}
                    height={500}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#142921]/80 via-transparent to-transparent" />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 md:p-7">
                <div>
                  <p className="text-xs text-[#C7C2B5]">
                    <span>{game.categoryLabel}</span>
                    <span aria-hidden="true" className="mx-2 text-[#C88A2E]">·</span>
                    <span>{game.players}</span>
                    <span aria-hidden="true" className="mx-2 text-[#C88A2E]">·</span>
                    <span>{game.duration}</span>
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-[#F6F1E7] group-hover:text-[#E7B562] transition-colors">
                    {game.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#C7C2B5]">
                    {game.summary}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#E7B562]">
                  Open Game Page
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Complete Game Collection with filter tabs */}
      <section
        id="collection"
        className="border-t border-[#F6F1E7]/10 bg-[#0D1C17] bg-felt-texture py-16 md:py-20"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium text-[#D89B3F]">Complete Room Directory</p>
              <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F6F1E7]">
                All Games &amp; Mini Games
              </h2>
            </div>

            {/* Interactive filter tabs */}
            <div
              role="tablist"
              aria-label="Filter games by category"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#152B23] p-1 self-start md:self-auto"
            >
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    filter === tab.id
                      ? 'bg-[#C88A2E] text-[#111A16]'
                      : 'text-[#C7C2B5] hover:text-[#F6F1E7]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGames.map((game) => (
              <a
                key={game.id}
                href={`#/${game.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(game.id);
                }}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#F6F1E7]/10 bg-[#13261F] transition-colors hover:border-[#C88A2E]/55"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E1C17]">
                  {game.image ? (
                    <img
                      src={game.image}
                      alt={game.imageAlt ?? game.title}
                      width={640}
                      height={480}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <TicTacToeArtwork />
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-xs text-[#AEA99C]">
                      <span>{game.categoryLabel}</span>
                      <span aria-hidden="true" className="mx-1.5 text-[#C88A2E]">·</span>
                      <span>{game.players}</span>
                      <span aria-hidden="true" className="mx-1.5 text-[#C88A2E]">·</span>
                      <span>{game.duration}</span>
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-semibold text-[#F6F1E7] group-hover:text-[#E7B562] transition-colors">
                      {game.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#C2BDB0]">
                      {game.summary}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#F6F1E7]/8 pt-4 text-xs font-semibold text-[#E7B562]">
                    <span>Play Now</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
