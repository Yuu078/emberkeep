// EMBERKEEP — the valley itself: terrain, gather nodes and built things.
// The keeper's hearth sits in a clearing at the centre. Around it the world
// grows emberpines (wood, sometimes resin), frostberry bushes (food) and
// stone outcrops, with a frozen pond in the north-east for looks.

import { WORLD_W, WORLD_H, COLORS } from './config.js';
import { Random, clamp, dist } from './random.js';

export const NODE_KINDS = {
  pine: { hp: 3, yields: { wood: 3 }, label: 'Emberpine' },
  bush: { hp: 2, yields: { berry: 3 }, label: 'Frostberry Bush' },
  rock: { hp: 3, yields: { stone: 3 }, label: 'Stone Outcrop' },
};

export class World {
  constructor(seed) {
    const rng = new Random(seed);
    this.seed = seed;
    this.hearth = { x: WORLD_W / 2, y: WORLD_H / 2, fuel: 78 };
    this.nodes = [];
    this.structures = []; // fire pits, traps, lantern posts the keeper built
    this.drops = []; // loose meat waiting to be picked up
    this.tufts = [];
    this.pond = { x: WORLD_W * 0.76, y: WORLD_H * 0.2, r: 168 };

    const clearR = 190;
    const scatter = (kind, count, minGap) => {
      let placed = 0;
      let guard = 0;
      while (placed < count && guard++ < count * 60) {
        const x = rng.range(70, WORLD_W - 70);
        const y = rng.range(70, WORLD_H - 70);
        if (dist(x, y, this.hearth.x, this.hearth.y) < clearR) continue;
        if (dist(x, y, this.pond.x, this.pond.y) < this.pond.r + 30) continue;
        if (this.nodes.some((n) => dist(x, y, n.x, n.y) < minGap)) continue;
        this.nodes.push({
          kind,
          x,
          y,
          hp: NODE_KINDS[kind].hp,
          maxHp: NODE_KINDS[kind].hp,
          sway: rng.range(0, Math.PI * 2),
          scale: rng.range(0.85, 1.2),
          berries: kind === 'bush' ? 5 : 0,
        });
        placed++;
      }
    };
    scatter('pine', 64, 74);
    scatter('bush', 26, 96);
    scatter('rock', 22, 110);

    for (let i = 0; i < 260; i++) {
      this.tufts.push({
        x: rng.range(20, WORLD_W - 20),
        y: rng.range(20, WORLD_H - 20),
        s: rng.range(0.6, 1.5),
        tone: rng.chance(0.5) ? COLORS.grass : COLORS.grassDark,
      });
    }
    this.terrain = this.paintTerrain(rng);
  }

