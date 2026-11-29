// Blockyard main loop: fixed-step physics, mouse/keyboard input, and the
// ?shot=start|play|end staged scenes used for screenshots.
import { FIELD, STEP } from './config.js';
import { World } from './world.js';
import { makeInput } from './input.js';
import { drawWorld, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { makeSound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shot = window.__shot || params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = window.__seed || (Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296));

const world = new World(seed);
const input = makeInput(world, canvas);
const sound = makeSound();
let screen = SCREEN_TITLE;
let started = false;

if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  started = true;
  drawWorld(ctx, world, screen, input);
  window.__shotReady = true;
} else {
  canvas.addEventListener('mousedown', (e) => {
    if (!started) {
      started = true;
      screen = SCREEN_PLAY;
      world.say('Build away! Click a tool, then click the yard.');
    }
    input.onMouseDown(e);
  });
  canvas.addEventListener('mousemove', (e) => input.onMouseMove(e));
  window.addEventListener('mouseup', () => input.onMouseUp());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      const muted = sound.toggleMute();
      world.say(muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    input.onKey(e);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      const before = world.bodies.length;
      world.step(STEP);
      acc -= STEP;
      if (world.bodies.length !== before) break;
    }
    drawWorld(ctx, world, started ? SCREEN_PLAY : SCREEN_TITLE, input);
    if (status) status.textContent = `Blockyard: ${world.bodies.length} parts, tower height ${world.bestHeight}.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
