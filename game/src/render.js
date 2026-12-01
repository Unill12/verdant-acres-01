// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. All art is procedural canvas shapes — no images, no network.
// The beds are the hero: big, in the middle, with crops drawn recognisably at every
// stage, a moisture bar under each one, and the gardener standing by with a
// watering can in hand. The season calendar, seed inventory and harvest basket
// stay on screen at all times, so a screenshot always shows them.
import {
  BEDS, CROP_ORDER, CROPS, FIELD, FONT, MOISTURE_MAX, PALETTE, SEASON_DAYS,
  SEASONS, SIDEBAR, TOOLS,
} from './config.js';
import { dayInSeason, isRipe, plotRect, seasonOf, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

// Sidebar geometry, shared with the hit test below.
const TOOL_Y = 112;
const TOOL_H = 62;
const SEED_Y = 216;
const SEED_H = 46;
const END_DAY = { x: 1064, y: 12, w: 192, h: 52 };

function toolRect(index) {
  return { x: SIDEBAR.x + 8 + index * 84, y: TOOL_Y, w: 76, h: TOOL_H };
}
function seedRect(index) {
  return { x: SIDEBAR.x + 8, y: SEED_Y + index * SEED_H, w: SIDEBAR.w - 16, h: SEED_H - 6 };
}
function buyRect(index) {
  const r = seedRect(index);
  return { x: r.x + r.w - 58, y: r.y + 8, w: 50, h: 24 };
}
function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/**
 * What a click at playfield (x, y) hits: a plot, a tool card, a seed row, a seed's
 * buy button, the End Day button, or nothing. The loop acts on the answer.
 */
export function pick(state, x, y) {
  if (inside(END_DAY, x, y)) return { type: 'endday', index: -1 };
  for (let i = 0; i < state.plots.length; i += 1) {
    if (inside(plotRect(i), x, y)) return { type: 'plot', index: i };
  }
  for (let i = 0; i < TOOLS.length; i += 1) {
    if (inside(toolRect(i), x, y)) return { type: 'tool', index: i };
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(buyRect(i), x, y)) return { type: 'buy', index: i };
    if (inside(seedRect(i), x, y)) return { type: 'seed', index: i };
  }
  return { type: 'none', index: -1 };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }
  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }
  function circle(x, y, r) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }
  function leaf(x, y, len, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, -len / 2, len / 4, len / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  // ---- crops: one recognisable silhouette per crop, per growth stage ----
  function drawCrop(id, cx, baseY, stage, ripe) {
    const crop = CROPS[id];
    const s = stage;
    if (s === 0) {
      leaf(cx - 6, baseY, 14, -0.5, crop.leaf);
      leaf(cx + 6, baseY, 14, 0.5, crop.leaf);
      return;
    }
    if (s === 1) {
      context.strokeStyle = crop.leaf;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, baseY);
      context.lineTo(cx, baseY - 22);
      context.stroke();
      leaf(cx - 8, baseY - 10, 18, -0.7, crop.leaf);
      leaf(cx + 8, baseY - 10, 18, 0.7, crop.leaf);
      leaf(cx, baseY - 20, 16, 0, crop.leaf);
      return;
    }
    if (id === 'sunflower') {
      context.strokeStyle = '#4a8f3c';
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(cx, baseY);
      context.lineTo(cx, baseY - (s === 2 ? 44 : 62));
      context.stroke();
      leaf(cx - 10, baseY - 24, 20, -0.8, crop.leaf);
      leaf(cx + 10, baseY - 30, 20, 0.8, crop.leaf);
      const hy = baseY - (s === 2 ? 52 : 70);
      context.fillStyle = s === 2 ? '#7a9a3a' : '#f2c230';
      circle(cx, hy, s === 2 ? 10 : 16);
      if (s === 3) {
        context.fillStyle = '#6b4423';
        circle(cx, hy, 9);
      }
      return;
    }
    if (id === 'pumpkin') {
      leaf(cx - 22, baseY - 6, 24, -0.9, crop.leaf);
      leaf(cx + 22, baseY - 6, 24, 0.9, crop.leaf);
      leaf(cx, baseY - 14, 22, 0, crop.leaf);
      if (s === 3) {
        context.fillStyle = crop.color;
        context.beginPath();
        context.ellipse(cx, baseY - 12, 30, 22, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#b85f14';
        context.lineWidth = 2;
        for (const dx of [-14, 0, 14]) {
          context.beginPath();
          context.ellipse(cx + dx, baseY - 12, 6, 20, 0, 0, Math.PI * 2);
          context.stroke();
        }
      } else {
        context.fillStyle = '#e8a34c';
        circle(cx, baseY - 8, 7);
      }
      return;
    }
    // Radish, carrot, tomato: leafy tops with fruit showing at stage 3.
    context.strokeStyle = crop.leaf;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx, baseY);
    context.lineTo(cx, baseY - 26);
    context.stroke();
    leaf(cx - 12, baseY - 12, 22, -0.8, crop.leaf);
    leaf(cx + 12, baseY - 12, 22, 0.8, crop.leaf);
    leaf(cx, baseY - 26, 20, 0, crop.leaf);
    if (s === 2) {
      context.fillStyle = '#8fae4a';
      circle(cx - 10, baseY - 6, 5);
      circle(cx + 10, baseY - 6, 5);
    }
    if (s === 3) {
      context.fillStyle = crop.color;
      if (id === 'radish') {
        circle(cx, baseY - 8, 13);
        context.fillStyle = '#f2e6e6';
        context.beginPath();
        context.ellipse(cx, baseY - 2, 8, 5, 0, 0, Math.PI * 2);
        context.fill();
      } else if (id === 'carrot') {
        context.beginPath();
        context.moveTo(cx - 9, baseY - 4);
        context.lineTo(cx + 9, baseY - 4);
        context.lineTo(cx, baseY + 12);
        context.closePath();
        context.fill();
      } else {
        circle(cx - 12, baseY - 4, 8);
        circle(cx + 11, baseY - 2, 8);
        circle(cx, baseY - 12, 8);
      }
      if (ripe) {
        context.strokeStyle = '#ffd94d';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(cx, baseY - 14, 34, 0, Math.PI * 2);
        context.stroke();
      }
    }
  }

  // ---- the gardener: straw hat, apron, and a watering can in hand ----
  // Drawn at 0.8 scale on the grass path below the beds, so the head stays
  // under the beds and never covers a crop or its label.
  function drawGardener(state) {
    const g = state.gardener;
    const dir = g.facing;
    context.save();
    context.translate(g.x, g.y);
    context.scale(0.8, 0.8);
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.18)';
    context.beginPath();
    context.ellipse(0, 2, 30, 7, 0, 0, Math.PI * 2);
    context.fill();
    // Legs and boots.
    context.fillStyle = '#5b4636';
    context.fillRect(-12, -34, 10, 30);
    context.fillRect(2, -34, 10, 30);
    context.fillStyle = '#3d2f22';
    context.fillRect(-14, -6, 14, 7);
    context.fillRect(2, -6, 14, 7);
    // Apron body.
    context.fillStyle = '#4a7fb5';
    roundRect(-16, -66, 32, 36, 8);
    context.fill();
    context.fillStyle = '#e8dcc0';
    roundRect(-16, -66, 32, 12, 6);
    context.fill();
    // Head + straw hat.
    context.fillStyle = '#f0c08a';
    circle(0, -78, 13);
    context.fillStyle = '#e8c96a';
    context.beginPath();
    context.ellipse(0, -86, 24, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9b64a';
    context.fillRect(-11, -100, 22, 14);
    // Arm holding the watering can out in front.
    const canX = dir * 26;
    context.strokeStyle = '#f0c08a';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(dir * 8, -58);
    context.lineTo(canX, -46);
    context.stroke();
    drawWateringCan(canX, -44, dir, 1);
    context.restore();
  }

  function drawWateringCan(x, y, dir, scale) {
    context.save();
    context.translate(x, y);
    context.scale(dir * scale, scale);
    // Body.
    context.fillStyle = '#5b8fd6';
    roundRect(-14, -12, 28, 24, 6);
    context.fill();
    context.fillStyle = '#4a7cc0';
    roundRect(-14, -12, 28, 8, 6);
    context.fill();
    // Spout, tipped down, with a rose head.
    context.strokeStyle = '#5b8fd6';
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(12, -4);
    context.lineTo(26, 4);
    context.stroke();
    context.fillStyle = '#4a7cc0';
    circle(28, 6, 6);
    // Handle.
    context.strokeStyle = '#3d6aa8';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(-14, 0, 9, Math.PI / 2, Math.PI * 1.5);
    context.stroke();
    context.restore();
  }

  function drawSeasonCalendar(state) {
    const x0 = 470;
    const y0 = 14;
    text('SEASON CALENDAR', x0 + 130, y0 + 12, 11, PALETTE.muted, 'center', true);
    const season = seasonOf(state.day);
    const day = dayInSeason(state.day);
    for (let s = 0; s < 4; s += 1) {
      const bx = x0 + s * 66;
      const current = s === season;
      context.fillStyle = current ? '#ffffff' : 'rgba(255,255,255,0.45)';
      roundRect(bx, y0 + 18, 60, 34, 7);
      context.fill();
      if (current) {
        context.strokeStyle = SEASONS[s].leaf;
        context.lineWidth = 2;
        roundRect(bx, y0 + 18, 60, 34, 7);
        context.stroke();
      }
      text(SEASONS[s].short, bx + 30, y0 + 33, 12, PALETTE.text, 'center', true);
      for (let d = 0; d < SEASON_DAYS; d += 1) {
        const dotX = bx + 8 + d * 7;
        const dotY = y0 + 44;
        const done = current ? d < day : s < season || (season === 0 && s === 3);
        context.fillStyle = done ? SEASONS[s].leaf : 'rgba(0,0,0,0.18)';
        circle(dotX, dotY, 2.6);
      }
    }
    const bonus = CROP_ORDER.find((id) => CROPS[id].season === season);
    text(`${SEASONS[season].name} · Day ${day} of ${SEASON_DAYS} · ${CROPS[bonus].name} grows 2x`, x0 + 130, y0 + 62, 11, PALETTE.muted, 'center');
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, 80);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, 80, FIELD.width, 3);
    // Title + day.
    leaf(40, 34, 22, -0.6, '#5da24a');
    leaf(48, 30, 22, 0.6, '#3f9142');
    text('VERDANT ACRES', 62, 36, 26, PALETTE.text, 'left', true);
    text(`Day ${state.day} · ${SEASONS[seasonOf(state.day)].name}`, 62, 60, 15, PALETTE.muted, 'left');
    drawSeasonCalendar(state);
    // Coins + score.
    context.fillStyle = PALETTE.coin;
    circle(836, 30, 11);
    context.fillStyle = '#b8860b';
    text('$', 836, 34, 14, '#7a5c00', 'center', true);
    text(`${state.coins} coins`, 852, 36, 20, PALETTE.text, 'left', true);
    text(`Score ${state.score} · Best harvest ${state.harvested}`, 852, 60, 13, PALETTE.muted, 'left');
    // End Day button.
    context.fillStyle = PALETTE.button;
    roundRect(END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 10);
    context.fill();
    text('End Day  (E)', END_DAY.x + END_DAY.w / 2, END_DAY.y + 34, 20, PALETTE.buttonText, 'center', true);
  }

  function drawBeds(state, hover) {
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const r = plotRect(i);
      const wet = plot.moisture / MOISTURE_MAX;
      // Soil: darker and richer the wetter it is.
      context.fillStyle = PALETTE.soilEdge;
      roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
      context.fill();
      context.fillStyle = wet > 0.5 ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(r.x, r.y, r.w, r.h, 9);
      context.fill();
      // Furrows.
      context.strokeStyle = 'rgba(0,0,0,0.15)';
      context.lineWidth = 3;
      for (let f = 1; f <= 3; f += 1) {
        const fy = r.y + (r.h / 4) * f;
        context.beginPath();
        context.moveTo(r.x + 10, fy);
        context.lineTo(r.x + r.w - 10, fy);
        context.stroke();
      }
      const cx = r.x + r.w / 2;
      const baseY = r.y + r.h - 42;
      if (plot.crop) {
        drawCrop(plot.crop, cx, baseY, stageOf(plot), isRipe(plot));
        const crop = CROPS[plot.crop];
        text(crop.name, cx, r.y + 20, 13, '#fff8e6', 'center', true);
        if (isRipe(plot)) text('READY!', cx, r.y + r.h - 22, 15, '#ffd94d', 'center', true);
        else text(`${plot.progress}/${crop.days} days`, cx, r.y + r.h - 22, 12, '#e8dcc0', 'center');
      } else {
        text('empty bed', cx, r.y + r.h / 2 - 6, 13, 'rgba(255,248,230,0.65)', 'center');
        text('click to plant', cx, r.y + r.h / 2 + 12, 11, 'rgba(255,248,230,0.45)', 'center');
      }
      // Moisture bar.
      context.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(r.x + 10, r.y + r.h - 14, r.w - 20, 7, 3);
      context.fill();
      context.fillStyle = PALETTE.water;
      if (wet > 0) {
        roundRect(r.x + 10, r.y + r.h - 14, (r.w - 20) * wet, 7, 3);
        context.fill();
      }
      // Hover + selection outlines.
      if (state.selectedPlot === i) {
        context.strokeStyle = '#ffd94d';
        context.lineWidth = 3;
        roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
        context.stroke();
      } else if (hover.inside && hover.x >= r.x && hover.x < r.x + r.w && hover.y >= r.y && hover.y < r.y + r.h) {
        context.strokeStyle = 'rgba(255,255,255,0.7)';
        context.lineWidth = 2;
        roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
        context.stroke();
      }
    }
  }

  function drawSidebar(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 12);
    context.stroke();
    text('TOOLS  (1/2/3)', SIDEBAR.x + 12, SIDEBAR.y + 20, 13, PALETTE.muted, 'left', true);
    for (let i = 0; i < TOOLS.length; i += 1) {
      const r = toolRect(i);
      const selected = state.tool === TOOLS[i].id;
      context.fillStyle = selected ? '#dcebc8' : '#f3ead2';
      roundRect(r.x, r.y, r.w, r.h, 8);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.button;
        context.lineWidth = 3;
        roundRect(r.x, r.y, r.w, r.h, 8);
        context.stroke();
      }
      const cx = r.x + r.w / 2;
      if (TOOLS[i].id === 1) drawWateringCan(cx, r.y + 26, 1, 1.1);
      else if (TOOLS[i].id === 0) {
        context.fillStyle = '#8a8f98';
        context.beginPath();
        context.moveTo(cx, r.y + 42);
        context.lineTo(cx - 10, r.y + 16);
        context.lineTo(cx + 10, r.y + 16);
        context.closePath();
        context.fill();
        context.fillStyle = '#6b4a2e';
        context.fillRect(cx - 3, r.y + 42, 6, 10);
      } else {
        context.strokeStyle = '#a8763e';
        context.lineWidth = 4;
        context.beginPath();
        context.arc(cx, r.y + 26, 13, 0, Math.PI);
        context.stroke();
        context.beginPath();
        context.moveTo(cx - 13, r.y + 26);
        context.lineTo(cx + 13, r.y + 26);
        context.stroke();
        context.fillStyle = '#d94f5c';
        circle(cx - 5, r.y + 22, 5);
        context.fillStyle = '#e8822e';
        circle(cx + 5, r.y + 22, 5);
      }
      text(TOOLS[i].name, cx, r.y + 56, 11, PALETTE.text, 'center', true);
    }
    // Seed inventory.
    text('SEED INVENTORY  (Q/W/R/T/Y)', SIDEBAR.x + 12, SEED_Y - 8, 13, PALETTE.muted, 'left', true);
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const crop = CROPS[id];
      const r = seedRect(i);
      const selected = state.tool === 0 && state.seed === id;
      context.fillStyle = selected ? '#dcebc8' : '#fdf6e3';
      roundRect(r.x, r.y, r.w, r.h, 8);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.button;
        context.lineWidth = 2;
        roundRect(r.x, r.y, r.w, r.h, 8);
        context.stroke();
      }
      // Mini crop icon: a fruit dot with two leaves, sized to the row.
      context.fillStyle = crop.color;
      circle(r.x + 22, r.y + 24, 9);
      leaf(r.x + 14, r.y + 14, 14, -0.7, crop.leaf);
      leaf(r.x + 30, r.y + 14, 14, 0.7, crop.leaf);
      text(crop.name, r.x + 44, r.y + 18, 14, PALETTE.text, 'left', true);
      const bonus = SEASONS[crop.season].short;
      text(`${crop.days}d · ${crop.sell}c · ${bonus} 2x`, r.x + 44, r.y + 34, 11, PALETTE.muted, 'left');
      text(`x${state.seeds[id]}`, r.x + r.w - 66, r.y + 18, 14, PALETTE.text, 'right', true);
      const b = buyRect(i);
      context.fillStyle = state.coins >= crop.seedCost ? '#e8a33d' : '#c9b896';
      roundRect(b.x, b.y, b.w, b.h, 6);
      context.fill();
      text(`+ Buy ${crop.seedCost}c`, b.x + b.w / 2, b.y + 17, 11, '#ffffff', 'center', true);
    }
    // Harvest inventory.
    const hy = SEED_Y + CROP_ORDER.length * SEED_H + 8;
    text('HARVEST BASKET', SIDEBAR.x + 12, hy, 13, PALETTE.muted, 'left', true);
    let hx = SIDEBAR.x + 12;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      context.fillStyle = crop.color;
      circle(hx + 8, hy + 18, 7);
      text(`${state.harvest[id]}`, hx + 20, hy + 23, 13, PALETTE.text, 'left', true);
      hx += 48;
    }
    text(`Earned ${state.earned} coins · ${state.harvested} harvested`, SIDEBAR.x + 12, hy + 44, 12, PALETTE.muted, 'left');
    text('Tip: water every bed, then End Day.', SIDEBAR.x + 12, SIDEBAR.y + SIDEBAR.h - 12, 12, PALETTE.muted, 'left');
  }

  function drawField(state, hover) {
    const season = SEASONS[seasonOf(state.day)];
    context.fillStyle = season.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun and clouds.
    context.fillStyle = '#fff3b0';
    circle(1180, 60, 26);
    context.fillStyle = 'rgba(255,255,255,0.75)';
    context.beginPath();
    context.ellipse(200, 40, 60, 16, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(560, 28, 46, 12, 0, 0, Math.PI * 2);
    context.fill();
    // Grass.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 83, FIELD.width, FIELD.height - 83);
    context.fillStyle = PALETTE.grassDark;
    for (let x = 0; x < FIELD.width; x += 46) {
      context.fillRect(x, 620, 26, 100);
    }
    // Rain streaks on a rainy day.
    if (state.rainToday) {
      context.strokeStyle = 'rgba(180,210,255,0.6)';
      context.lineWidth = 2;
      for (let x = 40; x < FIELD.width; x += 70) {
        context.beginPath();
        context.moveTo(x, 90);
        context.lineTo(x - 8, 130);
        context.stroke();
      }
      text('Rain today — every bed is soaked!', 500, 110, 14, '#dceaff', 'center', true);
    }
    drawBeds(state, hover);
    drawGardener(state);
    drawSidebar(state);
    // Particles (water drops, harvest sparkles).
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life / p.max);
      context.fillStyle = p.color;
      circle(p.x, p.y, p.size);
    }
    context.globalAlpha = 1;
    // Toast banner along the very bottom, under the gardener's feet.
    if (state.toastTimer > 0) {
      const msg = state.toast;
      context.font = `15px ${FONT}`;
      const w = context.measureText(msg).width + 32;
      context.fillStyle = 'rgba(44,36,23,0.88)';
      roundRect(500 - w / 2, 682, w, 30, 9);
      context.fill();
      text(msg, 500, 703, 15, '#fff8e6', 'center');
    } else {
      // Bottom hints, shown when no toast is up.
      text('Click a bed to plant / water / harvest · 1/2/3 tools · Q W R T Y seeds · E end day · P pause · M mute', 500, 706, 12, 'rgba(255,248,230,0.8)', 'center');
    }
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 34 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(30,40,25,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, width, height, 16);
    context.stroke();
    text(title, FIELD.width / 2, y + 66, 44, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 116 + index * 34, 19, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 20, PALETTE.button, 'center', true);
  }

  const TITLE_LINES = [
    'Plant seeds, water the beds, harvest ripe crops.',
    'Each crop ripens on its own schedule — and grows twice',
    'as fast in its favourite season. Watch the calendar!',
    '',
  ];
  const PAUSED_LINES = ['The garden waits for you.'];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, hover) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state, hover || { inside: false, x: -1, y: -1 });
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[3] = `Best score: ${best}`;
      drawPanel('VERDANT ACRES', TITLE_LINES, 'Press Space or click to start gardening');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
