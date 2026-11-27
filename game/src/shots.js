// Gobble Dash — the screenshot scenes behind ?shot=title|play|end. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a small autopilot, so the frame is what a short game
// really looks like and the same seed always gives the same frame.

import { STEP, GROUND_Y, TURKEY_WIDTH } from './config.js';
import { createWorld, resetWorld, stepWorld, idleStep, emptyInput, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 16;
const END_LIMIT_SECONDS = 120;
const SAMPLE = STEP;

const OBSTACLE_SLIDE_DISTANCE = 150;

// How close an obstacle may be before the pilot jumps: the turkey must
// still be high when the obstacle passes under it, so it jumps late —
// roughly a third of a second before the obstacle's leading edge arrives.
// The oven is tall and wide, so it is jumped later still.
const JUMP_DISTANCE = { fence: 120, bale: 120, pin: 120, oven: 85 };

// The autopilot's skill: the play scene dodges well and survives; the end
// scene is careless, trips three times and gets caught by the farmer.
function autopilot(world, careful) {
  const t = world.turkey;
  const input = emptyInput();
  if (world.screen !== SCREEN_PLAY) return input;

  // Falling knives: sidestep away from where they will land.
  for (const obstacle of world.obstacles) {
    if (obstacle.kind === 'knife' && obstacle.fallDelay <= 0.4 && obstacle.y < GROUND_Y - 160) {
      if (Math.abs(obstacle.targetX - t.x) < TURKEY_WIDTH) {
        input.moveLeft = obstacle.targetX >= t.x;
        input.moveRight = obstacle.targetX < t.x;
        return input;
      }
    }
  }

  let nearest = null;
  let nearestDistance = Infinity;
  for (const obstacle of world.obstacles) {
    if (obstacle.kind === 'haystack' || obstacle.kind === 'knife') continue;
    const distance = obstacle.x - t.x;
    // Look a little behind too: a washing line still overlaps the turkey
    // until its far end has passed, so the slide must be held through it.
    if (distance > -95 && distance < nearestDistance) {
      nearestDistance = distance;
      nearest = obstacle;
    }
  }
  if (!nearest) return input;

  if (nearest.kind === 'line') {
    // The careless pilot tries to jump the line and gets clotheslined; the
    // careful one holds the slide until the line has passed.
    if (careful && nearestDistance < OBSTACLE_SLIDE_DISTANCE + 20 && nearestDistance > -90 && t.onGround) {
      input.slideHeld = true;
    } else if (!careful && nearestDistance < JUMP_DISTANCE.fence && t.onGround) {
      input.jumpPressed = true;
    }
    return input;
  }
  if (nearest.kind === 'puddle') {
    if (nearestDistance < OBSTACLE_SLIDE_DISTANCE && nearestDistance > -90 && t.onGround) {
      if (careful) input.slideHeld = true;
      else input.jumpPressed = true;
    }
    return input;
  }
  // Fences, bales, ovens and rolling pins: jump, timed so the turkey is
  // still high when the obstacle passes under it. The careless pilot never
  // jumps, so it trips on the first fence.
  const jumpAt = JUMP_DISTANCE[nearest.kind] || 120;
  if (careful && nearestDistance < jumpAt && nearestDistance > 0 && t.onGround) {
    input.jumpPressed = true;
  }

  // Hiding: when the farmer is close and a haystack is in reach, duck in.
  if (careful && world.farmerGap < 110 && t.onGround) {
    for (const obstacle of world.obstacles) {
      if (obstacle.kind === 'haystack' && Math.abs(obstacle.x + 60 - t.x) < 90) {
        input.hidePressed = true;
        break;
      }
    }
  }
  return input;
}

// Set `world` to the named scene (title, play or end; any other name is
// title) and return the screen to draw over it.
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < TITLE_SECONDS / SAMPLE; i += 1) idleStep(world, SAMPLE);
    world.screen = SCREEN_TITLE;
    return world;
  }
  resetWorld(world, seed);
  world.screen = SCREEN_PLAY;
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const careful = name === 'play';
  for (let i = 0; i < limit / SAMPLE; i += 1) {
    stepWorld(world, autopilot(world, careful), SAMPLE);
    if (world.screen === SCREEN_OVER) break;
  }
  if (name === 'end' && world.screen !== SCREEN_OVER) {
    // The careless pilot should always be caught; if it somehow survived,
    // let the farmer finish the job rather than faking a frame.
    world.lives = 0;
    world.farmerGap = 20;
    stepWorld(world, emptyInput(), SAMPLE);
  }
  return world;
}
