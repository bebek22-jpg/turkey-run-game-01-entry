// Gobble Dash — the simulation: the turkey, the farmer, the obstacles, the
// pickups and the three stages. Pure state + step(); render.js draws it,
// main.js drives it. No DOM, no audio calls here (callers play sounds on
// the events step() returns).

import {
  CANVAS_WIDTH,
  GROUND_Y,
  STEP,
  TURKEY_MIN_X,
  TURKEY_MAX_X,
  TURKEY_START_X,
  TURKEY_WIDTH,
  TURKEY_HEIGHT,
  TURKEY_SLIDE_HEIGHT,
  GRAVITY,
  JUMP_SPEED,
  MOVE_SPEED,
  SLIDE_TIME,
  HIDE_TIME,
  INVULN_TIME,
  PX_PER_METER,
  ESCAPE_DISTANCE,
  START_LIVES,
  FARMER_START_GAP,
  FARMER_MAX_GAP,
  FARMER_CATCH_GAP,
  FARMER_STUMBLE_GAIN,
  FARMER_RECOVER_PER_SECOND,
  FARMER_HIDE_GAIN_PER_SECOND,
  BASE_SPEED,
  SPEED_PER_METER,
  MAX_SPEED,
  SCORE_PER_METER,
  SCORE_CORN,
  SCORE_PIE,
  SCORE_FEATHER,
  STAGES,
} from './config.js';
import { makeRng, pick, range } from './rng.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_JUMP = 1 << 0;
export const EVENT_SLIDE = 1 << 1;
export const EVENT_PICKUP = 1 << 2;
export const EVENT_FEATHER = 1 << 3;
export const EVENT_HIT = 1 << 4;
export const EVENT_ALARM = 1 << 5;
export const EVENT_HIDE = 1 << 6;
export const EVENT_CAUGHT = 1 << 7;
export const EVENT_ESCAPED = 1 << 8;

const OBSTACLE_DEFS = {
  fence: { width: 46, height: 62, move: 'jump', score: 0 },
  bale: { width: 58, height: 56, move: 'jump', score: 0 },
  puddle: { width: 86, height: 16, move: 'slide-or-jump', score: 0 },
  line: { width: 70, height: 56, move: 'slide', score: 0, hangsAt: 26 },
  oven: { width: 96, height: 112, move: 'jump', score: 0 },
  pin: { width: 64, height: 22, move: 'jump', score: 0, rolls: true },
  knife: { width: 20, height: 74, move: 'dodge', score: 0, falls: true },
  haystack: { width: 120, height: 96, move: 'hide', score: 0 },
};

export function stageFor(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distance >= candidate.from) stage = candidate;
  }
  return stage;
}

export function createWorld(seed) {
  return {
    seed,
    rng: makeRng(seed),
    screen: SCREEN_TITLE,
    time: 0,
    distance: 0,
    score: 0,
    lives: START_LIVES,
    best: 0,
    speed: BASE_SPEED,
    scrollX: 0,
    shake: 0,
    stage: STAGES[0],
    farmerGap: FARMER_START_GAP,
    farmerSearching: 0,
    farmerAlarm: 0,
    turkey: {
      x: TURKEY_START_X,
      y: GROUND_Y,
      vy: 0,
      onGround: true,
      sliding: 0,
      hidden: 0,
      invuln: 0,
      runPhase: 0,
      facing: 1,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    spawnTimer: 1.1,
    haystackTimer: 14,
    knifeTimer: 6,
    endKind: null,
    endReason: '',
    muted: false,
  };
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed);
  fresh.best = world.best;
  fresh.muted = world.muted;
  Object.keys(world).forEach((key) => delete world[key]);
  Object.assign(world, fresh);
}

function turkeyHitbox(world) {
  const t = world.turkey;
  const height = t.sliding > 0 ? TURKEY_SLIDE_HEIGHT : TURKEY_HEIGHT;
  return {
    x: t.x - TURKEY_WIDTH / 2 + 8,
    y: t.y - height,
    width: TURKEY_WIDTH - 16,
    height,
  };
}

