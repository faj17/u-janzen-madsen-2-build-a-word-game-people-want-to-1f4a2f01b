// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer lays the DOM out to fit the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Seconds in one round, and the score that wins it at once. */
export const ROUND = { seconds: 120, target: 200 };

/** Coins a player starts with, and what a sold word pays back in coins. */
export const ECONOMY = {
  startCoins: 40,
  /** Coins back per point of a sale, rounded down. */
  coinPerPoint: 4,
  /** Coins a full market refresh costs. */
  refreshCost: 3,
  /** Coins back when a contract word is sold, on top of the sale. */
  contractBonusCoins: 10,
};

/** The market: how many letter tiles it shows, and the rack it sells into. */
export const MARKET = { tiles: 14, rackSize: 7, refreshCost: 3 };

/** Price bounds for a market tile, and the drift after each sale. */
export const PRICE = { min: 1, max: 6, soldUp: 1, restDown: 1 };

/** How many wanted-word contracts are on the board at once. */
export const CONTRACTS = 3;

/** Letter values: what a letter is worth inside a sold word. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** How often each letter comes up when a market tile restocks. */
export const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4, M: 2,
  N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

export const PALETTE = {
  backdrop: '#f6efe3',
  paper: '#fffaf0',
  ink: '#2b2620',
  muted: '#7a6f5d',
  market: '#1f4d3a',
  marketEdge: '#173b2d',
  tile: '#fff3d6',
  tileEdge: '#d9b96a',
  coin: '#e9a319',
  coinEdge: '#b97d0a',
  rack: '#e8dcc3',
  rackEdge: '#c9b489',
  word: '#2e6f8e',
  sell: '#1f7a4d',
  sellEdge: '#14603c',
  danger: '#b3362b',
  panel: '#fffaf0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-market.best';
