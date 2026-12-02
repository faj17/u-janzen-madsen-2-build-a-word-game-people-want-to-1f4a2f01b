// The round's rules and state, with no drawing and no browser in it: coins, score, the
// rack, the word on the workbench, the contracts, the clock, and what a sale pays. Every
// move returns a message the renderer shows, so the player always sees why something
// happened. Nothing here touches the DOM, which is what makes the screenshot scenes able
// to play the real rules forward.

import { CONTRACTS, ECONOMY, LETTER_VALUES, MARKET, PRICE, ROUND } from './config.js';
import { CONTRACT_WORDS, WORD_SET } from './words.js';
import { createMarket } from './market.js';

export const EVENT_SOLD = 1;
export const EVENT_WIN = 2;
export const EVENT_LOSE = 4;
export const EVENT_CONTRACT = 8;

export function createGame(random) {
  const market = createMarket(random);
  const state = {
    screen: 'title',
    coins: ECONOMY.startCoins,
    score: 0,
    best: 0,
    timeLeft: ROUND.seconds,
    rack: [],
    bench: [],
    contracts: [],
    sold: [],
    message: '',
    messageKind: '',
    refreshes: 0,
    sales: 0,
    rejected: 0,
    over: null,
    howtoOpen: false,
  };

  function wordValue(word) {
    let value = 0;
    for (const letter of word) value += LETTER_VALUES[letter];
    return value;
  }

  /** Points a word sells for: its letter values times its length. */
  function wordPoints(word) {
    return wordValue(word) * word.length;
  }

  function drawContracts() {
    const pool = [...CONTRACT_WORDS];
    state.contracts = [];
    while (state.contracts.length < CONTRACTS && pool.length > 0) {
      const pick = Math.floor(random() * pool.length);
      const word = pool.splice(pick, 1)[0];
      if (!state.contracts.includes(word)) state.contracts.push(word);
    }
  }

  function reset() {
    market.reset();
    state.coins = ECONOMY.startCoins;
    state.score = 0;
    state.timeLeft = ROUND.seconds;
    state.rack = [];
    state.bench = [];
    state.sold = [];
    state.message = '';
    state.messageKind = '';
    state.refreshes = 0;
    state.sales = 0;
    state.rejected = 0;
    state.over = null;
    state.howtoOpen = false;
    state.screen = 'play';
    drawContracts();
  }

  function say(message, kind) {
    state.message = message;
    state.messageKind = kind || 'info';
  }

  /** Buy the cheapest tile showing `letter` into the rack. */
  function buyLetter(letter) {
    if (state.screen !== 'play') return false;
    const tile = market.cheapest(letter);
    if (tile === null) {
      say(`No ${letter} on the market right now — refresh it.`, 'bad');
      return false;
    }
    if (state.rack.length >= MARKET.rackSize) {
      say('Rack full — sell a word first, or place letters on the bench.', 'bad');
      return false;
    }
    if (state.coins < tile.price) {
      say(`Not enough coins for ${letter} (${tile.price}c). Sell a word first.`, 'bad');
      return false;
    }
    state.coins -= tile.price;
    market.buy(tile);
    state.rack.push(letter);
    say(`Bought ${letter} for ${tile.price}c.`, 'info');
    return true;
  }

  /** Buy a specific market tile (index) into the rack. */
  function buyTile(index) {
    const tile = market.tiles[index];
    if (!tile) return false;
    return buyLetter(tile.letter);
  }

  /** Move one `letter` from the rack onto the workbench; buy it first when the rack lacks it. */
  function placeLetter(letter) {
    let at = state.rack.indexOf(letter);
    if (at === -1) {
      if (!buyLetter(letter)) return false;
      at = state.rack.indexOf(letter);
    }
    state.rack.splice(at, 1);
    state.bench.push(letter);
    say('', 'info');
    return true;
  }

  /** Return the last bench letter to the rack, or a bench letter by index. */
  function takeBack(index) {
    if (state.bench.length === 0) return false;
    const at = index === undefined ? state.bench.length - 1 : index;
    const letter = state.bench.splice(at, 1)[0];
    state.rack.push(letter);
    return true;
  }

  /** Return every bench letter to the rack. */
  function clearBench() {
    while (state.bench.length > 0) takeBack();
    say('', 'info');
  }

  /** Redraw the whole market for the refresh price. */
  function refreshMarket() {
    if (state.coins < MARKET.refreshCost) {
      say(`Refresh costs ${MARKET.refreshCost}c — sell a word first.`, 'bad');
      return false;
    }
    state.coins -= MARKET.refreshCost;
    state.refreshes += 1;
    market.refresh();
    say(`Market refreshed for ${MARKET.refreshCost}c — new letters, new prices.`, 'info');
    return true;
  }

  function finish(kind) {
    state.over = kind;
    state.screen = 'over';
    if (kind === 'win') say(`Target reached! ${state.score} points.`, 'good');
    else say(`Time up — ${state.score} of ${ROUND.target} points.`, 'bad');
  }

  /**
   * Sell the word on the bench. A word in the book pays its points (times two for a
   * contract, plus a coin bonus) and coins back; its letters get pricier on the market
   * and the rest cheaper. A word outside the book is refused and stays on the bench.
   */
  function sell() {
    if (state.screen !== 'play') return 0;
    const word = state.bench.join('');
    if (word.length < 3) {
      say('A word needs at least 3 letters.', 'bad');
      return 0;
    }
    if (!WORD_SET.has(word)) {
      state.rejected += 1;
      say(`"${word}" is not in the wordbook — no sale. Try another word.`, 'bad');
      return 0;
    }
    let points = wordPoints(word);
    let events = EVENT_SOLD;
    const contractAt = state.contracts.indexOf(word);
    if (contractAt !== -1) {
      points *= 2;
      state.coins += ECONOMY.contractBonusCoins;
      state.contracts.splice(contractAt, 1);
      const pool = CONTRACT_WORDS.filter((candidate) => !state.contracts.includes(candidate) && candidate !== word);
      if (pool.length > 0) state.contracts.push(pool[Math.floor(random() * pool.length)]);
      events |= EVENT_CONTRACT;
    }
    const coinsBack = Math.floor(points / ECONOMY.coinPerPoint);
    state.coins += coinsBack;
    state.score += points;
    state.sales += 1;
    state.sold.push({ word, points, coins: coinsBack, contract: contractAt !== -1 });
    market.driftAfterSale(state.bench);
    state.bench = [];
    say(
      `Sold "${word}" for ${points} pts + ${coinsBack}c${contractAt !== -1 ? ` — contract! +${ECONOMY.contractBonusCoins}c bonus` : ''}. ` +
        `Its letters just got pricier; the rest got cheaper.`,
      'good',
    );
    if (state.score >= ROUND.target) {
      finish('win');
      return events | EVENT_WIN;
    }
    return events;
  }

  /** One tick of the clock (seconds). Returns EVENT_LOSE when time runs out. */
  function tick(dt) {
    if (state.screen !== 'play') return 0;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      finish('lose');
      return EVENT_LOSE;
    }
    return 0;
  }

  /** Can the market and rack, between them, supply every letter of `word`? */
  function canBuild(word) {
    const need = {};
    for (const letter of word) need[letter] = (need[letter] || 0) + 1;
    for (const letter of state.rack) if (need[letter]) need[letter] -= 1;
    for (const tile of market.tiles) if (need[tile.letter] > 0) need[tile.letter] -= 1;
    return Object.values(need).every((left) => left <= 0);
  }

  reset();
  state.screen = 'title';
  state.howtoOpen = true;
  return {
    state, market, reset, buyLetter, buyTile, placeLetter, takeBack, clearBench,
    refreshMarket, sell, tick, finish, wordPoints, wordValue, canBuild,
  };
}
