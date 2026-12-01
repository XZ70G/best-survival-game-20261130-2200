
export function attachInput(game, canvas, actions) {
  const keys = new Set();
  game.input = { keys, mouse: { x: 0, y: 0, inside: false } };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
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
      if (game.buildGhost) {
        game.buildGhost = null;
        return;
      }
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
    else if (event.code === 'KeyC' || event.code === 'Tab') actions.cycleTab();
    else if (event.code === 'KeyB') actions.buildTab();
    else if (event.code === 'KeyF' || event.code === 'BracketRight') actions.cycleWeapon(1);
    else if (event.code === 'BracketLeft') actions.cycleWeapon(-1);
    else if (event.code === 'KeyV') actions.cycleSkin();
    else if (event.code === 'KeyX') actions.cancelGhost();
    else if (/^Digit[0-9]$/.test(event.code)) {
      const n = Number(event.code.slice(5));
      actions.slot(n === 0 ? 9 : n - 1);
    }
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

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    if (game.buildGhost) game.buildGhost = null;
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
    const ui = game.ui;
    const hit = (r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    for (const t of ui.workshopTabs || []) {
      if (hit(t)) {
        actions.setTab(t.tab);
        return;
      }
    }
    for (const b of ui.workshopSlots || []) {
      if (hit(b)) {
        actions.slot(b.slot);
        return;
      }
    }
    if (hit(ui.skinBadge)) {
      actions.cycleSkin();
      return;
    }
    if (hit(ui.weaponSlot)) {
      actions.cycleWeapon(1);
      return;
    }
    if (game.buildGhost) {
      actions.confirmGhost();
      return;
    }
    actions.gather();
  });

  return game.input;
}
