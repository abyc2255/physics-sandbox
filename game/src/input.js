// Mouse and keyboard input: pick a tool, spawn parts, grab and throw
// bodies, erase, and the shortcut keys. No DOM creation here: main.js
// wires these handlers to the canvas.
import { FIELD, TOOLS } from './config.js';

export function makeInput(world, canvas) {
  const input = {
    tool: 'box',
    grabbed: null,
    grabOffsetX: 0,
    grabOffsetY: 0,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    lastX: 0,
    lastY: 0,
    throwVx: 0,
    throwVy: 0,
  };

  function pos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (FIELD.width / rect.width),
      y: (event.clientY - rect.top) * (FIELD.height / rect.height),
    };
  }

  function bodyAt(x, y) {
    for (let i = world.bodies.length - 1; i >= 0; i -= 1) {
      const b = world.bodies[i];
      if (b.static) continue;
      const hit = b.shape === 'ball'
        ? Math.hypot(b.x - x, b.y - y) < b.r + 6
        : Math.abs(b.x - x) < b.w / 2 + 6 && Math.abs(b.y - y) < b.h / 2 + 6;
      if (hit) return b;
    }
    return null;
  }

  function toolbarButton(x) {
    const startX = 16;
    const w = 104;
    const gap = 8;
    for (let i = 0; i < TOOLS.length; i += 1) {
      const bx = startX + i * (w + gap);
      if (x >= bx && x <= bx + w) return TOOLS[i].id;
    }
    return null;
  }

  input.onMouseDown = (event) => {
    const p = pos(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.lastX = p.x;
    input.lastY = p.y;
    if (p.y < FIELD.toolbarHeight) {
      const tool = toolbarButton(p.x);
      if (tool) {
        input.tool = tool;
        world.tool = tool;
      }
      return;
    }
    if (input.tool === 'grab') {
      const b = bodyAt(p.x, p.y);
      if (b) {
        input.grabbed = b;
        input.grabOffsetX = b.x - p.x;
        input.grabOffsetY = b.y - p.y;
        b.vx = 0;
        b.vy = 0;
      }
      return;
    }
    if (input.tool === 'erase') {
      world.eraseAt(p.x, p.y);
      return;
    }
    if (input.tool === 'bomb') {
      world.explode(p.x, p.y);
      return;
    }
    world.add(input.tool, p.x, Math.max(p.y, FIELD.toolbarHeight + 30));
  };

  input.onMouseMove = (event) => {
    const p = pos(event);
    input.throwVx = (p.x - input.lastX) * 12;
    input.throwVy = (p.y - input.lastY) * 12;
    input.lastX = p.x;
    input.lastY = p.y;
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (input.grabbed) {
      const b = input.grabbed;
      b.x = p.x + input.grabOffsetX;
      b.y = p.y + input.grabOffsetY;
      b.vx = input.throwVx;
      b.vy = input.throwVy;
      b.sleep = 0;
    }
  };

  input.onMouseUp = () => {
    if (input.grabbed) {
      input.grabbed.vx = input.throwVx;
      input.grabbed.vy = input.throwVy;
      input.grabbed = null;
    }
    input.mouseDown = false;
  };

  input.onKey = (event) => {
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) {
      input.tool = tool.id;
      world.tool = tool.id;
      return;
    }
    if (event.key === ' ') {
      world.paused = !world.paused;
      world.say(world.paused ? 'Paused. Space to resume.' : 'Playing again.');
    } else if (event.key === 'c' || event.key === 'C') {
      world.bodies = [];
      world.say('Cleared. Build something new.');
    } else if (event.key === 'r' || event.key === 'R') {
      world.reset();
      world.say('Demo tower rebuilt.');
    } else if (event.key === 'g' || event.key === 'G') {
      world.moon = !world.moon;
      world.gravity = world.moon ? 320 : 980;
      world.say(world.moon ? 'Moon gravity: everything floats down slowly.' : 'Earth gravity back on.');
    }
  };

  return input;
}
