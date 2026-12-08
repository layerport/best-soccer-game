// physics.js — the ball: how it rolls, flies, bounces and crosses the line.
// Pure movement math; match rules (goals, restarts) live in match.js.

import {
  BALL_FRICTION,
  BALL_GRAVITY,
  BALL_RADIUS,
  CROSSBAR_Z,
  GOAL_DEPTH,
  GOAL_HALF,
  PITCH,
  clamp,
} from './config.js';

export function makeBall() {
  return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, lastTouch: 'home' };
}

export function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
}

export function kickBall(ball, tx, ty, speed, lift = 0) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// One simulation step. Returns 'goal-home', 'goal-away', 'out' or null.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= BALL_GRAVITY * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const damp = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.abs(ball.vx) < 2) ball.vx = 0;
  if (Math.abs(ball.vy) < 2) ball.vy = 0;
  ball.spin += ballSpeed(ball) * dt * 0.02;

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_HALF - 2;

  // Goal mouths: a low ball crossing the line inside the posts is a goal.
  if (ball.x - BALL_RADIUS < PITCH.x - GOAL_DEPTH) {
    if (inMouth && ball.z < CROSSBAR_Z) return 'goal-away';
    ball.x = PITCH.x - GOAL_DEPTH + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.45;
  }
  if (ball.x + BALL_RADIUS > PITCH.x + PITCH.w + GOAL_DEPTH) {
    if (inMouth && ball.z < CROSSBAR_Z) return 'goal-home';
    ball.x = PITCH.x + PITCH.w + GOAL_DEPTH - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.45;
  }

  // Goal posts: a ball hitting a post bounces off it.
  for (const postY of [cy - GOAL_HALF, cy + GOAL_HALF]) {
    for (const postX of [PITCH.x, PITCH.x + PITCH.w]) {
      const dx = ball.x - postX;
      const dy = ball.y - postY;
      const d = Math.hypot(dx, dy);
      if (d < BALL_RADIUS + 3 && d > 0.01) {
        ball.x = postX + (dx / d) * (BALL_RADIUS + 3);
        ball.y = postY + (dy / d) * (BALL_RADIUS + 3);
        const dot = (ball.vx * dx + ball.vy * dy) / d;
        if (dot < 0) {
          ball.vx -= 2 * dot * (dx / d);
          ball.vy -= 2 * dot * (dy / d);
          ball.vx *= 0.7;
          ball.vy *= 0.7;
        }
      }
    }
  }

  // Side lines: bounce back in play; the match layer decides restarts.
  if (ball.y - BALL_RADIUS < PITCH.y) {
    ball.y = PITCH.y + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.4;
    return 'out';
  }
  if (ball.y + BALL_RADIUS > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.4;
    return 'out';
  }
  // Behind the goal line but outside the mouth: bounce off the back netting.
  if (ball.x < PITCH.x && !inMouth) {
    ball.x = PITCH.x;
    ball.vx = Math.abs(ball.vx) * 0.4;
    return 'out';
  }
  if (ball.x > PITCH.x + PITCH.w && !inMouth) {
    ball.x = PITCH.x + PITCH.w;
    ball.vx = -Math.abs(ball.vx) * 0.4;
    return 'out';
  }
  return null;
}

export function keepPlayerOnPitch(p, margin = 6) {
  p.x = clamp(p.x, PITCH.x - GOAL_DEPTH + margin, PITCH.x + PITCH.w + GOAL_DEPTH - margin);
  p.y = clamp(p.y, PITCH.y + margin, PITCH.y + PITCH.h - margin);
}
