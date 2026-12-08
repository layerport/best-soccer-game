// render.js — everything the eye sees: pitch, crowd, players, ball,
// scoreboard, banners and screens. Drawing only; no game rules here.

import {
  BALL_RADIUS,
  CANVAS_H,
  CANVAS_W,
  CENTER,
  GOAL_DEPTH,
  GOAL_HALF,
  MATCH_SHOWN_MINUTES,
  PITCH,
  PLAYER_RADIUS,
  TEAMS,
} from './config.js';

const CROWD_COLORS = ['#ffd23e', '#ff8fa3', '#7fe3ff', '#ffffff', '#ffb347', '#c9f29b', '#e8b4ff'];
let crowd = null;

function buildCrowd() {
  crowd = [];
  const rnd = (seed) => {
    const x = Math.sin(seed * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
  let i = 0;
  const addRow = (y, x0, x1, step) => {
    for (let x = x0; x < x1; x += step) {
      crowd.push({ x, y, c: CROWD_COLORS[Math.floor(rnd(i) * CROWD_COLORS.length)], ph: rnd(i + 500) * 6.28, big: rnd(i + 900) > 0.86 });
      i += 1;
    }
  };
  addRow(PITCH.y - 26, PITCH.x + 8, PITCH.x + PITCH.w - 8, 13);
  addRow(PITCH.y - 12, PITCH.x + 8, PITCH.x + PITCH.w - 8, 13);
  addRow(PITCH.y + PITCH.h + 14, PITCH.x + 8, PITCH.x + PITCH.w - 8, 13);
  addRow(PITCH.y + PITCH.h + 28, PITCH.x + 8, PITCH.x + PITCH.w - 8, 13);
  for (let y = PITCH.y + 20; y < PITCH.y + PITCH.h - 10; y += 14) {
    crowd.push({ x: PITCH.x - 22, y, c: CROWD_COLORS[Math.floor(rnd(i) * CROWD_COLORS.length)], ph: rnd(i + 500) * 6.28, big: false });
    crowd.push({ x: PITCH.x + PITCH.w + 22, y, c: CROWD_COLORS[Math.floor(rnd(i + 7) * CROWD_COLORS.length)], ph: rnd(i + 507) * 6.28, big: false });
    i += 2;
  }
}

export function drawPitch(ctx, time, excitement) {
  if (!crowd) buildCrowd();
  // Stadium backdrop.
  ctx.fillStyle = '#12351f';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#1b4a2b';
  ctx.fillRect(0, 0, CANVAS_W, PITCH.y - 34);
  ctx.fillRect(0, PITCH.y + PITCH.h + 34, CANVAS_W, CANVAS_H - PITCH.y - PITCH.h - 34);
  ctx.fillStyle = '#12351f';
  ctx.fillRect(0, PITCH.y - 34, PITCH.x - 34, PITCH.h + 68);
  ctx.fillRect(PITCH.x + PITCH.w + 34, PITCH.y - 34, CANVAS_W - PITCH.x - PITCH.w - 34, PITCH.h + 68);

  // The crowd: dots that bounce when the stadium is excited.
  for (const fan of crowd) {
    const jump = excitement > 0.05 ? Math.abs(Math.sin(time * 9 + fan.ph)) * 7 * excitement : 0;
    ctx.fillStyle = fan.c;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - jump, fan.big ? 4.4 : 3.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / stripes, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }

  // Goals with nets, behind the goal lines.
  drawGoal(ctx, PITCH.x, -1);
  drawGoal(ctx, PITCH.x + PITCH.w, 1);

  // White markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(CENTER.x, PITCH.y);
  ctx.lineTo(CENTER.x, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots.
  for (const left of [true, false]) {
    const bx = left ? PITCH.x : PITCH.x + PITCH.w - 132;
    ctx.strokeRect(bx, CENTER.y - 118, 132, 236);
    const sx = left ? PITCH.x : PITCH.x + PITCH.w - 52;
    ctx.strokeRect(sx, CENTER.y - 62, 52, 124);
    ctx.beginPath();
    ctx.arc(left ? PITCH.x + 96 : PITCH.x + PITCH.w - 96, CENTER.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(left ? PITCH.x : PITCH.x + PITCH.w, CENTER.y, 62, -Math.PI / 3, Math.PI / 3);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2], [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoal(ctx, lineX, dir) {
  const cy = CENTER.y;
  const x0 = dir < 0 ? lineX - GOAL_DEPTH : lineX;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x0, cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(x0, cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x0 + (GOAL_DEPTH * i) / 4, cy - GOAL_HALF);
    ctx.lineTo(x0 + (GOAL_DEPTH * i) / 4, cy + GOAL_HALF);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x0, cy - GOAL_HALF + (GOAL_HALF * 2 * i) / 5);
    ctx.lineTo(x0 + GOAL_DEPTH, cy - GOAL_HALF + (GOAL_HALF * 2 * i) / 5);
    ctx.stroke();
  }
}

export function drawBall(ctx, ball) {
  const lift = ball.z;
  const scale = 1 + lift / 90;
  // Shadow stays on the grass and shrinks as the ball rises.
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_RADIUS * (1 - lift / 220), BALL_RADIUS * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(bx, by, BALL_RADIUS * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Spinning pentagon patches so the ball reads at speed.
  ctx.fillStyle = '#1c1c1c';
  const a = ball.spin;
  for (let k = 0; k < 3; k++) {
    const ang = a + (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(ang) * 3.6 * scale, by + Math.sin(ang) * 3.6 * scale, 1.9 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(bx, by, 1.6 * scale, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlayer(ctx, p, controlled, time) {
  const team = TEAMS[p.team];
  const tired = p.stamina < 30;
  // Selection ring + direction arrow for the player you control.
  if (controlled) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
    ctx.stroke();
    const ax = p.x + p.faceX * 26;
    const ay = p.y + p.faceY * 26;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(ax + p.faceX * 7, ay + p.faceY * 7);
    ctx.lineTo(ax - p.faceY * 5 - p.faceX * 4, ay + p.faceX * 5 - p.faceY * 4);
    ctx.lineTo(ax + p.faceY * 5 - p.faceX * 4, ay - p.faceX * 5 - p.faceY * 4);
    ctx.closePath();
    ctx.fill();
  }
  // Shadow, body, head and shirt number.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS * 0.9, PLAYER_RADIUS * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = p.sprinting ? Math.sin(time * 14 + p.index) * 1.5 : 0;
  ctx.fillStyle = team.shirt;
  ctx.strokeStyle = team.shirtDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(p.x, p.y + PLAYER_RADIUS * 0.55 + bob, PLAYER_RADIUS * 0.62, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y - 1 + bob);
  // Tired players get a small sweat-blue ring so stamina reads at a glance.
  if (tired) {
    ctx.strokeStyle = '#7fe3ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, PLAYER_RADIUS + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function formatClock(elapsedRealSeconds) {
  const shown = (elapsedRealSeconds / 180) * MATCH_SHOWN_MINUTES;
  const m = Math.floor(shown);
  const s = Math.floor((shown - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, match) {
  const home = TEAMS.home;
  const away = TEAMS.away;
  ctx.fillStyle = 'rgba(10,18,12,0.92)';
  ctx.fillRect(0, 0, CANVAS_W, 58);
  ctx.fillStyle = home.shirt;
  ctx.fillRect(24, 10, 14, 38);
  ctx.fillStyle = away.shirt;
  ctx.fillRect(CANVAS_W - 38, 10, 14, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(home.name.toUpperCase(), 48, 29);
  ctx.textAlign = 'right';
  ctx.fillText(away.name.toUpperCase(), CANVAS_W - 48, 29);
  // Score in the middle, clock beside it.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(`${match.score.home}  -  ${match.score.away}`, CANVAS_W / 2 - 52, 30);
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(formatClock(match.elapsed), CANVAS_W / 2 + 78, 30);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = '#9fd8a8';
  const half = match.elapsed < 90 ? '1ST HALF' : '2ND HALF';
  ctx.fillText(match.phase === 'fulltime' ? 'FULL TIME' : half, CANVAS_W / 2 + 78, 50);
  // Half-time strip under the bar.
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 58, CANVAS_W, 3);
}

export function drawHud(ctx, match, controlled) {
  ctx.fillStyle = 'rgba(10,18,12,0.88)';
  ctx.fillRect(0, CANVAS_H - 34, CANVAS_W, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const hint = match.phase === 'play'
    ? 'WASD / Arrows move  •  SHIFT sprint  •  X pass  •  SPACE shoot  •  Click pitch to pass  •  Q switch player'
    : 'ENTER start  •  R restart  •  P pause  •  M mute';
  ctx.fillText(hint, 14, CANVAS_H - 17);
  if (controlled && match.phase === 'play') {
    // Stamina bar for the player you control.
    const bx = CANVAS_W - 220;
    ctx.fillStyle = '#000000';
    ctx.fillRect(bx, CANVAS_H - 24, 140, 14);
    ctx.fillStyle = controlled.stamina > 30 ? '#37d67a' : '#ff5a4e';
    ctx.fillRect(bx + 2, CANVAS_H - 22, 136 * (controlled.stamina / 100), 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`STAMINA ${Math.round(controlled.stamina)}%`, CANVAS_W - 70, CANVAS_H - 17);
    ctx.textAlign = 'left';
    ctx.fillText(`${controlled.name}  #${controlled.number}`, bx - 8 - ctx.measureText(`${controlled.name}  #${controlled.number}`).width, CANVAS_H - 17);
  }
}

export function drawGoalBanner(ctx, scorer, time) {
  const pop = 1 + Math.sin(Math.min(time * 6, Math.PI)) * 0.06;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 250);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(-260, -52, 520, 104);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 4;
  ctx.strokeRect(-260, -52, 520, 104);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 56px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOOOAL!', 0, -8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText(`${TEAMS[scorer].name} score!`, 0, 32);
  ctx.restore();
}

export function drawCenterMessage(ctx, title, sub) {
  ctx.fillStyle = 'rgba(6,14,8,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, CANVAS_W / 2, CANVAS_H / 2 - 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText(sub, CANVAS_W / 2, CANVAS_H / 2 + 2);
}

export function drawMenu(ctx) {
  ctx.fillStyle = 'rgba(6,20,10,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 58px Arial, sans-serif';
  ctx.fillText('STRIKER BAY', CANVAS_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('SOCCER', CANVAS_W / 2, 192);
  ctx.font = '17px Arial, sans-serif';
  ctx.fillStyle = '#cfe8d2';
  ctx.fillText('Coral Strikers  vs  Azure Rovers  •  5-a-side  •  90 minutes in 3', CANVAS_W / 2, 240);
  ctx.fillText('Build the move. Pass, press, shoot — stamina rewards patience.', CANVAS_W / 2, 268);
  ctx.fillStyle = '#e8443a';
  ctx.fillRect(CANVAS_W / 2 - 130, 306, 260, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('▶  KICK OFF  (ENTER)', CANVAS_W / 2, 333);
  ctx.font = '15px Arial, sans-serif';
  ctx.fillStyle = '#cfe8d2';
  ctx.fillText('WASD / Arrows — move    SHIFT — sprint    X — pass    SPACE — shoot', CANVAS_W / 2, 398);
  ctx.fillText('Click the pitch to pass there    Q — switch player    R — restart', CANVAS_W / 2, 422);
  ctx.fillText('An original game: invented clubs, players, art and sounds.', CANVAS_W / 2, 470);
}

export function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6,14,8,0.86)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 46px Arial, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 110);
  const winner =
    match.score.home > match.score.away ? TEAMS.home.name :
    match.score.away > match.score.home ? TEAMS.away.name : null;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(
    winner ? `${winner} win the match!` : 'A hard-fought draw at Striker Bay!',
    CANVAS_W / 2, 158,
  );
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${match.score.home} — ${match.score.away}  ${TEAMS.away.short}`, CANVAS_W / 2, 220);
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = '#cfe8d2';
  ctx.fillText(`${TEAMS.home.name}  vs  ${TEAMS.away.name}`, CANVAS_W / 2, 258);
  // Match stats.
  const rows = [
    ['Shots', match.stats.shots.home, match.stats.shots.away],
    ['Passes completed', match.stats.passes.home, match.stats.passes.away],
    ['Possession %', match.stats.possession.home, match.stats.possession.away],
  ];
  let y = 306;
  ctx.font = 'bold 17px Arial, sans-serif';
  for (const [label, h, a] of rows) {
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(String(h), CANVAS_W / 2 - 90, y);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fd8a8';
    ctx.fillText(label, CANVAS_W / 2, y);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(String(a), CANVAS_W / 2 + 90, y);
    y += 34;
  }
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press R to play again', CANVAS_W / 2, y + 30);
}
