// main.js — bootstrap: canvas, game loop, and the staged scenes used for
// screenshots (?shot=cover|goal|save|fulltime). Everything else is a module.

import { CANVAS_H, CANVAS_W, CENTER, PITCH } from './config.js';
import { bindInput } from './input.js';
import { makeMatch, startMatch, updateMatch, findCarrier } from './match.js';
import {
  drawBall,
  drawCenterMessage,
  drawFullTime,
  drawGoalBanner,
  drawHud,
  drawMenu,
  drawPitch,
  drawPlayer,
  drawScoreboard,
} from './render.js';
import { ensureAudio, toggleMute } from './audio.js';
import { placeBall } from './physics.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

bindInput(canvas);

const match = makeMatch();
let lastTime = performance.now();
let time = 0;

// A click on the canvas also wakes the audio (browsers need a gesture).
canvas.addEventListener('pointerdown', ensureAudio, { once: false });
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') {
    const muted = toggleMute();
    match.message = muted ? 'Sound off (M to turn on)' : 'Sound on';
  }
  if (event.code === 'Enter' || event.code === 'Space') ensureAudio();
});

// ---- staged scenes: the same render path, frozen at a chosen moment ----
// ?shot=cover   a live mid-match attack, ball at the striker's feet
// ?shot=goal    the moment after a goal: banner, cheering crowd, 1-0
// ?shot=save    the keeper diving as a shot flies at goal
// ?shot=fulltime the final whistle: full-time panel with stats
function stageShot(kind) {
  startMatch(match);
  match.demo = true;
  if (kind === 'cover') {
    match.phase = 'play';
    match.elapsed = 67.4 * (180 / 90); // 67:24 on the match clock
    const fw = match.players.find((p) => p.team === 'home' && p.role === 'FW');
    const mf = match.players.find((p) => p.team === 'home' && p.role === 'MF');
    const df = match.players.find((p) => p.team === 'away' && p.role === 'DF');
    fw.x = PITCH.x + PITCH.w * 0.74;
    fw.y = CENTER.y - 34;
    mf.x = PITCH.x + PITCH.w * 0.52;
    mf.y = CENTER.y + 88;
    df.x = PITCH.x + PITCH.w * 0.8;
    df.y = CENTER.y + 6;
    placeBall(match.ball, fw.x + 20, fw.y + 6);
    match.controlled = fw;
  } else if (kind === 'goal') {
    match.phase = 'goal';
    match.phaseTime = 0.6;
    match.score.home = 1;
    match.score.away = 0;
    match.goalScorer = 'home';
    match.elapsed = 45.2 * (180 / 90);
    match.excitement = 1;
    placeBall(match.ball, PITCH.x + PITCH.w + 6, CENTER.y + 8);
    const fw = match.players.find((p) => p.team === 'home' && p.role === 'FW');
    fw.x = PITCH.x + PITCH.w * 0.82;
    fw.y = CENTER.y - 60;
  } else if (kind === 'save') {
    match.phase = 'play';
    match.elapsed = 33.8 * (180 / 90);
    const gk = match.players.find((p) => p.team === 'away' && p.role === 'GK');
    gk.x = PITCH.x + PITCH.w - 60;
    gk.y = CENTER.y + 26;
    const shooter = match.players.find((p) => p.team === 'home' && p.role === 'FW');
    shooter.x = PITCH.x + PITCH.w * 0.72;
    shooter.y = CENTER.y - 30;
    placeBall(match.ball, PITCH.x + PITCH.w * 0.86, CENTER.y + 10);
    match.ball.vx = 420;
    match.ball.vy = 40;
    match.ball.vz = 60;
    match.score.home = 0;
    match.score.away = 1;
    match.controlled = shooter;
  } else if (kind === 'fulltime') {
    match.phase = 'fulltime';
    match.score.home = 2;
    match.score.away = 1;
    match.elapsed = 180;
    match.stats.shots = { home: 11, away: 7 };
    match.stats.passes = { home: 86, away: 64 };
    match.stats.possession = { home: 58, away: 42 };
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot);
  document.title = `Striker Bay Soccer — ${shot}`;
} else if (params.get('demo') === '1') {
  // Attract mode: both teams play themselves, for the menu backdrop.
  startMatch(match);
  match.demo = true;
  match.phase = 'play';
}

function render() {
  drawPitch(ctx, time, match.excitement);
  // Players sorted so lower ones draw over higher ones.
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === match.controlled && match.phase === 'play', time);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  drawHud(ctx, match, match.controlled);

  if (match.phase === 'menu') {
    drawMenu(ctx);
  } else if (match.phase === 'kickoff') {
    drawCenterMessage('KICK OFF', match.message);
  } else if (match.phase === 'goal') {
    drawGoalBanner(ctx, match.goalScorer, match.phaseTime);
  } else if (match.phase === 'paused') {
    drawCenterMessage('PAUSED', 'Press P to resume  •  R to restart');
  } else if (match.phase === 'fulltime') {
    drawFullTime(ctx, match);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;
  // Staged screenshots hold still; live play advances.
  if (!shot) updateMatch(match, dt);
  else if (shot === 'goal') match.phaseTime += dt;
  render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
