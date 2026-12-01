// Ember Isle input: keyboard and mouse, one place. The game loop reads the
// held keys each frame; one-shot keys fire their action on keydown.

export function attachInput(game, canvas, actions) {
  const keys = new Set();
  game.input = { keys, mouse: { x: 0, y: 0, inside: false } };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    game.sounds.unlock();
    if (event.code === 'Enter') {
      if (game.mode === 'title') actions.start();
      else if (game.mode === 'dead' || game.mode === 'rescued') actions.restart();
      return;
    }
    if (event.code === 'KeyR' && (game.mode === 'dead' || game.mode === 'rescued')) {
      actions.restart();
      return;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (game.mode === 'playing' || game.mode === 'paused') actions.togglePause();
      return;
    }
    if (event.code === 'KeyM') {
      actions.toggleMute();
      return;
    }
    if (game.mode !== 'playing') return;
    if (event.code === 'KeyE') actions.gather();
    else if (event.code === 'KeyQ') actions.eat();
    else if (event.code === 'Space') actions.attack();
    else if (event.code === 'KeyT') actions.toggleTorch();
    else if (event.code === 'Digit1') actions.craft('campfire');
    else if (event.code === 'Digit2') actions.craft('shelter');
    else if (event.code === 'Digit3') actions.craft('torch');
    else if (event.code === 'Digit4') actions.craft('spear');
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    game.input.mouse.x = event.clientX - rect.left;
    game.input.mouse.y = event.clientY - rect.top;
    game.input.mouse.inside = true;
  });

  canvas.addEventListener('mouseleave', () => {
    game.input.mouse.inside = false;
  });

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    game.sounds.unlock();
    if (game.mode === 'title') {
      actions.start();
      return;
    }
    if (game.mode === 'dead' || game.mode === 'rescued') {
      actions.restart();
      return;
    }
    if (game.mode !== 'playing') return;
    const buttons = game.ui.craftButtons || [];
    for (const b of buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        actions.craft(b.kind);
        return;
      }
    }
    actions.gather();
  });

  return game.input;
}
