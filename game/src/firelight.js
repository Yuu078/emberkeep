// EMBERKEEP — firelight: the game's one true resource.
// Every flame pushes the dark back in a circle. The hearth's circle breathes
// with its fuel; a fire pit holds a steady ring; a lantern post a small one.
// Outside every circle at night the cold takes warmth, then health.

import { HEARTH_FUEL_MAX } from './config.js';
import { dist, clamp } from './random.js';

export class Firelight {
  constructor(world) {
    this.world = world;
    this.dark = document.createElement('canvas');
    this.dark.width = 1280;
    this.dark.height = 720;
  }

  sources() {
    const w = this.world;
    const list = [];
    const fuelFrac = w.hearth.fuel / HEARTH_FUEL_MAX;
    list.push({ x: w.hearth.x, y: w.hearth.y, r: 120 + fuelFrac * 130, strength: 0.55 + fuelFrac * 0.45 });
    for (const s of w.structures) {
      if (s.kind === 'firepit') list.push({ x: s.x, y: s.y, r: 148, strength: 0.9 });
      if (s.kind === 'lantern') list.push({ x: s.x, y: s.y - 34, r: 86, strength: 0.75 });
    }
    return list;
  }

  // 0 in pitch dark, 1 in full firelight. The keeper's own lantern adds a
  // small personal pool so the player is never fully blind.
  lightAt(x, y, player) {
    let best = 0;
    for (const s of this.sources()) {
      const d = dist(x, y, s.x, s.y);
      if (d < s.r) best = Math.max(best, (1 - d / s.r) * s.strength + 0.25);
    }
    if (player) {
      const d = dist(x, y, player.x, player.y);
      if (d < 74) best = Math.max(best, 0.5 * (1 - d / 74) + 0.2);
    }
    return clamp(best, 0, 1);
  }

  // darkness: 0 at noon, 1 in the deep of night. Painted as one overlay with
  // holes punched where the fires burn.
  paintDarkness(ctx, cam, darkness, player, time) {
    if (darkness <= 0.01) return;
    const g = this.dark.getContext('2d');
    g.clearRect(0, 0, 1280, 720);
    g.fillStyle = `rgba(10,16,32,${0.9 * darkness})`;
    g.fillRect(0, 0, 1280, 720);
    g.globalCompositeOperation = 'destination-out';
    for (const s of this.sources()) {
      const x = s.x - cam.x;
      const y = s.y - cam.y;
      const flick = 1 + Math.sin(time * 8 + s.x * 0.01) * 0.03;
      const grad = g.createRadialGradient(x, y, 8, x, y, s.r * flick);
      grad.addColorStop(0, `rgba(0,0,0,${darkness * s.strength})`);
      grad.addColorStop(0.7, `rgba(0,0,0,${darkness * s.strength * 0.55})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, s.r * flick, 0, Math.PI * 2);
      g.fill();
    }
    // The keeper's lantern pool.
    const px = player.x - cam.x;
    const py = player.y - cam.y;
    const pg = g.createRadialGradient(px, py, 4, px, py, 76);
    pg.addColorStop(0, `rgba(0,0,0,${darkness * 0.62})`);
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = pg;
    g.beginPath();
    g.arc(px, py, 76, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.dark, 0, 0);
    // Warm tint inside the fire circles, so light feels like fire, not a hole.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.sources()) {
      const x = s.x - cam.x;
      const y = s.y - cam.y;
      const grad = ctx.createRadialGradient(x, y, 4, x, y, s.r * 0.8);
      grad.addColorStop(0, `rgba(255,150,50,${0.13 * darkness + 0.04})`);
      grad.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, s.r * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
