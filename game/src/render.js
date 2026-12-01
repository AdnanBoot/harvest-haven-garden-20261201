import {
  CANVAS_H,
  CANVAS_W,
  CROP_ORDER,
  CROPS,
  DAYS_PER_SEASON,
  LAYOUT,
  SEASONS,
  TOTAL_DAYS,
  WATER_THRESHOLD,
} from './config.js';
import { getBuyButtonRect, getSeedCardRect, UI_RECTS } from './input.js';
import { getBedRect } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function soilColorForMoisture(m) {
  const t = Math.max(0, Math.min(1, m / 100));
  const r = Math.round(lerp(184, 68, t));
  const g = Math.round(lerp(137, 41, t));
  const b = Math.round(lerp(88, 22, t));
  return `rgb(${r},${g},${b})`;
}

export function renderWorld(ctx, world) {
  const season = world.getSeason();
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Background meadow gradient
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bg.addColorStop(0, season.bgTop);
  bg.addColorStop(1, season.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawGardenPatch(ctx, world, season);
  drawBeds(ctx, world);
  drawParticlesAndTexts(ctx, world);

  drawTopBar(ctx, world, season);
  drawLeftPanel(ctx, world, season);
  drawRightPanel(ctx, world, season);
  drawToolbar(ctx, world);

  if (world.toastTimer > 0 && world.screen === 'playing') {
    drawToast(ctx, world.toastText, Math.min(1, world.toastTimer));
  }

  if (world.screen === 'title') {
    drawTitleOverlay(ctx, world);
  } else if (world.screen === 'tally') {
    drawTallyOverlay(ctx, world);
  }

  drawCursorTool(ctx, world);
}

function drawGardenPatch(ctx, world, season) {
  const g = LAYOUT.garden;
  // Outer stone/wood path frame
  ctx.save();
  roundRect(ctx, g.x, g.y, g.w, g.h, 16);
  ctx.fillStyle = '#33522b';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#6c5132';
  ctx.stroke();

  // Inner grass lawn
  roundRect(ctx, g.x + 8, g.y + 8, g.w - 16, g.h - 16, 12);
  ctx.fillStyle = season.id === 'winter' ? '#496861' : season.id === 'autumn' ? '#5e6233' : '#466f39';
  ctx.fill();

  // Ambient pebbles & wildflowers
  const flowerColors =
    season.id === 'spring'
      ? ['#f9b4d0', '#fff0a8', '#d7c8ff']
      : season.id === 'summer'
        ? ['#ffe26a', '#ff8c69', '#ffffff']
        : season.id === 'autumn'
          ? ['#e57c35', '#d9a441', '#c75233']
          : ['#d8f1ff', '#b3d9eb', '#ffffff'];

  for (const d of world.decorations) {
    if (d.kind === 'pebble') {
      ctx.fillStyle = 'rgba(210, 200, 180, 0.25)';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.size * 1.2, d.size * 0.8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = flowerColors[d.hue % flowerColors.length];
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBeds(ctx, world) {
  for (let i = 0; i < world.beds.length; i++) {
    const bed = world.beds[i];
    const r = getBedRect(i);
    const hovered = world.hoveredBed === i && world.screen === 'playing';
    const mature = world.isBedMature(bed);

    ctx.save();
    // Drop shadow
    roundRect(ctx, r.x + 2, r.y + 5, r.w, r.h, 12);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fill();

    // Wooden raised bed frame
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = mature ? '#b88b32' : hovered ? '#9e7448' : '#7a5532';
    ctx.fill();
    ctx.lineWidth = hovered || mature ? 3 : 2;
    ctx.strokeStyle = mature ? '#ffe169' : hovered ? '#fff1c9' : '#4a3019';
    ctx.stroke();

    // Soil interior
    const pad = 8;
    roundRect(ctx, r.x + pad, r.y + pad, r.w - pad * 2, r.h - pad * 2, 8);
    ctx.fillStyle = soilColorForMoisture(bed.moisture);
    ctx.fill();

    // Soil texture (furrows, dry cracks or wet sheen)
    ctx.strokeStyle = bed.moisture >= WATER_THRESHOLD ? 'rgba(30, 16, 8, 0.45)' : 'rgba(110, 75, 42, 0.45)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row++) {
      const fy = r.y + 34 + row * 34;
      ctx.beginPath();
      ctx.moveTo(r.x + 20, fy);
      ctx.lineTo(r.x + r.w - 20, fy);
      ctx.stroke();
    }

    if (bed.moisture >= 60) {
      ctx.fillStyle = 'rgba(130, 212, 255, 0.38)';
      ctx.beginPath();
      ctx.arc(r.x + 24, r.y + 24, 2.5, 0, Math.PI * 2);
      ctx.arc(r.x + r.w - 28, r.y + r.h - 32, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crop artwork
    if (bed.crop) {
      drawCropInBed(ctx, r, bed.crop, world.animTime);
      drawGrowthBadge(ctx, r, bed.crop, mature);
    }

    // Moisture bar at bottom-left of bed
    drawMoistureIndicator(ctx, r, bed.moisture);

    ctx.restore();
  }
}

function drawMoistureIndicator(ctx, r, moisture) {
  const bx = r.x + 14;
  const by = r.y + r.h - 20;
  const bw = 54;
  const bh = 7;

  // Water droplet icon
  ctx.fillStyle = moisture >= WATER_THRESHOLD ? '#5ec8ff' : '#c7a477';
  ctx.beginPath();
  ctx.moveTo(bx + 4, by - 2);
  ctx.quadraticCurveTo(bx + 9, by + 5, bx + 4, by + 8);
  ctx.quadraticCurveTo(bx - 1, by + 5, bx + 4, by - 2);
  ctx.fill();

  // Bar track
  roundRect(ctx, bx + 12, by, bw, bh, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();

  // Bar fill
  const fillW = Math.max(0, (bw - 2) * (moisture / 100));
  if (fillW > 0) {
    roundRect(ctx, bx + 13, by + 1, fillW, bh - 2, 2);
    ctx.fillStyle = moisture >= WATER_THRESHOLD ? '#52c5ff' : '#e09b45';
    ctx.fill();
  }
}

function drawGrowthBadge(ctx, r, crop, mature) {
  const cx = r.x + r.w - 25;
  const cy = r.y + 24;
  const radius = 13;

  ctx.fillStyle = 'rgba(20, 26, 18, 0.72)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  const ratio = Math.min(1, crop.daysGrown / crop.targetDays);
  ctx.strokeStyle = mature ? '#ffd84d' : '#7ee068';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mature ? 'OK' : `${crop.daysGrown}/${crop.targetDays}`, cx, cy + 0.5);

  if (mature) {
    roundRect(ctx, r.x + r.w - 64, r.y + r.h - 24, 52, 16, 5);
    ctx.fillStyle = '#ffd84d';
    ctx.fill();
    ctx.fillStyle = '#332200';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('READY!', r.x + r.w - 38, r.y + r.h - 15);
  }
}

function drawCropInBed(ctx, r, crop, animTime) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + 8;
  const ratio = crop.daysGrown / crop.targetDays;
  const sway = Math.sin(animTime * 2.2 + cx * 0.05) * 2;

  ctx.save();
  ctx.translate(cx, cy);

  if (crop.daysGrown === 0) {
    // Freshly planted seed mound
    ctx.fillStyle = '#5a391c';
    ctx.beginPath();
    ctx.ellipse(0, 6, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8ee06b';
    ctx.beginPath();
    ctx.arc(0, 1, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (ratio < 0.45) {
    // Stage 1: Tender sprout
    ctx.strokeStyle = '#53b848';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(sway * 0.5, 0, sway, -12);
    ctx.stroke();

    ctx.fillStyle = '#7be066';
    ctx.beginPath();
    ctx.ellipse(sway - 8, -12, 8, 4.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(sway + 8, -12, 8, 4.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const mature = crop.daysGrown >= crop.targetDays;
  const info = CROPS[crop.id];

  if (crop.id === 'carrot') {
    // Feathery green tops
    ctx.strokeStyle = info.leafColor;
    ctx.lineWidth = 3.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4, 4);
      ctx.quadraticCurveTo(i * 9 + sway, -16, i * 11 + sway, -28 + Math.abs(i) * 3);
      ctx.stroke();
    }
    if (mature) {
      // Plump orange carrots peeking out
      for (const ox of [-15, 0, 15]) {
        ctx.fillStyle = info.color;
        ctx.beginPath();
        ctx.moveTo(ox - 8, 2);
        ctx.lineTo(ox + 8, 2);
        ctx.lineTo(ox, 24);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffb35c';
        ctx.fillRect(ox - 4, 4, 3, 8);
      }
    }
  } else if (crop.id === 'tomato') {
    // Bushy vine + stake
    ctx.strokeStyle = '#805b36';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(0, -34);
    ctx.stroke();

    ctx.fillStyle = info.leafColor;
    for (const [lx, ly, rad] of [
      [-14, -8, 13],
      [14, -10, 13],
      [0, -22, 15],
      [-10, 6, 11],
      [10, 6, 11],
    ]) {
      ctx.beginPath();
      ctx.arc(lx + sway * 0.5, ly, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    if (mature || ratio >= 0.7) {
      const fruitColor = mature ? info.color : '#8fc454';
      for (const [fx, fy] of [
        [-13, -4],
        [12, -8],
        [-2, 9],
        [10, 10],
      ]) {
        ctx.fillStyle = fruitColor;
        ctx.beginPath();
        ctx.arc(fx + sway * 0.5, fy, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(fx + sway * 0.5 - 2, fy - 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.id === 'strawberry') {
    // Low spreading rosette
    ctx.fillStyle = info.leafColor;
    for (const [lx, ly, rad] of [
      [-18, 2, 12],
      [18, 2, 12],
      [0, -10, 14],
      [-10, -10, 11],
      [10, -10, 11],
    ]) {
      ctx.beginPath();
      ctx.arc(lx + sway * 0.3, ly, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!mature) {
      // White blossoms
      ctx.fillStyle = '#ffffff';
      for (const [bx, by] of [
        [-10, -6],
        [10, -4],
        [0, 6],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Ruby strawberries
      for (const [sx, sy] of [
        [-14, 6],
        [0, 10],
        [14, 5],
      ]) {
        ctx.fillStyle = info.color;
        ctx.beginPath();
        ctx.moveTo(sx - 7, sy - 4);
        ctx.lineTo(sx + 7, sy - 4);
        ctx.lineTo(sx, sy + 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffe58f';
        ctx.fillRect(sx - 2, sy, 1.5, 1.5);
        ctx.fillRect(sx + 1, sy + 2, 1.5, 1.5);
      }
    }
  } else if (crop.id === 'pumpkin') {
    // Broad leaves & curly vine
    ctx.strokeStyle = info.leafColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, 12);
    ctx.quadraticCurveTo(0, -18, 28, 10);
    ctx.stroke();

    ctx.fillStyle = info.leafColor;
    ctx.beginPath();
    ctx.arc(-20, -4, 13, 0, Math.PI * 2);
    ctx.arc(20, -4, 13, 0, Math.PI * 2);
    ctx.fill();

    if (mature || ratio >= 0.75) {
      const bodyColor = mature ? info.color : '#82b548';
      const ribColor = mature ? '#c85c12' : '#659436';
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(-9, 8, 11, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(9, 8, 11, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 8, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ribColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Stem
      ctx.fillStyle = '#536d2d';
      ctx.fillRect(-3, -10, 6, 8);
    }
  }

  ctx.restore();
}

function drawTopBar(ctx, world, season) {
  ctx.save();
  // Top bar backdrop
  ctx.fillStyle = 'rgba(25, 34, 23, 0.92)';
  ctx.fillRect(0, 0, CANVAS_W, LAYOUT.topBarH);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, LAYOUT.topBarH);
  ctx.lineTo(CANVAS_W, LAYOUT.topBarH);
  ctx.stroke();

  // Top-left: Title + Mute
  ctx.fillStyle = '#f8e6b4';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST HAVEN', 20, 38);

  ctx.fillStyle = '#a8c79b';
  ctx.font = '13px sans-serif';
  ctx.fillText('Cosy 4-Season Garden Sim', 22, 60);

  const mb = UI_RECTS.muteButton;
  roundRect(ctx, mb.x, mb.y, mb.w, mb.h, 8);
  ctx.fillStyle = world.sfx && world.sfx.muted ? '#57423c' : '#3a5539';
  ctx.fill();
  ctx.strokeStyle = '#7ba072';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#eef7ea';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.sfx && world.sfx.muted ? 'MUTE' : 'SFX [M]', mb.x + mb.w / 2, mb.y + 20);

  // Top-center: Coins & Season Goal
  const goal = season.goal;
  const goalMet = world.seasonCoinsEarned >= goal;
  roundRect(ctx, 326, 12, 412, 62, 12);
  ctx.fillStyle = '#263624';
  ctx.fill();
  ctx.strokeStyle = goalMet ? '#ffd84d' : '#4e6c49';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Gold coin icon
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath();
  ctx.arc(356, 43, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b98314';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#6c4700';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('G', 356, 48);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe588';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${world.coins}g`, 382, 42);
  ctx.fillStyle = '#b4cca9';
  ctx.font = '12px sans-serif';
  ctx.fillText(`Harvests: ${world.totalHarvests}`, 382, 60);

  // Season goal bar
  const gx = 480;
  const gy = 22;
  const gw = 240;
  ctx.fillStyle = goalMet ? '#ffd84d' : '#e6f0df';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(
    goalMet
      ? `Season Goal Met! (${world.seasonCoinsEarned}/${goal}g)`
      : `${season.name} Goal: ${world.seasonCoinsEarned} / ${goal}g`,
    gx,
    gy + 10
  );

  roundRect(ctx, gx, gy + 20, gw, 16, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  const prog = Math.min(1, world.seasonCoinsEarned / goal);
  if (prog > 0) {
    roundRect(ctx, gx + 2, gy + 22, Math.max(8, (gw - 4) * prog), 12, 6);
    ctx.fillStyle = goalMet ? '#ffd84d' : '#73d158';
    ctx.fill();
  }

  // Top-right: SEASON CALENDAR
  const calX = 754;
  roundRect(ctx, calX, 10, 510, 66, 12);
  ctx.fillStyle = '#263624';
  ctx.fill();
  ctx.strokeStyle = '#4e6c49';
  ctx.lineWidth = 2;
  ctx.stroke();

  const curSeasonIdx = world.getSeasonIndex();
  const tabW = 86;
  for (let i = 0; i < SEASONS.length; i++) {
    const s = SEASONS[i];
    const tx = calX + 10 + i * (tabW + 6);
    const ty = 17;
    const active = i === curSeasonIdx;
    roundRect(ctx, tx, ty, tabW, 24, 6);
    ctx.fillStyle = active ? s.accent : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.fillStyle = active ? '#1b2419' : '#b7c7b2';
    ctx.font = active ? 'bold 12px sans-serif' : '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name, tx + tabW / 2, ty + 16);
  }

  // Day pips 1..7 + Day X/28
  const dayInSeason = world.getDayInSeason();
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const px = calX + 20 + (d - 1) * 28;
    const py = 56;
    const isCur = d === dayInSeason;
    const isPast = d < dayInSeason;
    ctx.beginPath();
    ctx.arc(px, py, isCur ? 10 : 8, 0, Math.PI * 2);
    ctx.fillStyle = isCur ? season.accent : isPast ? '#66885e' : 'rgba(255,255,255,0.12)';
    ctx.fill();
    if (isCur) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = isCur ? '#172015' : '#dce8d7';
    ctx.font = isCur ? 'bold 11px sans-serif' : '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${d}`, px, py + 4);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8e6b4';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Day ${world.day} / ${TOTAL_DAYS}`, calX + 498, 61);

  ctx.restore();
}

function drawLeftPanel(ctx, world, season) {
  const p = LAYOUT.leftPanel;
  ctx.save();
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fillStyle = 'rgba(28, 38, 26, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#536e4b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f8e6b4';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEED INVENTORY [1-4]', p.x + 14, p.y + 28);

  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const stats = world.getEffectiveCropStats(id);
    const card = getSeedCardRect(i);
    const buyBtn = getBuyButtonRect(i);
    const selected = world.selectedSeed === id && world.activeTool === 'plant';
    const count = world.seeds[id] ?? 0;

    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fillStyle = selected ? '#3b5934' : '#263424';
    ctx.fill();
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.strokeStyle = selected ? '#a8f07d' : stats.inSeason ? '#d9b95b' : '#43583f';
    ctx.stroke();

    // Mini crop icon
    drawMiniCropIcon(ctx, id, card.x + 24, card.y + 28);

    // Name & count
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${crop.key}] ${crop.name}`, card.x + 44, card.y + 24);

    // Owned badge
    roundRect(ctx, card.x + card.w - 46, card.y + 8, 38, 22, 6);
    ctx.fillStyle = count > 0 ? '#4b7840' : '#633838';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`x${count}`, card.x + card.w - 27, card.y + 23);

    // Growth & season info
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cde0c6';
    ctx.font = '12px sans-serif';
    ctx.fillText(`${stats.targetDays}d • +${stats.sellPrice}g`, card.x + 44, card.y + 44);

    ctx.fillStyle = stats.inSeason ? '#8ff073' : '#d2b27c';
    ctx.font = 'bold 11px sans-serif';
    const favName = SEASONS.find((s) => s.id === crop.favSeason).name;
    ctx.fillText(
      stats.inSeason ? `${favName}: +2g, -1d` : `Likes ${favName}`,
      card.x + 12,
      card.y + 88
    );

    // Buy button
    const canAfford = world.coins >= crop.seedPrice;
    roundRect(ctx, buyBtn.x, buyBtn.y, buyBtn.w, buyBtn.h, 6);
    ctx.fillStyle = canAfford ? '#d49a2a' : '#4a473f';
    ctx.fill();
    ctx.fillStyle = canAfford ? '#1e1605' : '#9c9689';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+Buy ${crop.seedPrice}g`, buyBtn.x + buyBtn.w / 2, buyBtn.y + 16);
  }

  ctx.restore();
}

function drawMiniCropIcon(ctx, id, x, y) {
  const crop = CROPS[id];
  ctx.save();
  ctx.translate(x, y);
  if (id === 'carrot') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.lineTo(7, -3);
    ctx.lineTo(0, 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.leafColor;
    ctx.fillRect(-4, -9, 8, 6);
  } else if (id === 'strawberry') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(9, -4);
    ctx.lineTo(0, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.leafColor;
    ctx.fillRect(-6, -8, 12, 4);
  } else if (id === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(-4, 2, 6, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(4, 2, 6, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 2, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leafColor;
    ctx.fillRect(-2, -10, 4, 5);
  } else {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(0, 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leafColor;
    ctx.beginPath();
    ctx.ellipse(0, -9, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRightPanel(ctx, world, season) {
  const p = LAYOUT.rightPanel;
  ctx.save();
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fillStyle = 'rgba(28, 38, 26, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#536e4b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f8e6b4';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST BASKET', p.x + 14, p.y + 28);

  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const count = world.harvestBasket[id];
    const val = world.harvestValues[id];
    const ry = p.y + 48 + i * 52;

    roundRect(ctx, p.x + 12, ry, p.w - 24, 44, 8);
    ctx.fillStyle = '#253323';
    ctx.fill();

    drawMiniCropIcon(ctx, id, p.x + 32, ry + 22);

    ctx.fillStyle = '#eef5eb';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}`, p.x + 50, ry + 19);
    ctx.fillStyle = '#a8c29f';
    ctx.font = '11px sans-serif';
    ctx.fillText(`Value: ${val}g`, p.x + 50, ry + 35);

    ctx.textAlign = 'right';
    ctx.fillStyle = count > 0 ? '#ffe169' : '#788b73';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`x${count}`, p.x + p.w - 22, ry + 27);
  }

  const basket = world.getBasketTotal();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#d3e4cc';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Basket Total: ${basket.count} crops`, p.x + 16, p.y + 272);

  const sb = UI_RECTS.sellButton;
  roundRect(ctx, sb.x, sb.y, sb.w, sb.h, 10);
  ctx.fillStyle = basket.value > 0 ? '#f0b840' : '#424d3f';
  ctx.fill();
  ctx.fillStyle = basket.value > 0 ? '#241902' : '#96a391';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    basket.value > 0 ? `SELL HARVEST (+${basket.value}g) [S]` : 'SELL HARVEST [S]',
    sb.x + sb.w / 2,
    sb.y + 26
  );

  // Garden Log & Tip box
  roundRect(ctx, p.x + 12, p.y + 344, p.w - 24, 166, 10);
  ctx.fillStyle = '#1f2b1d';
  ctx.fill();
  ctx.strokeStyle = '#3d5439';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = season.accent;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('GARDEN LOG', p.x + 22, p.y + 366);

  ctx.fillStyle = '#dbe8d5';
  ctx.font = '12px sans-serif';
  wrapText(ctx, world.dayLog, p.x + 22, p.y + 388, p.w - 44, 17);

  ctx.fillStyle = '#9db596';
  ctx.font = '11px sans-serif';
  wrapText(
    ctx,
    'Tip: Watered soil carries over between days. Dry beds stall overnight!',
    p.x + 22,
    p.y + 458,
    p.w - 44,
    15
  );

  ctx.restore();
}

function drawToolbar(ctx, world) {
  const tb = LAYOUT.toolbar;
  ctx.save();
  roundRect(ctx, tb.x, tb.y, tb.w, tb.h, 14);
  ctx.fillStyle = 'rgba(26, 36, 24, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#536e4b';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawToolButton(ctx, UI_RECTS.toolWater, 'Water Can [W]', world.activeTool === 'water', 'water');
  drawToolButton(
    ctx,
    UI_RECTS.toolPlant,
    `Plant: ${CROPS[world.selectedSeed].name} [P]`,
    world.activeTool === 'plant',
    'plant'
  );
  drawToolButton(ctx, UI_RECTS.toolHarvest, 'Harvest [H]', world.activeTool === 'harvest', 'harvest');

  const ed = UI_RECTS.endDayButton;
  roundRect(ctx, ed.x, ed.y, ed.w, ed.h, 10);
  const edGrad = ctx.createLinearGradient(ed.x, ed.y, ed.x, ed.y + ed.h);
  edGrad.addColorStop(0, '#f3b744');
  edGrad.addColorStop(1, '#d88c24');
  ctx.fillStyle = edGrad;
  ctx.fill();
  ctx.strokeStyle = '#ffe599';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#251703';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('END DAY [Enter]', ed.x + ed.w / 2, ed.y + 32);

  ctx.restore();
}

function drawToolButton(ctx, r, label, active, kind) {
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fillStyle = active ? '#497a41' : '#283825';
  ctx.fill();
  ctx.lineWidth = active ? 2.5 : 1.5;
  ctx.strokeStyle = active ? '#b4f88c' : '#4a6445';
  ctx.stroke();

  if (kind === 'water') {
    drawWateringCanIcon(ctx, r.x + 22, r.y + 24, 0.72);
  } else if (kind === 'plant') {
    ctx.fillStyle = '#8ee268';
    ctx.beginPath();
    ctx.arc(r.x + 22, r.y + 24, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#f2b84b';
    ctx.fillRect(r.x + 15, r.y + 18, 14, 12);
  }

  ctx.fillStyle = active ? '#ffffff' : '#c9dcc2';
  ctx.font = active ? 'bold 12px sans-serif' : '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, r.x + 38, r.y + 28);
}

function drawWateringCanIcon(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Can body
  ctx.fillStyle = '#48a9e6';
  ctx.strokeStyle = '#184b6e';
  ctx.lineWidth = 2;
  roundRect(ctx, -12, -8, 22, 18, 4);
  ctx.fill();
  ctx.stroke();

  // Handle
  ctx.beginPath();
  ctx.arc(8, -2, 8, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  // Spout
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.lineTo(-22, -9);
  ctx.lineTo(-20, -13);
  ctx.lineTo(-9, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rose (sprinkler head)
  ctx.fillStyle = '#ffd56b';
  ctx.beginPath();
  ctx.arc(-22, -11, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCursorTool(ctx, world) {
  const { x, y } = world.cursor;
  if (world.screen !== 'playing') {
    return;
  }

  ctx.save();
  // Always show watering can in hand when in water mode (default), or tool badge + mini can
  if (world.activeTool === 'water') {
    drawWateringCanIcon(ctx, x + 14, y - 6, 1.15);
    // Subtle water droplets from spout
    ctx.fillStyle = '#7ad4ff';
    ctx.beginPath();
    ctx.arc(x - 13, y - 14, 2.2, 0, Math.PI * 2);
    ctx.arc(x - 18, y - 8, 2.5, 0, Math.PI * 2);
    ctx.arc(x - 14, y - 2, 2.0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawWateringCanIcon(ctx, x + 22, y + 14, 0.72);
    ctx.fillStyle = world.activeTool === 'plant' ? CROPS[world.selectedSeed].color : '#ffd84d';
    ctx.strokeStyle = '#182416';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticlesAndTexts(ctx, world) {
  ctx.save();
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floatingTexts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = '#151d13';
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawToast(ctx, text, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  roundRect(ctx, 350, 106, 580, 34, 17);
  ctx.fillStyle = 'rgba(22, 31, 20, 0.9)';
  ctx.fill();
  ctx.strokeStyle = '#ffd84d';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 127);
  ctx.restore();
}

function drawTitleOverlay(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 26, 16, 0.35)';
  ctx.fillRect(276, 98, 728, 524);

  roundRect(ctx, 370, 210, 540, 330, 20);
  ctx.fillStyle = 'rgba(28, 40, 25, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#f0c45a';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe596';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('HARVEST HAVEN', 640, 268);

  ctx.fillStyle = '#b9d9ad';
  ctx.font = '15px sans-serif';
  ctx.fillText('Plant seasonal crops, water beds, and beat all 4 season goals!', 640, 302);

  const lines = [
    '• 4 Crops: Carrot (Spring), Tomato & Strawberry (Summer), Pumpkin (Autumn)',
    '• In-season crops grow 1 day faster and pay +2 bonus coins!',
    '• Watered soil carries across days; dry beds stall overnight.',
  ];
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e4efe0';
  ctx.font = '13px sans-serif';
  lines.forEach((line, idx) => {
    ctx.fillText(line, 396, 344 + idx * 28);
  });

  const sb = UI_RECTS.startButton;
  roundRect(ctx, sb.x, sb.y, sb.w, sb.h, 14);
  const grad = ctx.createLinearGradient(sb.x, sb.y, sb.x, sb.y + sb.h);
  grad.addColorStop(0, '#f4be49');
  grad.addColorStop(1, '#d98a22');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#fff0b3';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#241702';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('START GARDENING', sb.x + sb.w / 2, sb.y + 40);

  ctx.restore();
}

function drawTallyOverlay(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 22, 14, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  roundRect(ctx, 330, 105, 620, 510, 20);
  ctx.fillStyle = '#243321';
  ctx.fill();
  ctx.strokeStyle = '#ffd55e';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe596';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('YEAR-END HARVEST TALLY', 640, 168);

  const best = world.getBestSeasonSummary();
  const goalsCount = world.goalsMet.filter(Boolean).length;

  const stats = [
    ['Total Coins Earned', `${world.totalCoinsEarned}g`],
    ['Final Wallet', `${world.coins}g`],
    ['Total Crops Harvested', `${world.totalHarvests}`],
    ['Season Goals Met', `${goalsCount} / 4`],
    ['Best Season', `${best.name} (${best.coins}g)`],
  ];

  stats.forEach(([label, val], idx) => {
    const sy = 218 + idx * 54;
    roundRect(ctx, 385, sy, 510, 42, 10);
    ctx.fillStyle = '#1b2619';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c8dcc0';
    ctx.font = '16px sans-serif';
    ctx.fillText(label, 405, sy + 27);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe072';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(val, 875, sy + 27);
  });

  const rb = UI_RECTS.restartButton;
  roundRect(ctx, rb.x, rb.y, rb.w, rb.h, 14);
  ctx.fillStyle = '#e8a832';
  ctx.fill();
  ctx.strokeStyle = '#fff0b3';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#241702';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('PLAY AGAIN [R]', rb.x + rb.w / 2, rb.y + 37);

  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}
