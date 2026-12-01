import {
  BED_COLS,
  BED_COUNT,
  BED_ROWS,
  CROP_ORDER,
  CROPS,
  DAYS_PER_SEASON,
  LAYOUT,
  SEASONS,
  START_COINS,
  TOTAL_DAYS,
  WATER_AMOUNT,
  WATER_THRESHOLD,
} from './config.js';
import { createRng } from './random.js';

export function getBedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  const x = LAYOUT.bedStartX + col * (LAYOUT.bedW + LAYOUT.bedGapX);
  const y = LAYOUT.bedStartY + row * (LAYOUT.bedH + LAYOUT.bedGapY);
  return { x, y, w: LAYOUT.bedW, h: LAYOUT.bedH };
}

export class GardenWorld {
  constructor(seed = 2026, sfx = null) {
    this.seed = seed;
    this.rng = createRng(seed);
    this.sfx = sfx;
    this.decorations = this.buildDecorations();
    this.reset(seed);
  }

  buildDecorations() {
    const items = [];
    for (let i = 0; i < 36; i++) {
      items.push({
        x: LAYOUT.garden.x + 14 + this.rng() * (LAYOUT.garden.w - 28),
        y: LAYOUT.garden.y + 12 + this.rng() * (LAYOUT.garden.h - 24),
        size: 2 + this.rng() * 3.5,
        kind: this.rng() > 0.45 ? 'flower' : 'pebble',
        hue: Math.floor(this.rng() * 3),
      });
    }
    return items;
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.rng = createRng(seed);
    this.screen = 'title'; // 'title' | 'playing' | 'tally'
    this.day = 1;
    this.coins = START_COINS;
    this.totalCoinsEarned = 0;
    this.seasonCoinsEarned = 0;
    this.seasonHistory = [0, 0, 0, 0];
    this.goalsMet = [false, false, false, false];
    this.totalHarvests = 0;

    this.activeTool = 'water'; // 'water' | 'plant' | 'harvest'
    this.selectedSeed = 'carrot';

    this.seeds = {};
    this.harvestBasket = {};
    this.harvestValues = {};
    for (const id of CROP_ORDER) {
      this.seeds[id] = CROPS[id].startSeeds;
      this.harvestBasket[id] = 0;
      this.harvestValues[id] = 0;
    }

    this.beds = Array.from({ length: BED_COUNT }, (_, index) => ({
      index,
      moisture: index % 3 === 0 ? 55 : 20,
      crop: null,
    }));

    this.particles = [];
    this.floatingTexts = [];
    this.toastText = 'Day 1: Select a seed to plant, or water your beds!';
    this.toastTimer = 6;
    this.dayLog = 'Welcome to Harvest Haven! Plant seeds and keep beds watered.';
    this.hoveredBed = -1;
    this.cursor = { x: 640, y: 360, down: false };
    this.animTime = 0;
  }

  getSeasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor((this.day - 1) / DAYS_PER_SEASON));
  }

  getSeason() {
    return SEASONS[this.getSeasonIndex()];
  }

  getDayInSeason() {
    return ((this.day - 1) % DAYS_PER_SEASON) + 1;
  }

  getEffectiveCropStats(cropId) {
    const crop = CROPS[cropId];
    const season = this.getSeason();
    const inSeason = season.id === crop.favSeason;
    const targetDays = inSeason ? Math.max(1, crop.baseDays - 1) : crop.baseDays + 1;
    const sellPrice = inSeason ? crop.baseSell + 2 : crop.baseSell;
    return { targetDays, sellPrice, inSeason };
  }

  isBedMature(bed) {
    return Boolean(bed.crop && bed.crop.daysGrown >= bed.crop.targetDays);
  }

  interactWithBed(index) {
    if (this.screen !== 'playing') return false;
    const bed = this.beds[index];
    if (!bed) return false;

    if (this.isBedMature(bed)) {
      return this.harvestBed(index);
    }
    if (this.activeTool === 'water') {
      return this.waterBed(index);
    }
    if (this.activeTool === 'plant') {
      if (!bed.crop) {
        return this.plantBed(index, this.selectedSeed);
      }
      return this.waterBed(index);
    }
    if (this.activeTool === 'harvest') {
      return this.harvestBed(index);
    }
    return false;
  }

  plantBed(index, cropId = this.selectedSeed) {
    const bed = this.beds[index];
    if (!bed || bed.crop) return false;
    if ((this.seeds[cropId] ?? 0) <= 0) {
      this.showToast(`Out of ${CROPS[cropId].name} seeds! Click +Buy on its card.`);
      return false;
    }

    const stats = this.getEffectiveCropStats(cropId);
    this.seeds[cropId] -= 1;
    bed.crop = {
      id: cropId,
      daysGrown: 0,
      targetDays: stats.targetDays,
      sellPrice: stats.sellPrice,
      inSeason: stats.inSeason,
    };

    const rect = getBedRect(index);
    this.spawnParticles(rect.x + rect.w / 2, rect.y + rect.h / 2, '#6b4423', 10);
    this.addFloatingText(rect.x + rect.w / 2, rect.y + 34, `Planted ${CROPS[cropId].name}`, '#e9f5d8');
    if (this.sfx) this.sfx.playPlant();
    return true;
  }

  waterBed(index) {
    const bed = this.beds[index];
    if (!bed) return false;
    const before = bed.moisture;
    bed.moisture = Math.min(100, bed.moisture + WATER_AMOUNT);
    const rect = getBedRect(index);
    this.spawnParticles(rect.x + rect.w / 2, rect.y + rect.h / 2, '#5cc8ff', 12);
    if (before < 95) {
      this.addFloatingText(rect.x + rect.w / 2, rect.y + 28, 'Watered!', '#9be2ff');
    }
    if (this.sfx) this.sfx.playWater();
    return true;
  }

  harvestBed(index) {
    const bed = this.beds[index];
    if (!bed || !this.isBedMature(bed)) return false;

    const { id, sellPrice } = bed.crop;
    this.harvestBasket[id] += 1;
    this.harvestValues[id] += sellPrice;
    this.totalHarvests += 1;
    bed.crop = null;

    const rect = getBedRect(index);
    this.spawnParticles(rect.x + rect.w / 2, rect.y + rect.h / 2, CROPS[id].color, 14);
    this.addFloatingText(rect.x + rect.w / 2, rect.y + 28, `+1 ${CROPS[id].name}`, '#ffe37a');
    if (this.sfx) this.sfx.playHarvest();
    return true;
  }

  buySeed(cropId) {
    if (this.screen !== 'playing') return false;
    const crop = CROPS[cropId];
    if (!crop) return false;
    if (this.coins < crop.seedPrice) {
      this.showToast(`Need ${crop.seedPrice}g to buy a ${crop.name} seed.`);
      return false;
    }
    this.coins -= crop.seedPrice;
    this.seeds[cropId] += 1;
    this.selectedSeed = cropId;
    this.activeTool = 'plant';
    this.showToast(`Bought 1 ${crop.name} seed (-${crop.seedPrice}g).`);
    if (this.sfx) this.sfx.playPlant();
    return true;
  }

  getBasketTotal() {
    let count = 0;
    let value = 0;
    for (const id of CROP_ORDER) {
      count += this.harvestBasket[id];
      value += this.harvestValues[id];
    }
    return { count, value };
  }

  sellAllHarvest() {
    if (this.screen !== 'playing') return 0;
    const { count, value } = this.getBasketTotal();
    if (count === 0) {
      this.showToast('Harvest basket is empty! Grow and pick ripe crops first.');
      return 0;
    }

    for (const id of CROP_ORDER) {
      this.harvestBasket[id] = 0;
      this.harvestValues[id] = 0;
    }

    const sIdx = this.getSeasonIndex();
    this.coins += value;
    this.totalCoinsEarned += value;
    this.seasonCoinsEarned += value;
    this.seasonHistory[sIdx] += value;

    const goal = SEASONS[sIdx].goal;
    if (this.seasonCoinsEarned >= goal && !this.goalsMet[sIdx]) {
      this.goalsMet[sIdx] = true;
      this.showToast(`${SEASONS[sIdx].name} Goal Met! (+${value}g)`);
    } else {
      this.showToast(`Sold ${count} crops for +${value}g!`);
    }

    this.addFloatingText(1142, 410, `+${value}g`, '#ffd84d');
    if (this.sfx) this.sfx.playCoin();
    return value;
  }

  endDay() {
    if (this.screen !== 'playing') return;

    const prevSeasonIdx = this.getSeasonIndex();
    const prevSeason = SEASONS[prevSeasonIdx];
    let grewCount = 0;
    let stalledCount = 0;
    let readyCount = 0;

    for (const bed of this.beds) {
      if (bed.crop) {
        if (bed.moisture >= WATER_THRESHOLD) {
          if (bed.crop.daysGrown < bed.crop.targetDays) {
            bed.crop.daysGrown += 1;
            grewCount += 1;
          }
          if (bed.crop.daysGrown >= bed.crop.targetDays) {
            readyCount += 1;
          }
        } else {
          stalledCount += 1;
        }
      }
      bed.moisture = Math.max(0, bed.moisture - prevSeason.dryLoss);
    }

    if (this.day >= TOTAL_DAYS) {
      // Auto-sell remaining basket on final tally for fair score
      const { value } = this.getBasketTotal();
      if (value > 0) {
        this.sellAllHarvest();
      }
      this.screen = 'tally';
      this.dayLog = '28 days complete! Review your Harvest Haven tally.';
      if (this.sfx) this.sfx.playSeasonChange();
      return;
    }

    this.day += 1;
    const nextSeasonIdx = this.getSeasonIndex();
    if (nextSeasonIdx !== prevSeasonIdx) {
      this.seasonCoinsEarned = 0;
      const nextSeason = SEASONS[nextSeasonIdx];
      this.dayLog = `Welcome to ${nextSeason.name}! Goal: ${nextSeason.goal}g. ${grewCount} grew.`;
      this.showToast(`${nextSeason.name} has arrived! New season goal: ${nextSeason.goal}g`);
      if (this.sfx) this.sfx.playSeasonChange();
    } else {
      const parts = [`Day ${this.day}: ${grewCount} grew`];
      if (readyCount > 0) parts.push(`${readyCount} ready`);
      if (stalledCount > 0) parts.push(`${stalledCount} dry (stalled)`);
      this.dayLog = parts.join(' • ');
      this.showToast(this.dayLog);
      if (this.sfx) this.sfx.playEndDay();
    }
  }

  getBestSeasonSummary() {
    let bestIdx = 0;
    for (let i = 1; i < SEASONS.length; i++) {
      if (this.seasonHistory[i] > this.seasonHistory[bestIdx]) {
        bestIdx = i;
      }
    }
    return {
      name: SEASONS[bestIdx].name,
      coins: this.seasonHistory[bestIdx],
    };
  }

  showToast(text) {
    this.toastText = text;
    this.toastTimer = 4.2;
  }

  spawnParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + this.rng() * 0.5;
      const speed = 28 + this.rng() * 55;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 22,
        life: 0.55 + this.rng() * 0.35,
        maxLife: 0.9,
        size: 3 + this.rng() * 3,
        color,
      });
    }
  }

  addFloatingText(x, y, text, color = '#ffffff') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.0,
    });
  }

  update(dt) {
    this.animTime += dt;
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= 28 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }
}
