// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and paused. There is no
// game over — a garden keeps growing; the score is the coins earned plus the harvest.
//
// ?seed=N fixes the rain pattern. ?shot=morning|growing|harvest|autumn (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROP_ORDER, STEP, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_BUY, EVENT_DAY, EVENT_HARVEST, EVENT_PLANT, EVENT_WATER,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput,
} from './input.js';
import { createRenderer, pick, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** A lively garden behind the title panel, so the title already shows the game. */
function stageTitleGarden() {
  world.reset();
  const plant = (plot, seed) => {
    world.selectSeed(seed);
    world.usePlot(plot);
  };
  plant(0, 'radish'); plant(1, 'carrot'); plant(2, 'sunflower');
  plant(6, 'tomato'); plant(7, 'pumpkin'); plant(11, 'radish');
  world.state.tool = TOOL_WATER;
  world.state.selectedPlot = 7;
  world.state.gardener.targetX = 500;
  world.state.gardener.x = 500;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { inside: false, x: -1, y: -1 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  stageTitleGarden();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water the beds, harvest ripe crops.');
  }

  function playSound(events) {
    if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_BUY) audio.buy();
    else if (events & EVENT_DAY) audio.day();
  }

  function handleClick(click) {
    const hit = pick(world.state, click.x, click.y);
    if (hit.type === 'none') return;
    if (hit.type === 'endday') {
      const result = world.endDay();
      playSound(result.events);
      announce(result.message);
      return;
    }
    if (hit.type === 'tool') {
      world.state.tool = hit.index;
      announce(`${['Trowel', 'Watering Can', 'Basket'][hit.index]} selected.`);
      return;
    }
    if (hit.type === 'seed') {
      const result = world.selectSeed(CROP_ORDER[hit.index]);
      announce(result.message);
      return;
    }
    if (hit.type === 'buy') {
      const result = world.buySeed(CROP_ORDER[hit.index]);
      if (result.events) playSound(result.events);
      else audio.error();
      announce(result.message);
      return;
    }
    const result = world.usePlot(hit.index);
    if (result.events) playSound(result.events);
    else if (result.message) audio.error();
    if (result.message) announce(result.message);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      else if (input.takeClicks().length > 0) {
        audio.unlock();
        startGame();
      }
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    const toolKey = input.takeToolKey();
    if (toolKey >= 0) {
      world.state.tool = toolKey;
      announce(`${['Trowel', 'Watering Can', 'Basket'][toolKey]} selected.`);
    }
    const seedKey = input.takeSeedKey();
    if (seedKey >= 0) {
      const result = world.selectSeed(CROP_ORDER[seedKey]);
      announce(result.message);
    }
    if (actions & ACTION_END_DAY) {
      const result = world.endDay();
      playSound(result.events);
      announce(result.message);
    }
    if (actions & ACTION_CONFIRM) {
      // Space on the play screen ends the day too, like the End Day button.
      const result = world.endDay();
      playSound(result.events);
      announce(result.message);
    }
    for (const click of input.takeClicks()) {
      audio.unlock();
      handleClick(click);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    renderer.draw(world.state, screen, best, input.hover);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Verdant Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
