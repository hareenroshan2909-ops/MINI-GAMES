export type SudokuDifficulty = 'easy' | 'medium' | 'hard';

export interface SudokuPuzzle {
  initial: number[][];
  solution: number[][];
  difficulty: SudokuDifficulty;
}

const CLUES_BY_DIFFICULTY: Record<SudokuDifficulty, number> = {
  easy: 42,
  medium: 34,
  hard: 27,
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isValid(board: number[][], row: number, col: number, num: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === num || board[i][col] === num) return false;
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (board[boxRow + r][boxCol + c] === num) return false;
    }
  }
  return true;
}

function fillBoard(board: number[][]): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        const candidates = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (const num of candidates) {
          if (isValid(board, row, col, num)) {
            board[row][col] = num;
            if (fillBoard(board)) return true;
            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function cloneBoard(board: number[][]): number[][] {
  return board.map((row) => [...row]);
}

function countSolutions(board: number[][], limit = 2): number {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        let count = 0;
        for (let num = 1; num <= 9; num++) {
          if (isValid(board, row, col, num)) {
            board[row][col] = num;
            count += countSolutions(board, limit - count);
            board[row][col] = 0;
            if (count >= limit) return count;
          }
        }
        return count;
      }
    }
  }
  return 1;
}

export function generateSudoku(difficulty: SudokuDifficulty): SudokuPuzzle {
  const solution = Array.from({ length: 9 }, () => Array(9).fill(0));
  fillBoard(solution);

  const initial = cloneBoard(solution);
  const targetClues = CLUES_BY_DIFFICULTY[difficulty];
  const positions = shuffle(Array.from({ length: 81 }, (_, i) => i));

  let remaining = 81;
  for (const pos of positions) {
    if (remaining <= targetClues) break;
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    if (initial[r][c] === 0) continue;

    const backup = initial[r][c];
    initial[r][c] = 0;

    // For easy & medium ensure unique solution; for hard check uniqueness up to quick threshold
    const checkCopy = cloneBoard(initial);
    const solutions = countSolutions(checkCopy, 2);
    if (solutions !== 1) {
      initial[r][c] = backup;
    } else {
      remaining--;
    }
  }

  return { initial, solution, difficulty };
}

export function findConflicts(board: number[][]): Set<string> {
  const conflicts = new Set<string>();
  const addGroupConflicts = (coords: [number, number][]) => {
    const seen = new Map<number, [number, number][]>();
    for (const [r, c] of coords) {
      const val = board[r][c];
      if (val === 0) continue;
      const list = seen.get(val) ?? [];
      list.push([r, c]);
      seen.set(val, list);
    }
    for (const list of seen.values()) {
      if (list.length > 1) {
        for (const [r, c] of list) conflicts.add(`${r},${c}`);
      }
    }
  };

  for (let i = 0; i < 9; i++) {
    addGroupConflicts(Array.from({ length: 9 }, (_, c) => [i, c]));
    addGroupConflicts(Array.from({ length: 9 }, (_, r) => [r, i]));
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const coords: [number, number][] = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          coords.push([br * 3 + r, bc * 3 + c]);
        }
      }
      addGroupConflicts(coords);
    }
  }
  return conflicts;
}

export function isBoardSolved(board: number[][], solution: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) return false;
    }
  }
  return true;
}
