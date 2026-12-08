// ai.js — the brains: opponents press, pass and shoot; teammates support.
// Decisions only; the legs (movement) live in players.js.

import { PITCH, WALK_SPEED, clamp, dist } from './config.js';
import { moveToward, nearestToBall } from './players.js';

function goalTargetX(teamKey) {
  return teamKey === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

function goalCentreY() {
  return PITCH.y + PITCH.h / 2;
}

// Pick the best pass receiver: a teammate ahead of the passer, in space.
export function choosePassTarget(passer, players) {
  const mates = players.filter((p) => p.team === passer.team && p !== passer);
  let best = null;
  let bestScore = -Infinity;
  const attackDir = passer.team === 'home' ? 1 : -1;
  for (const m of mates) {
    const forward = (m.x - passer.x) * attackDir;
    const d = dist(passer.x, passer.y, m.x, m.y);
    if (d < 30 || d > 420) continue;
    let space = 0;
    for (const opp of players) {
      if (opp.team !== passer.team) space += dist(m.x, m.y, opp.x, opp.y);
    }
    const score = forward * 1.4 + space * 0.12 - d * 0.35;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

// Where a player should stand when their team does NOT have the ball.
function defensiveSpot(p, ball, players) {
  const ownGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const gy = goalCentreY();
  if (p.role === 'GK') {
    return { x: ownGoalX + (p.team === 'home' ? 26 : -26), y: gy + (ball.y - gy) * 0.28 };
  }
  // Goal-side of the ball, between the ball and our own goal.
  const t = 0.45;
  return {
    x: ball.x + (ownGoalX - ball.x) * t + (p.homeX - ball.x) * 0.12,
    y: ball.y + (gy - ball.y) * t * 0.4 + (p.homeY - ball.y) * 0.12,
  };
}

// Where a player should stand when their team HAS the ball (not the carrier).
function attackingSpot(p, ball) {
  const attackDir = p.team === 'home' ? 1 : -1;
  const push = clamp((ball.x - (PITCH.x + PITCH.w / 2)) * attackDir, -140, 170);
  return {
    x: clamp(p.homeX + push * 0.75 + attackDir * 30, PITCH.x + 20, PITCH.x + PITCH.w - 20),
    y: clamp(p.homeY + (ball.y - p.homeY) * 0.18, PITCH.y + 24, PITCH.y + PITCH.h - 24),
  };
}

// Steer one AI player for a frame. `carrier` is the player holding the ball (or null).
export function steerAiPlayer(p, players, ball, carrier, dt) {
  const myTeamHasBall = carrier && carrier.team === p.team;
  const iAmCarrier = carrier === p;

  if (p.role === 'GK') {
    const spot = defensiveSpot(p, ball, players);
    // A keeper rushes out at a slow loose ball near the box.
    const ownGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
    const nearGoal = Math.abs(ball.x - ownGoalX) < 170 && ball.z === 0;
    const ballLoose = !carrier && nearGoal;
    if (ballLoose) {
      moveToward(p, ball.x, ball.y, WALK_SPEED * 1.05, dt, false);
    } else {
      moveToward(p, spot.x, spot.y, WALK_SPEED * 0.9, dt, false);
    }
    return;
  }

  if (iAmCarrier) {
    // Dribble upfield, veering away from the nearest opponent.
    const attackDir = p.team === 'home' ? 1 : -1;
    let tx = p.x + attackDir * 120;
    let ty = p.y;
    let nearestOpp = null;
    let nearestD = Infinity;
    for (const opp of players) {
      if (opp.team === p.team) continue;
      const d = dist(p.x, p.y, opp.x, opp.y);
      if (d < nearestD) {
        nearestD = d;
        nearestOpp = opp;
      }
    }
    if (nearestOpp && nearestD < 70) {
      ty += (p.y - nearestOpp.y) * 1.2;
      tx += attackDir * 40;
    }
    ty = clamp(ty, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    moveToward(p, tx, ty, WALK_SPEED * 0.92, dt, nearestD > 120);
    return;
  }

  if (myTeamHasBall) {
    // A loose ball rolling toward this player: go and meet it, don't wait.
    if (!carrier && ball.z === 0) {
      const closing =
        (ball.x - p.x) * (ball.vx || 0) + (ball.y - p.y) * (ball.vy || 0) > 0;
      const dBall = dist(p.x, p.y, ball.x, ball.y);
      if (closing && dBall < 190) {
        const t = Math.min(0.6, dBall / Math.max(60, Math.hypot(ball.vx, ball.vy)));
        moveToward(p, ball.x + ball.vx * t, ball.y + ball.vy * t, WALK_SPEED * 1.1, dt, false);
        return;
      }
    }
    const spot = attackingSpot(p, ball);
    moveToward(p, spot.x, spot.y, WALK_SPEED * 0.85, dt, false);
    return;
  }

  // Defending: the closest outfield player presses the carrier, the rest hold shape.
  const closest = nearestToBall(
    players.filter((q) => q.team === p.team && q.role !== 'GK'),
    ball,
  );
  if (closest === p) {
    const sprint = dist(p.x, p.y, ball.x, ball.y) > 60;
    moveToward(p, ball.x, ball.y, WALK_SPEED * 1.08, dt, sprint);
  } else {
    const spot = defensiveSpot(p, ball, players);
    moveToward(p, spot.x, spot.y, WALK_SPEED * 0.9, dt, false);
  }
}

// Should the AI carrier shoot? True when close to goal with a lane.
export function shouldShootAi(p, ball, players) {
  const gx = goalTargetX(p.team);
  const d = dist(ball.x, ball.y, gx, goalCentreY());
  if (d > 300) return false;
  let blocked = 0;
  for (const opp of players) {
    if (opp.team === p.team) continue;
    const between =
      (opp.x - ball.x) * (gx - ball.x) > 0 &&
      Math.abs(opp.x - ball.x) < Math.abs(gx - ball.x);
    if (between && Math.abs(opp.y - ball.y) < 34) blocked += 1;
  }
  return blocked === 0 || d < 170;
}

// Should the AI carrier pass? True when pressed hard or a mate is wide open.
export function shouldPassAi(p, players, ball) {
  let pressure = 0;
  for (const opp of players) {
    if (opp.team !== p.team && dist(p.x, p.y, opp.x, opp.y) < 46) pressure += 1;
  }
  if (pressure >= 2) return true;
  const target = choosePassTarget(p, players);
  if (!target) return false;
  let open = true;
  for (const opp of players) {
    if (opp.team !== p.team && dist(target.x, target.y, opp.x, opp.y) < 42) open = false;
  }
  return open && Math.random() < 0.25;
}

export function aimAtGoal(p, jitter = 26) {
  const gx = goalTargetX(p.team);
  const gy = goalCentreY() + (Math.random() * 2 - 1) * jitter;
  return { x: gx, y: gy };
}
