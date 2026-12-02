// The screenshot scenes behind ?shot=start|play|win|lose. Each one plays the real rules
// forward from a fresh game with a fixed seed, steered by a simple autopilot: it looks
// for a word the market and rack can supply right now (a contract first, else the
// longest word in the book), buys its letters, places them and sells; when no word is
// buildable it refreshes the market. The frame is what a short game really looks like,
// and the same seed always gives the same frame.

import { CONTRACT_WORDS, WORDS } from './words.js';
import { ROUND } from './config.js';

/** The longest word the market and rack can supply right now; contracts first. */
function pickWord(game) {
  const wanted = game.state.contracts.filter((word) => game.canBuild(word));
  if (wanted.length > 0) return wanted[0];
  let best = null;
  for (const word of WORDS) {
    if (word.length < 5) continue;
    if (best !== null && word.length <= best.length) continue;
    if (game.canBuild(word)) best = word;
  }
  return best;
}

/** Buy a word's letters, place them on the bench and sell. False when it cannot. */
function sellWord(game, word) {
  for (const letter of word) {
    if (!game.placeLetter(letter)) return false;
  }
  return game.sell() !== 0;
}

function autopilot(game, maxSales) {
  let sales = 0;
  let guard = 0;
  while (sales < maxSales && guard < 40 && game.state.screen === 'play') {
    guard += 1;
    const word = pickWord(game);
    if (word === null) {
      if (!game.refreshMarket()) break;
      continue;
    }
    if (sellWord(game, word)) sales += 1;
    else break;
  }
  return sales;
}

/**
 * Set `game` to the named scene (start, play, win or lose; any other name is start)
 * and return the best score to show.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'win' && name !== 'lose') {
    game.state.screen = 'title';
    game.state.message = 'Buy letters low. Sell words high. Reach 200 points in 2 minutes.';
    game.state.messageKind = 'info';
    return { best: 0 };
  }
  if (name === 'play') {
    autopilot(game, 2);
    // A third word half-built on the bench, mid-round, with time on the clock.
    const word = pickWord(game);
    if (word !== null) {
      let placed = 0;
      for (const letter of word) {
        if (placed >= 3) break;
        if (game.placeLetter(letter)) placed += 1;
      }
    }
    game.state.timeLeft = 71;
    return { best: game.state.score };
  }
  if (name === 'win') {
    autopilot(game, 99);
    game.state.best = game.state.score;
    return { best: game.state.score };
  }
  // lose: two sales, then the clock runs out below the target.
  autopilot(game, 2);
  game.state.timeLeft = 0;
  game.finish('lose');
  return { best: game.state.score };
}

export { ROUND };
