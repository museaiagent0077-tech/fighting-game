// render.js — everything drawn: the dusk arena, the two fighters drawn as
// distinct vector silhouettes, health bars, timer, round pips, hit sparks,
// title screen and the KO / winner screens.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const FLOOR_Y = 620;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, t) {
  // Dusk gradient sky, low sun, far mountains, near rooftops, stone floor.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#2b1d4e');
  sky.addColorStop(0.55, '#7a3b5e');
  sky.addColorStop(1, '#e08a4e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, FLOOR_Y);

  // Sun with a soft halo.
  ctx.save();
  ctx.globalAlpha = 0.9;
  const glow = ctx.createRadialGradient(960, 300, 10, 960, 300, 150);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(800, 140, 320, 320);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(960, 300, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Far mountain silhouettes.
  ctx.fillStyle = '#3a2650';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(0, 470); ctx.lineTo(180, 380); ctx.lineTo(360, 470); ctx.lineTo(560, 400);
  ctx.lineTo(760, 480); ctx.lineTo(980, 390); ctx.lineTo(1180, 470); ctx.lineTo(1280, 430);
  ctx.lineTo(1280, FLOOR_Y);
  ctx.closePath();
  ctx.fill();

  // Rooftop silhouettes with tiny lit windows, drifting slowly.
  ctx.fillStyle = '#241636';
  const roofs = [[60, 520, 150, 100], [260, 545, 120, 75], [900, 540, 170, 80], [1120, 525, 130, 95]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 8, y); ctx.lineTo(x + w / 2, y - 26); ctx.lineTo(x + w + 8, y); ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 214, 130, 0.85)';
  for (let i = 0; i < 10; i++) {
    const wx = 80 + ((i * 137) % 1120);
    const wy = 545 + ((i * 53) % 60);
    ctx.fillRect(wx, wy, 7, 9);
  }

  // Stone floor with a centre emblem and a soft shadow line.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, CANVAS_H);
  floor.addColorStop(0, '#4a3a5e');
  floor.addColorStop(1, '#241a33');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, CANVAS_W, CANVAS_H - FLOOR_Y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, FLOOR_Y, CANVAS_W, 4);
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(640, FLOOR_Y + 46, 90, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(120, FLOOR_Y + 46); ctx.lineTo(520, FLOOR_Y + 46);
  ctx.moveTo(760, FLOOR_Y + 46); ctx.lineTo(1160, FLOOR_Y + 46);
  ctx.stroke();
  // Drifting embers in the air.
  ctx.fillStyle = 'rgba(255, 150, 60, 0.5)';
  for (let i = 0; i < 14; i++) {
    const ex = (i * 97 + t * 0.35) % 1280;
    const ey = 120 + ((i * 61) % 420) + Math.sin(t * 0.02 + i) * 8;
    ctx.fillRect(ex, ey, 3, 3);
  }
}

