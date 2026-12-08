// match.js — the match itself: phases, possession, goals, restarts and stats.
// It owns the state machine; rendering and input are separate modules.

import {
  CENTER,
  GOAL_CELEBRATION_SECONDS,
  KICKOFF_PAUSE_SECONDS,
  MATCH_REAL_SECONDS,
  PASS_SPEED,
  PITCH,
  SHOT_LIFT,
  SHOT_SPEED,
} from './config.js';
import { makeBall, placeBall, kickBall, stepBall, ballSpeed } from './physics.js';
import { makeSquads, resetPositions, steerPlayer, dribbleBall, nearestToBall } from './players.js';
import { steerAiPlayer, choosePassTarget, shouldShootAi, shouldPassAi, aimAtGoal } from './ai.js';
import { readMoveVector, isSprinting, consumeAction, consumeClick } from './input.js';
import { playWhistle, playKick, playPass, playCheer, playPost } from './audio.js';

export function makeMatch() {
  const match = {
    phase: 'menu', // menu | kickoff | play | goal | fulltime | paused
    prevPhase: 'play',
    players: makeSquads(),
    ball: makeBall(),
    controlled: null,
    score: { home: 0, away: 0 },
    elapsed: 0,
    phaseTime: 0,
    goalScorer: 'home',
    lastGoalTeam: null,
    kickoffTeam: 'home',
    excitement: 0,
    paused: false,
    stats: {
      shots: { home: 0, away: 0 },
      passes: { home: 0, away: 0 },
      possession: { home: 50, away: 50 },
      possessionTime: { home: 0, away: 0 },
    },
    message: '',
    demo: false, // when true, both teams are AI-driven (attract mode / screenshots)
  };
  placeBall(match.ball, CENTER.x, CENTER.y);
  match.controlled = match.players.find((p) => p.team === 'home' && p.role === 'FW');
  return match;
}

export function startMatch(match) {
  match.score = { home: 0, away: 0 };
  match.elapsed = 0;
  match.stats = {
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    possession: { home: 50, away: 50 },
    possessionTime: { home: 0, away: 0 },
  };
  match.kickoffTeam = 'home';
  resetPositions(match.players, 'home');
  placeBall(match.ball, CENTER.x, CENTER.y);
  match.phase = 'kickoff';
  match.phaseTime = 0;
  match.message = 'Kick off!';
  selectNearest(match);
  playWhistle(1);
}

function selectNearest(match) {
  const c = nearestToBall(match.players, match.ball, 'home');
  if (c && c.role !== 'GK') match.controlled = c;
}

function awardGoal(match, teamKey) {
  match.score[teamKey] += 1;
  match.goalScorer = teamKey;
  match.lastGoalTeam = teamKey;
  match.phase = 'goal';
  match.phaseTime = 0;
  match.excitement = 1;
  playCheer();
  playWhistle(1);
}

function restartKickoff(match, teamKey) {
  match.kickoffTeam = teamKey;
  resetPositions(match.players, teamKey);
  placeBall(match.ball, CENTER.x, CENTER.y);
  match.phase = 'kickoff';
  match.phaseTime = 0;
  match.message = teamKey === 'home' ? 'Coral Strikers to kick off' : 'Azure Rovers to kick off';
  selectNearest(match);
}

function endMatch(match) {
  match.phase = 'fulltime';
  match.phaseTime = 0;
  playWhistle(3);
}