function obstacleHitbox(obstacle) {
  const def = OBSTACLE_DEFS[obstacle.kind];
  if (obstacle.kind === 'line') {
    // The washing line hangs low: only the line itself, at head height, hurts.
    return {
      x: obstacle.x,
      y: GROUND_Y - def.height,
      width: def.width,
      height: 12,
    };
  }
  if (obstacle.kind === 'knife') {
    return {
      x: obstacle.x + 4,
      y: obstacle.y,
      width: def.width - 8,
      height: def.height,
    };
  }
  return {
    x: obstacle.x,
    y: GROUND_Y - def.height,
    width: def.width,
    height: def.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function spawnObstacle(world) {
  const stage = world.stage;
  const kind = pick(world.rng, stage.obstacles);
  const def = OBSTACLE_DEFS[kind];
  const obstacle = {
    kind,
    x: CANVAS_WIDTH + 40,
    y: kind === 'knife' ? -def.height : GROUND_Y - def.height,
    passed: false,
    fallDelay: kind === 'knife' ? range(world.rng, 0.25, 0.6) : 0,
    targetX: 0,
    spin: 0,
  };
  if (kind === 'knife') {
    // A falling knife is telegraphed: it drops where the turkey is now, plus
    // a little error, so a quick sidestep dodges it.
    obstacle.targetX = Math.max(
      60,
      Math.min(CANVAS_WIDTH - 60, world.turkey.x + range(world.rng, -70, 70)),
    );
    obstacle.x = obstacle.targetX;
  }
  world.obstacles.push(obstacle);
}

function spawnHaystack(world) {
  world.obstacles.push({
    kind: 'haystack',
    x: CANVAS_WIDTH + 40,
    y: GROUND_Y - OBSTACLE_DEFS.haystack.height,
    passed: false,
    fallDelay: 0,
    targetX: 0,
    spin: 0,
  });
}

function spawnPickup(world, kind, x, y) {
  world.pickups.push({ kind, x, y, bob: world.rng() * Math.PI * 2, taken: false });
}

function spawnPickupRow(world) {
  const kind = world.rng() < 0.08 ? 'feather' : world.stage === STAGES[2] && world.rng() < 0.4 ? 'pie' : 'corn';
  const baseY = GROUND_Y - 120 - world.rng() * 60;
  const count = kind === 'corn' ? 3 : 1;
  for (let i = 0; i < count; i += 1) {
    spawnPickup(world, kind, CANVAS_WIDTH + 60 + i * 44, baseY);
  }
}

function burstParticles(world, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x,
      y,
      vx: range(world.rng, -160, 160),
      vy: range(world.rng, -260, -40),
      life: range(world.rng, 0.4, 0.9),
      maxLife: 0.9,
      size: range(world.rng, 3, 7),
      color,
      kind: 'dot',
    });
  }
}

function driftLeaf(world) {
  if (world.rng() < 0.25) {
    world.particles.push({
      x: CANVAS_WIDTH + 20,
      y: range(world.rng, 20, 200),
      vx: -range(world.rng, 30, 80),
      vy: range(world.rng, 12, 40),
      life: range(world.rng, 4, 7),
      maxLife: 7,
      size: range(world.rng, 5, 9),
      color: pick(world.rng, ['#e67e22', '#c0392b', '#f1c40f', '#a9713f']),
      kind: 'leaf',
    });
  }
}

function stumble(world, reason) {
  const t = world.turkey;
  world.lives -= 1;
  t.invuln = INVULN_TIME;
  world.speed *= 0.55;
  world.farmerGap = Math.max(0, world.farmerGap - FARMER_STUMBLE_GAIN);
  world.shake = 0.35;
  world.farmerAlarm = 1.2;
  burstParticles(world, t.x, t.y - 30, 14, '#f1c40f');
  if (world.lives <= 0) {
    endRun(world, 'caught', reason);
    return EVENT_HIT | EVENT_CAUGHT;
  }
  return EVENT_HIT | EVENT_ALARM;
}

function endRun(world, kind, reason) {
  world.screen = SCREEN_OVER;
  world.endKind = kind;
  world.endReason = reason;
  if (world.score > world.best) world.best = world.score;
}

