import { useState } from 'react';
import { GAMES, type GameRoute } from '../data/games';

interface FooterProps {
  onNavigate: (route: GameRoute) => void;
  onResetStats: () => void;
}

export function Footer({ onNavigate, onResetStats }: FooterProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <footer className="border-t border-[#F6F1E7]/10 bg-[#0B1914] text-[#C7C2B5]">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10 md:flex-row md:items-start md:justify-between">
        <div>
          <span className="font-display text-xl font-semibold text-[#F6F1E7]">
            Parlor
          </span>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#A8A397]">
            Classic tabletop and logic games crafted for calm, unhurried play. All best scores and wins are stored locally in your browser.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-10 gap-y-4">
          <div className="flex flex-col gap-2 text-sm">
            <span className="font-medium text-[#F6F1E7]">Games</span>
            <div className="grid grid-cols-2 gap-x-8 gap-y-1.5">
              {GAMES.map((game) => (
                <a
                  key={game.id}
                  href={`#/${game.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(game.id);
                  }}
                  className="text-[#A8A397] transition-colors hover:text-[#F6F1E7] whitespace-nowrap"
                >
                  {game.title}
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <span className="font-medium text-[#F6F1E7]">Records</span>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetStats();
                    setConfirmReset(false);
                  }}
                  className="rounded bg-[#B43C35] px-2.5 py-1 text-xs font-medium text-[#F6F1E7] hover:bg-[#C84942]"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded border border-[#F6F1E7]/20 px-2.5 py-1 text-xs text-[#D5CFC2] hover:bg-[#F6F1E7]/10"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-left text-xs text-[#A8A397] underline-offset-4 hover:text-[#F6F1E7] hover:underline whitespace-nowrap"
              >
                Reset saved scores
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-[#F6F1E7]/8">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 text-xs text-[#8D897F]">
          <span>© 2026 Parlor Games</span>
          <span>Offline-ready classic collection</span>
        </div>
      </div>
    </footer>
  );
}
