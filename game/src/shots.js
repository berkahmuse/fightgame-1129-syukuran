// shots.js — deterministic staged scenes for screenshots (?shot=title|fight|special|ko).
// Each scene sets the world to one frozen, readable frame: no timers advance, so
// every capture of the same scene renders the same pixels.

import { STATES } from './fighter.js';
import { PHASES } from './world.js';

export const SHOT_NAMES = ['title', 'fight', 'special', 'ko'];

function placeFighters(world, p1x, p2x, p1hp, p2hp, p1meter, p2meter) {
  const { p1, p2 } = world;
  p1.resetForRound(p1x, 1);
  p2.resetForRound(p2x, -1);
  p1.hp = p1hp; p1.displayHp = p1hp;
  p2.hp = p2hp; p2.displayHp = p2hp;
  p1.meter = p1meter; p2.meter = p2meter;
  p1.state = STATES.IDLE; p1.stateFrame = 12;
  p2.state = STATES.IDLE; p2.stateFrame = 12;
  world.combat.reset();
}

export function setupShot(world, name) {
  const { p1, p2 } = world;
  if (name === 'title') {
    world.phase = PHASES.TITLE;
    world.showHelp = false;
    // Both fighters posed on the stage behind the title card.
    p1.resetForRound(250, 1); p2.resetForRound(710, -1);
    p1.state = STATES.IDLE; p1.stateFrame = 20;
    p2.state = STATES.IDLE; p2.stateFrame = 26;
    return;
  }
  if (name === 'fight') {
    world.phase = PHASES.FIGHT;
    world.round = 1;
    world.timer = 47;
    placeFighters(world, 420, 560, 100, 74, 62, 38);
    p2.state = STATES.HIT; p2.stateFrame = 3;
    p1.startAttack('kick', world.frame);
    p1.stateFrame = 12; // mid-kick, leg extended
    world.combat.sparkBurst(545, 385, '#ff7ab8', 24, 6);
    world.combat.sparkBurst(545, 385, '#ffd166', 12, 4);
    world.combat.floater(560, 330, '-8', '#ffe066');
    return;
  }
  if (name === 'special') {
    world.phase = PHASES.FIGHT;
    world.round = 2;
    world.timer = 32;
    p1.roundWins = 1;
    placeFighters(world, 300, 640, 61, 82, 8, 50);
    p1.startAttack('special', world.frame);
    p1.stateFrame = 15; // mid-active: arm extended, rocket just launched
    p1.meter = 8;
    p2.state = STATES.BLOCK; p2.stateFrame = 6;
    p2.blockStartFrame = world.frame - 40;
    world.combat.projectiles.push({
      x: 520, y: 380, vx: 9.5, owner: p1,
      move: { key: 'special', dmg: 14, knock: 9, hitstop: 10, stun: 24 },
      life: 100,
    });
    world.combat.sparkBurst(520, 380, '#ffd166', 18, 4);
    world.combat.sparkBurst(520, 380, '#ff7ab8', 10, 3);
    return;
  }
  if (name === 'ko') {
    world.phase = PHASES.ROUND_END;
    world.phaseFrame = 40;
    world.round = 3;
    world.timer = 12;
    p1.roundWins = 1; p2.roundWins = 1;
    placeFighters(world, 480, 620, 34, 0, 70, 20);
    p2.state = STATES.KO; p2.stateFrame = 30;
    p1.state = STATES.WIN; p1.stateFrame = 40;
    p1.roundWins = 2;
    world.matchWinner = null;
    world.banner = { text: 'K.O.!', sub: 'SINTA memenangkan ronde 3', color: '#ff5d5d', until: 9999 };
    world.combat.sparkBurst(600, 400, '#ff5d5d', 20, 6);
    world.combat.floater(620, 330, '-12', '#ffe066');
    return;
  }
  // Unknown shot: fall back to the title.
  setupShot(world, 'title');
}
