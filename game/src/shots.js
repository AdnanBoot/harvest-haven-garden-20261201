import { CROP_ORDER, CROPS, SEASONS, TOTAL_DAYS } from './config.js';
import { getBedRect } from './world.js';

function populateSceneBeds(world, layout) {
  layout.forEach((spec, idx) => {
    const bed = world.beds[idx];
    if (!bed) return;
    bed.moisture = spec.moisture;
    if (!spec.crop) {
      bed.crop = null;
      return;
    }
    const info = CROPS[spec.crop];
    const targetDays = spec.targetDays ?? info.baseDays;
    bed.crop = {
      id: spec.crop,
      daysGrown: Math.min(targetDays, spec.daysGrown),
      targetDays,
      sellPrice: spec.sellPrice ?? info.baseSell,
      inSeason: Boolean(spec.inSeason),
    };
  });
}

export function applyShotIfPresent(world) {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const seedParam = Number(params.get('seed'));
  if (Number.isFinite(seedParam) && seedParam > 0) {
    world.reset(seedParam);
  }

  const shot = params.get('shot');
  if (shot === 'start') {
    world.screen = 'title';
    world.day = 9;
    world.coins = 38;
    world.seasonCoinsEarned = 28;
    world.totalHarvests = 7;
    world.seeds = { carrot: 5, tomato: 4, strawberry: 3, pumpkin: 2 };
    world.harvestBasket = { carrot: 1, tomato: 2, strawberry: 1, pumpkin: 0 };
    world.harvestValues = { carrot: 4, tomato: 16, strawberry: 12, pumpkin: 0 };
    populateSceneBeds(world, [
      { moisture: 85, crop: 'tomato', daysGrown: 2, targetDays: 2, sellPrice: 8, inSeason: true },
      { moisture: 75, crop: 'carrot', daysGrown: 2, targetDays: 3 },
      { moisture: 65, crop: 'strawberry', daysGrown: 3, targetDays: 3, sellPrice: 12, inSeason: true },
      { moisture: 45, crop: 'pumpkin', daysGrown: 2, targetDays: 6 },
      { moisture: 90, crop: 'tomato', daysGrown: 1, targetDays: 2, inSeason: true },
      { moisture: 70, crop: 'strawberry', daysGrown: 2, targetDays: 3, inSeason: true },
      { moisture: 30, crop: 'carrot', daysGrown: 3, targetDays: 3 },
      { moisture: 80, crop: 'pumpkin', daysGrown: 4, targetDays: 6 },
      { moisture: 55, crop: 'tomato', daysGrown: 2, targetDays: 2, sellPrice: 8, inSeason: true },
      { moisture: 20, crop: 'carrot', daysGrown: 1, targetDays: 3 },
      { moisture: 88, crop: 'strawberry', daysGrown: 1, targetDays: 3, inSeason: true },
      { moisture: 60, crop: null },
    ]);
    world.toastTimer = 0;
  } else if (shot === 'play') {
    world.screen = 'playing';
    world.day = 10; // Summer Day 3
    world.coins = 54;
    world.totalCoinsEarned = 98;
    world.seasonCoinsEarned = 46;
    world.totalHarvests = 12;
    world.activeTool = 'water';
    world.selectedSeed = 'tomato';
    world.seeds = { carrot: 4, tomato: 5, strawberry: 3, pumpkin: 2 };
    world.harvestBasket = { carrot: 1, tomato: 2, strawberry: 0, pumpkin: 0 };
    world.harvestValues = { carrot: 4, tomato: 16, strawberry: 0, pumpkin: 0 };
    world.dayLog = 'Day 10: 6 grew • 2 ready • 1 dry (stalled)';
    populateSceneBeds(world, [
      { moisture: 92, crop: 'tomato', daysGrown: 2, targetDays: 2, sellPrice: 8, inSeason: true },
      { moisture: 80, crop: 'tomato', daysGrown: 1, targetDays: 2, sellPrice: 8, inSeason: true },
      { moisture: 68, crop: 'strawberry', daysGrown: 2, targetDays: 3, sellPrice: 12, inSeason: true },
      { moisture: 15, crop: 'carrot', daysGrown: 1, targetDays: 3 },
      { moisture: 85, crop: 'strawberry', daysGrown: 3, targetDays: 3, sellPrice: 12, inSeason: true },
      { moisture: 55, crop: 'pumpkin', daysGrown: 3, targetDays: 6 },
      { moisture: 78, crop: 'carrot', daysGrown: 2, targetDays: 3 },
      { moisture: 40, crop: 'tomato', daysGrown: 0, targetDays: 2, sellPrice: 8, inSeason: true },
      { moisture: 88, crop: 'pumpkin', daysGrown: 4, targetDays: 6 },
      { moisture: 62, crop: 'carrot', daysGrown: 3, targetDays: 3 },
      { moisture: 18, crop: null },
      { moisture: 74, crop: 'strawberry', daysGrown: 1, targetDays: 3, sellPrice: 12, inSeason: true },
    ]);
    const bedRect = getBedRect(5);
    world.cursor.x = bedRect.x + bedRect.w * 0.55;
    world.cursor.y = bedRect.y + bedRect.h * 0.45;
    world.toastTimer = 0;
  } else if (shot === 'harvest') {
    world.screen = 'playing';
    world.day = 19; // Autumn Day 5
    world.coins = 112;
    world.totalCoinsEarned = 264;
    world.seasonCoinsEarned = 128;
    world.goalsMet = [true, true, true, false];
    world.totalHarvests = 29;
    world.activeTool = 'water';
    world.selectedSeed = 'pumpkin';
    world.seeds = { carrot: 3, tomato: 2, strawberry: 2, pumpkin: 4 };
    world.harvestBasket = { carrot: 2, tomato: 2, strawberry: 2, pumpkin: 3 };
    world.harvestValues = { carrot: 8, tomato: 12, strawberry: 20, pumpkin: 48 };
    world.dayLog = 'Day 19: Autumn Goal Met! 7 crops ready to harvest!';
    populateSceneBeds(world, [
      { moisture: 82, crop: 'pumpkin', daysGrown: 4, targetDays: 4, sellPrice: 16, inSeason: true },
      { moisture: 76, crop: 'pumpkin', daysGrown: 4, targetDays: 4, sellPrice: 16, inSeason: true },
      { moisture: 90, crop: 'tomato', daysGrown: 4, targetDays: 4 },
      { moisture: 65, crop: 'carrot', daysGrown: 3, targetDays: 3 },
      { moisture: 88, crop: 'pumpkin', daysGrown: 3, targetDays: 4, sellPrice: 16, inSeason: true },
      { moisture: 72, crop: 'strawberry', daysGrown: 5, targetDays: 5 },
      { moisture: 84, crop: 'pumpkin', daysGrown: 4, targetDays: 4, sellPrice: 16, inSeason: true },
      { moisture: 58, crop: 'tomato', daysGrown: 2, targetDays: 4 },
      { moisture: 92, crop: 'carrot', daysGrown: 3, targetDays: 3 },
      { moisture: 68, crop: 'strawberry', daysGrown: 5, targetDays: 5 },
      { moisture: 79, crop: 'pumpkin', daysGrown: 2, targetDays: 4, sellPrice: 16, inSeason: true },
      { moisture: 50, crop: null },
    ]);
    const bedRect = getBedRect(6);
    world.cursor.x = bedRect.x + bedRect.w * 0.5;
    world.cursor.y = bedRect.y + bedRect.h * 0.4;
    world.toastTimer = 0;
  } else if (shot === 'end') {
    world.screen = 'tally';
    world.day = TOTAL_DAYS;
    world.coins = 438;
    world.totalCoinsEarned = 512;
    world.seasonCoinsEarned = 172;
    world.seasonHistory = [58, 124, 158, 172];
    world.goalsMet = [true, true, true, true];
    world.totalHarvests = 48;
    world.toastTimer = 0;
  }

  const demo = params.get('demo') === '1';
  return { shot, demo };
}

