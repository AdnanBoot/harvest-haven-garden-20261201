import { CANVAS_H, CANVAS_W, CROP_ORDER, LAYOUT } from './config.js';
import { getBedRect } from './world.js';

export function getSeedCardRect(index) {
  const x = LAYOUT.leftPanel.x + 12;
  const y = LAYOUT.leftPanel.y + 48 + index * 114;
  return { x, y, w: LAYOUT.leftPanel.w - 24, h: 104 };
}

export function getBuyButtonRect(index) {
  const card = getSeedCardRect(index);
  return { x: card.x + card.w - 76, y: card.y + card.h - 30, w: 68, h: 24 };
}

export const UI_RECTS = {
  startButton: { x: 490, y: 470, w: 300, h: 64 },
  restartButton: { x: 490, y: 525, w: 300, h: 60 },
  muteButton: { x: 248, y: 20, w: 58, h: 32 },
  sellButton: { x: LAYOUT.rightPanel.x + 14, y: LAYOUT.rightPanel.y + 286, w: LAYOUT.rightPanel.w - 28, h: 42 },
  toolWater: { x: LAYOUT.toolbar.x + 16, y: LAYOUT.toolbar.y + 12, w: 148, h: 48 },
  toolPlant: { x: LAYOUT.toolbar.x + 174, y: LAYOUT.toolbar.y + 12, w: 148, h: 48 },
  toolHarvest: { x: LAYOUT.toolbar.x + 332, y: LAYOUT.toolbar.y + 12, w: 148, h: 48 },
  endDayButton: { x: LAYOUT.toolbar.x + LAYOUT.toolbar.w - 196, y: LAYOUT.toolbar.y + 10, w: 180, h: 52 },
};

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, world, sfx) {
  let wateredThisDrag = new Set();

  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function findBedAt(x, y) {
    for (let i = 0; i < world.beds.length; i++) {
      if (pointInRect(x, y, getBedRect(i))) return i;
    }
    return -1;
  }

  function handlePointerMove(e) {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    world.cursor.x = pt.x;
    world.cursor.y = pt.y;
    const bedIdx = findBedAt(pt.x, pt.y);
    world.hoveredBed = bedIdx;

    if (world.cursor.down && world.screen === 'playing' && bedIdx !== -1 && !wateredThisDrag.has(bedIdx)) {
      if (world.activeTool === 'water') {
        world.waterBed(bedIdx);
        wateredThisDrag.add(bedIdx);
      } else if (world.activeTool === 'harvest' && world.isBedMature(world.beds[bedIdx])) {
        world.harvestBed(bedIdx);
        wateredThisDrag.add(bedIdx);
      }
    }
  }

  function handlePointerDown(e) {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    world.cursor.x = pt.x;
    world.cursor.y = pt.y;
    world.cursor.down = true;
    wateredThisDrag.clear();

    if (sfx) sfx.ensureContext();

    if (world.screen === 'title') {
      if (pointInRect(pt.x, pt.y, UI_RECTS.startButton)) {
        world.screen = 'playing';
        if (sfx) sfx.playSeasonChange();
      }
      return;
    }

    if (world.screen === 'tally') {
      if (pointInRect(pt.x, pt.y, UI_RECTS.restartButton)) {
        world.reset(world.seed);
        world.screen = 'playing';
        if (sfx) sfx.playSeasonChange();
      }
      return;
    }

    if (pointInRect(pt.x, pt.y, UI_RECTS.muteButton)) {
      if (sfx) {
        const muted = sfx.toggleMute();
        world.showToast(muted ? 'Sound muted' : 'Sound enabled');
      }
      return;
    }

    if (pointInRect(pt.x, pt.y, UI_RECTS.sellButton)) {
      world.sellAllHarvest();
      return;
    }

    if (pointInRect(pt.x, pt.y, UI_RECTS.toolWater)) {
      world.activeTool = 'water';
      return;
    }
    if (pointInRect(pt.x, pt.y, UI_RECTS.toolPlant)) {
      world.activeTool = 'plant';
      return;
    }
    if (pointInRect(pt.x, pt.y, UI_RECTS.toolHarvest)) {
      world.activeTool = 'harvest';
      return;
    }
    if (pointInRect(pt.x, pt.y, UI_RECTS.endDayButton)) {
      world.endDay();
      return;
    }

    for (let i = 0; i < CROP_ORDER.length; i++) {
      const cropId = CROP_ORDER[i];
      if (pointInRect(pt.x, pt.y, getBuyButtonRect(i))) {
        world.buySeed(cropId);
        return;
      }
      if (pointInRect(pt.x, pt.y, getSeedCardRect(i))) {
        world.selectedSeed = cropId;
        world.activeTool = 'plant';
        world.showToast(`Selected ${cropId} seeds. Click an empty bed to plant.`);
        return;
      }
    }

    const bedIdx = findBedAt(pt.x, pt.y);
    if (bedIdx !== -1) {
      world.interactWithBed(bedIdx);
      wateredThisDrag.add(bedIdx);
    }
  }

  function handlePointerUp() {
    world.cursor.down = false;
    wateredThisDrag.clear();
  }

  function handleKeyDown(e) {
    const key = e.key.toLowerCase();
    if (world.screen === 'title') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        world.screen = 'playing';
        if (sfx) sfx.playSeasonChange();
      }
      return;
    }

    if (world.screen === 'tally') {
      if (key === 'r' || key === 'enter' || key === ' ') {
        e.preventDefault();
        world.reset(world.seed);
        world.screen = 'playing';
        if (sfx) sfx.playSeasonChange();
      }
      return;
    }

    if (key === 'w') {
      world.activeTool = 'water';
    } else if (key === 'p') {
      world.activeTool = 'plant';
    } else if (key === 'h') {
      world.activeTool = 'harvest';
    } else if (key === 's') {
      world.sellAllHarvest();
    } else if (key === 'm') {
      if (sfx) {
        const muted = sfx.toggleMute();
        world.showToast(muted ? 'Sound muted' : 'Sound enabled');
      }
    } else if (key === 'enter' || key === ' ') {
      e.preventDefault();
      world.endDay();
    } else if (key === 'r') {
      world.reset(world.seed);
      world.screen = 'playing';
    } else if (key >= '1' && key <= '4') {
      const idx = Number(key) - 1;
      world.selectedSeed = CROP_ORDER[idx];
      world.activeTool = 'plant';
    }
  }

  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('keydown', handleKeyDown);

  return () => {
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('keydown', handleKeyDown);
  };
}
