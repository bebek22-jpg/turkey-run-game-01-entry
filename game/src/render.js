// Gobble Dash — everything the player sees, drawn on one canvas with plain
// vector shapes: the turkey, the farmer, the farm and the kitchen, the HUD
// and the title / pause / end screens. No images, no fonts loaded from
// anywhere: only system fonts and canvas paths.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  GROUND_Y,
  TURKEY_WIDTH,
  TURKEY_HEIGHT,
  TURKEY_SLIDE_HEIGHT,
  ESCAPE_DISTANCE,
  START_LIVES,
  FARMER_CATCH_GAP,
  FARMER_MAX_GAP,
  STAGES,
  PALETTE,
} from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './world.js';

const TITLE_FONT = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
const HEADING_FONT = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
const BODY_FONT = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
const SMALL_FONT = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
const HUD_FONT = 'bold 22px "Trebuchet MS", Verdana, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSun(ctx, x, y) {
  ctx.fillStyle = '#fff3b0';
  ellipse(ctx, x, y, 42, 42);
  ctx.fillStyle = '#ffe66d';
  ellipse(ctx, x, y, 32, 32);
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = 'rgba(255, 248, 235, 0.9)';
  ellipse(ctx, x, y, 34 * scale, 18 * scale);
  ellipse(ctx, x + 24 * scale, y + 4 * scale, 26 * scale, 15 * scale);
  ellipse(ctx, x - 24 * scale, y + 5 * scale, 22 * scale, 13 * scale);
}

function drawBarn(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#a93226';
  ctx.fillRect(-70, -70, 140, 70);
  ctx.beginPath();
  ctx.moveTo(-80, -70);
  ctx.lineTo(0, -115);
  ctx.lineTo(80, -70);
  ctx.closePath();
  ctx.fillStyle = '#7b241c';
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(-16, -42, 32, 42);
  ctx.strokeStyle = '#f5e6c8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, -42);
  ctx.lineTo(16, 0);
  ctx.moveTo(16, -42);
  ctx.lineTo(-16, 0);
  ctx.stroke();
  ctx.fillStyle = '#2c1a12';
  ctx.fillRect(-58, -58, 22, 22);
  ctx.fillRect(36, -58, 22, 22);
  ctx.restore();
}

function drawTree(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#6e441d';
  ctx.fillRect(-6, -52, 12, 52);
  ctx.fillStyle = '#c65d21';
  ellipse(ctx, 0, -72, 34, 30);
  ctx.fillStyle = '#e67e22';
  ellipse(ctx, -18, -58, 22, 18);
  ellipse(ctx, 18, -58, 22, 18);
  ctx.fillStyle = '#f1c40f';
  ellipse(ctx, 0, -88, 16, 12);
  ctx.restore();
}

