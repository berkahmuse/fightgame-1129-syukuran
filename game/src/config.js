// config.js — tuning, fighter definitions and the move table for Pasar Malam Clash.
// One clear job: every number the combat and the renderers agree on lives here.

export const VIEW = { width: 960, height: 540, groundY: 472, floorY: 472 };
export const MATCH = { roundsToWin: 2, roundSeconds: 60, introFrames: 90, koSlowFrames: 55 };
export const PHYSICS = { gravity: 0.9, jumpVelocity: -15.5, walkSpeed: 3.4, dashSpeed: 8.5, pushApart: 1.6 };

// Move table. height: 'mid' (blocked standing), 'low' (beats a standing block,
// loses to a crouching block), 'over' (guard-break: smashes a block, stuns the blocker).
// range is in pixels from the attacker's front edge; startup/active/recovery in frames (60fps).
export const MOVES = {
  jab:      { key: 'jab',      label: 'Jab',        dmg: 5,  range: 74,  startup: 6,  active: 4,  recovery: 10, height: 'mid',  knock: 3,  hitstop: 4,  stun: 8,  meter: 6 },
  kick:     { key: 'kick',     label: 'Tendangan',  dmg: 8,  range: 98,  startup: 10, active: 5,  recovery: 16, height: 'mid',  knock: 5,  hitstop: 6,  stun: 14, meter: 9 },
  sweep:    { key: 'sweep',    label: 'Sapuan',     dmg: 9,  range: 92,  startup: 12, active: 5,  recovery: 20, height: 'low',  knock: 6,  hitstop: 6,  stun: 16, meter: 10 },
  overhead: { key: 'overhead', label: 'Pukulan Atas', dmg: 12, range: 88, startup: 18, active: 5,  recovery: 24, height: 'over', knock: 8,  hitstop: 8,  stun: 22, meter: 12 },
  jumpkick: { key: 'jumpkick', label: 'Tendangan Udara', dmg: 10, range: 80, startup: 4, active: 8, recovery: 12, height: 'mid', knock: 7, hitstop: 7, stun: 18, meter: 10 },
  special:  { key: 'special',  label: 'Kembang Api', dmg: 14, range: 999, startup: 14, active: 2, recovery: 26, height: 'mid', knock: 9, hitstop: 10, stun: 24, meter: -50 },
};

export const FIGHTERS = {
  sinta: {
    id: 'sinta', name: 'SINTA', title: 'Penari Silat', tag: 'P1',
    skin: '#e8b08a', hair: '#241722', cloth: '#d6336c', clothDark: '#9c2450',
    sash: '#ffc53d', accent: '#ff7ab8', pants: '#3b1d4e', scale: 0.94,
    speed: 3.7, jump: -16.2, hp: 100,
    blurb: 'Cepat dan lincah — jab kilat, sapuan rendah, kembang api merah muda.',
  },
  darma: {
    id: 'darma', name: 'DARMA', title: 'Jagoan Pasar', tag: 'P2',
    skin: '#c98d5f', hair: '#120d08', cloth: '#0f766e', clothDark: '#0a4f4a',
    sash: '#f59e0b', accent: '#34d399', pants: '#1f2937', scale: 1.08,
    speed: 3.0, jump: -14.6, hp: 100,
    blurb: 'Berat dan kuat — tendangan jauh, pukulan atas pemecah guard.',
  },
};

// Keyboard map per player. P1 uses the left hand, P2 the arrows + right-hand keys.
export const CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', sweep: 'KeyV', overhead: 'KeyH', special: 'KeyJ',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'Comma', kick: 'Period', sweep: 'Slash', overhead: 'ShiftRight', special: 'Quote',
  },
};

export const GLOBAL_KEYS = {
  start: 'Enter', pause: 'KeyP', mute: 'KeyM', restart: 'KeyR',
  cpuToggle: 'KeyC', help: 'KeyH', // help only on the title screen
};