function stepTurkey(world, input, dt) {
  const t = world.turkey;
  let events = EVENT_NONE;

  if (t.hidden > 0) {
    t.hidden -= dt;
    return events;
  }

  if (input.jumpPressed && t.onGround) {
    // A jump cancels a slide: a turkey can leap out of a duck.
    t.sliding = 0;
    t.vy = -JUMP_SPEED;
    t.onGround = false;
    events |= EVENT_JUMP;
  }
  if (input.slideHeld && t.onGround) {
    // Holding slide keeps the turkey ducked until the key is released.
    if (t.sliding <= 0) events |= EVENT_SLIDE;
    t.sliding = SLIDE_TIME;
  }
  if (t.sliding > 0) t.sliding -= dt;

  if (input.moveLeft) t.x -= MOVE_SPEED * dt;
  if (input.moveRight) t.x += MOVE_SPEED * dt;
  t.x = Math.max(TURKEY_MIN_X, Math.min(TURKEY_MAX_X, t.x));

  if (!t.onGround) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
    }
  }

  if (t.invuln > 0) t.invuln -= dt;
  t.runPhase += dt * (world.speed / 40);
  return events;
}

function stepFarmer(world, dt) {
  const t = world.turkey;
  if (t.hidden > 0) {
    world.farmerGap = Math.min(FARMER_MAX_GAP, world.farmerGap + FARMER_HIDE_GAIN_PER_SECOND * dt);
    world.farmerSearching = 1.4;
    return;
  }
  if (world.farmerSearching > 0) world.farmerSearching -= dt;
  world.farmerGap = Math.min(FARMER_MAX_GAP, world.farmerGap + FARMER_RECOVER_PER_SECOND * dt);
  if (world.farmerAlarm > 0) world.farmerAlarm -= dt;
  if (world.farmerGap <= FARMER_CATCH_GAP) {
    endRun(world, 'caught', 'The farmer grabbed you by the tail feathers!');
  }
}

function stepObstacles(world, input, dt) {
  const t = world.turkey;
  let events = EVENT_NONE;
  const move = world.speed * dt;

  for (const obstacle of world.obstacles) {
    if (obstacle.kind === 'knife') {
      if (obstacle.fallDelay > 0) {
        obstacle.fallDelay -= dt;
      } else {
        obstacle.y += 620 * dt;
      }
      obstacle.x = obstacle.targetX;
    } else {
      obstacle.x -= move;
      if (obstacle.kind === 'pin') obstacle.spin += dt * 9;
    }
    if (!obstacle.passed && obstacle.x + OBSTACLE_DEFS[obstacle.kind].width < t.x - TURKEY_WIDTH / 2) {
      obstacle.passed = true;
      if (obstacle.kind !== 'haystack') world.score += 5;
    }
  }
  world.obstacles = world.obstacles.filter((o) => o.x > -220 && o.y < GROUND_Y + 120);

  // Collisions, skipped while hidden behind a haystack or briefly invulnerable.
  if (t.hidden <= 0 && t.invuln <= 0) {
    const box = turkeyHitbox(world);
    for (const obstacle of world.obstacles) {
      if (obstacle.kind === 'haystack') continue;
      if (obstacle.kind === 'knife' && obstacle.fallDelay > 0) continue;
      // Splashing through a puddle while sliding is safe: sliding is the
      // move the puddle asks for.
      if (obstacle.kind === 'puddle' && t.sliding > 0) continue;
      if (boxesOverlap(box, obstacleHitbox(obstacle))) {
        const reason =
          obstacle.kind === 'knife'
            ? 'A carving knife pinned your tail to the floor!'
            : obstacle.kind === 'oven'
              ? 'You bounced off the hot oven — dinner almost served itself!'
              : obstacle.kind === 'line'
                ? 'The washing line clotheslined you mid-run!'
                : 'You tripped and the farmer closed in!';
        events |= stumble(world, reason);
        break;
      }
    }
  }

  // Hiding: press H while overlapping a haystack.
  if (input.hidePressed && t.onGround) {
    for (const obstacle of world.obstacles) {
      if (obstacle.kind !== 'haystack') continue;
      if (Math.abs(obstacle.x + 60 - t.x) < 90) {
        t.hidden = HIDE_TIME;
        events |= EVENT_HIDE;
        break;
      }
    }
  }
  return events;
}

