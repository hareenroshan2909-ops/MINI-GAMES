// Typed localStorage persistence for game best scores and stats

export interface ParlorStats {
  sudokuBestSeconds: Record<string, number>;
  sudokuSolved: number;
  snakesWins: number;
  snakesPlayed: number;
  memoryBestMoves: Record<string, number>;
  memoryWins: number;
  tictactoeWins: number;
  tictactoeDraws: number;
  tictactoeLosses: number;
  game2048Best: number;
  minesweeperBestSeconds: Record<string, number>;
  minesweeperWins: number;
}

const STATS_KEY = 'parlor_game_stats_v1';

const DEFAULT_STATS: ParlorStats = {
  sudokuBestSeconds: {},
  sudokuSolved: 0,
  snakesWins: 0,
  snakesPlayed: 0,
  memoryBestMoves: {},
  memoryWins: 0,
  tictactoeWins: 0,
  tictactoeDraws: 0,
  tictactoeLosses: 0,
  game2048Best: 0,
  minesweeperBestSeconds: {},
  minesweeperWins: 0,
};

export function loadStats(): ParlorStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return {...DEFAULT_STATS};
    const parsed = JSON.parse(raw) as Partial<ParlorStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      sudokuBestSeconds: parsed.sudokuBestSeconds ?? {},
      memoryBestMoves: parsed.memoryBestMoves ?? {},
      minesweeperBestSeconds: parsed.minesweeperBestSeconds ?? {},
    };
  } catch {
    return {...DEFAULT_STATS};
  }
}

export function updateStats(updater: (prev: ParlorStats) => ParlorStats): ParlorStats {
  const next = updater(loadStats());
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
