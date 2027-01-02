export function clip(val: number, minVal: number, maxVal: number): number {
  return Math.max(minVal, Math.min(maxVal, val));
}

/**
 * Converts cricket overs notation (e.g. 12.3 = 12 overs, 3 balls) into true decimal overs (12.5).
 */
export function cricketOversToDecimal(overs: number): number {
  if (!Number.isFinite(overs) || overs <= 0) return 0;
  const whole = Math.floor(overs);
  const balls = Math.round((overs - whole) * 10);
  if (balls >= 6) return whole + balls / 10; // already decimal
  return whole + balls / 6;
}

/**
 * Converts decimal overs (e.g. 46.33) into cricket notation string (e.g. "46.2").
 */
export function decimalOversToCricketString(decOvers: number): string {
  const clamped = clip(decOvers, 0, 50);
  const whole = Math.floor(clamped);
  const balls = Math.round((clamped - whole) * 6);
  if (balls >= 6) return `${Math.min(50, whole + 1)}.0`;
  return `${whole}.${balls}`;
}

export function cricketOversToBalls(overs: number): number {
  const whole = Math.floor(Math.max(0, overs));
  const rawBalls = Math.round((overs - whole) * 10);
  const balls = rawBalls >= 6 ? Math.round((overs - whole) * 6) : rawBalls;
  return whole * 6 + balls;
}

export function formatOversDisplay(overs: number): string {
  const whole = Math.floor(Math.max(0, overs));
  const balls = Math.round((overs - whole) * 10);
  if (balls >= 0 && balls <= 5) return `${whole}.${balls}`;
  return decimalOversToCricketString(overs);
}

// ---------- MODEL A: FIRST-INNINGS PROJECTION (15 STEPS) ----------

export const PAR_CURVE: Record<number, number> = {
  0: 0,
  1: 4.0, 2: 8.8, 3: 14.6, 4: 20.6, 5: 26.7, 6: 33.2, 7: 39.8, 8: 45.7, 9: 51.8, 10: 57.9,
  11: 63.7, 12: 69.1, 13: 73.9, 14: 79.6, 15: 84.3, 16: 89.2, 17: 95.0, 18: 100.3, 19: 105.5, 20: 110.0,
  21: 116.1, 22: 121.2, 23: 127.3, 24: 132.4, 25: 137.8, 26: 142.6, 27: 148.6, 28: 154.0, 29: 160.4, 30: 165.9,
  31: 171.8, 32: 177.6, 33: 184.2, 34: 190.3, 35: 196.0, 36: 202.7, 37: 208.2, 38: 214.9, 39: 220.5, 40: 227.4,
  41: 234.4, 42: 240.5, 43: 248.3, 44: 256.4, 45: 263.3, 46: 271.4, 47: 279.4, 48: 288.8, 49: 300.5, 50: 309.2,
};

export function getParAtOver(n: number): number {
  const clamped = clip(n, 0, 50);
  const low = Math.floor(clamped);
  const high = Math.min(50, Math.ceil(clamped));
  if (low === high) return PAR_CURVE[low] ?? 0;
  const frac = clamped - low;
  return PAR_CURVE[low] + (PAR_CURVE[high] - PAR_CURVE[low]) * frac;
}

const CAP_A: Record<number, number> = {
  5: 20,
  6: 15,
  7: 10,
  8: 5,
  9: 3,
  10: 0,
};

const WKF: Record<number, number> = {
  0: 1.0,
  1: 1.0,
  2: 1.0,
  3: 0.892,
  4: 0.855,
  5: 0.908,
  6: 0.88,
  7: 0.669,
  8: 0.663,
  9: 0.452,
  10: 0.0,
};

