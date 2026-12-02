// Drawing only: the game's state in, DOM pixels out. It rebuilds the market tiles, the
// rack, the bench and the contracts from state, and shows the message line and the end
// panel. It never changes the rules, so the screenshot scenes can paint any state.

import { LETTER_VALUES, MARKET, ROUND } from './config.js';
import { WORDS } from './words.js';

function el(id) {
  return document.getElementById(id);
}

function fmtTime(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function createRenderer(game) {
  const state = game.state;

  function renderHud() {
    el('score').textContent = String(state.score);
    el('coins').textContent = String(state.coins);
    el('time').textContent = fmtTime(state.timeLeft);
    el('sold-count').textContent = String(state.sales);
    el('best').textContent = `Best: ${state.best}`;
    el('stat-time').classList.toggle('time-low', state.timeLeft <= 15 && state.screen === 'play');
  }

  function renderContracts() {
    const box = el('contracts');
    box.innerHTML = '';
    for (const word of state.contracts) {
      const card = document.createElement('div');
      card.className = 'contract';
      const want = document.createElement('div');
      want.className = 'want';
      want.textContent = 'Wanted';
      const name = document.createElement('div');
      name.className = 'word';
      name.textContent = word;
      const pay = document.createElement('div');
      pay.className = 'pay';
      pay.textContent = `pays ${game.wordPoints(word) * 2} pts + 10🪙`;
      card.append(want, name, pay);
      box.appendChild(card);
    }
  }

  function renderMarket() {
    const box = el('market');
    box.innerHTML = '';
    game.market.tiles.forEach((tile, index) => {
      const node = document.createElement('div');
      node.className = 'tile' + (tile.price > state.coins ? ' too-poor' : '');
      node.dataset.tile = String(index);
      const letter = document.createElement('div');
      letter.className = 'letter';
      letter.textContent = tile.letter;
      const price = document.createElement('div');
      price.className = 'price';
      price.textContent = `${tile.price}c`;
      node.append(letter, price);
      box.appendChild(node);
    });
  }

  function renderBench() {
    const box = el('bench');
    box.innerHTML = '';
    box.classList.toggle('empty', state.bench.length === 0);
    state.bench.forEach((letter, index) => {
      const node = document.createElement('div');
      node.className = 'bench-letter';
      node.dataset.bench = String(index);
      node.textContent = letter;
      box.appendChild(node);
    });
    el('sell').disabled = state.bench.length < 3 || state.screen !== 'play';
    el('sell').textContent = state.bench.length >= 3
      ? `Sell "${state.bench.join('')}" ⏎`
      : 'Sell word ⏎';
  }

  function renderRack() {
    const box = el('rack');
    box.innerHTML = '';
    box.classList.toggle('empty', state.rack.length === 0);
    state.rack.forEach((letter) => {
      const node = document.createElement('div');
      node.className = 'rack-letter';
      node.dataset.rack = letter;
      node.textContent = letter;
      node.title = `Place ${letter} (value ${LETTER_VALUES[letter]})`;
      box.appendChild(node);
    });
    for (let index = state.rack.length; index < MARKET.rackSize; index += 1) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      box.appendChild(slot);
    }
  }

  function renderMessage() {
    const node = el('message');
    node.textContent = state.message;
    node.className = state.messageKind || 'info';
  }

  function renderSold() {
    const node = el('sold-list');
    if (state.sold.length === 0) {
      node.innerHTML = '';
      return;
    }
    node.innerHTML = `Sold: ${state.sold.map((sale) => `<b>${sale.word}</b> ${sale.points} pts${sale.contract ? ' ★' : ''}`).join(' · ')}`;
  }

  function renderOver() {
    const overlay = el('over');
    if (state.screen !== 'over') {
      overlay.hidden = true;
      return;
    }
    el('over-title').textContent = state.over === 'win' ? 'You beat the market! 🎉' : 'The stall closes…';
    el('over-line').textContent = state.over === 'win'
      ? `Target reached: ${state.score} points with ${fmtTime(state.timeLeft)} to spare.`
      : `Time ran out at ${state.score} of ${ROUND.target} points.`;
    el('over-stats').textContent = `Words sold: ${state.sales} · Market refreshes: ${state.refreshes} · Refused words: ${state.rejected} · Best: ${state.best}`;
    el('over-sold').textContent = state.sold.length > 0
      ? `Your sales: ${state.sold.map((sale) => `${sale.word} (${sale.points})`).join(', ')}.`
      : 'No sales this round — buy cheap letters, sell long words.';
    overlay.hidden = false;
  }

  function renderWordbook() {
    el('wordbook-list').innerHTML = WORDS.map((word) => `<b>${word}</b>`).join(' ');
  }

  /** Paint everything from the current state. */
  function draw() {
    renderHud();
    renderContracts();
    renderMarket();
    renderBench();
    renderRack();
    renderMessage();
    renderSold();
    renderOver();
    // The how-to panel is the title screen, or opened on purpose during play; the
    // painter follows the state and never fights the player's own open and close.
    el('howto').hidden = !(state.screen === 'title' || state.howtoOpen);
  }

  renderWordbook();
  return { draw };
}
