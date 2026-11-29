// combat.js — hit resolution, firework projectiles, hitstop, sparks, floating
// damage numbers and the screen shake. Pure fight logic; the world owns the timer.

import { MOVES, VIEW } from './config.js';
import { mulberry32 } from './random.js';

export class Combat {
  constructor() {
    this.projectiles = []; // {x,y,vx,owner,move,life}
    this.particles = [];   // {x,y,vx,vy,life,maxLife,color,size,grav}
    this.floaters = [];    // {x,y,text,color,life}
    this.hitstop = 0;
    this.shake = 0;
    this.events = [];      // [{type, ...}] drained by the world each frame
    this.rng = mulberry32(20261129);
  }

  reset() {
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.hitstop = 0;
    this.shake = 0;
    this.events = [];
  }

  sparkBurst(x, y, color, n = 14, speed = 5) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = speed * (0.4 + this.rng() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
        life: 22 + this.rng() * 14, maxLife: 36, color,
        size: 2 + this.rng() * 3.5, grav: 0.22,
      });
    }
  }

  ringBurst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.particles.push({
        x, y, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2,
        life: 18, maxLife: 18, color, size: 3, grav: 0,
      });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 42 });
  }

  // The attacker's active hitbox vs the defender's body. Range is measured from
  // the attacker's front edge, so longer moves really do reach further.
  tryHit(attacker, defender, frame) {
    if (!attacker.attack || attacker.attack.hasHit) return;
    const m = attacker.attack.move;
    const t = attacker.stateFrame;
    if (t < m.startup || t >= m.startup + m.active) return;
    if (m.key === 'special') return; // special spawns a projectile instead
    const reach = m.range + 34;
    const gap = Math.abs(defender.x - attacker.x) - 34;
    if (gap > reach) return;
    // Must be facing the defender.
    if (Math.sign(defender.x - attacker.x) !== attacker.facing && defender.x !== attacker.x) return;
    // Height: a jump kick only lands on a standing defender; a sweep only on the ground.
    if (m.key === 'jumpkick' && !attacker.airborne) return;
    if (defender.y < VIEW.groundY - 40 && m.key !== 'jumpkick') return; // defender airborne: only air attacks reach
    attacker.attack.hasHit = true;
    this.applyHit(attacker, defender, m, frame);
  }

  applyHit(attacker, defender, move, frame) {
    const result = defender.takeHit(move, attacker, frame);
    const cx = defender.x - defender.facing * 10;
    const cy = defender.y - 95;
    if (result === 'parry') {
      this.ringBurst(cx, cy, '#ffd166');
      this.floater(defender.x, defender.y - 170, 'PARRY!', '#ffd166');
      this.events.push({ type: 'parry' });
      this.hitstop = Math.max(this.hitstop, 10);
      this.shake = Math.max(this.shake, 3);
      return;
    }
    if (result === 'guardbreak') {
      this.sparkBurst(cx, cy, '#ff5d5d', 22, 7);
      this.floater(defender.x, defender.y - 170, 'GUARD BREAK!', '#ff5d5d');
      this.floater(defender.x, defender.y - 140, '-6', '#ffffff');
      this.events.push({ type: 'guardbreak' });
      this.hitstop = Math.max(this.hitstop, 12);
      this.shake = Math.max(this.shake, 9);
      return;
    }
    if (result === 'block') {
      this.sparkBurst(cx, cy, '#7dd3fc', 8, 3);
      this.floater(defender.x, defender.y - 150, 'BLOCK', '#7dd3fc');
      this.events.push({ type: 'block' });
      this.hitstop = Math.max(this.hitstop, 3);
      return;
    }
    if (result === 'hit' || result === 'down') {
      attacker.meter = Math.min(100, attacker.meter + move.meter);
      defender.meter = Math.min(100, defender.meter + 3);
      const color = attacker.def.id === 'sinta' ? '#ff7ab8' : '#34d399';
      this.sparkBurst(cx, cy, color, result === 'down' ? 22 : 14, result === 'down' ? 7 : 5);
      this.floater(defender.x, defender.y - 150, `-${move.dmg}`, '#ffe066');
      if (result === 'down') this.floater(defender.x, defender.y - 185, 'KNOCKDOWN!', '#ffe066');
      this.events.push({ type: 'hit', heavy: move.dmg >= 9 });
      this.hitstop = Math.max(this.hitstop, move.hitstop);
      this.shake = Math.max(this.shake, move.dmg >= 12 ? 8 : move.dmg >= 9 ? 5 : 2);
    }
  }

  fireSpecial(attacker, frame) {
    const dir = attacker.facing;
    this.projectiles.push({
      x: attacker.x + dir * 46, y: attacker.y - 92,
      vx: dir * 9.5, owner: attacker, move: MOVES.special, life: 120,
    });
    this.events.push({ type: 'firework' });
  }

  update(f1, f2, frame) {
    // Melee hits.
    this.tryHit(f1, f2, frame);
    this.tryHit(f2, f1, frame);

    // Projectiles fly, trail sparks, and explode on the opponent or the floor.
    for (const p of this.projectiles) {
      p.x += p.vx; p.life--;
      if (Math.floor(frame / 2) === frame / 2) {
        this.particles.push({
          x: p.x, y: p.y, vx: (this.rng() - 0.5) * 1.5, vy: (this.rng() - 0.5) * 1.5,
          life: 14, maxLife: 14, color: p.owner.def.id === 'sinta' ? '#ff7ab8' : '#34d399',
          size: 2.5, grav: 0,
        });
      }
      const target = p.owner === f1 ? f2 : f1;
      const hitBody = Math.abs(p.x - target.x) < 42 && p.y > target.y - 140 && p.y < target.y + 6;
      if (hitBody && target.state !== 'ko' && target.state !== 'down') {
        this.applyHit(p.owner, target, p.move, frame);
        this.sparkBurst(p.x, p.y, '#ffd166', 24, 7);
        p.life = 0;
      } else if (p.x < 20 || p.x > VIEW.width - 20 || p.life <= 0) {
        this.sparkBurst(p.x, Math.min(p.y, VIEW.groundY - 10), '#ffd166', 16, 5);
        p.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);

    // Particles and floaters decay.
    for (const pt of this.particles) {
      pt.x += pt.vx; pt.y += pt.vy; pt.vy += pt.grav; pt.life--;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const fl of this.floaters) { fl.y -= 1.1; fl.life--; }
    this.floaters = this.floaters.filter((fl) => fl.life > 0);

    if (this.hitstop > 0) this.hitstop--;
    if (this.shake > 0) this.shake *= 0.86;
    if (this.shake < 0.4) this.shake = 0;
  }

  drainEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }
}