  paintTerrain(rng) {
    const c = document.createElement('canvas');
    c.width = WORLD_W;
    c.height = WORLD_H;
    const g = c.getContext('2d');
    g.fillStyle = COLORS.snow;
    g.fillRect(0, 0, WORLD_W, WORLD_H);
    // Broad drifts of shadow-snow so the ground is never one flat colour.
    for (let i = 0; i < 130; i++) {
      g.fillStyle = rng.chance(0.5) ? 'rgba(195,210,220,0.5)' : 'rgba(240,245,248,0.55)';
      g.beginPath();
      g.ellipse(rng.range(0, WORLD_W), rng.range(0, WORLD_H), rng.range(60, 210), rng.range(24, 80), rng.range(0, 3), 0, Math.PI * 2);
      g.fill();
    }
    // The frozen pond.
    g.fillStyle = COLORS.pond;
    g.beginPath();
    g.ellipse(this.pond.x, this.pond.y, this.pond.r, this.pond.r * 0.62, 0.3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.65)';
    g.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(this.pond.x, this.pond.y, this.pond.r * (0.35 + i * 0.14), this.pond.r * 0.62 * (0.35 + i * 0.14), 0.3, 0, Math.PI * 2);
      g.stroke();
    }
    // The worn clearing around the hearth.
    const grad = g.createRadialGradient(this.hearth.x, this.hearth.y, 20, this.hearth.x, this.hearth.y, 210);
    grad.addColorStop(0, 'rgba(122,90,54,0.5)');
    grad.addColorStop(1, 'rgba(122,90,54,0)');
    g.fillStyle = grad;
    g.fillRect(this.hearth.x - 210, this.hearth.y - 210, 420, 420);
    return c;
  }

  nodeAt(x, y, reach) {
    let best = null;
    let bestD = reach;
    for (const n of this.nodes) {
      if (n.hp <= 0) continue;
      const d = dist(x, y, n.x, n.y);
      if (d < bestD) {
        best = n;
        bestD = d;
      }
    }
    return best;
  }

  drawTerrain(ctx, cam) {
    ctx.drawImage(this.terrain, -cam.x, -cam.y);
    ctx.fillStyle = 'rgba(95,127,82,0.8)';
    for (const t of this.tufts) {
      const x = t.x - cam.x;
      const y = t.y - cam.y;
      if (x < -20 || y < -20 || x > 1300 || y > 740) continue;
      ctx.fillRect(x, y, 3 * t.s, 8 * t.s);
      ctx.fillRect(x + 4 * t.s, y + 2, 3 * t.s, 6 * t.s);
    }
  }

  drawNode(ctx, n, cam, time) {
    const x = n.x - cam.x;
    const y = n.y - cam.y;
    if (x < -90 || y < -120 || x > 1370 || y > 800) return;
    const sway = Math.sin(time * 0.9 + n.sway) * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(n.scale, n.scale);
    if (n.kind === 'pine') {
      ctx.fillStyle = 'rgba(60,70,80,0.25)';
      ctx.beginPath(); ctx.ellipse(0, 4, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.pineTrunk;
      ctx.fillRect(-4, -18, 8, 20);
      const tiers = [[-44, 30], [-30, 38], [-14, 46]];
      tiers.forEach(([ty, half], i) => {
        ctx.fillStyle = i === 1 ? COLORS.pineLight : COLORS.pineDark;
        ctx.beginPath();
        ctx.moveTo(sway * (i + 1) * 0.4, ty - 26);
        ctx.lineTo(-half, ty + 12);
        ctx.lineTo(half, ty + 12);
        ctx.closePath();
        ctx.fill();
      });
      // Ember sap dots: the reason these pines burn slow and hot.
      ctx.fillStyle = COLORS.ember;
      ctx.beginPath(); ctx.arc(-9, -22, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(11, -36, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(2, -52, 1.8, 0, Math.PI * 2); ctx.fill();
      if (n.hp < n.maxHp) this.drawNodeDamage(ctx, n, -86);
    } else if (n.kind === 'bush') {
      ctx.fillStyle = 'rgba(60,70,80,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 4, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.pineDark;
      ctx.beginPath(); ctx.arc(-11, -8, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(10, -10, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.pineLight;
      ctx.beginPath(); ctx.arc(0, -18, 13, 0, Math.PI * 2); ctx.fill();
      if (n.berries > 0) {
        ctx.fillStyle = '#e5577a';
        const spots = [[-12, -14], [6, -24], [13, -6], [-2, -10], [-16, -2]];
        for (let i = 0; i < Math.min(n.berries, spots.length); i++) {
          ctx.beginPath(); ctx.arc(spots[i][0], spots[i][1], 3.1, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (n.hp < n.maxHp) this.drawNodeDamage(ctx, n, -44);
    } else {
      ctx.fillStyle = 'rgba(60,70,80,0.28)';
      ctx.beginPath(); ctx.ellipse(0, 5, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8b95a1';
      ctx.beginPath();
      ctx.moveTo(-26, 4); ctx.lineTo(-16, -20); ctx.lineTo(2, -30); ctx.lineTo(22, -14); ctx.lineTo(28, 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a7b0ba';
      ctx.beginPath();
      ctx.moveTo(-16, -20); ctx.lineTo(2, -30); ctx.lineTo(10, -12); ctx.lineTo(-4, -8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#767f89';
      ctx.beginPath(); ctx.arc(16, -4, 6, 0, Math.PI * 2); ctx.fill();
      if (n.hp < n.maxHp) this.drawNodeDamage(ctx, n, -48);
    }
    ctx.restore();
  }

  drawNodeDamage(ctx, n, y) {
    const w = 40;
    ctx.fillStyle = 'rgba(20,14,8,0.75)';
    ctx.fillRect(-w / 2, y, w, 6);
    ctx.fillStyle = COLORS.ember;
    ctx.fillRect(-w / 2 + 1, y + 1, (w - 2) * (n.hp / n.maxHp), 4);
  }

  drawStructure(ctx, s, cam, time) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (x < -80 || y < -80 || x > 1360 || y > 800) return;
    ctx.save();
    ctx.translate(x, y);
    if (s.kind === 'firepit') {
      this.drawFireBowl(ctx, 0, 0, 0.62, time, s.flameSeed);
    } else if (s.kind === 'trap') {
      ctx.fillStyle = 'rgba(60,70,80,0.25)';
      ctx.beginPath(); ctx.ellipse(0, 4, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a5a34';
      ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 11, 8);
        ctx.lineTo(i * 11 + (i % 2 ? 3 : -3), s.spent ? 2 : -22);
        ctx.stroke();
      }
      if (s.spent) {
        ctx.fillStyle = COLORS.wolfFur;
        ctx.beginPath(); ctx.ellipse(0, -2, 20, 9, 0.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (s.kind === 'lantern') {
      ctx.fillStyle = '#5d422a';
      ctx.fillRect(-3, -46, 6, 50);
      ctx.fillRect(-12, -50, 24, 5);
      const flick = 0.85 + Math.sin(time * 7 + s.flameSeed) * 0.15;
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(-8, -44, 16, 18);
      ctx.fillStyle = COLORS.emberBright;
      ctx.beginPath(); ctx.arc(0, -35, 5.5 * flick, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,180,80,0.25)';
      ctx.beginPath(); ctx.arc(0, -35, 13 * flick, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // The shared fire look: stone ring, logs, and a three-tongue flame.
  drawFireBowl(ctx, x, y, scale, time, seed = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(60,50,40,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 8, 44, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7c8590';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 34, Math.sin(a) * 10 + 4, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(16, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, 5); ctx.lineTo(-14, -3); ctx.stroke();
    const flick = 1 + Math.sin(time * 9 + seed) * 0.12 + Math.sin(time * 23 + seed * 2) * 0.06;
    ctx.fillStyle = '#e8641e';
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.quadraticCurveTo(0, -44 * flick, 16, 0); ctx.quadraticCurveTo(0, 8, -16, 0);
    ctx.fill();
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.quadraticCurveTo(0, -32 * flick, 10, 0); ctx.quadraticCurveTo(0, 6, -10, 0);
    ctx.fill();
    ctx.fillStyle = COLORS.emberBright;
    ctx.beginPath();
    ctx.moveTo(-5, 0); ctx.quadraticCurveTo(0, -19 * flick, 5, 0); ctx.quadraticCurveTo(0, 4, -5, 0);
    ctx.fill();
    ctx.restore();
  }

  drawHearth(ctx, cam, time) {
    const x = this.hearth.x - cam.x;
    const y = this.hearth.y - cam.y;
    // Ash ring showing how much clearing the keeper calls home.
    ctx.strokeStyle = 'rgba(90,70,50,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 58, 0, Math.PI * 2);
    ctx.stroke();
    this.drawFireBowl(ctx, x, y, 1.25, time, 3.7);
  }

  drawDrop(ctx, d, cam) {
    const x = d.x - cam.x;
    const y = d.y - cam.y;
    ctx.fillStyle = '#b45a5a';
    ctx.beginPath(); ctx.ellipse(x, y, 10, 6, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8d9c0';
    ctx.beginPath(); ctx.arc(x + 8, y - 3, 3, 0, Math.PI * 2); ctx.fill();
  }
}

export function sortForDraw(world, player, creatures) {
  const items = [];
  for (const n of world.nodes) if (n.hp > 0) items.push({ y: n.y, draw: 'node', ref: n });
  for (const s of world.structures) items.push({ y: s.y, draw: 'structure', ref: s });
  items.push({ y: world.hearth.y, draw: 'hearth', ref: world.hearth });
  for (const c of creatures) items.push({ y: c.y, draw: 'creature', ref: c });
  items.push({ y: player.y, draw: 'player', ref: player });
  items.sort((a, b) => a.y - b.y);
  return items;
}

export function worldToScreen(x, y, cam) {
  return { x: x - cam.x, y: y - cam.y };
}

export function clampCamera(px, py) {
  return {
    x: clamp(px - 640, 0, WORLD_W - 1280),
    y: clamp(py - 360, 0, WORLD_H - 720),
  };
}
