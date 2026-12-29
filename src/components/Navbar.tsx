import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { GameRoute } from '../data/games';

interface NavbarProps {
  currentRoute: GameRoute;
  onNavigate: (route: GameRoute, sectionId?: string) => void;
  onPlayRandom: () => void;
}

const NAV_ITEMS: { label: string; route: GameRoute; sectionId?: string }[] = [
  { label: 'Home', route: 'home' },
  { label: 'Sudoku', route: 'sudoku' },
  { label: 'Snakes', route: 'snakes-ladders' },
  { label: 'Memory', route: 'memory' },
  { label: 'Mini Games', route: 'home', sectionId: 'collection' },
];

export function Navbar({ currentRoute, onNavigate, onPlayRandom }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (route: GameRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#F6F1E7]/10 bg-[#0F211B]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('home');
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#F6F1E7] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
        >
          Parlor
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#D5CFC2]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.sectionId === undefined && currentRoute === item.route;
            return (
              <a
                key={item.label}
                href={item.route === 'home' ? '#/' : `#/${item.route}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.route, item.sectionId);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#F6F1E7] ${
                  isActive
                    ? 'text-[#F6F1E7] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-[#D89B3F]'
                    : ''
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onPlayRandom();
            }}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#C88A2E] px-4 py-2 text-xs font-semibold text-[#131C18] whitespace-nowrap shrink-0 transition-colors hover:bg-[#D89B3F]"
          >
            Random Game
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#F6F1E7] md:hidden hover:bg-[#F6F1E7]/10"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-[#F6F1E7]/10 bg-[#0F211B] px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.label}
                href={item.route === 'home' ? '#/' : `#/${item.route}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.route, item.sectionId);
                }}
                className="flex h-11 items-center rounded-md px-3 text-sm font-medium text-[#E7E1D4] hover:bg-[#F6F1E7]/10"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onPlayRandom();
              }}
              className="mt-2 flex h-11 items-center justify-center rounded-md bg-[#C88A2E] px-4 text-sm font-semibold text-[#131C18] hover:bg-[#D89B3F]"
            >
              Random Game
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
