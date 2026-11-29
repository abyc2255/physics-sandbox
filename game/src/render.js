// Canvas drawing: sky, ground, toolbar, bodies, HUD and title/end screens.
import { FIELD, PALETTE, TOOLS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, world, screen, input) {
  const W = FIELD.width;
  const H = FIELD.height;
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Distant hills.
  ctx.fillStyle = '#b9cdb0';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  ctx.quadraticCurveTo(320, 620, 640, FIELD.groundY);
  ctx.quadraticCurveTo(980, 640, W, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  // Ground.
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.groundY, W, 10);
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY + 10, W, H - FIELD.groundY - 10);
  // Bodies.
  for (const b of world.bodies) {
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.shape === 'ball') {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.dark;
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(-b.r * 0.35, -b.r * 0.4, b.r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.rotate(b.angle);
      ctx.fillStyle = b.color;
      roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 6);
      ctx.fill();
      ctx.fillStyle = b.dark;
      ctx.fillRect(-b.w / 2, b.h / 2 - 6, b.w, 6);
      if (b.kind === 'wood' || b.kind === 'plank') {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-b.w / 2 + 8, 0);
        ctx.lineTo(b.w / 2 - 8, 0);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // Mouse ghost: the part about to be placed.
  if (input && input.mouseY > FIELD.toolbarHeight + 10 && (input.tool === 'box' || input.tool === 'plank' || input.tool === 'ball')) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 2;
    if (input.tool === 'ball') {
      ctx.beginPath();
      ctx.arc(input.mouseX, input.mouseY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (input.tool === 'plank') {
      roundRect(ctx, input.mouseX - 105, input.mouseY - 9, 210, 18, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      roundRect(ctx, input.mouseX - 48, input.mouseY - 18, 96, 36, 6);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  drawToolbar(ctx, world, input);
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx);
  if (screen === SCREEN_END) drawEnd(ctx, world);
  // Toast message, just under the toolbar so it never covers the HUD.
  if (world.message && world.time - world.messageAt < 4) {
    ctx.fillStyle = 'rgba(34,48,60,0.85)';
    roundRect(ctx, W / 2 - 260, FIELD.toolbarHeight + 16, 520, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, W / 2, FIELD.toolbarHeight + 40);
  }
}

function drawToolbar(ctx, world, input) {
  ctx.fillStyle = PALETTE.toolbar;
  ctx.fillRect(0, 0, FIELD.width, FIELD.toolbarHeight);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BLOCKYARD', 16, 28);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#aeb9c4';
  ctx.fillText('build it · knock it down · build it taller', 16, 50);
  const startX = 280;
  const w = 104;
  const gap = 8;
  for (let i = 0; i < TOOLS.length; i += 1) {
    const t = TOOLS[i];
    const x = startX + i * (w + gap);
    const active = input && input.tool === t.id;
    ctx.fillStyle = active ? t.color : '#3a4a58';
    roundRect(ctx, x, 10, w, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.label}  ${t.key}`, x + w / 2, 38);
  }
  ctx.fillStyle = '#aeb9c4';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Space pause · G moon gravity · R rebuild · C clear', FIELD.width - 16, 28);
  ctx.fillText(world.moon ? 'Moon gravity on' : 'Earth gravity', FIELD.width - 16, 50);
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 16, FIELD.groundY + 22, 420, 34, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Parts: ${world.bodies.length}   Tower height: ${world.bestHeight}   Tumbles: ${world.collapses}`, 28, FIELD.groundY + 45);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, FIELD.width - 436, FIELD.groundY + 22, 420, 34, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'right';
  ctx.fillText('Click a tool, then click the yard to build. Drag to throw.', FIELD.width - 28, FIELD.groundY + 45);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(20,30,40,0.55)';
  ctx.fillRect(0, FIELD.toolbarHeight, FIELD.width, FIELD.height - FIELD.toolbarHeight);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BLOCKYARD', FIELD.width / 2, 300);
  ctx.font = '24px sans-serif';
  ctx.fillText('A tumble-tower physics sandbox', FIELD.width / 2, 344);
  ctx.font = '18px sans-serif';
  ctx.fillText('Stack boxes, planks and balls. Drop a bomb. Watch it fall — then build it taller.', FIELD.width / 2, 384);
  ctx.fillText('Click anywhere to start building.', FIELD.width / 2, 420);
}

function drawEnd(ctx, world) {
  ctx.fillStyle = 'rgba(20,30,40,0.45)';
  ctx.fillRect(0, FIELD.toolbarHeight, FIELD.width, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOWER STANDING!', FIELD.width / 2, 130);
  ctx.font = '20px sans-serif';
  ctx.fillText(`Best tower height: ${world.bestHeight} storeys · ${world.bodies.length} parts still standing`, FIELD.width / 2, 164);
}
