// config.js — every tunable number for Striker Bay Soccer lives here.
// One job: constants. No logic, no drawing, no input.

export const CANVAS_W = 960;
export const CANVAS_H = 640;

// The pitch sits below the scoreboard bar and inside the crowd stands.
export const PITCH = { x: 34, y: 74, w: 892, h: 532 };
export const GOAL_HALF = 46; // half the width of a goal mouth, in pixels
export const GOAL_DEPTH = 16;
export const CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

// A 3-minute real match is shown as a full 90-minute game.
export const MATCH_REAL_SECONDS = 180;
export const MATCH_SHOWN_MINUTES = 90;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 7;
export const CROSSBAR_Z = 26; // ball height (z) under which a goal counts

export const WALK_SPEED = 150;
export const SPRINT_SPEED = 212;
export const SPRINT_DRAIN = 26; // stamina per second while sprinting
export const STAMINA_REGEN = 13; // stamina per second while not sprinting
export const STAMINA_TIRED_BELOW = 30; // below this, sprinting stops working

export const BALL_FRICTION = 0.62; // exponential damping per second
export const BALL_GRAVITY = 520; // pulls a lifted ball back to the ground
export const PASS_SPEED = 400;
export const SHOT_SPEED = 560;
export const SHOT_LIFT = 150; // upward velocity of a shot, so it rises
export const DRIBBLE_PUSH = 165; // how fast a dribbled ball follows its carrier

export const GOAL_CELEBRATION_SECONDS = 3.0;
export const KICKOFF_PAUSE_SECONDS = 1.1;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Coral Strikers',
    short: 'COR',
    shirt: '#e8443a',
    shirtDark: '#a92a22',
    shorts: '#ffffff',
    socks: '#e8443a',
    accent: '#ffd23e',
  },
  away: {
    key: 'away',
    name: 'Azure Rovers',
    short: 'AZR',
    shirt: '#2f6fd0',
    shirtDark: '#1d4a94',
    shorts: '#101820',
    socks: '#2f6fd0',
    accent: '#7fe3ff',
  },
};

// Original squad names, invented for this game.
export const SQUADS = {
  home: ['R. Marlowe', 'T. Finch', 'K. Osei', 'D. Halvorsen', 'J. Park'],
  away: ['L. Voss', 'M. Duarte', 'S. Ibarra', 'N. Kessler', 'A. Novak'],
};

// Home-team formation spots (fractions of the pitch, attack to the right).
export const FORMATION_HOME = [
  { x: 0.06, y: 0.5, role: 'GK' },
  { x: 0.28, y: 0.26, role: 'DF' },
  { x: 0.28, y: 0.74, role: 'DF' },
  { x: 0.5, y: 0.5, role: 'MF' },
  { x: 0.68, y: 0.5, role: 'FW' },
];
// Away team mirrors it and attacks to the left.
export const FORMATION_AWAY = [
  { x: 0.94, y: 0.5, role: 'GK' },
  { x: 0.72, y: 0.26, role: 'DF' },
  { x: 0.72, y: 0.74, role: 'DF' },
  { x: 0.5, y: 0.5, role: 'MF' },
  { x: 0.32, y: 0.5, role: 'FW' },
];

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