// Who, if anyone, is currently in control of the ball?
export function findCarrier(match) {
  const ball = match.ball;
  if (ball.z > 14 || ballSpeed(ball) > 260) return null;
  let best = null;
  let bestD = Infinity;
  for (const p of match.players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return bestD < 20 ? best : null;
}

function doPass(match, passer) {
  const target = choosePassTarget(passer, match.players);
  if (!target) return false;
  const leadX = target.x + target.faceX * 24;
  const leadY = target.y + target.faceY * 24;
  kickBall(match.ball, leadX, leadY, PASS_SPEED, 12);
  match.stats.passes[passer.team] += 1;
  playPass();
  return true;
}

function doShoot(match, shooter) {
  const aim = aimAtGoal(shooter);
  kickBall(match.ball, aim.x, aim.y, SHOT_SPEED, SHOT_LIFT);
  match.stats.shots[shooter.team] += 1;
  playKick(1);
}

function doClickPass(match, click) {
  const carrier = findCarrier(match);
  if (!carrier || carrier.team !== 'home' || match.controlled !== carrier) return;
  kickBall(match.ball, click.x, click.y, PASS_SPEED, 10);
  match.stats.passes.home += 1;
  playPass();
}

export function updateMatch(match, dt) {
  match.phaseTime += dt;
  match.excitement = Math.max(0, match.excitement - dt * 0.45);

  if (match.phase === 'menu') {
    // Gentle attract mode behind the menu: the ball rolls at the centre.
    match.ball.x = CENTER.x + Math.sin(match.phaseTime * 0.7) * 30;
    match.ball.y = CENTER.y + Math.cos(match.phaseTime * 0.5) * 18;
    if (consumeAction('start')) startMatch(match);
    return;
  }

  if (consumeAction('pause')) {
    match.paused = !match.paused;
    if (match.paused) {
      match.prevPhase = match.phase;
      match.phase = 'paused';
    } else {
      match.phase = match.prevPhase;
    }
    return;
  }
  if (match.phase === 'paused') {
    if (consumeAction('restart')) startMatch(match);
    return;
  }

  if (consumeAction('restart')) {
    startMatch(match);
    return;
  }

  if (match.phase === 'fulltime') return;

  if (match.phase === 'goal') {
    if (match.phaseTime >= GOAL_CELEBRATION_SECONDS) {
      restartKickoff(match, match.goalScorer === 'home' ? 'away' : 'home');
    }
    return;
  }

  if (match.phase === 'kickoff') {
    if (match.phaseTime >= KICKOFF_PAUSE_SECONDS) {
      match.phase = 'play';
      match.phaseTime = 0;
      // The kickoff taker taps the ball backwards to start play.
      const taker = match.players.find((p) => p.team === match.kickoffTeam && p.role === 'FW');
      if (taker) {
        const mate = match.players.find((p) => p.team === match.kickoffTeam && p.role === 'MF');
        if (mate) kickBall(match.ball, mate.x, mate.y, PASS_SPEED * 0.7, 0);
      }
    }
    return;
  }

  // ---- phase === 'play' ----
  match.elapsed += dt;
  const carrier = findCarrier(match);

  // Possession clock for the stats screen.
  if (carrier) match.stats.possessionTime[carrier.team] += dt;
  const totalPoss = match.stats.possessionTime.home + match.stats.possessionTime.away;
  if (totalPoss > 1) {
    match.stats.possession.home = Math.round((match.stats.possessionTime.home / totalPoss) * 100);
    match.stats.possession.away = 100 - match.stats.possession.home;
  }

  // Human control: steer the selected player, switch, pass, shoot.
  const ctrl = match.controlled;
  if (ctrl && !match.demo) {
    const mv = readMoveVector();
    steerPlayer(ctrl, mv.x, mv.y, dt, isSprinting());
    if (consumeAction('switch')) selectNearest(match);
    if (carrier === ctrl) {
      if (consumeAction('pass')) doPass(match, ctrl);
      else if (consumeAction('shoot')) doShoot(match, ctrl);
    }
    const click = consumeClick();
    if (click) doClickPass(match, click);
  } else {
    consumeClick();
  }

  // Auto-switch: when the ball changes hands, control jumps to the nearest mate.
  if (carrier && carrier.team === 'home' && !match.demo) {
    if (match.controlled !== carrier && ballSpeed(match.ball) < 120) {
      const near = nearestToBall(match.players, match.ball, 'home');
      if (near && near.role !== 'GK' && near !== match.controlled) match.controlled = near;
    }
  }

  // AI steers everyone except the human-controlled player.
  for (const p of match.players) {
    if (p === ctrl && !match.demo) continue;
    steerAiPlayer(p, match.players, match.ball, carrier, dt);
  }

  // AI ball carriers decide to pass or shoot.
  if (carrier && (carrier.team === 'away' || match.demo)) {
    if (shouldShootAi(carrier, match.ball, match.players)) {
      doShoot(match, carrier);
    } else if (shouldPassAi(carrier, match.players, match.ball)) {
      doPass(match, carrier);
    }
  }

  // Tackles: a defender close to the carrier pokes the ball loose.
  if (carrier) {
    for (const p of match.players) {
      if (p.team === carrier.team || p.tackleCooldown > 0) continue;
      const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
      if (d < 16 && ballSpeed(match.ball) < 200) {
        const dir = Math.atan2(match.ball.y - p.y, match.ball.x - p.x);
        kickBall(match.ball, match.ball.x + Math.cos(dir) * 60, match.ball.y + Math.sin(dir) * 60, 240, 20);
        p.tackleCooldown = 1.2;
        playKick(0.5);
        break;
      }
    }
  }

  // The carrier dribbles the ball along.
  const carrierNow = findCarrier(match);
  if (carrierNow) dribbleBall(carrierNow, match.ball, dt);

  const event = stepBall(match.ball, dt);
  if (event === 'goal-home') awardGoal(match, 'home');
  else if (event === 'goal-away') awardGoal(match, 'away');
  else if (event === 'out') {
    // Ball out of play: the other team restarts from the spot.
    const team = match.ball.lastTouch === 'home' ? 'away' : 'home';
    const bx = Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.w - 30, match.ball.x));
    const by = Math.max(PITCH.y + 30, Math.min(PITCH.y + PITCH.h - 30, match.ball.y));
    placeBall(match.ball, bx, by);
    playWhistle(1);
    // An outfield player takes the restart, never the keeper.
    const taker =
      nearestToBall(
        match.players.filter((p) => p.team === team && p.role !== 'GK'),
        match.ball,
      ) ?? nearestToBall(match.players, match.ball, team);
    if (taker) {
      taker.x = bx + (team === 'home' ? -24 : 24);
      taker.y = by;
    }
    match.message = 'Ball out — restart';
  }

  // Full time.
  if (match.elapsed >= MATCH_REAL_SECONDS) {
    endMatch(match);
  }
}
