// EMBERKEEP — the keeper: one hooded figure, an axe, a lantern, a belly.
// Movement is WASD or arrows; the hands gather with E, the axe swings with
// Space or a click, Q eats the best food in the pack, F feeds the hearth,
// R roasts meat at a fire. This file owns the body and the backpack.

import {
  PLAYER_SPEED, PLAYER_RADIUS, REACH, MAX_HEALTH, MAX_HUNGER, MAX_WARMTH,
  ITEM_DEFS,
} from './config.js';
import { clamp, dist } from './random.js';
import { NODE_KINDS } from './world.js';
import { sounds } from './audio.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = PLAYER_RADIUS;
    this.facing = 1;
    this.moving = false;
    this.health = MAX_HEALTH;
    this.hunger = MAX_HUNGER;
    this.warmth = MAX_WARMTH;
    this.inventory = { wood: 0, stone: 0, berry: 2, resin: 0, meat: 0, roast: 0 };
    this.gatherTarget = null;
    this.gatherProgress = 0;
    this.swingTimer = 0;
    this.hurtFlash = 0;
    this.stepPhase = 0;
    this.dead = false;
  }

  get hungerFrac() {
    return this.hunger / MAX_HUNGER;
  }

  addItem(item, n, game) {
    this.inventory[item] = (this.inventory[item] || 0) + n;
    const def = ITEM_DEFS[item];
    game.popup(this.x, this.y - 36, `+${n} ${def.label}`, '#ffe9b0');
    sounds.pickup();
  }

  eatBest(game) {
    // Roast first: it is worth three berry handfuls.
    for (const item of ['roast', 'berry']) {
      if ((this.inventory[item] || 0) > 0) {
        this.inventory[item] -= 1;
        this.hunger = clamp(this.hunger + ITEM_DEFS[item].food, 0, MAX_HUNGER);
        sounds.eat();
        game.popup(this.x, this.y - 36, `Ate ${ITEM_DEFS[item].label} +${ITEM_DEFS[item].food}`, '#b7e39a');
        return;
      }
    }
    game.toast('Nothing to eat — gather frostberries or roast hare meat');
  }

  update(dt, game, input) {
    if (this.dead) return;
    let mx = 0;
    let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    const len = Math.hypot(mx, my);
    this.moving = len > 0;
    if (len > 0) {
      mx /= len;
      my /= len;
      this.facing = mx !== 0 ? Math.sign(mx) : this.facing;
      this.x = clamp(this.x + mx * PLAYER_SPEED * dt, 30, 2490);
      this.y = clamp(this.y + my * PLAYER_SPEED * dt, 30, 1650);
      this.stepPhase += dt * 10;
    }
    if (this.swingTimer > 0) this.swingTimer -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;

    // Gathering: hold E near a node and the axe (or fingers) do the rest.
    const target = game.world.nodeAt(this.x, this.y, REACH + 26);
    if (input.gather && target) {
      if (this.gatherTarget !== target) {
        this.gatherTarget = target;
        this.gatherProgress = 0;
      }
      this.gatherProgress += dt;
      const swingEvery = target.kind === 'bush' ? 0.34 : 0.5;
      if (this.gatherProgress >= swingEvery) {
        this.gatherProgress = 0;
        this.strikeNode(game, target);
      }
    } else {
      this.gatherTarget = null;
      this.gatherProgress = 0;
    }
  }

  strikeNode(game, node) {
    node.hp -= 1;
    if (node.kind === 'pine') sounds.chop();
    else if (node.kind === 'rock') sounds.mine();
    else sounds.pickup();
    if (node.hp > 0) return;
    const yields = NODE_KINDS[node.kind].yields;
    for (const [item, n] of Object.entries(yields)) this.addItem(item, n, game);
    if (node.kind === 'pine' && Math.random() < 0.45) this.addItem('resin', 1, game);
    if (node.kind === 'bush') node.berries = 0;
    game.onNodeHarvested(node);
  }

  swing(game) {
    if (this.swingTimer > 0 || this.dead) return;
    this.swingTimer = 0.38;
    sounds.swing();
    // The axe finds the nearest creature inside a front arc.
    let best = null;
    let bestD = 58;
    for (const c of game.creatures) {
      if (c.dead) continue;
      const d = dist(this.x, this.y, c.x, c.y);
      if (d < bestD) {
        best = c;
        bestD = d;
      }
    }
    if (best) {
      best.health -= best.kind === 'wolf' ? 15 : 10;
      best.hurtFlash = 0.18;
      if (best.kind === 'wolf') sounds.wolfHit();
      else sounds.pickup();
      const dx = best.x - this.x;
      const dy = best.y - this.y;
      const len = Math.hypot(dx, dy) || 1;
      best.x += (dx / len) * 14;
      best.y += (dy / len) * 14;
    }
  }

  takeDamage(n, game) {
    if (this.dead) return;
    this.health = clamp(this.health - n, 0, MAX_HEALTH);
    this.hurtFlash = 0.3;
    sounds.hurt();
    if (this.health <= 0) {
      this.dead = true;
      game.onPlayerDeath();
    }
  }

  draw(ctx, cam, time) {
    const x = this.x - cam.x;
    const y = this.y - cam.y;
    const bob = this.moving ? Math.sin(this.stepPhase) * 2.4 : Math.sin(time * 2) * 0.8;
    ctx.save();
    ctx.translate(x, y);
    // Shadow
    ctx.fillStyle = 'rgba(50,60,70,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 14, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, bob * 0.4);
    // Cloak: a deep teal hood and coat, ember trim.
    ctx.fillStyle = this.hurtFlash > 0 ? '#c0574f' : '#33566b';
    ctx.beginPath();
    ctx.moveTo(-11, 14);
    ctx.quadraticCurveTo(-13, -6, -6, -12);
    ctx.lineTo(6, -12);
    ctx.quadraticCurveTo(13, -6, 11, 14);
    ctx.quadraticCurveTo(0, 18, -11, 14);
    ctx.fill();
    ctx.strokeStyle = '#ff9a3c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(8, 10); ctx.stroke();
    // Head inside the hood
    ctx.fillStyle = '#e8bd93';
    ctx.beginPath(); ctx.arc(0, -13, 7.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#274b5e';
    ctx.beginPath(); ctx.arc(0, -16, 8.4, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-8.4, -17, 16.8, 3.4);
    ctx.fillStyle = '#26221e';
    ctx.beginPath(); ctx.arc(this.facing * 2.4, -12.4, 1.3, 0, Math.PI * 2); ctx.fill();
    // Lantern in the off hand
    const lx = -this.facing * 13;
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(this.facing * -6, -2); ctx.lineTo(lx, 2); ctx.stroke();
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(lx - 4, 2, 8, 10);
    ctx.fillStyle = '#ffc46b';
    ctx.beginPath(); ctx.arc(lx, 7, 2.8 + Math.sin(time * 8) * 0.4, 0, Math.PI * 2); ctx.fill();
    // Axe in the lead hand; it lifts while gathering and sweeps on a swing.
    const gathering = this.gatherTarget !== null;
    const swingArc = this.swingTimer > 0.2 ? -1.9 : this.swingTimer > 0 ? -0.4 : 0;
    const lift = gathering ? -1.2 + Math.sin(time * 9) * 0.35 : swingArc;
    ctx.save();
    ctx.translate(this.facing * 10, -4);
    ctx.scale(this.facing, 1);
    ctx.rotate(lift);
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13, -9); ctx.stroke();
    ctx.fillStyle = '#aeb6bf';
    ctx.beginPath();
    ctx.moveTo(10, -13); ctx.lineTo(19, -10); ctx.lineTo(16, -3); ctx.lineTo(10, -6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.restore();
    // Gather progress ring over the keeper's head.
    if (this.gatherTarget) {
      const frac = this.gatherProgress / (this.gatherTarget.kind === 'bush' ? 0.34 : 0.5);
      ctx.strokeStyle = 'rgba(20,14,8,0.6)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y - 34, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffc46b';
      ctx.beginPath(); ctx.arc(x, y - 34, 9, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
    }
  }
}
