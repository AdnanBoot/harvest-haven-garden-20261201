import { SoundEffects } from './audio.js';
import { attachInput } from './input.js';
import { renderWorld } from './render.js';
import { applyShotIfPresent, DemoAutopilot } from './shots.js';
import { GardenWorld } from './world.js';

function boot() {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const sfx = new SoundEffects();
  const world = new GardenWorld(2026, sfx);

  const flags = applyShotIfPresent(world);
  const demoBot = flags && flags.demo ? new DemoAutopilot(world) : null;

  attachInput(canvas, world, sfx);

  // Expose debug handle for automated play-testing
  window.__HARVEST_HAVEN__ = { world, sfx };

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (demoBot) {
      demoBot.update(dt);
    }
    world.update(dt);
    renderWorld(ctx, world);

    requestAnimationFrame(frame);
  }

  renderWorld(ctx, world);
  requestAnimationFrame(frame);
}

boot();
