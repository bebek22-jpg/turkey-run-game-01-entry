// Gobble Dash — the entry point: the fixed-step loop, the screen state
// machine, the sounds behind the world's events, and the ?shot= staging
// the screenshots are taken from. The game starts on the title screen.

import { CANVAS_WIDTH, CANVAS_HEIGHT, STEP } from './config.js';
import {
  createWorld,
  startRun,
  stepWorld,
  idleStep,
  emptyInput,
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_PAUSE,
  SCREEN_OVER,
  EVENT_JUMP,
  EVENT_SLIDE,
  EVENT_PICKUP,
  EVENT_FEATHER,
  EVENT_HIT,
  EVENT_ALARM,
  EVENT_HIDE,
  EVENT_CAUGHT,
  EVENT_ESCAPED,
} from './world.js';
import { renderWorld, titleButtons, endButtons } from './render.js';
import { attachInput, readInput, fakePress, fakeRelease } from './input.js';
import {
  unlockAudio,
  toggleMute,
  playGobble,
  playJump,
  playSlide,
  playPickup,
  playFeather,
  playThud,
  playAlarm,
  playHide,
  playWin,
  playLose,
  playClick,
} from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
attachInput(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number.parseInt(params.get('seed') || '7', 10) || 7;

let world = shotName ? stageShot(shotName, shotSeed) : createWorld(7);
let lastTime = performance.now();
let accumulator = 0;
let announced = '';

const statusEl = document.getElementById('status');

function announce(text) {
  if (text === announced) return;
  announced = text;
  if (statusEl) statusEl.textContent = text;
}

function playEvents(events) {
  if (events & EVENT_JUMP) playJump();
  if (events & EVENT_SLIDE) playSlide();
  if (events & EVENT_PICKUP) playPickup();
  if (events & EVENT_FEATHER) playFeather();
  if (events & EVENT_HIT) playThud();
  if (events & EVENT_ALARM) playAlarm();
  if (events & EVENT_HIDE) playHide();
  if (events & EVENT_ESCAPED) playWin();
  if (events & EVENT_CAUGHT) playLose();
}

function pointInButton(point, button) {
  return (
    point &&
    point.x >= button.x &&
    point.x <= button.x + button.w &&
    point.y >= button.y &&
    point.y <= button.y + button.h
  );
}

function handleScreenInput(input) {
  if (input.mutePressed) {
    world.muted = toggleMute();
    announce(world.muted ? 'Sound off' : 'Sound on');
  }
  if (world.screen === SCREEN_TITLE) {
    if (input.jumpPressed || input.restartPressed) {
      unlockAudio();
      playClick();
      startRun(world);
      announce('Run started. Jump the fences, dodge the knives, reach 1200 metres.');
      return;
    }
    if (input.click) {
      for (const button of titleButtons()) {
        if (pointInButton(input.click, button)) {
          unlockAudio();
          playClick();
          startRun(world);
          announce('Run started.');
          return;
        }
      }
    }
    return;
  }
  if (world.screen === SCREEN_PLAY) {
    if (input.pausePressed) {
      world.screen = SCREEN_PAUSE;
      announce('Paused.');
    }
    return;
  }
  if (world.screen === SCREEN_PAUSE) {
    if (input.pausePressed || input.jumpPressed || input.click) {
      world.screen = SCREEN_PLAY;
      announce('Running again.');
    }
    return;
  }
  if (world.screen === SCREEN_OVER) {
    if (input.restartPressed) {
      playClick();
      startRun(world);
      announce('Run started.');
      return;
    }
    if (input.click) {
      for (const button of endButtons()) {
        if (pointInButton(input.click, button)) {
          playClick();
          startRun(world);
          announce('Run started.');
          return;
        }
      }
    }
  }
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  const input = readInput();
  handleScreenInput(input);
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    accumulator -= STEP;
    steps += 1;
    if (world.screen === SCREEN_PLAY) {
      const events = stepWorld(world, input, STEP);
      playEvents(events);
      if (events & EVENT_CAUGHT) announce(`Caught! ${world.endReason}`);
      if (events & EVENT_ESCAPED) announce(`Escaped! ${world.endReason}`);
      // Fresh edge input each step; held keys stay held.
      input.jumpPressed = false;
      input.hidePressed = false;
    } else if (world.screen === SCREEN_TITLE) {
      idleStep(world, STEP);
    }
  }
  if (steps === 5) accumulator = 0;
  renderWorld(ctx, world);
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: the staged world is already final; draw it once and
  // keep redrawing it so the frame is stable whenever the shot is taken.
  renderWorld(ctx, world);
  requestAnimationFrame(function redraw() {
    renderWorld(ctx, world);
    requestAnimationFrame(redraw);
  });
} else {
  playGobble();
  requestAnimationFrame(frame);
}

// A small hook for play-testing and screenshots: the game's own state,
// exposed read-only enough to drive it from a test script.
window.__gobble = {
  get screen() {
    return world.screen;
  },
  get score() {
    return Math.floor(world.score);
  },
  get distance() {
    return Math.floor(world.distance);
  },
  get lives() {
    return world.lives;
  },
  get farmerGap() {
    return Math.round(world.farmerGap);
  },
  get stage() {
    return world.stage.name;
  },
  get endKind() {
    return world.endKind;
  },
  get turkeyX() {
    return Math.round(world.turkey.x);
  },
  get turkeyY() {
    return Math.round(world.turkey.y);
  },
  get onGround() {
    return world.turkey.onGround;
  },
  get obstacleCount() {
    return world.obstacles.length;
  },
  start() {
    startRun(world);
  },
  press(code) {
    fakePress(code);
  },
  release(code) {
    fakeRelease(code);
  },
  stageShot(name, seed) {
    world = stageShot(name, seed);
    renderWorld(ctx, world);
    return world.screen;
  },
};
