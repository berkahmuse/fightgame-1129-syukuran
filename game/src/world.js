// world.js — the match: phases (title / intro / fight / round end / match end),
// the round timer, K.O. handling, rematch, and the CPU opponent for P2.

import { FIGHTERS, MATCH, MOVES, VIEW } from './config.js';
import { Fighter, STATES } from './fighter.js';
import { Combat } from './combat.js';

export const PHASES = {
  TITLE: 'title', INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd',
};

export class World {
  constructor(audio) {
    this.audio = audio;
    this.p1 = new Fighter(FIGHTERS.sinta, 300, 1);
    this.p2 = new Fighter(FIGHTERS.darma, 660, -1);
    this.combat = new Combat();
    this.phase = PHASES.TITLE;
    this.phaseFrame = 0;
    this.frame = 0;
    this.round = 1;
    this.timer = MATCH.roundSeconds;
    this.timerFrame = 0;
    this.cpu = false;
    this.showHelp = false;
    this.paused = false;
    this.matchWinner = null;
    this.banner = null; // {text, sub, color, until}
    this.slowmo = 0;
    this.koDone = false;
    this.cpuThink = 0;
    this.cpuPlan = null;
  }

  resetMatch() {
    this.p1 = new Fighter(FIGHTERS.sinta, 300, 1);
    this.p2 = new Fighter(FIGHTERS.darma, 660, -1);
    this.combat.reset();
    this.round = 1;
    this.matchWinner = null;
    this.koDone = false;
    this.startRound();
  }

  startRound() {
    this.p1.resetForRound(300, 1);
    this.p2.resetForRound(660, -1);
    this.combat.reset();
    this.phase = PHASES.INTRO;
    this.phaseFrame = 0;
    this.timer = MATCH.roundSeconds;
    this.timerFrame = 0;
    this.slowmo = 0;
    this.koDone = false;
    this.banner = { text: `RONDE ${this.round}`, sub: 'Siap...', color: '#ffd166', until: 55 };
  }

