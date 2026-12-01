// The screenshot scenes behind ?shot=morning|growing|harvest|autumn. Each one plays the
// real rules forward from a fresh world — planting, watering and ending days through
// the world's own actions — so the frame is what a real game looks like and the
// same seed always gives the same frame. Every scene shows the four things the
// bounty asks for: beds with crops at several growth stages, a watering can in
// the gardener's hand, the seed and harvest inventory, and the season calendar.
import { TOOL_HARVEST, TOOL_WATER } from './config.js';
import { SCREEN_PLAY } from './render.js';

function plant(world, plot, seed) {
  world.selectSeed(seed);
  world.usePlot(plot);
}
function water(world, plot) {
  world.state.tool = TOOL_WATER;
  world.usePlot(plot);
}
function waterAll(world) {
  for (let i = 0; i < world.state.plots.length; i += 1) {
    if (world.state.plots[i].crop) water(world, i);
  }
}
function nextDay(world) {
  world.endDay();
  // The gardener walks instantly to the staged spot in a still frame.
  world.state.gardener.x = world.state.gardener.targetX;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Unknown names stage the morning scene.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;

  if (name === 'growing') {
    // Spring, Day 4: a full garden at mixed stages, watering in progress.
    plant(world, 0, 'radish'); plant(world, 1, 'carrot'); plant(world, 2, 'sunflower');
    plant(world, 3, 'tomato'); plant(world, 4, 'pumpkin'); plant(world, 5, 'radish');
    plant(world, 6, 'carrot'); plant(world, 7, 'sunflower'); plant(world, 8, 'tomato');
    plant(world, 10, 'radish'); plant(world, 11, 'pumpkin'); plant(world, 12, 'carrot');
    waterAll(world);
    nextDay(world); waterAll(world);
    nextDay(world); waterAll(world);
    nextDay(world);
    // The gardener is mid-watering on a sunflower bed, can in hand, drops flying.
    s.tool = TOOL_WATER;
    s.selectedPlot = 7;
    s.gardener.targetX = 500;
    s.gardener.x = 500;
    s.particles.length = 0;
    water(world, 7);
    world.setToast('Watered! The soil is soaked.');
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'harvest') {
    // Spring, Day 7: radishes and carrots ripe, basket already filling, coins up.
    plant(world, 0, 'radish'); plant(world, 1, 'radish'); plant(world, 2, 'carrot');
    plant(world, 3, 'carrot'); plant(world, 4, 'sunflower'); plant(world, 5, 'sunflower');
    plant(world, 6, 'tomato'); plant(world, 7, 'tomato'); plant(world, 8, 'pumpkin');
    plant(world, 9, 'pumpkin'); plant(world, 10, 'radish'); plant(world, 11, 'carrot');
    waterAll(world);
    nextDay(world); waterAll(world);
    nextDay(world); waterAll(world);
    nextDay(world); waterAll(world);
    nextDay(world); waterAll(world);
    nextDay(world);
    // Harvest three ripe beds, then replant one with a fresh radish.
    s.tool = TOOL_HARVEST;
    world.usePlot(0); world.usePlot(1); world.usePlot(2);
    plant(world, 0, 'radish');
    s.tool = TOOL_HARVEST;
    s.selectedPlot = 3;
    s.gardener.targetX = 300;
    s.gardener.x = 300;
    s.particles.length = 0;
    world.setToast('Harvested Radish +12 coins (season bonus!) · basket filling up.');
    return { screen: SCREEN_PLAY, best: s.score };
  }

  if (name === 'autumn') {
    // Autumn, Day 16: pumpkins (the Autumn favourite) ripe among mixed beds.
    // A mid-game garden: the gardener has stocked up on seeds and coins.
    s.seeds = { radish: 10, carrot: 10, sunflower: 10, tomato: 10, pumpkin: 10 };
    s.coins = 120;
    plant(world, 0, 'pumpkin'); plant(world, 1, 'pumpkin'); plant(world, 2, 'tomato');
    plant(world, 3, 'sunflower'); plant(world, 4, 'carrot'); plant(world, 5, 'pumpkin');
    plant(world, 6, 'radish'); plant(world, 7, 'pumpkin'); plant(world, 8, 'tomato');
    plant(world, 9, 'carrot'); plant(world, 10, 'sunflower'); plant(world, 11, 'pumpkin');
    plant(world, 12, 'radish'); plant(world, 13, 'tomato'); plant(world, 14, 'carrot');
    waterAll(world);
    for (let day = 0; day < 13; day += 1) {
      nextDay(world);
      waterAll(world);
    }
    // Day 14, end of Summer: clear some ripe beds and replant, so Autumn shows
    // ripe pumpkins beside young sprouts — several growth stages at once.
    s.tool = TOOL_HARVEST;
    world.usePlot(2); world.usePlot(3); world.usePlot(4);
    world.usePlot(6); world.usePlot(9); world.usePlot(10);
    world.usePlot(12); world.usePlot(13); world.usePlot(14);
    plant(world, 2, 'radish'); plant(world, 3, 'carrot'); plant(world, 4, 'sunflower');
    plant(world, 6, 'tomato'); plant(world, 9, 'radish'); plant(world, 10, 'pumpkin');
    plant(world, 12, 'carrot'); plant(world, 13, 'sunflower'); plant(world, 14, 'tomato');
    waterAll(world);
    nextDay(world);
    waterAll(world);
    nextDay(world);
    // One ripe pumpkin harvested, one more ready, gardener by the pumpkin bed.
    s.tool = TOOL_HARVEST;
    world.usePlot(0);
    s.tool = TOOL_WATER;
    s.selectedPlot = 7;
    s.gardener.targetX = 500;
    s.gardener.x = 500;
    s.particles.length = 0;
    water(world, 7);
    world.setToast('Autumn, Day 16 — pumpkins ripe! Pumpkin grows twice as fast now.');
    return { screen: SCREEN_PLAY, best: s.score };
  }

  // morning: Spring, Day 3 — the first planting, sprouts and young plants, watering.
  plant(world, 0, 'radish'); plant(world, 1, 'carrot'); plant(world, 2, 'sunflower');
  plant(world, 5, 'radish'); plant(world, 6, 'tomato'); plant(world, 7, 'pumpkin');
  plant(world, 10, 'carrot'); plant(world, 11, 'sunflower');
  waterAll(world);
  nextDay(world); waterAll(world);
  nextDay(world);
  s.tool = TOOL_WATER;
  s.selectedPlot = 6;
  s.gardener.targetX = 400;
  s.gardener.x = 400;
  s.particles.length = 0;
  water(world, 6);
  world.setToast('Day 3 — the garden wakes up. 8 crops grew.');
  return { screen: SCREEN_PLAY, best: 0 };
}
