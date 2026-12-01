// EMBERKEEP — making things: fire pits, spike traps, lantern posts.
// Building is how gathered stuff answers the night. Every recipe spends
// inventory the moment it is placed; a fire also lets the keeper roast raw
// meat, and the hearth eats emberwood to keep its light wide.

import { RECIPES, HEARTH_FUEL_PER_WOOD, HEARTH_FUEL_MAX } from './config.js';
import { dist } from './random.js';
import { sounds } from './audio.js';

export function canAfford(inventory, kind) {
  const cost = RECIPES[kind].cost;
  return Object.entries(cost).every(([item, n]) => (inventory[item] || 0) >= n);
}

export function costText(kind) {
  return Object.entries(RECIPES[kind].cost)
    .map(([item, n]) => `${n} ${item}`)
    .join(' + ');
}

// A build spot is honest ground: not in the pond, not inside the hearth,
// not stacked on a tree or another structure.
export function placementOk(world, x, y) {
  if (dist(x, y, world.pond.x, world.pond.y) < world.pond.r * 0.8) return false;
  if (dist(x, y, world.hearth.x, world.hearth.y) < 74) return false;
  for (const n of world.nodes) {
    if (n.hp > 0 && dist(x, y, n.x, n.y) < 40) return false;
  }
  for (const s of world.structures) {
    if (dist(x, y, s.x, s.y) < 44) return false;
  }
  return true;
}

export function tryBuild(game, kind, x, y) {
  const inv = game.player.inventory;
  if (!canAfford(inv, kind)) {
    game.toast(`Not enough for a ${RECIPES[kind].label}: needs ${costText(kind)}`);
    return false;
  }
  if (!placementOk(game.world, x, y)) {
    game.toast('No room to build there');
    return false;
  }
  for (const [item, n] of Object.entries(RECIPES[kind].cost)) inv[item] -= n;
  game.world.structures.push({
    kind,
    x,
    y,
    spent: false,
    flameSeed: Math.random() * 10,
  });
  sounds.build();
  game.popup(x, y - 30, `${RECIPES[kind].label} built`, '#ffc46b');
  return true;
}

// Stand close to any burning fire (hearth or fire pit) to cook and to feed.
export function nearFire(game, extra = 0) {
  const p = game.player;
  const w = game.world;
  if (w.hearth.fuel > 2 && dist(p.x, p.y, w.hearth.x, w.hearth.y) < 108 + extra) return 'hearth';
  for (const s of w.structures) {
    if (s.kind === 'firepit' && dist(p.x, p.y, s.x, s.y) < 96 + extra) return 'firepit';
  }
  return null;
}

export function roastMeat(game) {
  const inv = game.player.inventory;
  if ((inv.meat || 0) <= 0) {
    game.toast('No raw meat to roast — hunt a hare by day');
    return;
  }
  if (!nearFire(game)) {
    game.toast('Roasting needs a fire: stand by the hearth or a fire pit');
    return;
  }
  inv.meat -= 1;
  inv.roast = (inv.roast || 0) + 1;
  sounds.eat();
  game.popup(game.player.x, game.player.y - 34, 'Roasted! +46 food when eaten', '#ffc46b');
}

export function feedHearth(game) {
  const p = game.player;
  const w = game.world;
  if (dist(p.x, p.y, w.hearth.x, w.hearth.y) > 110) {
    game.toast('Stand at the hearth to feed it');
    return;
  }
  if ((p.inventory.wood || 0) <= 0) {
    game.toast('The hearth eats emberwood — chop a pine');
    return;
  }
  if (w.hearth.fuel >= HEARTH_FUEL_MAX - 1) {
    game.toast('The hearth is roaring already');
    return;
  }
  p.inventory.wood -= 1;
  w.hearth.fuel = Math.min(HEARTH_FUEL_MAX, w.hearth.fuel + HEARTH_FUEL_PER_WOOD);
  sounds.build();
  game.popup(w.hearth.x, w.hearth.y - 52, 'Hearth fed — light widens', '#ffc46b');
}