const VENUE_AVERAGES: Record<string, [number, number, number, number, number]> = {
  'arun jaitley': [55, 118, 187, 261, 369],
  delhi: [55, 118, 187, 261, 369],
  ekana: [47, 94, 147, 196, 253],
  lucknow: [47, 94, 147, 196, 253],
  'eden gardens': [53, 97, 141, 196, 262],
  kolkata: [53, 97, 141, 196, 262],
  dharamsala: [61, 119, 172, 253, 318],
  dharamshala: [61, 119, 172, 253, 318],
  chinnaswamy: [74, 123, 178, 240, 301],
  bengaluru: [74, 123, 178, 240, 301],
  bangalore: [74, 123, 178, 240, 301],
  chepauk: [49, 93, 141, 190, 238],
  chennai: [49, 93, 141, 190, 238],
  'mca, pune': [60, 112, 164, 220, 314],
  pune: [60, 112, 164, 220, 314],
  'narendra modi': [57, 108, 157, 207, 250],
  ahmedabad: [57, 108, 157, 207, 250],
  'rajiv gandhi': [55, 110, 190, 249, 317],
  hyderabad: [55, 110, 190, 249, 317],
  wankhede: [62, 124, 191, 261, 384],
  mumbai: [62, 124, 191, 261, 384],
};

const TOUR_AVERAGES: [number, number, number, number, number] = [57.9, 110.0, 165.9, 226.4, 298.9];
const PK_BUCKETS: [number, number, number, number, number] = [0.06, 0.20, 0.19, 1.12, 1.15];

function findVenueAverages(venue: string): [number, number, number, number, number] | null {
  const lower = venue.toLowerCase();
  for (const [key, avg] of Object.entries(VENUE_AVERAGES)) {
    if (lower.includes(key)) return avg;
  }
  return null;
}

export interface ModelAInput {
  overs: number; // cricket overs e.g. 17.0 or 17.3
  runs: number; // S
  wickets: number; // W (0..10)
  scoreAt10?: number; // S10
  venue?: string;
  battingIndex?: number; // BI (default 1.0)
  bowlingIndex?: number; // BOI (default 1.0)
  runsLast3Overs?: number; // total runs in last 3 overs (divided by 3 -> L3)
}

export interface ModelAResult {
  projectedScore: number;
  rawProjected: number;
  parAtCurrent: number;
  pmv: number;
  ppv: number;
}

export function calculateModelA(input: ModelAInput): ModelAResult | null {
  const N = cricketOversToDecimal(input.overs);
  const S = input.runs;
  const W = clip(Math.round(input.wickets), 0, 10);

  // Model A returns nothing for N < 5
  if (N < 5) return null;

  // All out -> final score equals current score
  if (W >= 10 || N >= 50) {
    return {
      projectedScore: Math.round(S),
      rawProjected: S,
      parAtCurrent: getParAtOver(N),
      pmv: 1.0,
      ppv: 1.0,
    };
  }

  // Step 1: base = PAR(N)
  const base = Math.max(1, getParAtOver(N));

  // Step 2: rem = 50 - N; if W >= 5: rem = min(rem, CAP_A[W])
  let rem = 50 - N;
  if (W >= 5) {
    rem = Math.min(rem, CAP_A[W] ?? 0);
  }

  // Step 3: parrem = PAR(min(N + rem, 50)) - PAR(N)
  const parrem = Math.max(0, getParAtOver(Math.min(N + rem, 50)) - getParAtOver(N));

  // Step 4: R = clip(S / base, 0.60, 1.059)
  const R = clip(S / base, 0.60, 1.059);

  // Step 5: g = 1 - 0.80 * min(50 - N, 45) / 45; Rf = 1 + (R - 1) * g
  const g = 1 - (0.80 * Math.min(50 - N, 45)) / 45;
  const Rf = 1 + (R - 1) * g;

  // Step 6: rate = Rf * parrem / rem (0 if rem = 0)
  const rate = rem === 0 ? 0 : (Rf * parrem) / rem;

  // Step 7: venue pitch multiplier pmv
  let bucketIndex = 4;
  if (N <= 10) bucketIndex = 0;
  else if (N <= 20) bucketIndex = 1;
  else if (N <= 30) bucketIndex = 2;
  else if (N <= 40) bucketIndex = 3;

  let pmv = 1.0;
  const venueAvg = input.venue ? findVenueAverages(input.venue) : null;
  if (venueAvg) {
    const pmB = clip(Math.pow(venueAvg[bucketIndex] / TOUR_AVERAGES[bucketIndex], 0.75), 0.90, 1.10);
    const pkB = PK_BUCKETS[bucketIndex];
    pmv = 1 + pkB * (pmB - 1);
  }

  // Step 8: powerplay factor ppv
  const s10 = N < 10 ? S : (input.scoreAt10 ?? S * (10 / N));
  const rr = s10 / 10;
  const ppv = rr <= 4.003 ? 1 : Math.max(0.90, 1 - (0.25 * (rr - 4.003)) / 5);

  // Step 9: P = S + rate * rem * WKF[W] * pmv * ppv
  const wkf = WKF[W] ?? 1.0;
  let P = S + rate * rem * wkf * pmv * ppv;

  // Step 10: Batting Index adjustment
  const bi = input.battingIndex && input.battingIndex > 0 ? input.battingIndex : 1.0;
  P = S + (P - S) * Math.pow(bi, 0.25);

  // Step 11: Bowling Index adjustment
  const boi = input.bowlingIndex && input.bowlingIndex > 0 ? input.bowlingIndex : 1.0;
  P = S + (P - S) * Math.pow(boi, 0.20);

  // Step 12: if N <= 10: P = 299 + 0.39 * (P - 299)
  if (N <= 10) {
    P = 299 + 0.39 * (P - 299);
  }

  // Step 13: if N >= 41: P = S + 0.95 * (P - S) + 0.05 * L3 * (50 - N)
  if (N >= 41) {
    const l3 =
      input.runsLast3Overs !== undefined
        ? input.runsLast3Overs / 3
        : (S / N);
    P = S + 0.95 * (P - S) + 0.05 * l3 * (50 - N);
  }

  // Step 14: if N >= 41: P = S + 1.25 * (P - S)
  if (N >= 41) {
    P = S + 1.25 * (P - S);
  }

  // Step 15: if N >= 45: P = S + 1.02 * (P - S)
  if (N >= 45) {
    P = S + 1.02 * (P - S);
  }

  // Never project below runs already scored
  const finalRaw = Math.max(S, P);

  return {
    projectedScore: Math.round(finalRaw),
    rawProjected: finalRaw,
    parAtCurrent: base,
    pmv,
    ppv,
  };
}

