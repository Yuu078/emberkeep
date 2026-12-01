// EMBERKEEP — the valley's other hearts.
// Frost wolves hunt at night and fear deep firelight; ember hares graze by
// day and are the keeper's best dinner. Both are simple steering creatures:
// pick a heading, avoid what scares them, bite or bolt when close.

import { WORLD_W, WORLD_H, WOLF, COLORS } from './config.js';
import { Random, clamp, dist } from './random.js';
import { sounds } from './audio.js';

let creatureSeq = 1;

export class Wolf {
  constructor(x, y, night, rng) {
    this.id = creatureSeq++;
    this.kind = 'wolf';
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.health = WOLF.health;
    this.speed = WOLF.speedBase + (night - 1) * WOLF.speedPerNight + rng.range(-8, 10);
    this.biteTimer = 0;
    this.hurtFlash = 0;
    this.dead = false;
    this.wanderA = rng.range(0, Math.PI * 2);
    this.growled = false;
    this.legPhase = rng.range(0, 6);
  }

  update(dt, game) {
    const p = game.player;
    const light = game.firelight.lightAt(this.x, this.y, p);
    const toPlayer = dist(this.x, this.y, p.x, p.y);
    let tx;
    let ty;
    // Wolves press in from the dark but shy from strong firelight unless
    // they are already close enough to taste the keeper.
    const bold = toPlayer < 120 || light < 0.45;
    if (bold) {
      tx = p.x;
      ty = p.y;
    } else {
      this.wanderA += dt * 0.7;
      tx = this.x + Math.cos(this.wanderA) * 60;
      ty = this.y + Math.sin(this.wanderA) * 60;
    }
    const dx = tx - this.x;
    const dy = ty - this.y;
    const len = Math.hypot(dx, dy) || 1;
    const sp = bold ? this.speed : this.speed * 0.45;
    this.vx = (dx / len) * sp;
    this.vy = (dy / len) * sp;
    this.x = clamp(this.x + this.vx * dt, 24, WORLD_W - 24);
    this.y = clamp(this.y + this.vy * dt, 24, WORLD_H - 24);
    this.legPhase += dt * (bold ? 11 : 6);
    this.biteTimer -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (!this.growled && toPlayer < 300) {
      this.growled = true;
      sounds.growl();
    }
    // Spike traps are patient hunters.
    for (const s of game.world.structures) {
      if (s.kind === 'trap' && !s.spent && dist(this.x, this.y, s.x, s.y) < 26) {
        s.spent = true;
        this.health = 0;
        sounds.trapSnap();
        game.onWolfTrapped(this);
      }
    }
    if (toPlayer < 30 && this.biteTimer <= 0 && !p.dead) {
      this.biteTimer = WOLF.biteCooldown;
      game.onWolfBite(this);
    }
    if (this.health <= 0 && !this.dead) {
      this.dead = true;
      game.onWolfKilled(this);
    }
  }

