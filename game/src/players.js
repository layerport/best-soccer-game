// players.js — the footballers: who they are, how they run, dribble and tire.
// Movement and stamina live here; decisions live in ai.js and match.js.

import {
  DRIBBLE_PUSH,
  FORMATION_AWAY,
  FORMATION_HOME,
  PITCH,
  PLAYER_RADIUS,
  SPRINT_DRAIN,
  SPRINT_SPEED,
  SQUADS,
  STAMINA_REGEN,
  STAMINA_TIRED_BELOW,
  TEAMS,
  WALK_SPEED,
  clamp,
  dist,
} from './config.js';
import { keepPlayerOnPitch } from './physics.js';

export function makePlayer(teamKey, index) {
  const team = TEAMS[teamKey];
  const formation = teamKey === 'home' ? FORMATION_HOME : FORMATION_AWAY;
  const spot = formation[index];
  return {
    team: teamKey,
    index,
    number: index + 1,
    name: SQUADS[teamKey][index],
    role: spot.role,
    homeX: PITCH.x + spot.x * PITCH.w,
    homeY: PITCH.y + spot.y * PITCH.h,
    x: PITCH.x + spot.x * PITCH.w,
    y: PITCH.y + spot.y * PITCH.h,
    vx: 0,
    vy: 0,
    stamina: 100,
    sprinting: false,
    hasBall: false,
    tackleCooldown: 0,
    faceX: teamKey === 'home' ? 1 : -1,
    faceY: 0,
  };
}

export function makeSquads() {
  const players = [];
  for (let i = 0; i < 5; i++) players.push(makePlayer('home', i));
  for (let i = 0; i < 5; i++) players.push(makePlayer('away', i));
  return players;
}

export function resetPositions(players, kickoffTeam) {
  for (const p of players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.stamina = Math.max(p.stamina, 55);
    p.faceX = p.team === 'home' ? 1 : -1;
    p.faceY = 0;
  }
  // The kickoff taker stands beside the ball at the centre spot.
  const taker = players.find(
    (p) => p.team === kickoffTeam && p.role === 'FW',
  );
  if (taker) {
    taker.x = PITCH.x + PITCH.w / 2 + (kickoffTeam === 'home' ? -22 : 22);
    taker.y = PITCH.y + PITCH.h / 2;
  }
}

// Move a player toward (tx, ty) at up to `speed`, applying stamina.
// Returns the distance that was left to the target.
export function moveToward(p, tx, ty, speed, dt, wantSprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const tired = p.stamina <= STAMINA_TIRED_BELOW;
  const sprint = wantSprint && !tired && d > 8;
  p.sprinting = sprint;
  const top = sprint ? SPRINT_SPEED : speed;
  if (d > 1) {
    const step = Math.min(d, top * dt);
    p.x += (dx / d) * step;
    p.y += (dy / d) * step;
    p.faceX = dx / d;
    p.faceY = dy / d;
  }
  if (sprint) p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN * dt);
  else p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);
  if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  keepPlayerOnPitch(p);
  return d;
}

// Direct control: the human steers this player with a move vector.
export function steerPlayer(p, mx, my, dt, wantSprint) {
  const tired = p.stamina <= STAMINA_TIRED_BELOW;
  const sprint = wantSprint && !tired && (mx !== 0 || my !== 0);
  p.sprinting = sprint;
  const top = sprint ? SPRINT_SPEED : WALK_SPEED;
  p.x += mx * top * dt;
  p.y += my * top * dt;
  if (mx !== 0 || my !== 0) {
    p.faceX = mx;
    p.faceY = my;
  }
  if (sprint) p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN * dt);
  else p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);
  if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  keepPlayerOnPitch(p);
}

// The ball carrier drags the ball along in front of them.
export function dribbleBall(p, ball, dt) {
  const bx = p.x + p.faceX * (PLAYER_RADIUS + 8);
  const by = p.y + p.faceY * (PLAYER_RADIUS + 8);
  ball.x += (bx - ball.x) * Math.min(1, DRIBBLE_PUSH * dt / 60);
  ball.y += (by - ball.y) * Math.min(1, DRIBBLE_PUSH * dt / 60);
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.lastTouch = p.team;
}

export function nearestToBall(players, ball, teamKey) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (teamKey && p.team !== teamKey) continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function teamOf(player) {
  return TEAMS[player.team];
}

export function clampStaminaNote(p) {
  return p.stamina < STAMINA_TIRED_BELOW;
}