// Draw one fighter as a flat vector silhouette with a clear pose:
// idle breathing, walk cycle, jump tuck, block guard, attack extension,
// hit recoil, knockdown and KO fall. Kael is tall with a broad pauldrons
// silhouette and a plume; Nyx is short, hooded, with a scarf tail.
export function drawFighter(ctx, f) {
  const t = f.type;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const h = f.height;
  const w = f.width;
  const flash = f.flashFrames > 0;
  const main = flash ? '#ffffff' : t.color;
  const dark = flash ? '#dddddd' : t.dark;
  const trim = flash ? '#ffffff' : t.trim;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Shadow on the floor.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  const airScale = f.airborne ? 0.6 : 1;
  ctx.beginPath();
  ctx.ellipse(0, FLOOR_Y - y + 8, (w / 2 + 12) * airScale, 7 * airScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = f.state === 'idle' ? Math.sin(f.stateFrames * 0.08) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.35) * 10 : 0;
  const lean = f.state === 'hit' ? -0.18 : f.state === 'attack' ? 0.12 : 0;
  ctx.rotate(lean);

  if (f.state === 'down' || f.state === 'ko') {
    // Lying flat on the ground, plume / scarf spilling out.
    ctx.fillStyle = main;
    roundRect(ctx, -h / 2, -16, h, 30, 12);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(h / 2 - 6, -2, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-h / 2 + 8, -8, 18, 5);
    ctx.restore();
    return;
  }

  const hipY = -h * 0.48 + bob;
  const shoulderY = -h * 0.82 + bob;
  const headY = -h * 0.94 + bob;

  // Legs.
  ctx.fillStyle = dark;
  const legSpread = f.state === 'walk' ? walkSwing : 6;
  ctx.fillRect(-w / 2 + 4, hipY, 13, -hipY - 4 + (f.state === 'walk' ? Math.max(0, walkSwing) * 0.3 : 0));
  ctx.fillRect(w / 2 - 17, hipY, 13, -hipY - 4 + (f.state === 'walk' ? Math.max(0, -walkSwing) * 0.3 : 0));
  if (f.state === 'jump' || (f.state === 'attack' && f.airborne)) {
    // Tucked legs in the air.
    ctx.fillRect(-w / 2 + 2, hipY - 6, 20, 12);
    ctx.fillRect(w / 2 - 22, hipY - 18, 20, 12);
  }

  // Torso.
  ctx.fillStyle = main;
  if (t.name === 'KAEL') {
    roundRect(ctx, -w / 2, shoulderY, w, hipY - shoulderY + 6, 8);
    ctx.fill();
    // Broad pauldrons.
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(-w / 2 + 2, shoulderY + 8, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2 - 2, shoulderY + 8, 12, 0, Math.PI * 2); ctx.fill();
    // Belt.
    ctx.fillStyle = dark;
    ctx.fillRect(-w / 2, hipY - 4, w, 8);
  } else {
    // Slim rogue torso with a sash.
    roundRect(ctx, -w / 2 + 6, shoulderY, w - 12, hipY - shoulderY + 6, 10);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-w / 2 + 6, hipY - 10, w - 12, 6);
    // Scarf tail fluttering behind.
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, shoulderY + 6);
    ctx.lineTo(-w / 2 - 26 - Math.sin(f.stateFrames * 0.15) * 6, shoulderY + 16);
    ctx.lineTo(-w / 2 + 4, shoulderY + 20);
    ctx.closePath();
    ctx.fill();
  }

  // Head.
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.arc(2, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (t.name === 'KAEL') {
    // Knight helm with a plume and a visor slit.
    ctx.fillStyle = dark;
    ctx.fillRect(2, headY - 4, 16, 4);
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(-4, headY - 12); ctx.quadraticCurveTo(-26, headY - 26, -34, headY - 10);
    ctx.quadraticCurveTo(-18, headY - 8, -4, headY - 6);
    ctx.closePath(); ctx.fill();
  } else {
    // Hood point and a bright eye.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-12, headY + 2); ctx.lineTo(2, headY - 24); ctx.lineTo(16, headY + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, headY - 4, 5, 3);
  }

  // Arms — the pose depends on the state.
  drawArms(ctx, f, shoulderY, main, dark, trim);
  ctx.restore();
}

function drawArms(ctx, f, shoulderY, main, dark, trim) {
  const t = f.type;
  const reach = f.currentMove ? f.currentMove.reach * f.type.reachScale : 0;
  ctx.lineCap = 'round';
  if (f.state === 'block') {
    // Both forearms crossed in front of the face.
    ctx.strokeStyle = main; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(0, shoulderY + 4); ctx.lineTo(30, shoulderY - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, shoulderY + 16); ctx.lineTo(28, shoulderY + 2); ctx.stroke();
    ctx.strokeStyle = trim; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, shoulderY + 4); ctx.lineTo(30, shoulderY - 16); ctx.stroke();
    return;
  }
  if (f.state === 'attack' && f.currentMove) {
    const m = f.currentMove;
    const scale = f.type.speedScale;
    const progress = Math.min(1, f.moveFrame / Math.max(1, Math.round(m.startup * scale)));
    const ext = reach * (0.35 + 0.65 * progress);
    const armY = shoulderY + 8 - m.height * 40;
    if (f.currentMoveName === 'sweep') {
      // Low sweeping leg instead of an arm.
      ctx.strokeStyle = dark; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(0, -f.height * 0.48); ctx.lineTo(ext, -8); ctx.stroke();
      ctx.strokeStyle = main; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(-6, shoulderY + 10); ctx.lineTo(-22, shoulderY + 26); ctx.stroke();
    } else if (f.currentMoveName === 'kick' || f.currentMoveName === 'jumpAtk') {
      ctx.strokeStyle = dark; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(0, -f.height * 0.48); ctx.lineTo(ext, armY + 18); ctx.stroke();
      ctx.strokeStyle = main; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(0, shoulderY + 4); ctx.lineTo(-16, shoulderY + 22); ctx.stroke();
    } else {
      // Punch: extended arm, fist bright.
      ctx.strokeStyle = main; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(0, shoulderY + 6); ctx.lineTo(ext, armY); ctx.stroke();
      ctx.fillStyle = trim;
      ctx.beginPath(); ctx.arc(ext, armY, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = main; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(0, shoulderY + 18); ctx.lineTo(-14, shoulderY + 30); ctx.stroke();
    }
    return;
  }
  if (f.state === 'hit') {
    // Arms flung back.
    ctx.strokeStyle = main; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(0, shoulderY + 4); ctx.lineTo(-26, shoulderY - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, shoulderY + 16); ctx.lineTo(-24, shoulderY + 28); ctx.stroke();
    return;
  }
  // Guard: front arm raised, rear arm low.
  ctx.strokeStyle = main; ctx.lineWidth = 11;
  const guardBob = f.state === 'idle' ? Math.sin(f.stateFrames * 0.08) * 2 : 0;
  ctx.beginPath(); ctx.moveTo(0, shoulderY + 4); ctx.lineTo(22, shoulderY + 2 + guardBob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, shoulderY + 18); ctx.lineTo(16, shoulderY + 32); ctx.stroke();
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.arc(22, shoulderY + 2 + guardBob, 6, 0, Math.PI * 2); ctx.fill();
}

