// The game's rules and state, with no drawing and no browser in it: the garden beds,
// the crops growing in them, soil moisture that carries between days, the seasons,
// the seed and harvest inventories, and the coins. Actions return a short message
// (or null) so the caller can show a toast and play a sound without the world
// knowing about screens. step() only ages particles and toasts.
import {
  BEDS, CROP_ORDER, CROPS, MOISTURE_MAX, MOISTURE_NIGHT_LOSS, RAIN_CHANCE,
  SEASON_DAYS, SEASONS, START_COINS, START_SEEDS, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_BUY = 16;

export function seasonOf(day) {
  return Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length;
}
export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}
/** Growth stage 0..3 of a plot: 3 means ripe and ready to harvest. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  if (plot.progress >= crop.days) return 3;
  return Math.min(2, Math.floor((plot.progress / crop.days) * 3));
}
export function isRipe(plot) {
  return plot.crop !== null && plot.progress >= CROPS[plot.crop].days;
}
export function plotRect(index) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: BEDS.x + col * (BEDS.w + BEDS.gapX),
    y: BEDS.y + row * (BEDS.h + BEDS.gapY),
    w: BEDS.w,
    h: BEDS.h,
  };
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    score: 0,
    seeds: { ...START_SEEDS },
    harvest: {},
    plots: [],
    tool: TOOL_WATER,
    seed: 'radish',
    selectedPlot: 7,
    hoverPlot: -1,
    rainToday: false,
    toast: '',
    toastTimer: 0,
    particles: [],
    gardener: { x: 0, y: 0, targetX: 0, facing: 1 },
    stats: { planted: 0, watered: 0, harvested: 0, daysPlayed: 0 },
  };
  for (const id of CROP_ORDER) state.harvest[id] = 0;
  for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) {
    state.plots.push({ crop: null, progress: 0, moisture: 60, sparkle: 0 });
  }

  function setToast(message) {
    state.toast = message;
    state.toastTimer = 3.5;
  }
  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        // Spread at spawn, so a still frame shows a spray, not one dot.
        x: x + (random() - 0.5) * 70, y: y + (random() - 0.5) * 24,
        vx: (random() - 0.5) * 120, vy: -40 - random() * 90,
        life: 0.6 + random() * 0.4, max: 1, color, size: 2 + random() * 3,
      });
    }
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.score = 0;
    state.seeds = { ...START_SEEDS };
    for (const id of CROP_ORDER) state.harvest[id] = 0;
    for (const plot of state.plots) {
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = 60;
      plot.sparkle = 0;
    }
    state.tool = TOOL_WATER;
    state.seed = 'radish';
    state.selectedPlot = 7;
    state.hoverPlot = -1;
    state.rainToday = false;
    state.toast = '';
    state.toastTimer = 0;
    state.particles = [];
    state.stats = { planted: 0, watered: 0, harvested: 0, daysPlayed: 0 };
    const home = plotRect(7);
    state.gardener.x = home.x + home.w / 2;
    state.gardener.targetX = state.gardener.x;
    // The gardener walks the grass path below the beds, can in hand.
    state.gardener.y = 680;
    state.gardener.facing = 1;
  }

  function selectSeed(id) {
    state.seed = id;
    state.tool = TOOL_PLANT;
    return { events: 0, message: `${CROPS[id].name} seeds ready — click an empty bed.` };
  }

  function buySeed(id) {
    const crop = CROPS[id];
    if (state.coins < crop.seedCost) return { events: 0, message: `Not enough coins for ${crop.name} seeds.` };
    state.coins -= crop.seedCost;
    state.seeds[id] += 1;
    return { events: EVENT_BUY, message: `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.` };
  }

  function usePlot(index) {
    const plot = state.plots[index];
    if (!plot) return { events: 0, message: null };
    state.selectedPlot = index;
    const rect = plotRect(index);
    state.gardener.targetX = rect.x + rect.w / 2;
    state.gardener.facing = state.gardener.targetX >= state.gardener.x ? 1 : -1;
    if (state.tool === TOOL_PLANT) {
      if (plot.crop) return { events: 0, message: 'That bed is already planted.' };
      if (state.seeds[state.seed] <= 0) return { events: 0, message: `Out of ${CROPS[state.seed].name} seeds — buy more.` };
      state.seeds[state.seed] -= 1;
      plot.crop = state.seed;
      plot.progress = 0;
      plot.moisture = Math.max(plot.moisture, 40);
      state.stats.planted += 1;
      burst(rect.x + rect.w / 2, rect.y + rect.h / 2, '#8a6242', 10);
      return { events: EVENT_PLANT, message: `Planted ${CROPS[state.seed].name} — ${CROPS[state.seed].days} days to harvest.` };
    }
    if (state.tool === TOOL_WATER) {
      if (plot.moisture >= MOISTURE_MAX) return { events: 0, message: 'This bed is already soaked.' };
      plot.moisture = MOISTURE_MAX;
      state.stats.watered += 1;
      burst(rect.x + rect.w / 2, rect.y + rect.h / 2, '#4aa8e0', 16);
      return { events: EVENT_WATER, message: 'Watered! The soil is soaked.' };
    }
    // TOOL_HARVEST
    if (!plot.crop) return { events: 0, message: 'Nothing planted here yet.' };
    if (!isRipe(plot)) {
      const left = CROPS[plot.crop].days - plot.progress;
      return { events: 0, message: `${CROPS[plot.crop].name} needs ${left} more day${left > 1 ? 's' : ''}.` };
    }
    const crop = CROPS[plot.crop];
    const bonus = seasonOf(state.day) === crop.season ? 4 : 0;
    const value = crop.sell + bonus;
    state.coins += value;
    state.earned += value;
    state.harvest[plot.crop] += 1;
    state.harvested += 1;
    state.score = state.earned + state.harvested * 5;
    state.stats.harvested += 1;
    burst(rect.x + rect.w / 2, rect.y + 50, crop.color, 18);
    plot.crop = null;
    plot.progress = 0;
    plot.moisture = 50;
    return { events: EVENT_HARVEST, message: `Harvested ${crop.name} +${value} coins${bonus ? ' (season bonus!)' : ''}.` };
  }

  function endDay() {
    const rain = random() < RAIN_CHANCE;
    state.rainToday = rain;
    let grew = 0;
    let ripe = 0;
    for (const plot of state.plots) {
      if (rain) plot.moisture = MOISTURE_MAX;
      if (!plot.crop) {
        plot.moisture = Math.max(0, plot.moisture - MOISTURE_NIGHT_LOSS);
        continue;
      }
      const crop = CROPS[plot.crop];
      if (plot.moisture > 0 || rain) {
        const gain = seasonOf(state.day) === crop.season ? 2 : 1;
        plot.progress = Math.min(crop.days, plot.progress + gain);
        grew += 1;
      }
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_NIGHT_LOSS);
      if (isRipe(plot)) ripe += 1;
    }
    state.day += 1;
    state.stats.daysPlayed += 1;
    const seasonChanged = dayInSeason(state.day) === 1;
    let message = rain
      ? `Day ${state.day} — rain fell overnight, every bed is soaked!`
      : `Day ${state.day} — the garden wakes up.`;
    if (seasonChanged) message = `Day ${state.day} — ${SEASONS[seasonOf(state.day)].name} begins! ${CROPS[CROP_ORDER.find((id) => CROPS[id].season === seasonOf(state.day))].name} grows twice as fast now.`;
    else if (ripe > 0) message += ` ${ripe} crop${ripe > 1 ? 's are' : ' is'} ripe — harvest with the basket!`;
    else if (grew > 0) message += ` ${grew} crop${grew > 1 ? 's' : ''} grew.`;
    setToast(message);
    return { events: EVENT_DAY, message };
  }

  /** One fixed step: particles drift, toasts fade, the gardener walks to the bed. */
  function step(dt) {
    if (state.toastTimer > 0) state.toastTimer = Math.max(0, state.toastTimer - dt);
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    const g = state.gardener;
    const dx = g.targetX - g.x;
    if (Math.abs(dx) > 2) {
      g.x += Math.sign(dx) * Math.min(Math.abs(dx), 260 * dt);
      g.facing = dx > 0 ? 1 : -1;
    }
    for (const plot of state.plots) if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt);
    return 0;
  }

  reset();
  return { state, reset, selectSeed, buySeed, usePlot, endDay, step, setToast };
}