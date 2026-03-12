import { GameState } from './types';
import { PAL } from '../constants/palette';
import { CANVAS_W, CANVAS_H, STAGES, PROB } from '../constants/config';
import { MONSTER_SPRITES, Sprite } from '../sprites';
import { ICON_SPRITES } from '../sprites';
import { spawnDust } from './actions';

const W = CANVAS_W;
const H = CANVAS_H;

// ── Pixel drawing ────────────────────────────────

function drawPixels(ctx: CanvasRenderingContext2D, data: Sprite, x: number, y: number, s: number, color?: string) {
  ctx.fillStyle = color || PAL.mid;
  for (let r = 0; r < data.length; r++) {
    for (let c = 0; c < data[r].length; c++) {
      if (data[r][c]) ctx.fillRect(x + c * s, y + r * s, s, s);
    }
  }
}

// ── Environment ──────────────────────────────────

function drawClouds(ctx: CanvasRenderingContext2D, s: GameState) {
  const t = s.frame;
  s.clouds.forEach(c => {
    c.x += c.speed;
    if (c.x > W + 50) c.x = -60;
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = PAL.dark;
    const cy = c.y + Math.sin(t * 0.01 + c.x * 0.02) * 3;
    ctx.beginPath();
    ctx.arc(c.x, cy, c.w * 0.3, 0, Math.PI * 2);
    ctx.arc(c.x + c.w * 0.3, cy - 3, c.w * 0.25, 0, Math.PI * 2);
    ctx.arc(c.x + c.w * 0.5, cy + 1, c.w * 0.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawFireflies(ctx: CanvasRenderingContext2D, s: GameState) {
  if (!s.sleeping) return;
  s.fireflies.forEach(f => {
    f.phase += 0.03;
    const fx = f.x + Math.sin(f.phase) * f.radius;
    const fy = f.y + Math.cos(f.phase * 0.7) * f.radius * 0.5;
    const glow = (Math.sin(f.phase * 2) + 1) / 2;
    ctx.globalAlpha = glow * 0.6;
    ctx.fillStyle = PAL.white;
    ctx.fillRect(Math.floor(fx), Math.floor(fy), 2, 2);
    ctx.globalAlpha = glow * 0.15;
    ctx.beginPath();
    ctx.arc(fx + 1, fy + 1, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawGround(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = PAL.dark;
  ctx.fillRect(0, H - 45, W, 45);
  for (let x = 0; x < W; x += 8) {
    const gh = 3 + Math.sin(x * 0.5 + t * 0.03) * 1.5;
    ctx.fillStyle = PAL.mid;
    ctx.fillRect(x, H - 45 - gh, 2, gh);
    ctx.fillStyle = PAL.dark;
    ctx.fillRect(x + 4, H - 45 - gh * 0.6, 1, gh * 0.6);
  }
  ctx.fillStyle = PAL.bg;
  for (let x = 0; x < W; x += 10) {
    ctx.fillRect(x, H - 43, 1, 1);
    ctx.fillRect(x + 5, H - 38, 1, 1);
  }
}

function drawRain(ctx: CanvasRenderingContext2D, s: GameState) {
  if (s.cleanliness >= 30 || s.sleeping) return;
  if (Math.random() < PROB.rain) {
    s.raindrops.push({ x: Math.random() * W, y: 0, speed: 4 + Math.random() * 3, life: 80 });
  }
  for (let i = s.raindrops.length - 1; i >= 0; i--) {
    const r = s.raindrops[i];
    r.y += r.speed;
    r.life--;
    ctx.fillStyle = PAL.dark;
    ctx.fillRect(r.x, r.y, 1, 4);
    if (r.y > H - 45 || r.life <= 0) {
      ctx.fillRect(r.x - 2, H - 45, 1, 1);
      ctx.fillRect(r.x + 2, H - 45, 1, 1);
      s.raindrops.splice(i, 1);
    }
  }
}

function drawBubbles(ctx: CanvasRenderingContext2D, s: GameState) {
  for (let i = s.bubbles.length - 1; i >= 0; i--) {
    const b = s.bubbles[i];
    b.x += b.vx + Math.sin(s.frame * 0.05 + i) * 0.3;
    b.y += b.vy;
    b.life--;
    const a = Math.min(1, b.life / 20);
    ctx.globalAlpha = a * 0.5;
    ctx.strokeStyle = PAL.light;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PAL.white;
    ctx.globalAlpha = a * 0.3;
    ctx.fillRect(b.x - b.r * 0.3, b.y - b.r * 0.3, 2, 2);
    if (b.life <= 0) s.bubbles.splice(i, 1);
  }
  ctx.globalAlpha = 1;
}

function drawDustMotes(ctx: CanvasRenderingContext2D, s: GameState) {
  for (let i = s.dustMotes.length - 1; i >= 0; i--) {
    const d = s.dustMotes[i];
    d.x += d.vx;
    d.y += d.vy;
    d.vy += 0.05;
    d.life--;
    ctx.globalAlpha = d.life / 30;
    ctx.fillStyle = PAL.dark;
    ctx.fillRect(d.x, d.y, d.size, d.size * 0.6);
    if (d.life <= 0) s.dustMotes.splice(i, 1);
  }
  ctx.globalAlpha = 1;
}

function drawEnvironment(ctx: CanvasRenderingContext2D, s: GameState) {
  drawClouds(ctx, s);
  drawFireflies(ctx, s);
  drawGround(ctx, s.frame);
  drawRain(ctx, s);
  drawBubbles(ctx, s);
  drawDustMotes(ctx, s);
}

// ── Sprite selection ─────────────────────────────

function selectSpriteKey(s: GameState): string {
  const sk = STAGES[s.stage].sprite;
  const t = s.frame;
  let key = sk;

  const isBlink = Math.floor(t / 30) % 10 === 0;
  const isHappy = s.happiness > 70;

  if (s.isDancing) key = sk + (Math.floor(t / 8) % 2 === 0 ? '' : '_happy');
  else if (isHappy && MONSTER_SPRITES[sk + '_happy']) key = sk + '_happy';

  if (isBlink && MONSTER_SPRITES[sk + '_blink']) key = sk + '_blink';
  if (s.isWalking && MONSTER_SPRITES[sk + '_walk1']) {
    key = sk + (Math.floor(t / 6) % 2 === 0 ? '_walk1' : '_walk2');
  }
  if (sk === 'egg' && s.canEvolve) key = t % 16 < 8 ? 'egg' : 'egg_crack';

  return MONSTER_SPRITES[key] ? key : sk;
}

// ── Monster ──────────────────────────────────────

function drawMonster(ctx: CanvasRenderingContext2D, s: GameState) {
  if (s.dead) { drawDead(ctx, s); return; }

  const t = s.frame;
  const sk = STAGES[s.stage].sprite;
  const spriteKey = selectSpriteKey(s);
  const sprite = MONSTER_SPRITES[spriteKey];
  const sc = sk === 'egg' ? 6 : 5;
  const sw = sprite[0].length * sc;
  const sh = sprite.length * sc;
  let bx = (W - sw) / 2 + s.walkX;
  let by = H - 45 - sh - 10 + Math.sin(t * 0.05) * 4;
  const breathe = Math.sin(t * 0.04) * 0.015;

  // Jump physics
  if (s.isJumping) {
    s.jumpVel += 0.3;
    s.jumpY += s.jumpVel;
    if (s.jumpY >= 0) {
      s.jumpY = 0;
      s.isJumping = false;
      s.squashX = 1.3; s.squashY = 0.7;
      spawnDust(s, 2);
      s.shakeX = 2; s.shakeY = 2; s.shakeTimer = 5;
    }
    by += s.jumpY;
  }

  // Walk movement
  if (s.isWalking) {
    s.walkTimer--;
    s.walkX += s.walkDir * 0.8;
    if (s.walkX > 80) { s.walkDir = -1; spawnDust(s, 1); }
    if (s.walkX < -80) { s.walkDir = 1; spawnDust(s, 1); }
    if (s.walkTimer <= 0) s.isWalking = false;
    by += Math.abs(Math.sin(t * 0.3)) * 3;
  }

  // Dance movement
  if (s.isDancing) {
    s.danceTimer--;
    s.danceStep++;
    const dp = s.danceStep * 0.15;
    bx += Math.sin(dp) * 15;
    by += Math.abs(Math.sin(dp * 2)) * -8;
    if (s.danceStep % 20 === 0) spawnDust(s, 1);
    if (s.danceStep % 15 === 0) {
      s.particles.push({
        x: bx + sw / 2 + (Math.random() - 0.5) * 30, y: by - 10,
        vx: (Math.random() - 0.5) * 1.5, vy: -1.5,
        life: 30, maxLife: 30, emoji: '🎵',
      });
    }
    if (s.danceTimer <= 0) s.isDancing = false;
  }

  // Squash interpolation
  s.squashX += (1 - s.squashX) * 0.12;
  s.squashY += (1 - s.squashY) * 0.12;

  ctx.save();
  if (sk === 'egg') {
    ctx.translate(bx + sw / 2, by + sh / 2);
    ctx.rotate(Math.sin(t * 0.08) * 0.1);
    ctx.scale(s.squashX, s.squashY);
    ctx.translate(-(bx + sw / 2), -(by + sh / 2));
  } else {
    ctx.translate(bx + sw / 2, by + sh);
    ctx.scale(s.squashX + breathe, s.squashY - breathe);
    ctx.translate(-(bx + sw / 2), -(by + sh));
  }

  // Shadow
  const ss = 1 - Math.abs(s.jumpY) * 0.005;
  ctx.fillStyle = 'rgba(15,56,15,.4)';
  ctx.beginPath();
  ctx.ellipse(W / 2 + s.walkX, H - 42, sw * 0.4 * ss, 3 * ss, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sprite body
  drawPixels(ctx, sprite, bx, by, sc, s.sleeping ? PAL.dark : PAL.mid);

  // Highlights
  if (!s.sleeping) {
    ctx.fillStyle = PAL.light;
    for (let r = 0; r < Math.min(3, sprite.length); r++) {
      for (let c = 0; c < sprite[r].length; c++) {
        if (sprite[r][c] && c < sprite[r].length - 2) {
          ctx.fillRect(bx + c * sc + 1, by + r * sc + 1, sc * 0.35, sc * 0.35);
        }
      }
    }
  }
  ctx.restore();

  // Tail wag
  if ((s.isPetting || s.happiness > 60) && (sk === 'child' || sk === 'adult') && !s.sleeping) {
    const tx = bx + sw + 2;
    const ty = by + sh * 0.6;
    const wa = Math.sin(t * 0.25) * 0.5;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(wa);
    drawPixels(ctx, ICON_SPRITES.tail, -2, -8, 3, PAL.mid);
    ctx.restore();
  }

  drawPetEffect(ctx, s, bx, by, sw, sh);
  drawSleepEffect(ctx, s, bx, by, sw, sh);
  drawActionEffect(ctx, s, bx, by, sw, sh);
  drawDirtyIndicator(ctx, s, bx, by, sh);
  drawEmotionBubble(ctx, s, bx, by, sw);
  drawIdleEffect(ctx, s, bx, by, sw, sh);
  drawEvolutionEffect(ctx, s, by, sh);
}

// ── Sub-effects ──────────────────────────────────

function drawPetEffect(ctx: CanvasRenderingContext2D, s: GameState, bx: number, by: number, sw: number, _sh: number) {
  if (!s.isPetting) return;
  const t = s.frame;
  s.petTimer--;
  if (t % 8 === 0) {
    drawPixels(ctx, ICON_SPRITES.heart, bx + sw / 2 - 6 + Math.sin(t * 0.2) * 15, by - 20 - s.petTimer * 0.3, 2, PAL.light);
  }
  const hy = by - 15 + Math.sin(t * 0.3) * 4;
  ctx.fillStyle = PAL.light;
  ctx.fillRect(bx + sw / 2 - 3, hy, 8, 3);
  ctx.fillRect(bx + sw / 2 - 1, hy + 3, 4, 2);
  if (s.petTimer <= 0) s.isPetting = false;
}

function drawSleepEffect(ctx: CanvasRenderingContext2D, s: GameState, bx: number, by: number, sw: number, _sh: number) {
  if (!s.sleeping) return;
  const t = s.frame;
  const zzz = [
    { x: bx + sw + 10, y: by - 5, s: 2, p: 0 },
    { x: bx + sw + 25, y: by - 25, s: 3, p: 1 },
    { x: bx + sw + 35, y: by - 50, s: 3.5, p: 2 },
  ];
  zzz.forEach((z, i) => {
    ctx.globalAlpha = (Math.sin(t * 0.05 + i * 2) + 1) / 2 * 0.7 + 0.3;
    drawPixels(ctx, ICON_SPRITES.sleep_z, z.x + Math.sin(t * 0.03 + z.p) * 5, z.y + Math.sin(t * 0.04 + z.p) * 3, z.s, PAL.mid);
  });
  ctx.globalAlpha = 1;

  // Moon
  ctx.fillStyle = PAL.mid;
  ctx.beginPath(); ctx.arc(50, 40, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.bg;
  ctx.beginPath(); ctx.arc(55, 36, 13, 0, Math.PI * 2); ctx.fill();
}

function drawActionEffect(ctx: CanvasRenderingContext2D, s: GameState, bx: number, by: number, sw: number, sh: number) {
  const t = s.frame;
  const at = s.actionTimer;

  if (s.actionAnim === 'feed') {
    if (at > 60) {
      const p = (90 - at) / 30;
      drawPixels(ctx, ICON_SPRITES.food, bx - 40 + p * 35, by + sh * 0.3 - Math.sin(p * Math.PI) * 20, 3, PAL.light);
    } else if (at > 40) {
      const ch = Math.sin((60 - at) * 0.5) * 3;
      ctx.fillStyle = PAL.light;
      ctx.fillRect(bx + sw * 0.3, by + sh * 0.5 + ch, sw * 0.4, 2);
    } else if (at > 20) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = PAL.white;
        ctx.fillRect(bx + sw * 0.3 + Math.sin(t * 0.3 + i * 2) * 20, by + Math.sin(t * 0.4 + i) * 10, 2, 2);
      }
    }
  }

  if (s.actionAnim === 'clean') {
    for (let i = 0; i < 6; i++) {
      const a = t * 0.12 + i * Math.PI / 3;
      const d = 25 + Math.sin(t * 0.08 + i) * 10;
      drawPixels(ctx, ICON_SPRITES.star, bx + sw / 2 + Math.cos(a) * d - 5, by + sh / 2 + Math.sin(a) * d * 0.7 - 5, 2, PAL.white);
    }
    if (at > 50) {
      for (let i = 0; i < 3; i++) {
        const dy = by - 10 + (100 - at) * 1.5 + Math.sin(t * 0.2 + i) * 5;
        drawPixels(ctx, ICON_SPRITES.drop, bx + sw * 0.2 + i * sw * 0.3, dy, 2, PAL.light);
      }
    }
  }
}

function drawDirtyIndicator(ctx: CanvasRenderingContext2D, s: GameState, bx: number, by: number, sh: number) {
  if (s.cleanliness >= 30 || s.sleeping) return;
  const t = s.frame;
  const px = bx - 30;
  const py = by + sh - 20;
  drawPixels(ctx, ICON_SPRITES.poop, px, py + Math.sin(t * 0.1) * 2, 3, PAL.dark);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = PAL.dark;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(px + i * 6, py - 8 - Math.sin(t * 0.08 + i) * 4, 1, 5);
  }
  ctx.globalAlpha = 1;
}

function drawEmotionBubble(ctx: CanvasRenderingContext2D, s: GameState, bx: number, by: number, sw: number) {
  if (s.emotionTimer <= 0) return;
  s.emotionTimer--;
  const ex = bx + sw + 5;
  const ey = by - 15;
  const total = 80;
  const elapsed = total - s.emotionTimer;
  const es = Math.min(1, elapsed < 10 ? elapsed / 10 : s.emotionTimer > 10 ? 1 : s.emotionTimer / 10);

  ctx.globalAlpha = es;
  ctx.fillStyle = PAL.dark;
  ctx.beginPath(); ctx.arc(ex + 10, ey + 8, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(ex, ey + 15, 4, 4);

  const EMOTION_DRAW: Record<string, () => void> = {
    happy:   () => drawPixels(ctx, ICON_SPRITES.heart, ex + 4, ey + 2, 2, PAL.light),
    love:    () => { drawPixels(ctx, ICON_SPRITES.heart, ex + 2, ey + 2, 2, PAL.light); drawPixels(ctx, ICON_SPRITES.heart, ex + 12, ey + 4, 1.5, PAL.mid); },
    hungry:  () => drawPixels(ctx, ICON_SPRITES.food, ex + 4, ey + 2, 2.5, PAL.light),
    sleepy:  () => drawPixels(ctx, ICON_SPRITES.sleep_z, ex + 4, ey + 2, 2.5, PAL.light),
    sparkle: () => drawPixels(ctx, ICON_SPRITES.star, ex + 4, ey + 2, 2.5, PAL.white),
    excite:  () => drawPixels(ctx, ICON_SPRITES.exclaim, ex + 6, ey + 2, 3, PAL.white),
    tired:   () => drawPixels(ctx, ICON_SPRITES.drop, ex + 5, ey + 3, 3, PAL.light),
    dirty:   () => drawPixels(ctx, ICON_SPRITES.poop, ex + 4, ey + 2, 2, PAL.light),
    chomp:   () => { ctx.fillStyle = PAL.light; ctx.font = '12px serif'; ctx.fillText('😋', ex + 2, ey + 14); },
    awake:   () => { ctx.fillStyle = PAL.light; ctx.font = '12px serif'; ctx.fillText('☀️', ex + 2, ey + 14); },
  };

  EMOTION_DRAW[s.emotionBubble || '']?.();
  ctx.globalAlpha = 1;
}

function drawIdleEffect(ctx: CanvasRenderingContext2D, s: GameState, bx: number, by: number, sw: number, sh: number) {
  if (s.idleTimer <= 0 || s.sleeping || s.actionAnim) return;
  s.idleTimer--;

  if (s.idleAnim === 'yawn') {
    ctx.fillStyle = PAL.bg;
    ctx.fillRect(bx + sw * 0.35, by + sh * 0.55, sw * 0.3, 4 + Math.sin(s.idleTimer * 0.15) * 2);
  } else if (s.idleAnim === 'hop') {
    if (s.idleTimer === 55) { s.squashX = 0.8; s.squashY = 1.2; }
    if (s.idleTimer === 45) { s.squashX = 1.2; s.squashY = 0.8; }
  } else if (s.idleAnim === 'sneeze' && s.idleTimer === 55) {
    s.particles.push(
      ...Array.from({ length: 3 }, () => ({
        x: bx + sw / 2, y: by + sh * 0.4,
        vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2,
        life: 25, maxLife: 25, emoji: '💨',
      }))
    );
    s.shakeX = 2; s.shakeY = 2; s.shakeTimer = 4;
    s.squashX = 0.8; s.squashY = 1.3;
  }
}

function drawEvolutionEffect(ctx: CanvasRenderingContext2D, s: GameState, by: number, sh: number) {
  if (!s.evolving || s.evoTimer <= 0) {
    if (s.evolving && s.evoTimer <= 0) s.evolving = false;
    return;
  }
  const t = s.frame;
  const ep = 150 - s.evoTimer;

  if (ep < 50) {
    for (let i = 0; i < 8; i++) {
      const a = t * 0.1 + i * Math.PI / 4;
      const d = 80 - ep * 1.2;
      const sx = W / 2 + s.walkX + Math.cos(a) * d;
      const sy = by + sh / 2 + Math.sin(a) * d * 0.6;
      ctx.fillStyle = PAL.white;
      ctx.globalAlpha = (ep / 50) * 0.8;
      ctx.fillRect(sx, sy, 3, 3);
    }
  } else if (ep < 100) {
    const f = (ep - 50) / 50;
    ctx.fillStyle = PAL.white;
    ctx.globalAlpha = f * 0.4;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = PAL.white;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2 + s.walkX, by + sh / 2, (ep - 50) * 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const b = (ep - 100) / 50;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8 + t * 0.05;
      const d = b * 80;
      const sx = W / 2 + s.walkX + Math.cos(a) * d;
      const sy = by + sh / 2 + Math.sin(a) * d;
      ctx.globalAlpha = (1 - b) * 0.8;
      drawPixels(ctx, ICON_SPRITES.star, sx - 4, sy - 4, 2, PAL.white);
    }
  }
  ctx.globalAlpha = 1;
}

function drawDead(ctx: CanvasRenderingContext2D, s: GameState) {
  const t = s.frame;
  const gy = H * 0.4 + Math.sin(t * 0.03) * 10;
  const sp = MONSTER_SPRITES[STAGES[s.stage].sprite];
  const scale = 4;
  ctx.globalAlpha = 0.3 + Math.sin(t * 0.05) * 0.1;
  drawPixels(ctx, sp, (W - sp[0].length * scale) / 2, gy, scale, PAL.dark);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PAL.mid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(W / 2, gy - 5, 15, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PAL.mid;
  ctx.font = '10px "Press Start 2P"';
  ctx.textAlign = 'center';
  ctx.fillText('R.I.P.', W / 2, gy + sp.length * scale + 25);
  ctx.font = '6px "Press Start 2P"';
  ctx.fillText('새로고침으로 재시작', W / 2, gy + sp.length * scale + 40);
  ctx.textAlign = 'left';
}

// ── HUD ──────────────────────────────────────────

function drawHUD(ctx: CanvasRenderingContext2D, s: GameState) {
  ctx.fillStyle = PAL.mid;
  ctx.font = '7px "Press Start 2P"';
  ctx.fillText(STAGES[s.stage].nameKr, 8, 16);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.floor(s.age / 60)}분`, W - 8, 16);
  ctx.textAlign = 'left';

  if (s.hunger < 20 && !s.sleeping && Math.floor(s.frame / 20) % 2 === 0) {
    ctx.fillStyle = PAL.light;
    ctx.font = '6px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText('배고파요!', W / 2, 28);
    ctx.textAlign = 'left';
  }
}

// ── Particles ────────────────────────────────────

function updateParticles(s: GameState) {
  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.03;
    p.life--;
    if (p.life <= 0) s.particles.splice(i, 1);
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, s: GameState) {
  s.particles.forEach(p => {
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.font = '14px serif';
    ctx.fillText(p.emoji, p.x - 7, p.y);
  });
  ctx.globalAlpha = 1;
}

// ── Main render ──────────────────────────────────

export function renderFrame(ctx: CanvasRenderingContext2D, s: GameState) {
  s.frame++;

  // Action / evo timer
  if (s.actionTimer > 0) {
    s.actionTimer--;
    if (s.actionTimer <= 0) s.actionAnim = null;
  }
  if (s.evoTimer > 0) s.evoTimer--;

  updateParticles(s);

  // Screen shake
  let sox = 0, soy = 0;
  if (s.shakeTimer > 0) {
    s.shakeTimer--;
    sox = (Math.random() - 0.5) * s.shakeX * 2 * (s.shakeTimer / 20);
    soy = (Math.random() - 0.5) * s.shakeY * 2 * (s.shakeTimer / 20);
  }

  ctx.save();
  ctx.translate(sox, soy);
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(-5, -5, W + 10, H + 10);

  if (s.started) {
    drawEnvironment(ctx, s);
    drawMonster(ctx, s);
    drawHUD(ctx, s);
    drawParticles(ctx, s);
  }
  ctx.restore();
}
