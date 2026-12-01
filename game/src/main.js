// EMBERKEEP — the loop that ties the valley together.
// Day is for gathering and building; dusk is the warning; night is the
// frost pack and the cold. This file owns the clock, the camera, the
// weather, and every event the other files report (a bite, a kill, a death).

import {
  VIEW_W, VIEW_H, DAY_SECONDS, DUSK_SECONDS, NIGHT_SECONDS, CYCLE_SECONDS,
  HUNGER_PER_SECOND, STARVE_HEALTH_PER_SECOND, FREEZE_HEALTH_PER_SECOND,
  WARMTH_DRAIN_NIGHT, WARMTH_REGEN_LIT, HEARTH_BURN_PER_SECOND,
  WOLF,
} from './config.js';
import { Random, clamp, lerp, dist } from './random.js';
import { World, sortForDraw, clampCamera } from './world.js';
import { Firelight } from './firelight.js';
import { Player } from './player.js';
import { Wolf, spawnHares, spawnWolfPack } from './creatures.js';
import { tryBuild, roastMeat, feedHearth, placementOk } from './crafting.js';
import { sounds } from './audio.js';
import * as hud from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = parseInt(params.get('seed') || '7', 10);

const input = { left: false, right: false, up: false, down: false, gather: false };
const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, wx: 0, wy: 0 };

