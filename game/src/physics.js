// Small 2D rigid-body physics: boxes (rotatable) and balls, gravity,
// ground and wall collisions, and SAT collision between bodies.
// No DOM here: world.js drives this, and Node can step it headlessly.
import { FIELD, PHYSICS } from './config.js';

let nextId = 1;

export function makeBox(x, y, w, h, color, dark, kind) {
  return {
    id: nextId++, shape: 'box', kind: kind || 'wood',
    x, y, w, h, angle: 0, vx: 0, vy: 0, angVel: 0,
    mass: (w * h) / 3600, color, dark, static: false,
    sleep: 0, moved: false,
  };
}

export function makeBall(x, y, r, color, dark) {
  return {
    id: nextId++, shape: 'ball', kind: 'ball',
    x, y, r, vx: 0, vy: 0, angVel: 0, angle: 0,
    mass: (r * r) / 900, color, dark, static: false,
    sleep: 0, moved: false,
  };
}

/** Corners of a box in world space, in order. */
export function boxCorners(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const hw = b.w / 2;
  const hh = b.h / 2;
  const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  return pts.map(([px, py]) => ({
    x: b.x + px * c - py * s,
    y: b.y + px * s + py * c,
  }));
}

function project(corners, ax, ay) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of corners) {
    const d = p.x * ax + p.y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function resolvePair(a, b, nx, ny, depth) {
  // Positional correction, split by inverse mass.
  const invA = a.static ? 0 : 1 / a.mass;
  const invB = b.static ? 0 : 1 / b.mass;
  const sum = invA + invB;
  if (sum === 0) return;
  const push = depth * 0.8;
  a.x -= nx * push * (invA / sum);
  a.y -= ny * push * (invA / sum);
  b.x += nx * push * (invB / sum);
  b.y += ny * push * (invB / sum);
  // Impulse along the normal, with a little bounce. Boxes do not
  // rotate (they stay axis-aligned, which keeps stacks stable); a hit
  // still throws them, slides them and knocks them off ledges.
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlong = rvx * nx + rvy * ny;
  if (velAlong >= 0) return;
  const j = (-(1 + PHYSICS.restitution) * velAlong) / sum;
  a.vx -= j * invA * nx;
  a.vy -= j * invA * ny;
  b.vx += j * invB * nx;
  b.vy += j * invB * ny;
  a.moved = true;
  b.moved = true;
}

function collideCircleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const depth = a.r + b.r - dist;
  if (depth <= 0) return;
  const nx = dist > 0.001 ? dx / dist : 1;
  const ny = dist > 0.001 ? dy / dist : 0;
  resolvePair(a, b, nx, ny, depth);
}

function collideCircleBox(ball, box) {
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = ball.x - box.x;
  const dy = ball.y - box.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const cx = Math.max(-box.w / 2, Math.min(box.w / 2, lx));
  const cy = Math.max(-box.h / 2, Math.min(box.h / 2, ly));
  let px = lx - cx;
  let py = ly - cy;
  let dist = Math.hypot(px, py);
  let nx;
  let ny;
  let depth;
  if (dist > 0.001) {
    depth = ball.r - dist;
    if (depth <= 0) return;
    nx = px / dist;
    ny = py / dist;
  } else {
    // Centre inside the box: push out along the smallest axis.
    const ox = box.w / 2 - Math.abs(lx);
    const oy = box.h / 2 - Math.abs(ly);
    if (ox < oy) {
      nx = lx >= 0 ? 1 : -1;
      ny = 0;
      depth = ball.r + ox;
    } else {
      nx = 0;
      ny = ly >= 0 ? 1 : -1;
      depth = ball.r + oy;
    }
  }
  // Rotate the normal back to world space.
  const cc = Math.cos(box.angle);
  const ss = Math.sin(box.angle);
  const wx = nx * cc - ny * ss;
  const wy = nx * ss + ny * cc;
  resolvePair(ball, box, wx, wy, depth);
}