  draw(ctx, cam, time, darkness) {
    const x = this.x - cam.x;
    const y = this.y - cam.y;
    if (x < -70 || y < -70 || x > 1350 || y > 790) return;
    const facing = this.vx >= 0 ? 1 : -1;
    const bob = Math.sin(this.legPhase) * 2;
    ctx.save();
    ctx.translate(x, y + bob * 0.4);
    ctx.scale(facing, 1);
    ctx.fillStyle = 'rgba(40,50,66,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 10 - bob * 0.4, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Legs
    ctx.strokeStyle = COLORS.wolfDark;
    ctx.lineWidth = 4;
    const lp = Math.sin(this.legPhase) * 6;
    ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(-14 + lp, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 2); ctx.lineTo(12 - lp, 12); ctx.stroke();
    // Body and tail
    ctx.fillStyle = this.hurtFlash > 0 ? '#c0574f' : COLORS.wolfFur;
    ctx.beginPath(); ctx.ellipse(0, -4, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.wolfFur;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-24, -6); ctx.quadraticCurveTo(-36, -12 + bob, -40, -2); ctx.stroke();
    // Head, ears, snout
    ctx.fillStyle = this.hurtFlash > 0 ? '#c0574f' : COLORS.wolfFur;
    ctx.beginPath(); ctx.ellipse(24, -10, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, -16); ctx.lineTo(19, -26); ctx.lineTo(23, -16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(26, -17); ctx.lineTo(30, -26); ctx.lineTo(33, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.wolfDark;
    ctx.beginPath(); ctx.ellipse(35, -7, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // The eyes: two ember-red points that give the pack away in the dark.
    const glow = 0.35 + darkness * 0.65;
    ctx.fillStyle = `rgba(255,64,48,${glow})`;
    ctx.beginPath(); ctx.arc(x + facing * 22, y - 12 + bob * 0.4, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + facing * 29, y - 12 + bob * 0.4, 2.4, 0, Math.PI * 2); ctx.fill();
    if (this.health < WOLF.health) {
      ctx.fillStyle = 'rgba(20,14,8,0.75)';
      ctx.fillRect(x - 18, y - 34, 36, 5);
      ctx.fillStyle = '#d84f4f';
      ctx.fillRect(x - 17, y - 33, 34 * (this.health / WOLF.health), 3);
    }
  }
}

export class Hare {
  constructor(x, y, rng) {
    this.id = creatureSeq++;
    this.kind = 'hare';
    this.x = x;
    this.y = y;
    this.health = 10;
    this.dead = false;
    this.hurtFlash = 0;
    this.wanderA = rng.range(0, Math.PI * 2);
    this.hopPhase = rng.range(0, 6);
    this.pauseTimer = rng.range(0.5, 2.4);
    this.rng = rng;
  }

  update(dt, game) {
    const p = game.player;
    const d = dist(this.x, this.y, p.x, p.y);
    this.hopPhase += dt * 9;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    let sp = 0;
    if (d < 130) {
      // Bolt directly away from the keeper.
      const dx = this.x - p.x;
      const dy = this.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      this.x += (dx / len) * 168 * dt;
      this.y += (dy / len) * 168 * dt;
      sp = 168;
    } else {
      this.pauseTimer -= dt;
      if (this.pauseTimer <= 0) {
        this.pauseTimer = this.rng.range(0.8, 2.6);
        this.wanderA = this.rng.range(0, Math.PI * 2);
      }
      if (this.pauseTimer > 0.5) {
        this.x += Math.cos(this.wanderA) * 42 * dt;
        this.y += Math.sin(this.wanderA) * 42 * dt;
        sp = 42;
      }
    }
    this.x = clamp(this.x, 24, WORLD_W - 24);
    this.y = clamp(this.y, 24, WORLD_H - 24);
    this.moving = sp > 0;
    if (this.health <= 0 && !this.dead) {
      this.dead = true;
      game.onHareKilled(this);
    }
  }

  draw(ctx, cam) {
    const x = this.x - cam.x;
    const y = this.y - cam.y;
    if (x < -50 || y < -50 || x > 1330 || y > 770) return;
    const hop = this.moving ? Math.abs(Math.sin(this.hopPhase)) * 5 : 0;
    ctx.save();
    ctx.translate(x, y - hop);
    ctx.fillStyle = 'rgba(60,70,80,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 8 + hop, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = this.hurtFlash > 0 ? '#c0574f' : COLORS.hareFur;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -5, 7, 0, Math.PI * 2); ctx.fill();
    // Long ears, straight up.
    ctx.strokeStyle = this.hurtFlash > 0 ? '#c0574f' : COLORS.hareFur;
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(9, -10); ctx.lineTo(7, -22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, -10); ctx.lineTo(14, -22); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-12, -2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26221e';
    ctx.beginPath(); ctx.arc(14, -6, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

export function spawnHares(world, rng, count) {
  const hares = [];
  for (let i = 0; i < count; i++) {
    const x = rng.range(140, WORLD_W - 140);
    const y = rng.range(140, WORLD_H - 140);
    if (dist(x, y, world.hearth.x, world.hearth.y) < 150) continue;
    hares.push(new Hare(x, y, rng));
  }
  return hares;
}

export function spawnWolfPack(world, night, rng) {
  const count = WOLF.countBase + (night - 1) * WOLF.countPerNight;
  const wolves = [];
  for (let i = 0; i < count; i++) {
    const side = rng.int(0, 3);
    let x;
    let y;
    if (side === 0) { x = rng.range(60, WORLD_W - 60); y = 60; }
    else if (side === 1) { x = rng.range(60, WORLD_W - 60); y = WORLD_H - 60; }
    else if (side === 2) { x = 60; y = rng.range(60, WORLD_H - 60); }
    else { x = WORLD_W - 60; y = rng.range(60, WORLD_H - 60); }
    wolves.push(new Wolf(x, y, night, rng));
  }
  return wolves;
}
