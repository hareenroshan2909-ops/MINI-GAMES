import type { ReactNode } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { GAMES, type GameEntry, type GameRoute } from '../data/games';

interface GameShellProps {
  game: GameEntry;
  soundOn: boolean;
  onToggleSound: () => void;
  onNavigate: (route: GameRoute) => void;
  children: ReactNode;
  pattern?: 'felt' | 'grid';
}

export function GameShell({
  game,
  soundOn,
  onToggleSound,
  onNavigate,
  children,
  pattern = 'felt',
}: GameShellProps) {
  const otherGames = GAMES.filter((g) => g.id !== game.id);

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-x-clip">
      {/* Full-bleed themed background image with contrast scrim */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        {game.image ? (
          <img
            src={game.image}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-40 scale-105"
          />
        ) : (
          <div className="h-full w-full bg-[#13211C]" />
        )}
        <div
          className={`absolute inset-0 bg-gradient-to-b ${game.backdropClass}`}
        />
        <div
          className={`absolute inset-0 ${
            pattern === 'grid' ? 'bg-chalk-grid opacity-70' : 'bg-felt-texture'
          }`}
        />
      </div>

      <div className="mx-auto max-w-6xl px-6 py-8 md:py-10 animate-view-enter">
        {/* Sub-header row with back link, game title, quiet metadata, sound button */}
        <div className="mb-8 flex flex-col gap-4 border-b border-[#F6F1E7]/12 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#D5CFC2] transition-colors hover:text-[#D89B3F] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Homepage
            </a>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F6F1E7] sm:text-4xl">
              {game.title}
            </h1>
            <p className="mt-1.5 text-sm text-[#C7C2B5]">
              <span>{game.categoryLabel}</span>
              <span aria-hidden="true" className="mx-2 text-[#C88A2E]">
                ·
              </span>
              <span>{game.players}</span>
              <span aria-hidden="true" className="mx-2 text-[#C88A2E]">
                ·
              </span>
              <span>{game.duration}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-md border border-[#F6F1E7]/20 bg-[#142921]/75 px-4 text-xs font-medium text-[#F6F1E7] transition-colors hover:bg-[#1C382D] sm:self-auto whitespace-nowrap shrink-0"
          >
            {soundOn ? (
              <>
                <Volume2 className="h-4 w-4 text-[#D89B3F]" aria-hidden="true" />
                Sound On
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-[#9CA39E]" aria-hidden="true" />
                Sound Off
              </>
            )}
          </button>
        </div>

        {/* Active game stage */}
        <main>{children}</main>

        {/* Bottom quick-switch strip to other static game pages */}
        <section
          aria-label="More games"
          className="mt-14 border-t border-[#F6F1E7]/12 pt-8"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-medium text-[#F6F1E7]">
              More Games in the Parlor
            </h2>
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="text-xs font-medium text-[#D89B3F] hover:underline whitespace-nowrap"
            >
              View all games
            </a>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {otherGames.map((item) => (
              <a
                key={item.id}
                href={`#/${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                className="group flex flex-col justify-between rounded-lg border border-[#F6F1E7]/12 bg-[#11221C]/80 px-4 py-3.5 transition-colors hover:border-[#C88A2E]/55 hover:bg-[#183128]/85"
              >
                <span className="font-display text-base font-medium text-[#F6F1E7] group-hover:text-[#E7B562] transition-colors">
                  {item.title}
                </span>
                <span className="mt-1 text-xs text-[#B6B1A4]">
                  {item.categoryLabel} · {item.players}
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
