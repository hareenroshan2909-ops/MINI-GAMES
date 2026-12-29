export type GameRoute =
  | 'home'
  | 'sudoku'
  | 'snakes-ladders'
  | 'memory'
  | 'tic-tac-toe'
  | '2048'
  | 'minesweeper';

export type GameCategory = 'all' | 'board' | 'puzzle' | 'mini';

export interface GameEntry {
  id: Exclude<GameRoute, 'home'>;
  title: string;
  category: Exclude<GameCategory, 'all'>;
  categoryLabel: string;
  players: string;
  duration: string;
  summary: string;
  image?: string;
  imageAlt?: string;
  backdropClass: string;
  featured?: boolean;
}

export const HERO_PARLOR_IMAGE = '/src/assets/images/hero_parlor_table_1798532155277.jpg';

export const GAMES: GameEntry[] = [
  {
    id: 'sudoku',
    title: 'Sudoku',
    category: 'puzzle',
    categoryLabel: 'Logic Puzzle',
    players: '1 Player',
    duration: '8–20 min',
    summary:
      'A calm 9×9 number grid with three difficulty levels, pencil notes, undo history, and conflict highlights on warm ivory paper.',
    image: '/src/assets/images/card_sudoku_1798532156392.jpg',
    imageAlt: 'Overhead view of a sunlit wooden 9x9 grid board and brass mechanical pencil on linen',
    backdropClass: 'from-[#28221A]/88 via-[#1B1F1B]/90 to-[#111915]/96',
    featured: true,
  },
  {
    id: 'snakes-ladders',
    title: 'Snakes & Ladders',
    category: 'board',
    categoryLabel: 'Board Game',
    players: '1–2 Players',
    duration: '5–12 min',
    summary:
      'Climb brass-runged ladders and dodge coiled forest snakes on a classic 100-square board against the computer or a friend.',
    image: '/src/assets/images/card_snakes_ladders_1798532157806.jpg',
    imageAlt: 'Carved brass and ivory board game pawns with wooden dice on emerald green felt',
    backdropClass: 'from-[#0D2B20]/84 via-[#0E221B]/90 to-[#091612]/96',
    featured: true,
  },
  {
    id: 'memory',
    title: 'Memory Match',
    category: 'mini',
    categoryLabel: 'Card Game',
    players: '1 Player',
    duration: '2–6 min',
    summary:
      'Flip vintage gold-foil cards to pair classic parlor emblems across three table sizes with move and streak tracking.',
    image: '/src/assets/images/card_memory_1798532157148.jpg',
    imageAlt: 'Fanned vintage forest-green and cream playing cards with gold foil patterns on walnut wood',
    backdropClass: 'from-[#241913]/85 via-[#181A17]/90 to-[#0E1512]/96',
  },
  {
    id: '2048',
    title: '2048',
    category: 'puzzle',
    categoryLabel: 'Tile Puzzle',
    players: '1 Player',
    duration: '5–15 min',
    summary:
      'Slide numbered ceramic tiles across the slate board to combine matching powers of two and reach the gilded 2048 tile.',
    image: '/src/assets/images/card_2048_1798532157806.jpg',
    imageAlt: 'Matte ceramic and brushed brass square tiles arranged on dark slate',
    backdropClass: 'from-[#191E21]/86 via-[#141A1C]/92 to-[#0D1315]/97',
  },
  {
    id: 'minesweeper',
    title: 'Minesweeper',
    category: 'mini',
    categoryLabel: 'Deduction',
    players: '1 Player',
    duration: '3–10 min',
    summary:
      'Clear the slate grid using neighbor counts and enamel flag pins, with a guaranteed safe opening move on every board.',
    image: '/src/assets/images/card_minesweeper_1798532157251.jpg',
    imageAlt: 'Brass pocket compass, dark slate grid mat, and red map pins on muted sage cloth',
    backdropClass: 'from-[#172824]/86 via-[#111F1C]/92 to-[#0B1513]/97',
  },
  {
    id: 'tic-tac-toe',
    title: 'Tic-Tac-Toe',
    category: 'mini',
    categoryLabel: 'Quick Classic',
    players: '1–2 Players',
    duration: '1–2 min',
    summary:
      'A crisp chalk-slate 3×3 match featuring unbeatable Minimax AI, a relaxed computer opponent, or local pass-and-play.',
    backdropClass: 'from-[#18221F]/92 via-[#121B18]/95 to-[#0C1412]/98',
  },
];

export const ROUTE_IDS: GameRoute[] = ['home', ...GAMES.map((g) => g.id)];

export function parseHashRoute(hash: string): GameRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (ROUTE_IDS.includes(cleaned as GameRoute)) {
    return cleaned as GameRoute;
  }
  return 'home';
}

export function getGameById(id: Exclude<GameRoute, 'home'>): GameEntry {
  return GAMES.find((g) => g.id === id) ?? GAMES[0];
}