  // Build the per-player intent object the fighter consumes.
  intentFor(player, input) {
    const c = player === 1 ? 'p1' : 'p2';
    const map = player === 1
      ? { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', sweep: 'KeyV', overhead: 'KeyH', special: 'KeyJ' }
      : { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', sweep: 'Slash', overhead: 'ShiftRight', special: 'Quote' };
    return {
      left: input.held(map.left), right: input.held(map.right),
      jump: input.hit(map.jump), block: input.held(map.block),
      crouch: input.held(map.block),
      dashLeft: input.dashed(map.left), dashRight: input.dashed(map.right),
      attacks: ['jab', 'kick', 'sweep', 'overhead', 'special'].filter((k) => input.buffered(map[k])),
      attackKeys: map,
    };
  }

  // CPU brain for P2: walk in, pick a move in range, block sometimes, jump rarely.
  cpuIntent(f, foe) {
    const gap = Math.abs(foe.x - f.x);
    const dirTo = foe.x > f.x ? 1 : -1;
    const toward = f.facing === 1 ? 'right' : 'left';
    const away = f.facing === 1 ? 'left' : 'right';
    const intent = {
      left: false, right: false, jump: false, block: false, crouch: false,
      dashLeft: false, dashRight: false, attacks: [], attackKeys: {},
    };
    this.cpuThink--;
    if (this.cpuThink <= 0) {
      this.cpuThink = 8 + Math.floor(Math.random() * 14);
      this.cpuPlan = null;
      const r = Math.random();
      if (foe.attack && foe.attack.move && gap < 160 && r < 0.3) this.cpuPlan = 'block';
      else if (gap > 130) this.cpuPlan = 'approach';
      else if (gap <= 130) {
        if (f.meter >= 50 && r < 0.25) this.cpuPlan = 'special';
        else if (r < 0.3) this.cpuPlan = 'sweep';
        else if (r < 0.5) this.cpuPlan = 'overhead';
        else if (r < 0.75) this.cpuPlan = 'kick';
        else this.cpuPlan = 'jab';
      }
      if (r > 0.92) this.cpuPlan = 'jump';
    }
    const plan = this.cpuPlan;
    if (plan === 'approach') intent[toward] = true;
    else if (plan === 'block') { intent.block = true; }
    else if (plan === 'jump') { intent.jump = true; intent[toward] = true; }
    else if (plan === 'retreat') intent[away] = true;
    else if (plan && plan !== 'approach' && f.canAct) intent.attacks = [plan];
    if (gap > 300 && Math.random() < 0.02) intent[toward] = true;
    return intent;
  }

  tryAttacks(f, intent, frame, input) {
    if (!f.canAct) return;
    for (const key of intent.attacks) {
      if (key === 'special' && f.meter < 50) continue;
      if (f.state === STATES.JUMP) {
        if (key === 'kick' || key === 'jab') {
          if (f.startAttack('jumpkick', frame)) { this.audio.whoosh(); input.consume(intent.attackKeys[key]); }
          return;
        }
        continue;
      }
      if (f.startAttack(key, frame)) {
        if (key === 'special') this.combat.fireSpecial(f, frame);
        else this.audio.whoosh();
        input.consume(intent.attackKeys[key]);
        return;
      }
    }
  }

  update(input) {
    this.frame++;
    if (this.phase === PHASES.TITLE) {
      this.phaseFrame++;
      // Title-screen buttons.
      if (input.clickIn(this._rect('start'))) { this.audio.click(); this.resetMatch(); return; }
      if (input.clickIn(this._rect('cpu'))) { this.cpu = !this.cpu; this.audio.click(); return; }
      if (input.clickIn(this._rect('help'))) { this.showHelp = !this.showHelp; this.audio.click(); return; }
      if (this.showHelp && input.mouse.clicked) this.showHelp = false;
      if (input.hit('Enter')) { this.resetMatch(); return; }
      if (input.hit('KeyC')) this.cpu = !this.cpu;
      if (input.hit('KeyH')) this.showHelp = !this.showHelp;
      return;
    }
    if (input.hit('KeyP') && this.phase !== PHASES.MATCH_END) { this.paused = !this.paused; return; }
    if (this.paused) {
      if (input.hit('KeyR')) this.resetMatch();
      return;
    }
    if (input.hit('KeyR')) { this.resetMatch(); return; }
    if (input.hit('KeyM')) this.audio.toggleMute();
    if (this.phase === PHASES.MATCH_END) {
      this.phaseFrame++;
      if (input.hit('Enter') || input.mouse.clicked) this.resetMatch();
      return;
    }

    // Hitstop freezes both fighters; slow-mo stretches the K.O.
    const frozen = this.combat.hitstop > 0;
    if (this.slowmo > 0) this.slowmo--;

    if (this.phase === PHASES.INTRO) {
      this.phaseFrame++;
      if (this.phaseFrame === 56) {
        this.banner = { text: 'FIGHT!', sub: '', color: '#ff5d5d', until: 30 };
        this.audio.round();
      }
      if (this.phaseFrame >= MATCH.introFrames) {
        this.phase = PHASES.FIGHT; this.phaseFrame = 0;
        this.p1.state = STATES.IDLE; this.p2.state = STATES.IDLE;
      }
      this.p1.stateFrame++; this.p2.stateFrame++;
      this.combat.update(this.p1, this.p2, this.frame);
      return;
    }

    if (this.phase === PHASES.FIGHT && !frozen) {
      // Timer.
      this.timerFrame++;
      if (this.timerFrame >= 60) {
        this.timerFrame = 0;
        this.timer--;
        if (this.timer <= 0) { this.endRoundByTime(); return; }
      }
      // Intents.
      const i1 = this.intentFor(1, input);
      const i2 = this.cpu ? this.cpuIntent(this.p2, this.p1) : this.intentFor(2, input);
      this.tryAttacks(this.p1, i1, this.frame, input);
      this.tryAttacks(this.p2, i2, this.frame, input);
      // Fighters cannot walk through each other.
      this.p1.update(i1, this.frame, this.p2);
      this.p2.update(i2, this.frame, this.p1);
      const minGap = 52;
      const gap = this.p2.x - this.p1.x;
      if (Math.abs(gap) < minGap && this.p1.state !== 'down' && this.p2.state !== 'down') {
        const push = (minGap - Math.abs(gap)) / 2;
        const dir = gap >= 0 ? 1 : -1;
        this.p1.x -= dir * push; this.p2.x += dir * push;
      }
    }
    if (frozen) {
      // During hitstop the action freezes — but the stop itself must still tick down.
      this.combat.hitstop--;
    } else {
      this.combat.update(this.p1, this.p2, this.frame);
    }

    // Sound events from combat.
    for (const ev of this.combat.drainEvents()) {
      if (ev.type === 'hit') { if (ev.heavy) this.audio.heavy(); else this.audio.hit(); }
      else if (ev.type === 'block') this.audio.block();
      else if (ev.type === 'parry') this.audio.parry();
      else if (ev.type === 'guardbreak') this.audio.heavy();
      else if (ev.type === 'firework') this.audio.firework();
    }

    // K.O. check.
    if (this.phase === PHASES.FIGHT && (this.p1.hp <= 0 || this.p2.hp <= 0) && !this.koDone) {
      this.koDone = true;
      const loser = this.p1.hp <= 0 ? this.p1 : this.p2;
      const winner = loser === this.p1 ? this.p2 : this.p1;
      loser.state = STATES.KO; loser.stateFrame = 0;
      winner.state = STATES.WIN; winner.stateFrame = 0;
      winner.roundWins++;
      this.slowmo = MATCH.koSlowFrames;
      this.banner = { text: 'K.O.!', sub: `${winner.def.name} memenangkan ronde ${this.round}`, color: '#ff5d5d', until: 95 };
      this.audio.ko();
      this.combat.shake = 12;
      this.phase = PHASES.ROUND_END;
      this.phaseFrame = 0;
    }

    if (this.phase === PHASES.ROUND_END) {
      this.phaseFrame++;
      // K.O. slow-mo: update the fighters at half rate while it lasts.
      if (this.slowmo <= 0 || this.frame % 2 === 0) {
        this.p1.update({ left: false, right: false, jump: false, block: false, crouch: false, dashLeft: false, dashRight: false, attacks: [] }, this.frame, this.p2);
        this.p2.update({ left: false, right: false, jump: false, block: false, crouch: false, dashLeft: false, dashRight: false, attacks: [] }, this.frame, this.p1);
        this.combat.update(this.p1, this.p2, this.frame);
      }
      if (this.phaseFrame >= 150) {
        if (this.p1.roundWins >= MATCH.roundsToWin || this.p2.roundWins >= MATCH.roundsToWin) {
          this.matchWinner = this.p1.roundWins >= MATCH.roundsToWin ? this.p1 : this.p2;
          this.phase = PHASES.MATCH_END;
          this.phaseFrame = 0;
        } else {
          this.round++;
          this.startRound();
        }
      }
    }

    // Banner expiry.
    if (this.banner && this.banner.until > 0) this.banner.until--;
    if (this.banner && this.banner.until <= 0) this.banner = null;
  }

  endRoundByTime() {
    const f1 = this.p1, f2 = this.p2;
    let winner = null;
    if (f1.hp !== f2.hp) winner = f1.hp > f2.hp ? f1 : f2;
    else if (f1.meter !== f2.meter) winner = f1.meter > f2.meter ? f1 : f2;
    if (!winner) {
      // Draw: replay the round, no pip.
      this.banner = { text: 'SERI!', sub: 'Ronde diulang', color: '#ffd166', until: 80 };
      this.phase = PHASES.ROUND_END; this.phaseFrame = 120; // fast replay
      return;
    }
    const loser = winner === f1 ? f2 : f1;
    loser.state = STATES.KO; loser.stateFrame = 0;
    winner.state = STATES.WIN; winner.stateFrame = 0;
    winner.roundWins++;
    this.banner = { text: 'WAKTU HABIS!', sub: `${winner.def.name} unggul ${Math.max(f1.hp, f2.hp)} - ${Math.min(f1.hp, f2.hp)}`, color: '#ffd166', until: 95 };
    this.audio.ko();
    this.phase = PHASES.ROUND_END;
    this.phaseFrame = 0;
  }

  _rect(name) {
    return (this._buttons && this._buttons[name]) || { x: -999, y: -999, w: 0, h: 0 };
  }
}