class Game {
  constructor(seed) {
    this.rng = new Random(seed * 31 + 5);
    this.world = new World(seed);
    this.firelight = new Firelight(this.world);
    this.player = new Player(this.world.hearth.x - 46, this.world.hearth.y + 78);
    this.creatures = spawnHares(this.world, this.rng, 6);
    this.cycleT = 12; // start a little into the first morning
    this.day = 1;
    this.phase = 'day';
    this.nightsSurvived = 0;
    this.kills = 0;
    this.state = 'title';
    this.buildSelected = null;
    this.popups = [];
    this.toastMsg = null;
    this.bannerMsg = null;
    this.cam = clampCamera(this.player.x, this.player.y);
    this.time = 0;
    this.snow = [];
    for (let i = 0; i < 110; i++) {
      this.snow.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, s: Math.random() * 2 + 0.7, v: Math.random() * 26 + 14, drift: Math.random() * 6 });
    }
    this.fleeing = new Set();
  }

  phaseAt(t) {
    if (t < DAY_SECONDS) return 'day';
    if (t < DAY_SECONDS + DUSK_SECONDS) return 'dusk';
    return 'night';
  }

  phaseFrac(t) {
    if (t < DAY_SECONDS) return t / DAY_SECONDS;
    if (t < DAY_SECONDS + DUSK_SECONDS) return (t - DAY_SECONDS) / DUSK_SECONDS;
    return (t - DAY_SECONDS - DUSK_SECONDS) / NIGHT_SECONDS;
  }

  darkness() {
    const t = this.cycleT;
    if (this.phase === 'day') return 0;
    if (this.phase === 'dusk') return lerp(0.12, 0.8, this.phaseFrac(t));
    const f = this.phaseFrac(t);
    return lerp(0.8, 0.94, Math.min(1, Math.min(f, 1 - f) * 4));
  }

  toast(text) {
    this.toastMsg = { text, life: 2.8 };
  }

  popup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 1.5, maxLife: 1.5 });
  }

  banner(title, sub, color = '#ffc46b') {
    this.bannerMsg = { title, sub, color, life: 3, maxLife: 3 };
  }

  onNodeHarvested() {}

  onWolfBite() {
    this.player.takeDamage(WOLF.biteDamage, this);
    this.popup(this.player.x, this.player.y - 44, `-${WOLF.biteDamage} bitten!`, '#ff7a6b');
  }

  onWolfTrapped(wolf) {
    this.popup(wolf.x, wolf.y - 30, 'The trap takes a wolf!', '#ffc46b');
  }

  onWolfKilled(wolf) {
    this.kills += 1;
    this.world.drops.push({ x: wolf.x, y: wolf.y, item: 'meat' });
    this.popup(wolf.x, wolf.y - 26, 'Wolf down', '#e8e2d2');
  }

  onHareKilled(hare) {
    this.world.drops.push({ x: hare.x, y: hare.y, item: 'meat' });
  }

  onPlayerDeath() {
    sounds.death();
    this.state = 'dead';
  }

  onNightfall() {
    const pack = spawnWolfPack(this.world, this.day, this.rng);
    this.creatures.push(...pack);
    this.banner(`NIGHT ${this.day}`, 'the frost pack is hunting — hold the light', '#a8c6e8');
    sounds.dusk();
  }

  onDusk() {
    this.banner('DUSK', 'finish building — darkness is coming', '#ffb27a');
    this.toast('Dusk: wolves wake soon. Get your traps down and your belly full.');
  }

  onDawn() {
    this.nightsSurvived += 1;
    this.day += 1;
    for (const c of this.creatures) {
      if (c.kind === 'wolf' && !c.dead) this.fleeing.add(c.id);
    }
    for (const n of this.world.nodes) {
      if (n.kind === 'bush') {
        n.hp = 2;
        n.berries = 5;
      }
    }
    const hares = this.creatures.filter((c) => c.kind === 'hare' && !c.dead).length;
    if (hares < 5) this.creatures.push(...spawnHares(this.world, this.rng, 5 - hares));
    this.player.health = clamp(this.player.health + 6, 0, 100);
    this.banner(`DAWN — NIGHT ${this.nightsSurvived} SURVIVED`, `day ${this.day}: the valley provides, if you are quick`, '#ffc46b');
    sounds.dawn();
  }

  update(dt) {
    this.time += dt;
    if (this.state !== 'playing') return;
    const prevPhase = this.phase;
    this.cycleT += dt;
    if (this.cycleT >= CYCLE_SECONDS) this.cycleT -= CYCLE_SECONDS;
    this.phase = this.phaseAt(this.cycleT);
    if (this.phase !== prevPhase) {
      if (this.phase === 'dusk') this.onDusk();
      if (this.phase === 'night') this.onNightfall();
      if (this.phase === 'day') this.onDawn();
    }

    const p = this.player;
    p.update(dt, this, input);

    // The belly and the cold, the two clocks that never stop.
    p.hunger = clamp(p.hunger - HUNGER_PER_SECOND * dt, 0, 100);
    if (p.hunger <= 0) p.health = clamp(p.health - STARVE_HEALTH_PER_SECOND * dt, 0, 100);
    const lit = this.firelight.lightAt(p.x, p.y, p);
    if (this.phase === 'day') {
      p.warmth = clamp(p.warmth + 8 * dt, 0, 100);
    } else if (lit >= 0.4) {
      p.warmth = clamp(p.warmth + WARMTH_REGEN_LIT * dt, 0, 100);
    } else {
      p.warmth = clamp(p.warmth - WARMTH_DRAIN_NIGHT * (1 - lit * 0.6) * dt, 0, 100);
    }
    if (p.warmth <= 0) {
      p.health = clamp(p.health - FREEZE_HEALTH_PER_SECOND * dt, 0, 100);
      if (Math.random() < dt * 0.5) this.popup(p.x, p.y - 40, 'Freezing!', '#a8d4f0');
    }
    if (p.health <= 0 && !p.dead) {
      p.dead = true;
      this.onPlayerDeath();
    }

    // The hearth burns down; embers keep a little light even at zero.
    this.world.hearth.fuel = clamp(this.world.hearth.fuel - HEARTH_BURN_PER_SECOND * dt, 0, 100);

    // Creatures. Fleeing wolves run for the treeline and are gone.
    for (const c of this.creatures) {
      if (c.dead) continue;
      if (this.fleeing.has(c.id)) {
        const dx = c.x - p.x;
        const dy = c.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        c.x += (dx / len) * 230 * dt;
        c.y += (dy / len) * 230 * dt;
        if (len > 980) c.dead = true;
        continue;
      }
      c.update(dt, this);
    }
    this.creatures = this.creatures.filter((c) => !c.dead);

    // Loose meat walks into the pack when the keeper steps on it.
    this.world.drops = this.world.drops.filter((d) => {
      if (dist(p.x, p.y, d.x, d.y) < 28) {
        p.addItem('meat', 1, this);
        return false;
      }
      return true;
    });

    // Floating notes and messages age out.
    for (const pop of this.popups) pop.life -= dt;
    this.popups = this.popups.filter((pop) => pop.life > 0);
    if (this.toastMsg) {
      this.toastMsg.life -= dt;
      if (this.toastMsg.life <= 0) this.toastMsg = null;
    }
    if (this.bannerMsg) {
      this.bannerMsg.life -= dt;
      if (this.bannerMsg.life <= 0) this.bannerMsg = null;
    }

    this.cam = clampCamera(p.x, p.y);
    mouse.wx = mouse.x + this.cam.x;
    mouse.wy = mouse.y + this.cam.y;

    // Snow drifts down through every hour.
    for (const f of this.snow) {
      f.y += f.v * dt;
      f.x += Math.sin(this.time * 0.8 + f.drift) * 9 * dt;
      if (f.y > VIEW_H + 4) {
        f.y = -4;
        f.x = Math.random() * VIEW_W;
      }
    }
  }

  render() {
    const { world, player: p } = this;
    const cam = this.cam;
    // Sky wash for the hour, under everything.
    ctx.fillStyle = '#131c2e';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    world.drawTerrain(ctx, cam);
    if (this.phase === 'dusk') {
      ctx.fillStyle = 'rgba(255,128,52,0.16)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (this.phase === 'night') {
      ctx.fillStyle = 'rgba(18,28,54,0.28)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    for (const d of world.drops) world.drawDrop(ctx, d, cam);
    const items = sortForDraw(world, p, this.creatures.filter((c) => !c.dead));
    for (const it of items) {
      if (it.draw === 'node') world.drawNode(ctx, it.ref, cam, this.time);
      else if (it.draw === 'structure') world.drawStructure(ctx, it.ref, cam, this.time);
      else if (it.draw === 'hearth') world.drawHearth(ctx, cam, this.time);
      else if (it.draw === 'creature') it.ref.draw(ctx, cam, this.time, this.darkness());
      else if (it.draw === 'player') p.draw(ctx, cam, this.time);
    }
    // Build ghost: a translucent promise where the mouse is pointing.
    if (this.buildSelected && this.state === 'playing') {
      const ok = placementOk(world, mouse.wx, mouse.wy);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.translate(mouse.wx - cam.x, mouse.wy - cam.y);
      ctx.strokeStyle = ok ? '#9fe08a' : '#e05a4f';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = ok ? 'rgba(159,224,138,0.2)' : 'rgba(224,90,79,0.2)';
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? 'click to build' : 'no room here', mouse.x, mouse.y - 42);
    }
    this.firelight.paintDarkness(ctx, cam, this.darkness(), p, this.time);
    // Snow on top of the dark, catching what light there is.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const f of this.snow) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hurt vignette.
    if (p.hurtFlash > 0) {
      ctx.fillStyle = `rgba(200,40,30,${p.hurtFlash * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    hud.drawVitals(ctx, p);
    hud.drawClock(ctx, this.phase, this.day, this.phaseFrac(this.cycleT));
    hud.drawInventory(ctx, p);
    hud.drawBuildBar(ctx, p, this.buildSelected);
    hud.drawPopups(ctx, this.popups, cam);
    hud.drawToast(ctx, this.toastMsg);
    hud.drawBanner(ctx, this.bannerMsg);
    // Small permanent help line, bottom-left.
    ctx.fillStyle = 'rgba(243,226,188,0.85)';
    ctx.font = '11.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(20,26,36,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText('WASD move · E gather · SPACE axe · Q eat · F feed fire · R roast', 16, 706);
    ctx.shadowBlur = 0;
    if (this.state === 'title') hud.drawTitle(ctx, this.time);
    if (this.state === 'dead') hud.drawDeath(ctx, this.nightsSurvived, this.day);
  }
}

let game = new Game(seedParam);
if (shotName) stageShot(game, shotName);

function stageShot(g, name) {
  g.state = 'playing';
  const w = g.world;
  const p = g.player;
  const hearth = w.hearth;
  const addStructure = (kind, dx, dy, spent = false) =>
    w.structures.push({ kind, x: hearth.x + dx, y: hearth.y + dy, spent, flameSeed: 2.2 });
  if (name === 'cover') {
    g.cycleT = 26;
    g.phase = 'day';
    p.inventory = { wood: 6, stone: 4, berry: 5, resin: 2, meat: 1, roast: 1 };
    p.hunger = 78;
    p.warmth = 92;
    w.hearth.fuel = 86;
    addStructure('firepit', 178, 64);
    addStructure('trap', -196, 96);
    addStructure('lantern', 128, -128);
    g.creatures.push(...spawnHares(w, g.rng, 2));
  } else if (name === 'gather') {
    g.cycleT = 44;
    g.phase = 'day';
    const pine = w.nodes
      .filter((n) => n.kind === 'pine' && dist(n.x, n.y, hearth.x, hearth.y) > 200 && dist(n.x, n.y, hearth.x, hearth.y) < 460)
      .sort((a, b) => dist(a.x, a.y, hearth.x, hearth.y) - dist(b.x, b.y, hearth.x, hearth.y))[0];
    p.x = pine.x - 34;
    p.y = pine.y + 16;
    p.facing = 1;
    pine.hp = 1;
    p.gatherTarget = pine;
    p.gatherProgress = 0.22;
    p.inventory = { wood: 5, stone: 2, berry: 3, resin: 1, meat: 0, roast: 0 };
    p.hunger = 71;
    g.popup(pine.x, pine.y - 92, '+3 Emberwood', '#ffe9b0');
    g.popups[0].life = 99;
    g.popups[0].maxLife = 99;
    g.cam = clampCamera(p.x, p.y);
  } else if (name === 'build') {
    g.cycleT = DAY_SECONDS + DUSK_SECONDS * 0.45;
    g.phase = 'dusk';
    p.inventory = { wood: 7, stone: 5, berry: 4, resin: 2, meat: 1, roast: 0 };
    p.hunger = 66;
    p.x = hearth.x - 60;
    p.y = hearth.y + 92;
    addStructure('firepit', 168, 30);
    addStructure('lantern', -150, -96);
    g.buildSelected = 'trap';
    g.cam = clampCamera(p.x, p.y);
    mouse.x = (p.x - g.cam.x) + 128;
    mouse.y = (p.y - g.cam.y) + 30;
    mouse.wx = mouse.x + g.cam.x;
    mouse.wy = mouse.y + g.cam.y;
    g.bannerMsg = null;
  } else if (name === 'night') {
    g.cycleT = DAY_SECONDS + DUSK_SECONDS + NIGHT_SECONDS * 0.42;
    g.phase = 'night';
    g.day = 2;
    g.nightsSurvived = 1;
    w.hearth.fuel = 64;
    p.inventory = { wood: 3, stone: 1, berry: 2, resin: 0, meat: 1, roast: 1 };
    p.health = 82;
    p.hunger = 63;
    p.warmth = 41;
    addStructure('firepit', 190, 84);
    addStructure('trap', -168, 130, true);
    addStructure('lantern', -120, -140);
    const wolfSpots = [[268, -60], [-252, -118], [96, -268]];
    for (const [dx, dy] of wolfSpots) {
      const wolf = new Wolf(hearth.x + dx, hearth.y + dy, 2, g.rng);
      wolf.vx = dx > 0 ? -1 : 1;
      g.creatures.push(wolf);
    }
    g.cam = clampCamera(p.x, p.y);
  }
  g.cam = clampCamera(p.x, p.y);
  mouse.wx = mouse.x + g.cam.x;
  mouse.wy = mouse.y + g.cam.y;
}

// ---- input ---------------------------------------------------------------

const KEYMAP = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyE: 'gather',
};

window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) {
    input[KEYMAP[e.code]] = true;
    e.preventDefault();
  }
  if (e.code === 'Space') {
    game.player.swing(game);
    e.preventDefault();
  }
  if (game.state === 'playing') {
    if (e.code === 'KeyQ') game.player.eatBest(game);
    if (e.code === 'KeyF') feedHearth(game);
    if (e.code === 'KeyR') roastMeat(game);
    if (e.code === 'Digit1') game.buildSelected = game.buildSelected === 'firepit' ? null : 'firepit';
    if (e.code === 'Digit2') game.buildSelected = game.buildSelected === 'trap' ? null : 'trap';
    if (e.code === 'Digit3') game.buildSelected = game.buildSelected === 'lantern' ? null : 'lantern';
    if (e.code === 'Escape') game.buildSelected = null;
  }
});

window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
});

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * VIEW_W;
  mouse.y = ((e.clientY - r.top) / r.height) * VIEW_H;
});

canvas.addEventListener('mousedown', (e) => {
  sounds.unlock();
  if (game.state === 'title') {
    game.state = 'playing';
    game.banner('DAY 1', 'gather while it is light — the pack hunts at night', '#ffc46b');
    return;
  }
  if (game.state === 'dead') {
    game = new Game((Math.random() * 90000) | 0);
    game.state = 'playing';
    return;
  }
  // Build bar buttons first: they select, they do not place.
  for (const r of hud.buildButtonRects()) {
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
      game.buildSelected = game.buildSelected === r.kind ? null : r.kind;
      return;
    }
  }
  if (game.buildSelected) {
    if (tryBuild(game, game.buildSelected, mouse.wx, mouse.wy)) game.buildSelected = null;
    return;
  }
  game.player.swing(game);
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  game.buildSelected = null;
});

// ---- the loop --------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.render();
  if (shotName && !window.__emberReady) window.__emberReady = shotName;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