export class DemoAutopilot {
  constructor(world) {
    this.world = world;
    this.timer = 0;
    this.stepDelay = 0.25;
  }

  update(dt) {
    this.timer += dt;
    if (this.timer < this.stepDelay) return;
    this.timer = 0;

    const w = this.world;
    if (w.screen === 'title') {
      w.screen = 'playing';
      return;
    }
    if (w.screen === 'tally') {
      return;
    }

    // 1. Harvest any mature crop
    for (let i = 0; i < w.beds.length; i++) {
      if (w.isBedMature(w.beds[i])) {
        const rect = getBedRect(i);
        w.cursor.x = rect.x + rect.w / 2;
        w.cursor.y = rect.y + rect.h / 2;
        w.harvestBed(i);
        return;
      }
    }

    // 2. Sell basket if >= 3 crops
    if (w.getBasketTotal().count >= 3) {
      w.sellAllHarvest();
      return;
    }

    // 3. Plant empty bed with best available seed
    const seasonId = w.getSeason().id;
    const preferred =
      CROP_ORDER.find((id) => CROPS[id].favSeason === seasonId && w.seeds[id] > 0) ||
      CROP_ORDER.find((id) => w.seeds[id] > 0);

    for (let i = 0; i < w.beds.length; i++) {
      if (!w.beds[i].crop) {
        if (preferred) {
          const rect = getBedRect(i);
          w.cursor.x = rect.x + rect.w / 2;
          w.cursor.y = rect.y + rect.h / 2;
          w.plantBed(i, preferred);
          return;
        }
        const buyTarget =
          CROP_ORDER.find((id) => CROPS[id].favSeason === seasonId && w.coins >= CROPS[id].seedPrice) ||
          CROP_ORDER.find((id) => w.coins >= CROPS[id].seedPrice);
        if (buyTarget) {
          w.buySeed(buyTarget);
          return;
        }
      }
    }

    // 4. Water any bed below 50 moisture
    for (let i = 0; i < w.beds.length; i++) {
      if (w.beds[i].crop && w.beds[i].moisture < 50) {
        const rect = getBedRect(i);
        w.cursor.x = rect.x + rect.w / 2;
        w.cursor.y = rect.y + rect.h / 2;
        w.waterBed(i);
        return;
      }
    }

    // 5. End the day
    w.endDay();
  }
}
