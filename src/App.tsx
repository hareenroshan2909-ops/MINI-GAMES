import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { GAMES, parseHashRoute, type GameRoute } from './data/games';
import { Game2048Page } from './games/game2048/Game2048Page';
import { MemoryPage } from './games/memory/MemoryPage';
import { MinesweeperPage } from './games/minesweeper/MinesweeperPage';
import { SnakesLaddersPage } from './games/snakes/SnakesLaddersPage';
import { SudokuPage } from './games/sudoku/SudokuPage';
import { TicTacToePage } from './games/tictactoe/TicTacToePage';
import { isSoundEnabled, setSoundEnabled, sfx } from './lib/audio';
import { loadStats, updateStats, type ParlorStats } from './lib/storage';
import { HomePage } from './pages/HomePage';

export default function App() {
  const [route, setRoute] = useState<GameRoute>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : 'home'
  );
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [stats, setStats] = useState<ParlorStats>(() => loadStats());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: GameRoute, sectionId?: string) => {
    const targetHash = nextRoute === 'home' ? '#/' : `#/${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(nextRoute);
    sfx.click();

    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const playRandom = useCallback(() => {
    const pool = GAMES.filter((g) => g.id !== route);
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? GAMES[0];
    navigate(chosen.id);
  }, [navigate, route]);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      return next;
    });
  }, []);

  const resetAllStats = useCallback(() => {
    try {
      localStorage.removeItem('parlor_game_stats_v1');
    } catch {
      // ignore
    }
    setStats(loadStats());
    sfx.click();
  }, []);

  const handleSudokuWin = useCallback((difficulty: string, seconds: number) => {
    setStats(
      updateStats((prev) => {
        const best = prev.sudokuBestSeconds[difficulty];
        return {
          ...prev,
          sudokuSolved: prev.sudokuSolved + 1,
          sudokuBestSeconds: {
            ...prev.sudokuBestSeconds,
            [difficulty]: best ? Math.min(best, seconds) : seconds,
          },
        };
      })
    );
  }, []);

  const handleSnakesResult = useCallback((playerWon: boolean) => {
    setStats(
      updateStats((prev) => ({
        ...prev,
        snakesPlayed: prev.snakesPlayed + 1,
        snakesWins: prev.snakesWins + (playerWon ? 1 : 0),
      }))
    );
  }, []);

  const handleMemoryWin = useCallback((sizeKey: string, moves: number) => {
    setStats(
      updateStats((prev) => {
        const best = prev.memoryBestMoves[sizeKey];
        return {
          ...prev,
          memoryWins: prev.memoryWins + 1,
          memoryBestMoves: {
            ...prev.memoryBestMoves,
            [sizeKey]: best ? Math.min(best, moves) : moves,
          },
        };
      })
    );
  }, []);

  const handleTicTacToeResult = useCallback((outcome: 'win' | 'draw' | 'loss') => {
    setStats(
      updateStats((prev) => ({
        ...prev,
        tictactoeWins: prev.tictactoeWins + (outcome === 'win' ? 1 : 0),
        tictactoeDraws: prev.tictactoeDraws + (outcome === 'draw' ? 1 : 0),
        tictactoeLosses: prev.tictactoeLosses + (outcome === 'loss' ? 1 : 0),
      }))
    );
  }, []);

  const handle2048Best = useCallback((score: number) => {
    setStats(
      updateStats((prev) => ({
        ...prev,
        game2048Best: Math.max(prev.game2048Best, score),
      }))
    );
  }, []);

  const handleMinesweeperWin = useCallback((difficulty: string, seconds: number) => {
    setStats(
      updateStats((prev) => {
        const best = prev.minesweeperBestSeconds[difficulty];
        return {
          ...prev,
          minesweeperWins: prev.minesweeperWins + 1,
          minesweeperBestSeconds: {
            ...prev.minesweeperBestSeconds,
            [difficulty]: best ? Math.min(best, seconds) : seconds,
          },
        };
      })
    );
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        onPlayRandom={playRandom}
      />

      <div className="flex-1">
        {route === 'home' && <HomePage stats={stats} onNavigate={navigate} />}
        {route === 'sudoku' && (
          <SudokuPage
            stats={stats}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onNavigate={navigate}
            onRecordWin={handleSudokuWin}
          />
        )}
        {route === 'snakes-ladders' && (
          <SnakesLaddersPage
            stats={stats}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onNavigate={navigate}
            onRecordResult={handleSnakesResult}
          />
        )}
        {route === 'memory' && (
          <MemoryPage
            stats={stats}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onNavigate={navigate}
            onRecordWin={handleMemoryWin}
          />
        )}
        {route === 'tic-tac-toe' && (
          <TicTacToePage
            stats={stats}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onNavigate={navigate}
            onRecordResult={handleTicTacToeResult}
          />
        )}
        {route === '2048' && (
          <Game2048Page
            stats={stats}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onNavigate={navigate}
            onUpdateBest={handle2048Best}
          />
        )}
        {route === 'minesweeper' && (
          <MinesweeperPage
            stats={stats}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onNavigate={navigate}
            onRecordWin={handleMinesweeperWin}
          />
        )}
      </div>

      <Footer onNavigate={navigate} onResetStats={resetAllStats} />
    </div>
  );
}