// ---------- MODEL B: THE CHASE (WINNER PREDICTION) ----------

const CAP_B: Record<number, number | null> = {
  0: null,
  1: 31,
  2: 31,
  3: 30,
  4: 28,
  5: 21,
  6: 19,
  7: 10,
  8: 8,
  9: 2,
  10: 0,
};

const K_B: Record<number, number> = {
  0: 1.046,
  1: 1.152,
  2: 1.139,
  3: 1.125,
  4: 1.103,
  5: 1.139,
  6: 1.101,
  7: 1.327,
  8: 1.065,
  9: 1.440,
  10: 0,
};

export interface ModelBInput {
  overs: number; // cricket overs e.g. 12.0 or 12.4
  runs: number; // X
  wickets: number; // W
  target: number;
  battingFirstTeam: string;
  chasingTeam: string;
}

export interface ModelBResult {
  projectedTotal: number; // T
  decision: 'chase_wins' | 'defend_wins' | 'tie';
  winnerText: string; // e.g. "AUSTRALIA WINS" / "INDIA WINS" / "TIE"
  zone: 'DANGER ZONE' | 'SAFE ZONE';
  zoneColor: '#ff2d2d' | '#2ecc40';
  crr: number;
  rrr: number;
  winningOver: string | null; // e.g. "46.2" (shown only when T > target)
  runsNeeded: number;
  ballsRemaining: number;
}

