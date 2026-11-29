// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, so
// the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FIELD } from './config.js';
import { STEP } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { makeBall } from './physics.js';
import { PALETTE } from './config.js';

const START_SECONDS = 3;
const PLAY_SECONDS = 2.2;
const END_SECONDS = 6;

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // Two heavy balls swing in from both sides onto the tower top;
    // step just long enough that the top is coming off mid-flight.
    const ball1 = makeBall(FIELD.width / 2 - 220, 130, 30, PALETTE.ball, PALETTE.ballDark);
    ball1.vx = 280;
    const ball2 = makeBall(FIELD.width / 2 + 220, 110, 26, PALETTE.ball, PALETTE.ballDark);
    ball2.vx = -240;
    world.bodies.push(ball1, ball2);
    for (let i = 0; i < 1.1 / STEP; i += 1) world.step(STEP);
    return { screen: SCREEN_PLAY };
  }
  // End: let the demo tower settle, then add a second storey of boxes.
  for (let i = 0; i < END_SECONDS / STEP; i += 1) world.step(STEP);
  world.add('box', FIELD.width / 2, FIELD.groundY - 280);
  world.add('plank', FIELD.width / 2, FIELD.groundY - 316);
  for (let i = 0; i < 2 / STEP; i += 1) world.step(STEP);
  return { screen: SCREEN_END };
}