function drawBackground(ctx, world) {
  const stage = world.stage;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y + 2);

  const kitchen = stage === STAGES[2];
  if (!kitchen) {
    drawSun(ctx, 820, 66);
    drawCloud(ctx, ((200 - world.scrollX * 0.12) % 1100 + 1100) % 1100 - 60, 70, 1);
    drawCloud(ctx, ((650 - world.scrollX * 0.08) % 1100 + 1100) % 1100 - 60, 120, 0.8);
    drawCloud(ctx, ((950 - world.scrollX * 0.15) % 1100 + 1100) % 1100 - 60, 46, 0.6);
    // Distant hills.
    ctx.fillStyle = '#b56a35';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= CANVAS_WIDTH; x += 40) {
      ctx.lineTo(x, GROUND_Y - 60 - Math.sin((x + world.scrollX * 0.2) * 0.006) * 26);
    }
    ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Barn and trees parallax.
    const barnX = ((420 - world.scrollX * 0.35) % 1400 + 1400) % 1400 - 200;
    drawBarn(ctx, barnX, GROUND_Y, 0.9);
    for (let i = 0; i < 4; i += 1) {
      const treeX = ((i * 340 + 120 - world.scrollX * 0.5) % 1200 + 1200) % 1200 - 120;
      drawTree(ctx, treeX, GROUND_Y, 0.9 + (i % 2) * 0.25);
    }
  } else {
    // The kitchen: tiled wall, a window with the farm outside, hanging pots.
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);
    ctx.strokeStyle = '#c9b795';
    ctx.lineWidth = 2;
    for (let y = 0; y < GROUND_Y; y += 46) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
    for (let x = 0; x < CANVAS_WIDTH; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, GROUND_Y);
      ctx.stroke();
    }
    ctx.fillStyle = '#7fb069';
    ctx.fillRect(90, 60, 180, 130);
    ctx.fillStyle = '#f7b267';
    ctx.fillRect(102, 72, 156, 106);
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, 150, 100, 22, 22);
    ctx.fillStyle = '#7a9b4f';
    ctx.fillRect(102, 150, 156, 38);
    ctx.fillStyle = '#5d2f26';
    ctx.font = SMALL_FONT;
    ctx.fillText('No turkeys past this point!', 330, 90);
    for (let i = 0; i < 3; i += 1) {
      const px = 620 + i * 90;
      ctx.strokeStyle = '#3a3a3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, 30);
      ctx.lineTo(px, 58);
      ctx.stroke();
      ctx.fillStyle = '#4a4a52';
      ellipse(ctx, px, 78, 26, 18);
      ctx.fillStyle = '#2e2e34';
      ellipse(ctx, px, 72, 20, 10);
    }
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
  ctx.fillStyle = stage.dirt;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, 10);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i += 1) {
    const gx = ((i * 173 - world.scrollX) % 1100 + 1100) % 1100 - 60;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 22);
    ctx.lineTo(gx + 26, GROUND_Y + 22);
    ctx.stroke();
  }
  if (!kitchen) {
    ctx.fillStyle = '#5d7a35';
    for (let i = 0; i < 10; i += 1) {
      const gx = ((i * 211 - world.scrollX * 1.15) % 1100 + 1100) % 1100 - 60;
      ctx.beginPath();
      ctx.moveTo(gx, GROUND_Y + 44);
      ctx.lineTo(gx + 5, GROUND_Y + 34);
      ctx.lineTo(gx + 10, GROUND_Y + 44);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawTurkey(ctx, world) {
  const t = world.turkey;
  if (t.hidden > 0) return;
  if (t.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) return;
  const sliding = t.sliding > 0;
  const bob = t.onGround ? Math.sin(t.runPhase) * 3 : 0;
  const x = t.x;
  const y = t.y + bob;
  const legSwing = t.onGround ? Math.sin(t.runPhase) * 10 : 6;

  ctx.save();
  ctx.translate(x, y);
  if (sliding) ctx.scale(1.25, 0.62);
  // Tail fan.
  const fanColors = [PALETTE.featherRed, PALETTE.featherOrange, PALETTE.featherGold, PALETTE.featherOrange, PALETTE.featherRed];
  for (let i = 0; i < 5; i += 1) {
    const angle = -Math.PI * (0.72 + i * 0.14);
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = fanColors[i];
    ctx.beginPath();
    ctx.ellipse(-26, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(-44, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e67e22';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, -14);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, -30, 30, 24);
  ctx.fillStyle = PALETTE.turkeyBelly;
  ellipse(ctx, 8, -24, 18, 14);
  // Wing.
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.save();
  ctx.translate(-4, -30);
  ctx.rotate(Math.sin(t.runPhase) * 0.35 - 0.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Neck and head.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.fillRect(20, -62, 10, 30);
  ctx.fillStyle = '#d98a4a';
  ellipse(ctx, 26, -66, 12, 11);
  // Wattle and beak.
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.moveTo(30, -60);
  ctx.lineTo(36, -52);
  ctx.lineTo(28, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(34, -68);
  ctx.lineTo(46, -64);
  ctx.lineTo(34, -60);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 29, -68, 2.5, 3);
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 30, -69, 1, 1.2);
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const t = world.turkey;
  const gap = world.farmerGap;
  const x = t.x - gap;
  if (x < -90) return;
  const y = GROUND_Y;
  const runPhase = world.time * 14;
  const legSwing = Math.sin(runPhase) * 12;
  const searching = world.farmerSearching > 0;

  ctx.save();
  ctx.translate(x, y);
  // Pitchfork.
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -10);
  ctx.lineTo(34, -96);
  ctx.stroke();
  ctx.strokeStyle = '#b0bec5';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(34 + i * 7, -96);
    ctx.lineTo(34 + i * 7, -112);
    ctx.stroke();
  }
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.lineTo(-4 + legSwing, 0);
  ctx.moveTo(8, -52);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Body: plaid shirt and overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -16, -92, 40, 44, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-16, -82 + i * 12);
    ctx.lineTo(24, -82 + i * 12);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-14, -58, 36, 12);
  // Arm reaching forward.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -82);
  ctx.lineTo(34, -64);
  ctx.stroke();
  // Head.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 4, -104, 13, 12);
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 4, -112, 22, 6);
  ctx.fillRect(-8, -126, 24, 14);
  // Angry eye + moustache.
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 12, -106, 2, 2.5);
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(6, -110);
  ctx.lineTo(16, -108);
  ctx.stroke();
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(2, -98, 14, 3);
  ctx.restore();

  // Speech: "!" when closing in, "?" while searching the haystack.
  if (searching) {
    drawSpeech(ctx, x + 10, y - 150, '?', '#f1c40f');
  } else if (gap < 120) {
    drawSpeech(ctx, x + 10, y - 150, '!', '#e74c3c');
  }
}