export function calculateModelB(input: ModelBInput): ModelBResult {
  const N = cricketOversToDecimal(input.overs);
  const X = input.runs;
  const W = clip(Math.round(input.wickets), 0, 10);
  const target = input.target;

  const ballsBowled = cricketOversToBalls(input.overs);
  const ballsRemaining = Math.max(0, 300 - ballsBowled);
  const oversRemaining = Math.max(0, 50 - N);
  const runsNeeded = Math.max(0, target - X);

  const crr = N > 0 ? X / N : 0;
  const rrr = oversRemaining > 0 ? runsNeeded / oversRemaining : 0;

  // Finished chase check
  let T = X;
  if (X >= target) {
    T = X + runsNeeded + 10; // clearly won
    return {
      projectedTotal: X,
      decision: 'chase_wins',
      winnerText: `${input.chasingTeam.toUpperCase()} WINS`,
      zone: 'SAFE ZONE',
      zoneColor: '#2ecc40',
      crr,
      rrr: 0,
      winningOver: formatOversDisplay(input.overs),
      runsNeeded: 0,
      ballsRemaining,
    };
  }

  if (W >= 10 || oversRemaining <= 0) {
    const decision = X === target - 1 ? 'tie' : 'defend_wins';
    return {
      projectedTotal: X,
      decision,
      winnerText: decision === 'tie' ? 'TIE' : `${input.battingFirstTeam.toUpperCase()} WINS`,
      zone: Math.abs(X - target) <= 5 ? 'DANGER ZONE' : 'SAFE ZONE',
      zoneColor: Math.abs(X - target) <= 5 ? '#ff2d2d' : '#2ecc40',
      crr,
      rrr,
      winningOver: null,
      runsNeeded,
      ballsRemaining,
    };
  }

  const capVal = CAP_B[W];
  const effectiveRem = capVal === null ? oversRemaining : Math.min(oversRemaining, capVal);
  const kVal = K_B[W] ?? 1.0;

  T = X + crr * effectiveRem * kVal;

  const diff = T - target;
  let decision: 'chase_wins' | 'defend_wins' | 'tie' = 'tie';
  let winnerText = 'TIE';
  if (Math.abs(diff) < 0.05) {
    decision = 'tie';
    winnerText = 'TIE';
  } else if (diff > 0) {
    decision = 'chase_wins';
    winnerText = `${input.chasingTeam.toUpperCase()} WINS`;
  } else {
    decision = 'defend_wins';
    winnerText = `${input.battingFirstTeam.toUpperCase()} WINS`;
  }

  const isDanger = Math.abs(T - target) <= 5;
  const zone: 'DANGER ZONE' | 'SAFE ZONE' = isDanger ? 'DANGER ZONE' : 'SAFE ZONE';
  const zoneColor: '#ff2d2d' | '#2ecc40' = isDanger ? '#ff2d2d' : '#2ecc40';

  // Winning over calculation (only when T > target and N >= 5)
  let winningOver: string | null = null;
  if (decision === 'chase_wins' && N >= 5 && crr > 0) {
    let wOver = 50;
    if (N <= 40) {
      const R = clip(rrr / crr, 0.3, 2.0);
      const kWin = clip(0.75 + 0.31 * R + 0.18 * (W / 9), 0.2, 3.0);
      wOver = N + (target - X) / (crr * kWin);
    } else {
      const denom = (0.329 * crr + 0.671 * rrr) * 1.219;
      wOver = denom > 0 ? N + (target - X) / denom : 50;
    }
    wOver = Math.min(50, Math.max(N, wOver));
    winningOver = decimalOversToCricketString(wOver);
  }

  return {
    projectedTotal: T,
    decision,
    winnerText,
    zone,
    zoneColor,
    crr,
    rrr,
    winningOver,
    runsNeeded,
    ballsRemaining,
  };
}

/**
 * Estimates the chasing team's win probability (0..100%) from Model B's projected total vs target.
 * Exactly 50% on a tie; scales smoothly above/below 50% based on (projectedTotal - target).
 */
export function calculateChaseSuccessPercent(
  modelB: ModelBResult,
  target: number,
  isFinished = false,
): number {
  if (modelB.runsNeeded <= 0) return 100;
  if (isFinished) {
    if (modelB.decision === 'tie') return 50;
    return modelB.decision === 'chase_wins' ? 100 : 0;
  }
  const diff = modelB.projectedTotal - target;
  if (Math.abs(diff) < 0.05) return 50;
  const prob = 100 / (1 + Math.exp(-diff / 18));
  return clip(Math.round(prob), 1, 99);
}

export function formatOrdinal(n: number): string {
  const abs = Math.floor(Math.abs(n));
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${abs}th`;
  switch (abs % 10) {
    case 1:
      return `${abs}st`;
    case 2:
      return `${abs}nd`;
    case 3:
      return `${abs}rd`;
    default:
      return `${abs}th`;
  }
}