function healthBar(ctx, x, y, w, fighter, alignLeft) {
  const frac = Math.max(0, fighter.health / 100);
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 6);
  ctx.fill();
  // Damage that has not "caught up" yet draws as a pale trailing bar.
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(x, y, w, 20);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (alignLeft) { grad.addColorStop(0, '#ffd23f'); grad.addColorStop(1, '#ff5a2f'); }
  else { grad.addColorStop(0, '#ff5a2f'); grad.addColorStop(1, '#ffd23f'); }
  ctx.fillStyle = grad;
  if (alignLeft) ctx.fillRect(x, y, w * frac, 20);
  else ctx.fillRect(x + w * (1 - frac), y, w * frac, 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 20, 3);
  ctx.stroke();
  ctx.restore();
}

export function drawHUD(ctx, p1, p2, timeLeft, roundNumber) {
  // Fighter names and round pips.
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('P1 · KAEL', 40, 66);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5ee8d8';
  ctx.fillText('NYX · P2', 1240, 66);

  healthBar(ctx, 40, 76, 480, p1, true);
  healthBar(ctx, 760, 76, 480, p2, false);

  // Round pips under each bar.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 116, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 116, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Timer in the middle.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, 592, 52, 96, 64, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, 592, 52, 96, 64, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = timeLeft <= 10 ? '#ff5a5a' : '#ffffff';
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), 640, 100);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9bdd9';
  ctx.fillText('ROUND ' + roundNumber, 640, 136);
}

export function drawParticles(ctx, effects) {
  for (const p of effects.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  for (const f of effects.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / 34);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export function drawCenterBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, 640, 330);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 640, 380);
  }
  ctx.restore();
}

export function drawTitle(ctx, t) {
  drawStage(ctx, t);
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 110px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.shadowColor = 'rgba(232, 84, 47, 0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER CLASH', 640, 220);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#5ee8d8';
  ctx.fillText('KAEL the Ember Knight  vs  NYX the Storm Rogue', 640, 272);
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#e8dff2';
  ctx.fillText('A two-player fighting game — best of 3 rounds, 60 seconds a round.', 640, 316);
  ctx.fillText('First to land the heavier blows wins. Block to survive, sweep to knock down.', 640, 346);

  // Controls card.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  roundRect(ctx, 240, 390, 800, 170, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  roundRect(ctx, 240, 390, 800, 170, 14);
  ctx.stroke();
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER 1 — KAEL', 280, 428);
  ctx.fillStyle = '#5ee8d8';
  ctx.fillText('PLAYER 2 — NYX', 680, 428);
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Move  A / D      Jump  W      Block  S', 280, 458);
  ctx.fillText('Jab  F    Heavy  G    Kick  H    Sweep  V', 280, 486);
  ctx.fillText('Move  ◀ / ▶     Jump  ▲      Block  ▼', 680, 458);
  ctx.fillText('Jab  ,    Heavy  .    Kick  /    Sweep  M', 680, 486);
  ctx.fillText('Jump + attack = jump attack.  Block cuts damage to a fifth.', 280, 522);

  const pulse = 0.6 + Math.sin(t * 0.08) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 622);
  ctx.globalAlpha = 1;
}

export function drawWinner(ctx, winner, loser) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = winner.type.color === '#e8542f' ? '#ffb347' : '#5ee8d8';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText(winner.name + ' WINS!', 640, 260);
  ctx.shadowBlur = 0;
  ctx.font = '28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(winner.name + ' ' + winner.type.title + ' takes the match ' + winner.roundsWon + ' – ' + loser.roundsWon + '.', 640, 312);
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9bdd9';
  ctx.fillText('Press Enter or click to fight again.', 640, 352);
}
