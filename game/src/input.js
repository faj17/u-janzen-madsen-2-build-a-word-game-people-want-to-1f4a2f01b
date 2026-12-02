// Keyboard and pointer input. One-shot presses (sell, pause, overlays) are queued as bit
// flags and taken once by the loop, so a press between two frames is never lost and never
// counted twice; letter keys act at once (buy from the market or place from the rack).

export const ACTION_SELL = 1;
export const ACTION_PAUSE = 2;
export const ACTION_START = 4;

export function createInput(game, hooks) {
  let actions = 0;

  function letterKey(code) {
    return /^Key[A-Z]$/.test(code) ? code.slice(3) : null;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    // Command keys first: P, R, H and W are letters too, and the shortcut wins.
    if (event.code === 'Enter') actions |= ACTION_SELL;
    else if (event.code === 'Backspace') {
      if (game.state.screen === 'play') {
        game.takeBack();
        hooks.redraw();
      }
      event.preventDefault();
      return;
    } else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyR') {
      if (game.state.screen === 'play' && !hooks.isPaused()) {
        game.refreshMarket();
        hooks.redraw();
      }
      return;
    } else if (event.code === 'KeyH') {
      hooks.toggleHowto();
      return;
    } else if (event.code === 'KeyW') {
      hooks.toggleWordbook();
      return;
    } else if (event.code === 'Space') actions |= ACTION_START;
    else {
      const letter = letterKey(event.code);
      if (letter && game.state.screen === 'play' && !hooks.isPaused()) {
        game.placeLetter(letter);
        hooks.redraw();
        event.preventDefault();
      }
      return;
    }
    event.preventDefault();
  });

  // A key released while the tab is hidden never sends keyup: nothing held here needs it.
  document.getElementById('market').addEventListener('click', (event) => {
    const tile = event.target.closest('[data-tile]');
    if (!tile || game.state.screen !== 'play' || hooks.isPaused()) return;
    game.buyTile(Number(tile.dataset.tile));
    hooks.redraw();
  });
  document.getElementById('rack').addEventListener('click', (event) => {
    const node = event.target.closest('[data-rack]');
    if (!node || game.state.screen !== 'play' || hooks.isPaused()) return;
    game.placeLetter(node.dataset.rack);
    hooks.redraw();
  });
  document.getElementById('bench').addEventListener('click', (event) => {
    const node = event.target.closest('[data-bench]');
    if (!node || game.state.screen !== 'play' || hooks.isPaused()) return;
    game.takeBack(Number(node.dataset.bench));
    hooks.redraw();
  });
  document.getElementById('sell').addEventListener('click', () => {
    if (game.state.screen === 'play' && !hooks.isPaused()) actions |= ACTION_SELL;
  });
  document.getElementById('clear').addEventListener('click', () => {
    if (game.state.screen !== 'play' || hooks.isPaused()) return;
    game.clearBench();
    hooks.redraw();
  });
  document.getElementById('refresh').addEventListener('click', () => {
    if (game.state.screen !== 'play' || hooks.isPaused()) return;
    game.refreshMarket();
    hooks.redraw();
  });
  document.getElementById('howto-btn').addEventListener('click', () => hooks.toggleHowto());
  document.getElementById('howto-close').addEventListener('click', () => hooks.closeHowto());
  document.getElementById('wordbook-btn').addEventListener('click', () => hooks.toggleWordbook());
  document.getElementById('wordbook-close').addEventListener('click', () => hooks.toggleWordbook());
  document.getElementById('pause-btn').addEventListener('click', () => {
    if (game.state.screen === 'play') actions |= ACTION_PAUSE;
  });
  document.getElementById('again').addEventListener('click', () => {
    actions |= ACTION_START;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
