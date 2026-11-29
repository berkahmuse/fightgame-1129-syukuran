// main.js — boot, the fixed-timestep loop, screen shake, and rendering.
// ?shot=title|fight|special|ko freezes one staged frame for screenshots.

import { VIEW } from './config.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { World, PHASES } from './world.js';
import { Renderer } from './render.js';
import { setupShot, SHOT_NAMES } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const audio = new AudioEngine();
const world = new World(audio);
const renderer = new Renderer(canvas);

input.onFirstGesture = () => audio.init();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotMode = shot && SHOT_NAMES.includes(shot);
if (shotMode) setupShot(world, shot);

// Debug/test hook: the playtest reads the live state through this.
window.__game = { world, input, audio, shot: shot || null };

function render() {
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  // Screen shake.
  const sh = world.combat.shake;
  if (sh > 0.5) ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  renderer.drawStage(ctx, world.frame);
  // Title screen still shows the fighters posed behind the card.
  if (world.phase === PHASES.TITLE) {
    renderer.drawFighter(ctx, world.p1, world.frame);
    renderer.drawFighter(ctx, world.p2, world.frame);
    renderer._hover = input.mouse;
    renderer.drawTitle(ctx, world, world.frame);
    world._buttons = renderer.buttons;
  } else {
    renderer.drawFighter(ctx, world.p2, world.frame);
    renderer.drawFighter(ctx, world.p1, world.frame);
    renderer.drawParticles(ctx, world.combat);
    renderer.drawFloaters(ctx, world.combat);
    renderer.drawHUD(ctx, world);
    if (world.banner) renderer.banner(ctx, world.banner.text, world.banner.sub, world.banner.color);
    if (world.phase === PHASES.MATCH_END) renderer.drawMatchEnd(ctx, world);
    if (world.paused) renderer.drawPause(ctx);
  }
  ctx.restore();
}

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(100, now - last);
  last = now;
  if (shotMode) {
    // Frozen staged frame: render the same pixels every frame.
    render();
    input.endFrame();
    return;
  }
  acc += elapsed;
  let steps = 0;
  while (acc >= STEP && steps < 4) {
    input.beginFrame();
    world._buttons = renderer.buttons;
    world.update(input);
    input.endFrame();
    acc -= STEP;
    steps++;
  }
  if (steps === 4) acc = 0;
  render();
}

requestAnimationFrame(frame);