function collideBoxBox(a, b) {
  const ca = boxCorners(a);
  const cb = boxCorners(b);
  const axes = [];
  for (const [bx, by] of [[Math.cos(a.angle), Math.sin(a.angle)], [-Math.sin(a.angle), Math.cos(a.angle)]]) axes.push([bx, by]);
  for (const [bx, by] of [[Math.cos(b.angle), Math.sin(b.angle)], [-Math.sin(b.angle), Math.cos(b.angle)]]) axes.push([bx, by]);
  let minDepth = Infinity;
  let best = null;
  for (const [ax, ay] of axes) {
    const pa = project(ca, ax, ay);
    const pb = project(cb, ax, ay);
    const depth = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (depth <= 0) return;
    if (depth < minDepth) {
      minDepth = depth;
      best = [ax, ay];
    }
  }
  let [nx, ny] = best;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  resolvePair(a, b, nx, ny, minDepth);
}

/** One fixed physics step for every body in `bodies`. */
export function stepBodies(bodies, dt, gravity) {
  for (const b of bodies) {
    if (b.static) continue;
    b.vy += gravity * dt;
    b.vx *= 1 - PHYSICS.airDrag * dt;
    b.vy *= 1 - PHYSICS.airDrag * dt * 0.4;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > PHYSICS.maxSpeed) {
      b.vx *= PHYSICS.maxSpeed / sp;
      b.vy *= PHYSICS.maxSpeed / sp;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    // Dynamic boxes stay axis-aligned (angle 0): stacks stay stable
    // and a tower does not walk itself apart. Only static ramps are
    // placed at an angle, and they never move.
    b.angle = b.static ? b.angle : 0;
    b.angVel = 0;
    // Walls and ground.
    const halfW = b.shape === 'box' ? b.w / 2 : b.r;
    const halfH = b.shape === 'box' ? b.h / 2 : b.r;
    if (b.x - halfW < 0) {
      b.x = halfW;
      if (b.vx < 0) b.vx = -b.vx * PHYSICS.restitution;
    }
    if (b.x + halfW > FIELD.width) {
      b.x = FIELD.width - halfW;
      if (b.vx > 0) b.vx = -b.vx * PHYSICS.restitution;
    }
    const top = FIELD.toolbarHeight + 8;
    if (b.y - halfH < top) {
      b.y = top + halfH;
      if (b.vy < 0) b.vy = -b.vy * PHYSICS.restitution;
    }
    if (b.y + halfH > FIELD.groundY) {
      b.y = FIELD.groundY - halfH;
      if (b.vy > 0) {
        if (b.vy > 120) b.moved = true;
        b.vy = -b.vy * PHYSICS.restitution;
        if (Math.abs(b.vy) < 40) b.vy = 0;
      }
      b.vx *= 1 - PHYSICS.friction * dt * 8;
      if (b.shape === 'box') b.angVel *= 1 - 4 * dt;
    }
    // Settle: a slow body on the ground stops jittering.
    if (Math.hypot(b.vx, b.vy) < 12 && Math.abs(b.angVel) < 0.05) {
      b.sleep += dt;
      if (b.sleep > 0.6) {
        b.vx = 0;
        b.vy = 0;
        b.angVel = 0;
      }
    } else {
      b.sleep = 0;
    }
  }
  // Pairwise collisions, three passes for stacked bodies.
  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        const a = bodies[i];
        const b = bodies[j];
        if (a.shape === 'ball' && b.shape === 'ball') collideCircleCircle(a, b);
        else if (a.shape === 'ball' && b.shape === 'box') collideCircleBox(a, b);
        else if (a.shape === 'box' && b.shape === 'ball') collideCircleBox(b, a);
        else collideBoxBox(a, b);
      }
    }
  }
  // Final ground rest: a body the collisions pushed into the ground
  // and that is barely moving is at rest, not bouncing.
  for (const b of bodies) {
    if (b.static) continue;
    const halfH = b.shape === 'box' ? b.h / 2 : b.r;
    if (b.y + halfH >= FIELD.groundY - 0.5 && b.vy >= 0 && b.vy < 200) {
      b.y = FIELD.groundY - halfH;
      b.vy = 0;
    }
  }
}