function drawSpeech(ctx, x, y, text, color) {
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, x, y, 16, 16);
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 12);
  ctx.lineTo(x - 14, y + 26);
  ctx.lineTo(x + 4, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = HEADING_FONT;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 13);
  ctx.textAlign = 'left';
}

function drawObstacle(ctx, obstacle) {
  const defHeights = { fence: 62, bale: 56, puddle: 16, line: 56, oven: 112, pin: 22, knife: 74, haystack: 96 };
  const h = defHeights[obstacle.kind];
  const x = obstacle.x;
  const y = GROUND_Y - h;
  ctx.save();
  switch (obstacle.kind) {
    case 'fence': {
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(x, y, 8, h);
      ctx.fillRect(x + 38, y, 8, h);
      ctx.fillStyle = '#a1887f';
      ctx.fillRect(x - 4, y + 12, 54, 10);
      ctx.fillRect(x - 4, y + 34, 54, 10);
      break;
    }
    case 'bale': {
      ctx.fillStyle = PALETTE.hay;
      ellipse(ctx, x + 29, y + 28, 29, 28);
      ctx.strokeStyle = '#b07f1f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + 29, y + 28, 18, 0, Math.PI * 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 29, y + 28, 9, 0, Math.PI * 1.4);
      ctx.stroke();
      break;
    }
    case 'puddle': {
      ctx.fillStyle = '#5dade2';
      ellipse(ctx, x + 43, GROUND_Y - 6, 43, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(ctx, x + 30, GROUND_Y - 8, 16, 3);
      break;
    }
    case 'line': {
      ctx.fillStyle = '#6e441d';
      ctx.fillRect(x, y, 6, h);
      ctx.fillRect(x + 64, y, 6, h);
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.lineTo(x + 70, y + 6);
      ctx.stroke();
      // Short laundry, hung high: a sliding turkey ducks clean under it.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 12, y + 6, 18, 14);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(x + 38, y + 6, 18, 14);
      ctx.fillStyle = '#f1c40f';
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('DUCK!', x + 14, y - 8);
      break;
    }
    case 'oven': {
      ctx.fillStyle = PALETTE.ovenBody;
      roundRect(ctx, x, y, 96, h, 8);
      ctx.fill();
      ctx.fillStyle = '#2e2e34';
      roundRect(ctx, x + 12, y + 18, 72, 52, 6);
      ctx.fill();
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.moveTo(x + 28, y + 62);
      ctx.quadraticCurveTo(x + 38, y + 30, x + 48, y + 62);
      ctx.quadraticCurveTo(x + 58, y + 34, x + 68, y + 62);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#dfe6e9';
      ctx.fillRect(x + 12, y + 80, 72, 8);
      ctx.fillStyle = '#e74c3c';
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('HOT!', x + 34, y - 8);
      break;
    }
    case 'pin': {
      ctx.save();
      ctx.translate(x + 32, GROUND_Y - 11);
      ctx.rotate(obstacle.spin || 0);
      ctx.fillStyle = '#d7a86e';
      roundRect(ctx, -32, -8, 64, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#b07f4f';
      ctx.fillRect(-40, -4, 8, 8);
      ctx.fillRect(32, -4, 8, 8);
      ctx.restore();
      break;
    }
    case 'knife': {
      if (obstacle.fallDelay > 0) {
        // Telegraph: a glinting shadow where it will land.
        ctx.fillStyle = 'rgba(231, 76, 60, 0.35)';
        ellipse(ctx, x + 10, GROUND_Y - 4, 18, 5);
        ctx.fillStyle = '#e74c3c';
        ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
        ctx.fillText('!', x + 4, GROUND_Y - 90);
      }
      ctx.save();
      ctx.translate(x + 10, obstacle.y + 37);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-7, -37);
      ctx.lineTo(7, -37);
      ctx.lineTo(7, 12);
      ctx.lineTo(0, 37);
      ctx.lineTo(-7, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(-7, -37, 14, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(-3, -30, 2, 40);
      ctx.restore();
      break;
    }
    case 'haystack': {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.quadraticCurveTo(x + 60, y - 30, x + 120, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b07f1f';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 18 + i * 20, GROUND_Y - 12 - i * 6);
        ctx.lineTo(x + 26 + i * 20, GROUND_Y - 34 - i * 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#5d4037';
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('HIDE [H]', x + 28, y - 12);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawPickup(ctx, pickup) {
  const bobY = Math.sin(pickup.bob) * 5;
  const x = pickup.x;
  const y = pickup.y + bobY;
  ctx.save();
  if (pickup.kind === 'corn') {
    ctx.fillStyle = PALETTE.corn;
    ellipse(ctx, x, y, 12, 18);
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 12);
    ctx.lineTo(x - 6, y + 12);
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x, y + 14);
    ctx.moveTo(x + 6, y - 12);
    ctx.lineTo(x + 6, y + 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 8);
    ctx.lineTo(x - 16, y + 26);
    ctx.lineTo(x - 2, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 8);
    ctx.lineTo(x + 16, y + 26);
    ctx.lineTo(x + 2, y + 16);
    ctx.closePath();
    ctx.fill();
  } else if (pickup.kind === 'pie') {
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 10);
    ctx.lineTo(x + 16, y + 10);
    ctx.lineTo(x, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b5651d';
    ctx.fillRect(x - 16, y + 10, 32, 6);
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, x, y - 2, 5, 4);
  } else {
    ctx.fillStyle = PALETTE.featherGold;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(pickup.bob * 0.5) * 0.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.kind === 'leaf') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 3);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    } else {
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
  roundRect(ctx, 12, 10, CANVAS_WIDTH - 24, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = HUD_FONT;
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, 28, 44);
  const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
  ctx.fillText(`${Math.floor(world.distance)}m / ${ESCAPE_DISTANCE}m`, 300, 44);
  ctx.fillText(world.stage.name, 560, 44);
  // Progress bar to freedom.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 700, 24, 130, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#58a34a';
  roundRect(ctx, 700, 24, 130 * progress, 12, 6);
  ctx.fill();
  // Hearts.
  for (let i = 0; i < START_LIVES; i += 1) {
    const hx = 856 + i * 30;
    const hy = 34;
    ctx.fillStyle = i < world.lives ? '#e74c3c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 8);
    ctx.bezierCurveTo(hx - 12, hy - 4, hx - 6, hy - 12, hx, hy - 4);
    ctx.bezierCurveTo(hx + 6, hy - 12, hx + 12, hy - 4, hx, hy + 8);
    ctx.fill();
  }
  // Farmer proximity meter.
  const closeness = 1 - Math.max(0, Math.min(1, (world.farmerGap - FARMER_CATCH_GAP) / (FARMER_MAX_GAP - FARMER_CATCH_GAP)));
  ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
  roundRect(ctx, 12, 70, 220, 30, 10);
  ctx.fill();
  ctx.fillStyle = '#e74c3c';
  ctx.font = SMALL_FONT;
  ctx.fillText('FARMER', 22, 90);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 96, 78, 120, 12, 6);
  ctx.fill();
  ctx.fillStyle = closeness > 0.66 ? '#e74c3c' : closeness > 0.33 ? '#f39c12' : '#58a34a';
  roundRect(ctx, 96, 78, 120 * closeness, 12, 6);
  ctx.fill();
  if (closeness > 0.66 && Math.floor(world.time * 4) % 2 === 0) {
    ctx.fillStyle = '#e74c3c';
    ctx.font = HEADING_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('HE IS RIGHT BEHIND YOU!', CANVAS_WIDTH / 2, 130);
    ctx.textAlign = 'left';
  }
  if (world.turkey.hidden > 0) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = BODY_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Hidden in the hay… shhh!', CANVAS_WIDTH / 2, 170);
    ctx.textAlign = 'left';
  }
}

function drawButton(ctx, x, y, w, h, label) {
  ctx.fillStyle = '#e67e22';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = BODY_FONT;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  ctx.textAlign = 'left';
}

export function titleButtons() {
  return [{ id: 'start', x: 380, y: 420, w: 200, h: 56, label: 'START THE RUN' }];
}

export function endButtons() {
  return [{ id: 'restart', x: 380, y: 430, w: 200, h: 56, label: 'RUN AGAIN [R]' }];
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(30, 14, 4, 0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fff3d6';
  ctx.font = TITLE_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('GOBBLE DASH', CANVAS_WIDTH / 2, 130);
  ctx.fillStyle = '#f1c40f';
  ctx.font = HEADING_FONT;
  ctx.fillText("A Turkey's Great Escape", CANVAS_WIDTH / 2, 180);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = BODY_FONT;
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', CANVAS_WIDTH / 2, 220);
  ctx.fillText('Outrun him from the farmyard to the kitchen — and get out alive.', CANVAS_WIDTH / 2, 250);
  ctx.font = SMALL_FONT;
  ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide      ← → / A D — dodge', CANVAS_WIDTH / 2, 300);
  ctx.fillText('H — hide in a haystack      P — pause      M — mute', CANVAS_WIDTH / 2, 328);
  ctx.fillText('Grab corn, pie and golden feathers. Dodge fences, ovens and falling knives.', CANVAS_WIDTH / 2, 356);
  ctx.fillText('Reach 1200m to ESCAPE. Three stumbles and the farmer grabs you.', CANVAS_WIDTH / 2, 384);
  if (world.best > 0) {
    ctx.fillStyle = '#f1c40f';
    ctx.font = BODY_FONT;
    ctx.fillText(`Best score: ${Math.floor(world.best)}`, CANVAS_WIDTH / 2, 412);
  }
  for (const button of titleButtons()) drawButton(ctx, button.x, button.y, button.w, button.h, button.label);
  ctx.textAlign = 'left';
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(30, 14, 4, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fff3d6';
  ctx.font = HEADING_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED — the farmer waits for no turkey', CANVAS_WIDTH / 2, 250);
  ctx.font = BODY_FONT;
  ctx.fillText('Press P or click to keep running', CANVAS_WIDTH / 2, 300);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world) {
  ctx.fillStyle = world.endKind === 'escaped' ? 'rgba(20, 60, 20, 0.62)' : 'rgba(60, 10, 4, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  if (world.endKind === 'escaped') {
    ctx.fillStyle = '#a9df8e';
    ctx.font = TITLE_FONT;
    ctx.fillText('ESCAPED!', CANVAS_WIDTH / 2, 150);
    ctx.fillStyle = '#fff3d6';
    ctx.font = HEADING_FONT;
    ctx.fillText('You made it to the wild woods!', CANVAS_WIDTH / 2, 200);
  } else {
    ctx.fillStyle = '#ff9f8a';
    ctx.font = TITLE_FONT;
    ctx.fillText('CAUGHT!', CANVAS_WIDTH / 2, 150);
    ctx.fillStyle = '#fff3d6';
    ctx.font = HEADING_FONT;
    ctx.fillText('Thanksgiving dinner is served…', CANVAS_WIDTH / 2, 200);
  }
  ctx.font = BODY_FONT;
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(world.endReason, CANVAS_WIDTH / 2, 248);
  ctx.fillText(`Score: ${Math.floor(world.score)}      Distance: ${Math.floor(world.distance)}m`, CANVAS_WIDTH / 2, 292);
  ctx.fillText(`Stage reached: ${world.stage.name}      Best: ${Math.floor(world.best)}`, CANVAS_WIDTH / 2, 324);
  ctx.fillText('The farmer is already fattening the next turkey. Go again?', CANVAS_WIDTH / 2, 368);
  for (const button of endButtons()) drawButton(ctx, button.x, button.y, button.w, button.h, button.label);
  ctx.textAlign = 'left';
}

export function renderWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const magnitude = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawBackground(ctx, world);
  for (const obstacle of world.obstacles) drawObstacle(ctx, obstacle);
  for (const pickup of world.pickups) drawPickup(ctx, pickup);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();

  if (world.screen === SCREEN_PLAY || world.screen === SCREEN_PAUSE) drawHud(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_PAUSE) drawPause(ctx);
  if (world.screen === SCREEN_OVER) drawEnd(ctx, world);
}
