// The letter market: a row of tiles, each a letter with a price. Buying a tile restocks
// it with a fresh letter; selling a word makes its letters dearer and the rest cheaper,
// so the market always moves under the player.

import { LETTER_VALUES, LETTER_WEIGHTS, MARKET, PRICE } from './config.js';
import { weightedPick } from './random.js';

const LETTERS = Object.keys(LETTER_VALUES);
const WEIGHTS = LETTERS.map((letter) => LETTER_WEIGHTS[letter]);

/** A tile's price from its letter's value, kept inside the price bounds. */
export function priceFor(letter) {
  return Math.min(PRICE.max, Math.max(PRICE.min, LETTER_VALUES[letter]));
}

export function createMarket(random) {
  const tiles = [];
  for (let index = 0; index < MARKET.tiles; index += 1) tiles.push({ letter: '', price: 0 });

  function restock(tile) {
    tile.letter = weightedPick(random, LETTERS, WEIGHTS);
    tile.price = priceFor(tile.letter);
  }

  function reset() {
    for (const tile of tiles) restock(tile);
  }

  /** How many tiles show `letter` right now. */
  function count(letter) {
    let found = 0;
    for (const tile of tiles) if (tile.letter === letter) found += 1;
    return found;
  }

  /** The cheapest tile showing `letter`, or null. */
  function cheapest(letter) {
    let best = null;
    for (const tile of tiles) {
      if (tile.letter !== letter) continue;
      if (best === null || tile.price < best.price) best = tile;
    }
    return best;
  }

  /** The cheapest tile of the whole market (for the autopilot's refresh churn). */
  function cheapestTile() {
    let best = tiles[0];
    for (const tile of tiles) if (tile.price < best.price) best = tile;
    return best;
  }

  /** Buy `tile`: it restocks at once. Returns the letter bought. */
  function buy(tile) {
    const letter = tile.letter;
    restock(tile);
    return letter;
  }

  /** Redraw every tile (a refresh costs coins, paid by the caller). */
  function refresh() {
    for (const tile of tiles) restock(tile);
  }

  /**
   * After a word sells: every tile showing one of its letters gets pricier, every other
   * tile gets cheaper. This is the game's whole twist, stated on the how-to screen.
   */
  function driftAfterSale(letters) {
    const sold = new Set(letters);
    for (const tile of tiles) {
      if (sold.has(tile.letter)) tile.price = Math.min(PRICE.max, tile.price + PRICE.soldUp);
      else tile.price = Math.max(PRICE.min, tile.price - PRICE.restDown);
    }
  }

  reset();
  return { tiles, reset, count, cheapest, cheapestTile, buy, refresh, driftAfterSale };
}
