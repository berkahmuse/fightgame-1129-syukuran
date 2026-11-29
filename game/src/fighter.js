// fighter.js — one fighter: physics, state machine, attacks, blocking, parry,
// dizzy, and the per-state pose data the renderer draws. No drawing here.

import { MOVES, PHYSICS, VIEW } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch', BLOCK: 'block',
  ATTACK: 'attack', HIT: 'hit', BLOCKSTUN: 'blockstun', PARRY: 'parry',
  DIZZY: 'dizzy', DOWN: 'down', KO: 'ko', WIN: 'win', INTRO: 'intro',
};

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x; this.y = VIEW.groundY;
    this.vx = 0; this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = def.hp; this.maxHp = def.hp;
    this.displayHp = def.hp;
    this.meter = 0;
    this.stun = 0; // stun meter: heavy hits build it, 100 = dizzy
    this.state = STATES.INTRO;
    this.stateFrame = 0;
    this.attack = null;   // {move, hasHit, phase}
    this.roundWins = 0;
    this.blockHeld = false;
    this.blockStartFrame = -999;
    this.crouching = false;
    this.airborne = false;
    this.walkPhase = 0;
    this.koCounted = false;
    this.winPoseAt = 0;
  }

  get busy() {
    return [STATES.ATTACK, STATES.HIT, STATES.BLOCKSTUN, STATES.PARRY, STATES.DIZZY, STATES.DOWN, STATES.KO, STATES.WIN].includes(this.state);
  }

  get canAct() {
    return [STATES.IDLE, STATES.WALK, STATES.CROUCH, STATES.BLOCK, STATES.JUMP].includes(this.state);
  }

  get blocking() { return this.state === STATES.BLOCK; }
  get height() { return this.state === STATES.CROUCH ? 92 : 132; }

  resetForRound(x, facing) {
    this.x = x; this.y = VIEW.groundY;
    this.vx = 0; this.vy = 0; this.facing = facing;
    this.hp = this.maxHp; this.displayHp = this.maxHp;
    this.meter = 0; this.stun = 0;
    this.state = STATES.INTRO; this.stateFrame = 0;
    this.attack = null; this.blockHeld = false; this.crouching = false; this.airborne = false;
  }

  startAttack(moveKey, frame) {
    const move = MOVES[moveKey];
    if (!move) return false;
    if (moveKey === 'special' && this.meter < 50) return false;
    if (moveKey === 'special') this.meter -= 50;
    this.attack = { move, hasHit: false, startFrame: frame };
    this.state = STATES.ATTACK;
    this.stateFrame = 0;
    this.vx = 0;
    return true;
  }

  takeHit(move, attacker, frame) {
    // Returns 'parry' | 'block' | 'guardbreak' | 'hit' | 'down'.
    if (this.state === STATES.DOWN || this.state === STATES.KO) return 'none';
    const parryWindow = this.blocking && frame - this.blockStartFrame <= 9;
    if (parryWindow) {
      this.state = STATES.PARRY; this.stateFrame = 0;
      this.meter = Math.min(100, this.meter + 15);
      return 'parry';
    }
    const crouchBlock = this.blocking && this.crouching;
    const standBlock = this.blocking && !this.crouching;
    if (move.height === 'over') {
      if (this.blocking) {
        this.hp = Math.max(0, this.hp - 6);
        this.state = STATES.DIZZY; this.stateFrame = 0; // guard break: long stun
        this.stun = 0;
        this.vx = attacker.facing * 6;
        return 'guardbreak';
      }
    } else if (move.height === 'low') {
      if (crouchBlock) {
        this.hp = Math.max(0, this.hp - 1);
        this.state = STATES.BLOCKSTUN; this.stateFrame = 0;
        this.meter = Math.min(100, this.meter + 4);
        return 'block';
      }
    } else if (standBlock || crouchBlock) { // mid: either block height works
      this.hp = Math.max(0, this.hp - 1);
      this.state = STATES.BLOCKSTUN; this.stateFrame = 0;
      this.meter = Math.min(100, this.meter + 4);
      return 'block';
    }
    // Clean hit.
    this.hp = Math.max(0, this.hp - move.dmg);
    this.stun = Math.min(100, this.stun + move.stun);
    this.vx = attacker.facing * move.knock;
    if (move.key === 'sweep' || this.stun >= 100) {
      this.state = STATES.DOWN; this.stateFrame = 0;
      this.stun = 0;
    } else {
      this.state = STATES.HIT; this.stateFrame = 0;
    }
    return this.state === STATES.DOWN ? 'down' : 'hit';
  }

  update(input, frame, opponent) {
    this.stateFrame++;
    this.displayHp += (this.hp - this.displayHp) * 0.12;
    if (Math.abs(this.hp - this.displayHp) < 0.05) this.displayHp = this.hp;

    // Facing: always turn toward the opponent while free.
    if (this.canAct) this.facing = opponent.x >= this.x ? 1 : -1;

    switch (this.state) {
      case STATES.INTRO:
        break;
      case STATES.IDLE:
      case STATES.WALK: {
        const c = input;
        const speed = this.def.speed;
        let move = 0;
        if (c.left) move -= 1;
        if (c.right) move += 1;
        // Walk toward/away: flip so "left" is always backward for this fighter.
        const dir = move * this.facing;
        if (dir !== 0) {
          this.state = STATES.WALK;
          this.vx = move * speed;
          this.walkPhase += 0.18;
          if (c.dashLeft || c.dashRight) this.vx = (c.dashLeft ? -1 : 1) * PHYSICS.dashSpeed * 1.4;
        } else {
          this.state = STATES.IDLE;
          this.vx = 0;
        }
        if (c.jump && !this.airborne) {
          this.vy = this.def.jump; this.airborne = true;
          this.state = STATES.JUMP; this.stateFrame = 0;
        }
        if (c.block) {
          this.state = STATES.BLOCK; this.stateFrame = 0;
          this.blockStartFrame = frame; this.crouching = !!c.crouch;
        }
        break;
      }
      case STATES.CROUCH:
        if (!input.block && !input.crouch) { this.state = STATES.IDLE; this.crouching = false; }
        break;
      case STATES.BLOCK: {
        this.crouching = !!input.crouch;
        if (!input.block) { this.state = STATES.IDLE; this.stateFrame = 0; this.crouching = false; }
        break;
      }
      case STATES.JUMP: {
        const c = input;
        let move = 0;
        if (c.left) move -= 1;
        if (c.right) move += 1;
        this.vx = move * this.def.speed * 0.9;
        break;
      }
      case STATES.ATTACK: {
        const total = this.attack.move.startup + this.attack.move.active + this.attack.move.recovery;
        if (this.stateFrame >= total) {
          this.attack = null;
          this.state = this.airborne ? STATES.JUMP : STATES.IDLE;
          this.stateFrame = 0;
        }
        break;
      }
      case STATES.HIT:
        if (this.stateFrame >= 12) { this.state = STATES.IDLE; this.stateFrame = 0; }
        break;
      case STATES.BLOCKSTUN:
        if (this.stateFrame >= 10) { this.state = STATES.IDLE; this.stateFrame = 0; }
        break;
      case STATES.PARRY:
        if (this.stateFrame >= 14) { this.state = STATES.IDLE; this.stateFrame = 0; }
        break;
      case STATES.DIZZY:
        if (this.stateFrame >= 65) { this.state = STATES.IDLE; this.stateFrame = 0; this.stun = 0; }
        break;
      case STATES.DOWN:
        if (this.stateFrame >= 38) { this.state = STATES.IDLE; this.stateFrame = 0; }
        break;
      default:
        break;
    }

    // Gravity + ground.
    if (this.airborne || this.y < VIEW.groundY) {
      this.vy += PHYSICS.gravity;
      this.y += this.vy;
      if (this.y >= VIEW.groundY) {
        this.y = VIEW.groundY; this.vy = 0; this.airborne = false;
        if (this.state === STATES.JUMP) { this.state = STATES.IDLE; this.stateFrame = 0; }
        if (this.state === STATES.ATTACK && this.attack) { this.attack = null; this.state = STATES.IDLE; this.stateFrame = 0; }
      }
    }

    // Friction / knockback decay.
    if (this.state === STATES.HIT || this.state === STATES.BLOCKSTUN || this.state === STATES.DIZZY) {
      this.x += this.vx; this.vx *= 0.82;
      if (Math.abs(this.vx) < 0.2) this.vx = 0;
    } else {
      this.x += this.vx;
      if (this.state !== STATES.WALK && this.state !== STATES.JUMP) this.vx = 0;
    }

    // Stay on the stage.
    this.x = Math.max(70, Math.min(VIEW.width - 70, this.x));
  }

  // Pose the renderer reads: lean, crouch, limb angles in radians, arm/leg extension.
  pose() {
    const f = this.stateFrame;
    const s = this.state;
    const p = {
      lean: 0, crouch: 0, yOff: 0, armF: 0.5, armB: -0.4, elbowF: 0.6, elbowB: 0.6,
      legF: 0.15, legB: -0.15, extendF: 0, extendB: 0, armUp: 0, down: false, win: false,
    };
    if (s === STATES.IDLE) {
      const b = Math.sin((f + this.walkPhase * 20) * 0.08) * 0.05;
      p.lean = 0.08 + b; p.armF = 0.9; p.armB = 0.5; p.yOff = Math.sin(f * 0.06) * 2;
    } else if (s === STATES.WALK) {
      const w = Math.sin(this.walkPhase * 3.14);
      p.legF = w * 0.5; p.legB = -w * 0.5; p.armF = 0.7; p.armB = 0.4; p.lean = 0.12;
    } else if (s === STATES.JUMP) {
      p.legF = 0.9; p.legB = -0.7; p.armF = -0.9; p.armB = -0.5; p.yOff = -4;
    } else if (s === STATES.CROUCH || s === STATES.BLOCK) {
      p.crouch = 0.42; p.lean = 0.22; p.armF = 1.5; p.armB = 1.3; p.legF = 0.7; p.legB = -0.5;
      if (this.crouching) { p.crouch = 0.55; }
    } else if (s === STATES.ATTACK && this.attack) {
      const m = this.attack.move;
      const t = f;
      if (t < m.startup) {
        // Windup.
        if (m.key === 'overhead') { p.armUp = 1; p.armF = -2.4; p.armB = -2.2; p.lean = -0.15; }
        else if (m.key === 'sweep') { p.crouch = 0.3; p.legF = -0.4; p.lean = 0.25; }
        else if (m.key === 'kick' || m.key === 'jumpkick') { p.legF = -0.5; p.lean = -0.1; }
        else if (m.key === 'special') { p.armF = -1.2; p.armB = -1.0; p.lean = -0.18; }
        else { p.armF = 0.3; p.elbowF = 1.8; p.lean = -0.08; }
      } else if (t < m.startup + m.active) {
        // Strike: extend.
        if (m.key === 'jab') { p.extendF = 1; p.armF = 1.55; p.elbowF = 0.05; p.lean = 0.3; }
        else if (m.key === 'kick' || m.key === 'jumpkick') { p.extendF = 1; p.legF = 1.5; p.legB = -0.3; p.lean = -0.25; p.armF = -0.6; }
        else if (m.key === 'sweep') { p.crouch = 0.5; p.extendF = 1; p.legF = 1.45; p.lean = 0.35; }
        else if (m.key === 'overhead') { p.armUp = 1; p.armF = 2.3; p.elbowF = 0.1; p.lean = 0.4; }
        else if (m.key === 'special') { p.extendF = 1; p.armF = 1.55; p.elbowF = 0.05; p.lean = 0.3; }
      } else {
        // Recovery.
        p.armF = 0.8; p.armB = 0.5; p.lean = 0.12;
        if (m.key === 'sweep' || m.key === 'kick') p.crouch = 0.2;
      }
    } else if (s === STATES.HIT) {
      p.lean = -0.35; p.armF = -0.7; p.armB = -0.9; p.yOff = -2;
    } else if (s === STATES.BLOCKSTUN) {
      p.crouch = 0.25; p.lean = -0.2; p.armF = 1.6; p.armB = 1.4;
    } else if (s === STATES.PARRY) {
      p.armF = 2.0; p.elbowF = 0.1; p.lean = 0.15; p.armB = 0.6;
    } else if (s === STATES.DIZZY) {
      p.lean = -0.2 + Math.sin(f * 0.5) * 0.12; p.armF = -1.2; p.armB = -1.0; p.yOff = Math.sin(f * 0.3) * 1.5;
    } else if (s === STATES.DOWN || s === STATES.KO) {
      p.down = true;
    } else if (s === STATES.WIN) {
      p.win = true; p.armF = -2.6; p.armB = 0.4; p.lean = -0.08; p.yOff = Math.abs(Math.sin(f * 0.12)) * -6;
    }
    return p;
  }
}