function stepPickups(world, dt) {
  const t = world.turkey;
  let events = EVENT_NONE;
  const move = world.speed * dt;
  const box = turkeyHitbox(world);
  for (const pickup of world.pickups) {
    pickup.x -= move;
    pickup.bob += dt * 5;
    if (
      !pickup.taken &&
      t.hidden <= 0 &&
      pickup.x > box.x - 24 &&
      pickup.x < box.x + box.width + 24 &&
      pickup.y > box.y - 24 &&
      pickup.y < box.y + box.height + 24
    ) {
      pickup.taken = true;
      if (pickup.kind === 'corn') {
        world.score += SCORE_CORN;
        events |= EVENT_PICKUP;
      } else if (pickup.kind === 'pie') {
        world.score += SCORE_PIE;
        events |= EVENT_PICKUP;
      } else {
        world.score += SCORE_FEATHER;
        events |= EVENT_FEATHER;
      }
      burstParticles(world, pickup.x, pickup.y, 8, '#f1c40f');
    }
  }
  world.pickups = world.pickups.filter((p) => !p.taken && p.x > -40);
  return events;
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'leaf') p.vy = Math.abs(p.vy);
    else p.vy += 500 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

// Advance the run one fixed step. `input` is readInput()'s shape; returns an
// event bitmask the caller turns into sounds and announcements.
export function stepWorld(world, input, dt) {
  let events = EVENT_NONE;
  world.time += dt;

  if (world.screen !== SCREEN_PLAY) return events;

  world.speed = Math.min(MAX_SPEED, BASE_SPEED + world.distance * SPEED_PER_METER);
  world.stage = stageFor(world.distance);
  const move = world.speed * dt;
  world.scrollX += move;
  world.distance = world.scrollX / PX_PER_METER;
  world.score += SCORE_PER_METER * (move / PX_PER_METER);

  if (world.shake > 0) world.shake -= dt;

  events |= stepTurkey(world, input, dt);
  if (world.screen !== SCREEN_PLAY) return events;
  stepFarmer(world, dt);
  if (world.screen !== SCREEN_PLAY) return events;
  events |= stepObstacles(world, input, dt);
  if (world.screen !== SCREEN_PLAY) return events;
  events |= stepPickups(world, dt);
  stepParticles(world, dt);
  driftLeaf(world);

  // Spawning: obstacles on a stage-tuned gap, haystacks for hiding, pickups.
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    spawnObstacle(world);
    const stage = world.stage;
    world.spawnTimer = range(world.rng, stage.spawnGapMin, stage.spawnGapMax);
    if (world.rng() < 0.45) spawnPickupRow(world);
  }
  world.haystackTimer -= dt;
  if (world.haystackTimer <= 0) {
    spawnHaystack(world);
    world.haystackTimer = range(world.rng, 16, 24);
  }
  if (world.stage.knifeChance > 0) {
    world.knifeTimer -= dt;
    if (world.knifeTimer <= 0) {
      world.knifeTimer = range(world.rng, 5, 9);
      if (world.rng() < world.stage.knifeChance * 4) spawnObstacle(world);
    }
  }

  if (world.distance >= ESCAPE_DISTANCE) {
    world.score += 500;
    endRun(world, 'escaped', 'You slipped past the kitchen and into the wild woods!');
    events |= EVENT_ESCAPED;
  }
  return events;
}

export function startRun(world) {
  resetWorld(world, (world.seed + 1) % 2147483647);
  world.screen = SCREEN_PLAY;
}

export function idleStep(world, dt) {
  // The title screen's living backdrop: the farm scrolls slowly, the turkey
  // jogs in place and leaves drift by.
  world.time += dt;
  world.scrollX += 24 * dt;
  world.turkey.runPhase += dt * 6;
  stepParticles(world, dt);
  driftLeaf(world);
}

export function emptyInput() {
  return {
    jumpPressed: false,
    slideHeld: false,
    hidePressed: false,
    pausePressed: false,
    restartPressed: false,
    mutePressed: false,
    moveLeft: false,
    moveRight: false,
    click: null,
  };
}
