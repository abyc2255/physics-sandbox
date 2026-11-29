// Blockyard world: the bodies, the demo tower, goals and scoring.
// Pure logic (no DOM), so Node can step it headlessly for tests.
import { FIELD, PHYSICS, PALETTE } from './config.js';
import { mulberry32 } from './random.js';
import { makeBall, makeBox, stepBodies } from './physics.js';

export const EVENT_NONE = 0;
export const EVENT_COLLAPSE = 1;

export class World {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.random = mulberry32(this.seed);
    this.reset();
  }

  reset() {
    this.bodies = [];
    this.tool = 'box';
    this.gravity = PHYSICS.gravity;
    this.moon = false;
    this.paused = false;
    this.collapses = 0;
    this.bestHeight = 0;
    this.lastCollapseAt = -99;
    this.shotsFired = 0;
    this.time = 0;
    this.message = '';
    this.messageAt = -99;
    this.buildDemoTower();
  }

  buildDemoTower() {
    // A neat tower to knock over: stone base, wooden boxes, planks, a ball on top.
    const cx = FIELD.width / 2;
    const ground = FIELD.groundY;
    const stone = (x, y) => makeBox(x, y, 120, 36, PALETTE.stone, PALETTE.stoneDark, 'stone');
    const wood = (x, y) => makeBox(x, y, 96, 36, PALETTE.wood, PALETTE.woodDark, 'wood');
    const plank = (x, y) => makeBox(x, y, 210, 18, PALETTE.wood, PALETTE.woodDark, 'plank');
    this.bodies.push(stone(cx - 62, ground - 18), stone(cx + 62, ground - 18));
    this.bodies.push(plank(cx, ground - 45));
    this.bodies.push(wood(cx - 48, ground - 72), wood(cx + 48, ground - 72));
    this.bodies.push(plank(cx, ground - 99));
    this.bodies.push(wood(cx, ground - 126));
    this.bodies.push(plank(cx, ground - 153));
    const ball = makeBall(cx, ground - 184, 22, PALETTE.ball, PALETTE.ballDark);
    this.bodies.push(ball);
    // A spare ball and a ramp plank on the side, ready to roll.
    this.bodies.push(makeBall(180, ground - 24, 26, PALETTE.ball, PALETTE.ballDark));
    const ramp = makeBox(980, ground - 60, 220, 18, PALETTE.wood, PALETTE.woodDark, 'plank');
    ramp.angle = -0.35;
    ramp.static = true;
    this.bodies.push(ramp);
  }

  spawn(tool, x, y) {
    if (tool === 'box') return makeBox(x, y, 96, 36, PALETTE.wood, PALETTE.woodDark, 'wood');
    if (tool === 'plank') return makeBox(x, y, 210, 18, PALETTE.wood, PALETTE.woodDark, 'plank');
    if (tool === 'ball') return makeBall(x, y, 26, PALETTE.ball, PALETTE.ballDark);
    return null;
  }

  add(tool, x, y) {
    const body = this.spawn(tool, x, y);
    if (body) this.bodies.push(body);
    return body;
  }

  /** A bomb: a strong radial push, no body left behind. */
  explode(x, y) {
    this.shotsFired += 1;
    for (const b of this.bodies) {
      const dx = b.x - x;
      const dy = b.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 320) continue;
      const force = (1 - d / 320) * 1500;
      b.vx += (dx / d) * force;
      b.vy += (dy / d) * force - 260;
      b.angVel += (dx > 0 ? 1 : -1) * 0.8;
      b.sleep = 0;
      b.moved = true;
    }
    this.say('Boom! The tower is coming down.');
  }

  eraseAt(x, y) {
    for (let i = this.bodies.length - 1; i >= 0; i -= 1) {
      const b = this.bodies[i];
      const dx = Math.abs(b.x - x);
      const dy = Math.abs(b.y - y);
      const hit = b.shape === 'ball'
        ? Math.hypot(b.x - x, b.y - y) < b.r + 8
        : dx < b.w / 2 + 8 && dy < b.h / 2 + 8;
      if (hit) {
        this.bodies.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  say(text) {
    this.message = text;
    this.messageAt = this.time;
  }

  towerHeight() {
    // Balls flying through the air do not count: only boxes and planks
    // stacked in the tower set its height.
    let top = FIELD.groundY;
    for (const b of this.bodies) {
      if (b.shape !== 'box') continue;
      top = Math.min(top, b.y - b.h / 2);
    }
    return Math.max(0, Math.round((FIELD.groundY - top) / 36));
  }

  step(dt) {
    if (this.paused) return EVENT_NONE;
    this.time += dt;
    const before = this.bodies.filter((b) => b.moved).length;
    stepBodies(this.bodies, dt, this.gravity);
    const height = this.towerHeight();
    if (height > this.bestHeight) this.bestHeight = height;
    // A collapse is a body that was up high and is now falling fast.
    // Count at most one per second, so one tumble is one tumble.
    let event = EVENT_NONE;
    for (const b of this.bodies) {
      if (b.y < FIELD.groundY - 180 && Math.abs(b.vy) > 420 && !b.static && this.time - this.lastCollapseAt > 1) {
        this.collapses += 1;
        this.lastCollapseAt = this.time;
        event = EVENT_COLLAPSE;
        break;
      }
    }
    if (before === 0) {
      for (const b of this.bodies) b.moved = false;
    }
    return event;
  }
}
