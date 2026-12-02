// Boot and the one loop: the clock ticks once a second, the renderer paints what is
// there, and input is read every frame. The game moves between three screens: title
// (the how-to panel), play and round over. A win ends the round at once; a loss ends it
// when the clock runs out.
//
// ?seed=N fixes the market's letters. ?shot=start|play|win|lose (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, ROUND } from './config.js';
import { createRandom } from './random.js';
import { createGame, EVENT_LOSE, EVENT_WIN } from './game.js';
import { ACTION_PAUSE, ACTION_SELL, ACTION_START, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer(game);
const status = document.getElementById('status');

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  game.state.best = Math.max(readBest(), scene.best);
  let painted = 0;
  function paint() {
    renderer.draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let paused = false;
  let best = readBest();
  game.state.best = best;
  let lastTick = performance.now();

  const hooks = {
    isPaused: () => paused,
    redraw: () => renderer.draw(),
    toggleHowto: () => {
      game.state.howtoOpen = !game.state.howtoOpen;
      if (game.state.howtoOpen && game.state.screen === 'play') paused = true;
      else if (!game.state.howtoOpen && game.state.screen === 'play') paused = false;
      renderer.draw();
    },
    closeHowto: () => {
      game.state.howtoOpen = false;
      if (game.state.screen === 'title') {
        game.reset();
        game.state.best = best;
        paused = false;
      } else if (game.state.screen === 'play') paused = false;
      renderer.draw();
    },
    toggleWordbook: () => {
      const panel = document.getElementById('wordbook');
      panel.hidden = !panel.hidden;
    },
  };
  const input = createInput(game, hooks);

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game.reset();
    game.state.best = best;
    paused = false;
    lastTick = performance.now();
    announce(`Playing. Reach ${ROUND.target} points in ${ROUND.seconds} seconds.`);
    renderer.draw();
  }

  function endGame() {
    if (game.state.score > best) {
      best = game.state.score;
      game.state.best = best;
      saveBest(best);
    }
    announce(game.state.over === 'win'
      ? `You beat the market with ${game.state.score} points.`
      : `Time up. ${game.state.score} of ${ROUND.target} points.`);
    renderer.draw();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_START && (game.state.screen === 'title' || game.state.screen === 'over')) {
      game.state.howtoOpen = false;
      startGame();
    } else if (actions & ACTION_SELL && game.state.screen === 'play' && !paused) {
      const events = game.sell();
      if (events & EVENT_WIN) endGame();
    } else if (actions & ACTION_PAUSE && game.state.screen === 'play') {
      paused = !paused;
      document.getElementById('pause-btn').textContent = paused ? 'Resume (P)' : 'Pause (P)';
      announce(paused ? 'Paused.' : 'Playing.');
    }
    if (actions) renderer.draw();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleActions();
    const howtoOpen = game.state.screen === 'title' || game.state.howtoOpen;
    if (game.state.screen === 'play' && !paused && !howtoOpen) {
      // The clock ticks in whole seconds, once a second.
      if (now - lastTick >= 1000) {
        lastTick += 1000;
        if (game.tick(1) & EVENT_LOSE) endGame();
        renderer.draw();
      }
    } else {
      lastTick = now;
    }
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.screen === 'play') {
      paused = true;
      document.getElementById('pause-btn').textContent = 'Resume (P)';
      announce('Paused.');
      renderer.draw();
    }
  });

  announce('Letter Market. Buy letters low, sell words high. Press Space or click to start.');
  renderer.draw();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
