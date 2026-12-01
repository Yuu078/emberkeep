// EMBERKEEP — everything nailed to the screen's edges.
// Health, hunger and warmth as chunky ember-lit bars; a sun-and-moon dial
// for the hour; the backpack as six wooden slots; and the build bar, three
// recipe plaques the mouse can press. All drawn in the world's own palette
// of dark wood, parchment and ember orange.

import { RECIPES, ITEM_DEFS, MAX_HEALTH, MAX_HUNGER, MAX_WARMTH, COLORS } from './config.js';
import { canAfford, costText } from './crafting.js';
import { clamp } from './random.js';

const SLOT_ITEMS = ['wood', 'stone', 'berry', 'resin', 'meat', 'roast'];
const SLOT_SHORT = { wood: 'WOOD', stone: 'STONE', berry: 'BERRY', resin: 'RESIN', meat: 'MEAT', roast: 'ROAST' };

export function drawItemIcon(ctx, item, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 24, s / 24);
  if (item === 'wood') {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(-10, -4, 20, 8);
    ctx.fillStyle = '#c89b62';
    ctx.beginPath(); ctx.arc(10, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a30';
    ctx.beginPath(); ctx.arc(10, 0, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'stone') {
    ctx.fillStyle = '#9aa3ad';
    ctx.beginPath();
    ctx.moveTo(-9, 6); ctx.lineTo(-5, -6); ctx.lineTo(4, -8); ctx.lineTo(10, 2); ctx.lineTo(7, 6);
    ctx.closePath(); ctx.fill();
  } else if (item === 'berry') {
    ctx.fillStyle = '#e5577a';
    ctx.beginPath(); ctx.arc(-4, 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1, 6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f6b4c';
    ctx.fillRect(-1, -10, 2.4, 6);
  } else if (item === 'resin') {
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.quadraticCurveTo(8, 2, 6, 6); ctx.quadraticCurveTo(3, 10, 0, 10);
    ctx.quadraticCurveTo(-3, 10, -6, 6); ctx.quadraticCurveTo(-8, 2, 0, -10);
    ctx.fill();
    ctx.fillStyle = '#ffe1a0';
    ctx.beginPath(); ctx.arc(-2, 2, 2, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'meat') {
    ctx.fillStyle = '#c96f6f';
    ctx.beginPath(); ctx.ellipse(-2, 0, 9, 6.4, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8d9c0';
    ctx.beginPath(); ctx.arc(8, -4, 3, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'roast') {
    ctx.fillStyle = '#a5502f';
    ctx.beginPath(); ctx.ellipse(-2, 0, 9.6, 6.8, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6e3319';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-7, -3); ctx.lineTo(3, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(6, 2); ctx.stroke();
    ctx.fillStyle = '#e8d9c0';
    ctx.beginPath(); ctx.arc(8, -4, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,16,9,0.82)';
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 15, 7); ctx.fill();
  if (frac > 0.01) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, (w - 3) * clamp(frac, 0, 1), 12, 6); ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(icon, x + 4, y - 3);
  ctx.fillStyle = 'rgba(243,226,188,0.85)';
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText(label, x + 16, y - 3);
}

export function drawVitals(ctx, player) {
  panel(ctx, 14, 14, 232, 96);
  bar(ctx, 30, 34, 200, player.health / MAX_HEALTH, '#d84f4f', `HEALTH ${Math.ceil(player.health)}`, '♥');
  bar(ctx, 30, 62, 200, player.hunger / MAX_HUNGER, '#e8973c', `HUNGER ${Math.ceil(player.hunger)}`, '●');
  bar(ctx, 30, 90, 200, player.warmth / MAX_WARMTH, '#57a7d8', `WARMTH ${Math.ceil(player.warmth)}`, '❄');
  if (player.warmth < 30) {
    ctx.fillStyle = '#a8d4f0';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('FREEZING — GET TO FIRELIGHT', 30, 104);
  }
}

export function drawClock(ctx, phase, day, phaseFrac) {
  const cx = 640;
  const cy = 46;
  panel(ctx, cx - 108, 12, 216, 62);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = phase === 'day' ? `DAY ${day}` : phase === 'dusk' ? `DUSK — DAY ${day}` : `NIGHT ${day}`;
  ctx.fillText(label, cx, 36);
  // A sun or moon rides a thin track under the label: the phase's progress.
  const trackW = 148;
  const trackX = cx - trackW / 2;
  ctx.fillStyle = 'rgba(243,226,188,0.25)';
  ctx.beginPath(); ctx.roundRect(trackX, 46, trackW, 4, 2); ctx.fill();
  ctx.fillStyle = phase === 'night' ? '#a8c6e8' : '#ffc46b';
  ctx.beginPath(); ctx.roundRect(trackX, 46, trackW * clamp(phaseFrac, 0, 1), 4, 2); ctx.fill();
  const ox = trackX + trackW * clamp(phaseFrac, 0, 1);
  ctx.fillStyle = phase === 'night' ? '#dfe8f2' : '#ffc46b';
  ctx.beginPath(); ctx.arc(ox, 48, 6, 0, Math.PI * 2); ctx.fill();
  if (phase === 'night') {
    ctx.fillStyle = 'rgba(19,28,46,0.9)';
    ctx.beginPath(); ctx.arc(ox + 2.6, 46, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(243,226,188,0.8)';
  ctx.font = '10.5px system-ui, sans-serif';
  const sub = phase === 'day' ? 'gather while it is light' : phase === 'dusk' ? 'the pack is waking…' : 'hold the light';
  ctx.fillText(sub, cx, 68);
}

export function drawInventory(ctx, player) {
  const slot = 52;
  const gap = 7;
  const total = SLOT_ITEMS.length * slot + (SLOT_ITEMS.length - 1) * gap;
  const x0 = (1280 - total) / 2;
  const y = 720 - slot - 14;
  panel(ctx, x0 - 9, y - 9, total + 18, slot + 18);
  SLOT_ITEMS.forEach((item, i) => {
    const x = x0 + i * (slot + gap);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.roundRect(x, y, slot, slot, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(243,226,188,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawItemIcon(ctx, item, x + slot / 2, y + slot / 2 - 4, 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(player.inventory[item] || 0), x + slot - 6, y + slot - 7);
    ctx.fillStyle = 'rgba(243,226,188,0.55)';
    ctx.font = '8.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(SLOT_SHORT[item], x + slot / 2, y + slot - 7);
  });
}

export function buildButtonRects() {
  const w = 118;
  const h = 56;
  const gap = 8;
  const y = 720 - h - 14;
  const x0 = 1280 - 14 - (w * 3 + gap * 2);
  return Object.keys(RECIPES).map((kind, i) => ({ kind, x: x0 + i * (w + gap), y, w, h }));
}

export function drawBuildBar(ctx, player, selected) {
  for (const r of buildButtonRects()) {
    const afford = canAfford(player.inventory, r.kind);
    panel(ctx, r.x, r.y, r.w, r.h);
    if (selected === r.kind) {
      ctx.strokeStyle = COLORS.emberBright;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.stroke();
    }
    ctx.globalAlpha = afford ? 1 : 0.45;
    ctx.fillStyle = COLORS.parchment;
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(RECIPES[r.kind].label.toUpperCase(), r.x + r.w / 2, r.y + 20);
    ctx.fillStyle = afford ? '#ffc46b' : '#c0574f';
    ctx.font = '10.5px system-ui, sans-serif';
    ctx.fillText(costText(r.kind), r.x + r.w / 2, r.y + 37);
    ctx.fillStyle = 'rgba(243,226,188,0.6)';
    ctx.font = '9.5px system-ui, sans-serif';
    ctx.fillText(`press ${Object.keys(RECIPES).indexOf(r.kind) + 1}`, r.x + r.w / 2, r.y + 50);
    ctx.globalAlpha = 1;
  }
}

export function drawPopups(ctx, popups, cam) {
  ctx.textAlign = 'center';
  for (const p of popups) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(30,20,8,0.85)';
    ctx.shadowBlur = 5;
    ctx.fillText(p.text, p.x - cam.x, p.y - cam.y - (1 - a) * 26);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
}

export function drawToast(ctx, toast) {
  if (!toast) return;
  const a = clamp(toast.life / 0.6, 0, 1);
  ctx.globalAlpha = Math.min(1, a + 0.2);
  ctx.font = '600 14px system-ui, sans-serif';
  const w = ctx.measureText(toast.text).width + 30;
  panel(ctx, (1280 - w) / 2, 92, w, 30);
  ctx.fillStyle = COLORS.parchment;
  ctx.textAlign = 'center';
  ctx.fillText(toast.text, 640, 112);
  ctx.globalAlpha = 1;
}

export function drawBanner(ctx, banner) {
  if (!banner) return;
  const a = clamp(banner.life / banner.maxLife, 0, 1);
  const scale = 1 + (1 - a) * 0.04;
  ctx.save();
  ctx.translate(640, 168);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, a * 2);
  ctx.fillStyle = banner.color;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 12;
  ctx.fillText(banner.title, 0, 0);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(banner.sub, 0, 30);
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(10,14,24,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc46b';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.shadowColor = 'rgba(255,140,40,0.55)';
  ctx.shadowBlur = 26 + Math.sin(time * 2.2) * 8;
  ctx.fillText('EMBERKEEP', 640, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '19px Georgia, serif';
  ctx.fillText('The valley freezes. The pack hunts. Your fire is the only law.', 640, 284);
  ctx.font = '15.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(243,226,188,0.92)';
  const lines = [
    'By day: chop emberpines, pick frostberries, hunt hares, gather stone.',
    'Build fire pits, spike traps and lantern posts before the dark.',
    'By night: stay in the firelight. Feed the hearth. Survive.',
    '',
    'WASD move · E gather · SPACE swing axe · Q eat · F feed hearth · R roast',
    '1 / 2 / 3 pick a building, click to place it · survive as many nights as you can',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 348 + i * 25));
  ctx.fillStyle = '#ffc46b';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('CLICK TO TAKE UP THE LANTERN', 640, 560);
}

export function drawDeath(ctx, nights, days) {
  ctx.fillStyle = 'rgba(8,6,10,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d84f4f';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('THE FIRE WENT OUT', 640, 268);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '19px Georgia, serif';
  ctx.fillText(`You held the valley for ${nights} night${nights === 1 ? '' : 's'} and ${days} day${days === 1 ? '' : 's'}.`, 640, 322);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(243,226,188,0.8)';
  ctx.fillText('The wolves will tell the story kindly. They always do.', 640, 356);
  ctx.fillStyle = '#ffc46b';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('CLICK TO LIGHT IT AGAIN', 640, 430);
}
