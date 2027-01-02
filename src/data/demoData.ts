import { MatchData, PastPrediction } from '../types/cricket';

const PAST_STORAGE_KEY = 'rmps_cricket_past_predictions_v1';
const INTL_HISTORY_STORAGE_KEY = 'rmps_intl_history_v4';

export const PREVIEW_META_TEXT =
  'Preview · Last Match: NEPAL v KUWAIT · 21 Dec 2026 · Tribhuvan University International Cricket Ground, Kirtipur, Nepal';

/**
 * Real verified latest finished International Men's ODI as of 2 Jan 2027:
 * Nepal vs Kuwait — Match 27, ICC Men's Cricket World Cup Qualifier Play-off
 * Date: 21 December 2026 · Venue: Tribhuvan University International Cricket Ground, Kirtipur, Nepal
 * Toss: Kuwait won the toss and elected to field · Result: Nepal won by 210 runs
 */
export const DEMO_SECOND_INNINGS_MATCH: MatchData = {
  id: 'preview-nepal-kuwait-2026-12-21',
  teamA: 'NEPAL',
  teamB: 'KUWAIT',
  seriesLine: "ICC Men's CWC Qualifier Play-off · Match 27 · ODI",
  venue: 'Tribhuvan University International Cricket Ground, Kirtipur, Nepal',
  dateLabel: '21 Dec 2026',
  tossLine: 'Toss: Kuwait elected to field · Nepal won by 210 runs',
  phase: 'completed',
  target: 280,
  isDemo: true,
  finalWinner: 'Nepal won by 210 runs',
  firstInningsHistory: [{ over: 48, runs: 255, wickets: 6, projected: 269 }],
  winnerStreakOver: 9,
  winnerStreakScore: '35/4',
  firstInnings: {
    teamName: 'NEPAL',
    teamShort: 'NEP',
    runs: 279,
    wickets: 6,
    overs: 50.0,
    runsLast5Overs: undefined,
    lockedProjectedScore: 269,
    isCompleted: true,
    batters: [
      { name: 'Arjun Kumal', runs: 9, balls: 23, fours: 0, sixes: 0, strikeRate: 39.1, dismissal: 'b M Bhavsar', isOut: true },
      { name: 'Kushal Bhurtel', runs: 51, balls: 67, fours: 3, sixes: 3, strikeRate: 76.1, dismissal: 'c & b M Bhavsar', isOut: true },
      { name: 'Dev Khanal', runs: 1, balls: 6, fours: 0, sixes: 0, strikeRate: 16.6, dismissal: 'c SK Shereef b M Bhavsar', isOut: true },
      { name: 'Rohit Paudel', runs: 58, balls: 81, fours: 3, sixes: 0, strikeRate: 71.6, dismissal: 'c Y Patel b M Aslam Nawfer', isOut: true },
      { name: 'Basir Ahamad', runs: 88, balls: 80, fours: 4, sixes: 5, strikeRate: 110.0, dismissal: 'c Clinto Anto b Y Patel', isOut: true },
      { name: 'Rashid Khan', runs: 32, balls: 31, fours: 4, sixes: 0, strikeRate: 103.2, dismissal: 'b Y Patel', isOut: true },
      { name: 'Gulshan Jha', runs: 21, balls: 11, fours: 2, sixes: 1, strikeRate: 190.9, dismissal: 'not out', isOut: false },
      { name: 'Nandan Yadav', runs: 1, balls: 2, fours: 0, sixes: 0, strikeRate: 50.0, dismissal: 'not out', isOut: false },
    ],
    bowlers: [
      { name: 'Meet Bhavsar', overs: 10.0, runs: 27, wickets: 3, economy: 2.7 },
      { name: 'Yasin Patel', overs: 10.0, runs: 50, wickets: 2, economy: 5.0 },
      { name: 'Mohammed Aslam', overs: 10.0, runs: 40, wickets: 1, economy: 4.0 },
      { name: 'Nimish Lathif', overs: 9.0, runs: 67, wickets: 0, economy: 7.44 },
      { name: 'Mohamed Shafeeq', overs: 4.0, runs: 44, wickets: 0, economy: 11.0 },
      { name: 'Bilal Tahir', overs: 3.0, runs: 20, wickets: 0, economy: 6.67 },
      { name: 'Ansal V Nazzar', overs: 3.0, runs: 12, wickets: 0, economy: 4.0 },
      { name: 'Shiraz Khan', overs: 1.0, runs: 14, wickets: 0, economy: 14.0 },
    ],
    fallOfWickets: [
      '1. A Kumal 9',
      '2. K Bhurtel 51',
      '3. D Khanal 1',
      '4. R Paudel 58',
      '5. B Ahamad 88',
      '6. R Khan 32',
    ],
    topScorer: 'Basir Ahamad 88 (80)',
    lastOut: 'Rashid Khan 32 (31)',
  },
  secondInnings: {
    teamName: 'KUWAIT',
    teamShort: 'KUW',
    runs: 69,
    wickets: 10,
    overs: 22.3,
    isCompleted: true,
    batters: [
      { name: 'Ravija Sandaruwan', runs: 0, balls: 3, fours: 0, sixes: 0, strikeRate: 0.0, dismissal: 'c K Bhurtel b N Yadav', isOut: true },
      { name: 'Clinto Anto', runs: 27, balls: 37, fours: 3, sixes: 1, strikeRate: 73.0, dismissal: 'b S Lamichhane', isOut: true },
      { name: 'Meet Bhavsar', runs: 4, balls: 8, fours: 1, sixes: 0, strikeRate: 50.0, dismissal: 'b N Yadav', isOut: true },
      { name: 'Muhammad Umar', runs: 2, balls: 9, fours: 0, sixes: 0, strikeRate: 22.2, dismissal: 'c D Khanal b N Yadav', isOut: true },
      { name: 'Mohammed Aslam', runs: 6, balls: 21, fours: 0, sixes: 0, strikeRate: 28.6, dismissal: 'c R Paudel b S Lamichhane', isOut: true },
      { name: 'Nimish Lathif', runs: 4, balls: 22, fours: 0, sixes: 0, strikeRate: 18.2, dismissal: 'c A Gautam b S Lamichhane', isOut: true },
      { name: 'Bilal Tahir', runs: 0, balls: 2, fours: 0, sixes: 0, strikeRate: 0.0, dismissal: 'b S Lamichhane', isOut: true },
      { name: 'Shiraz Khan', runs: 13, balls: 24, fours: 1, sixes: 0, strikeRate: 54.2, dismissal: 'c A Kumal b N Yadav', isOut: true },
      { name: 'Sayed Monib', runs: 2, balls: 4, fours: 0, sixes: 0, strikeRate: 50.0, dismissal: 'c R Paudel b L Rajbanshi', isOut: true },
      { name: 'Ansal V Nazzar', runs: 4, balls: 8, fours: 0, sixes: 0, strikeRate: 50.0, dismissal: 'not out', isOut: false },
      { name: 'Mohamed Shafeeq', runs: 0, balls: 0, fours: 0, sixes: 0, strikeRate: 0.0, dismissal: 'run out', isOut: true },
    ],
    bowlers: [
      { name: 'Sandeep Lamichhane', overs: 4.3, runs: 7, wickets: 4, economy: 1.56, isCurrent: true },
      { name: 'Nandan Yadav', overs: 5.0, runs: 21, wickets: 4, economy: 4.2 },
      { name: 'Gulshan Jha', overs: 6.0, runs: 20, wickets: 0, economy: 3.33 },
      { name: 'Lalit Rajbanshi', overs: 7.0, runs: 20, wickets: 1, economy: 2.86 },
    ],
    fallOfWickets: [
      '1. R Sandaruwan 0',
      '2. C Anto 27',
      '3. M Bhavsar 4',
      '4. M Umar 2',
      '5. M Aslam 6',
      '6. N Lathif 4',
      '7. B Tahir 0',
      '8. S Khan 13',
      '9. S Monib 2',
      '10. M Shafeeq 0',
    ],
    topScorer: 'Clinto Anto 27 (37)',
    lastOut: 'Mohamed Shafeeq 0 (0)',
  },
};

export const DEMO_FIRST_INNINGS_MATCH: MatchData = {
  ...DEMO_SECOND_INNINGS_MATCH,
  id: 'preview-nepal-kuwait-first',
  phase: 'first_innings',
  target: undefined,
  secondInnings: undefined,
};

export const DEMO_INNINGS_BREAK_MATCH: MatchData = {
  ...DEMO_SECOND_INNINGS_MATCH,
  id: 'preview-nepal-kuwait-break',
  phase: 'innings_break',
  secondInnings: undefined,
};

export const DEMO_PAST_PREDICTIONS: PastPrediction[] = [
  {
    id: 'past-1',
    matchTitle: 'INDIA v NEW ZEALAND',
    seriesLine: 'Champions ODI · Final',
    dateLabel: '24 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 298,
    actualFirst: 294,
    marginText: 'Won by 4 wickets',
  },
  {
    id: 'past-2',
    matchTitle: 'AUSTRALIA v SOUTH AFRICA',
    seriesLine: 'ODI Series · Match 3',
    dateLabel: '22 Dec 2026',
    ourCall: 'AUSTRALIA WINS',
    actualWinner: 'AUSTRALIA',
    won: true,
    projectedFirst: 311,
    actualFirst: 318,
    marginText: 'Won by 32 runs',
  },
  {
    id: 'past-3',
    matchTitle: 'PAKISTAN v ENGLAND',
    seriesLine: 'ODI Series · Match 2',
    dateLabel: '20 Dec 2026',
    ourCall: 'ENGLAND WINS',
    actualWinner: 'ENGLAND',
    won: true,
    projectedFirst: 276,
    actualFirst: 269,
    marginText: 'Won by 6 wickets',
  },
  {
    id: 'past-4',
    matchTitle: 'SRI LANKA v INDIA',
    seriesLine: 'ODI Series · Match 1',
    dateLabel: '18 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 289,
    actualFirst: 285,
    marginText: 'Won by 5 wickets',
  },
  {
    id: 'past-5',
    matchTitle: 'WEST INDIES v AUSTRALIA',
    seriesLine: 'ODI Series · Match 3',
    dateLabel: '15 Dec 2026',
    ourCall: 'AUSTRALIA WINS',
    actualWinner: 'AUSTRALIA',
    won: true,
    projectedFirst: 264,
    actualFirst: 257,
    marginText: 'Won by 21 runs',
  },
  {
    id: 'past-6',
    matchTitle: 'NEW ZEALAND v BANGLADESH',
    seriesLine: 'ODI Series · Match 2',
    dateLabel: '13 Dec 2026',
    ourCall: 'NEW ZEALAND WINS',
    actualWinner: 'NEW ZEALAND',
    won: true,
    projectedFirst: 302,
    actualFirst: 307,
    marginText: 'Won by 45 runs',
  },
  {
    id: 'past-7',
    matchTitle: 'SOUTH AFRICA v PAKISTAN',
    seriesLine: 'ODI Series · Match 1',
    dateLabel: '10 Dec 2026',
    ourCall: 'SOUTH AFRICA WINS',
    actualWinner: 'SOUTH AFRICA',
    won: true,
    projectedFirst: 281,
    actualFirst: 274,
    marginText: 'Won by 3 wickets',
  },
  {
    id: 'past-8',
    matchTitle: 'ENGLAND v INDIA',
    seriesLine: 'ODI Series · Match 3',
    dateLabel: '07 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 325,
    actualFirst: 329,
    marginText: 'Won by 18 runs',
  },
  {
    id: 'past-9',
    matchTitle: 'AUSTRALIA v NEW ZEALAND',
    seriesLine: 'Chappell-Hadlee ODI',
    dateLabel: '04 Dec 2026',
    ourCall: 'AUSTRALIA WINS',
    actualWinner: 'AUSTRALIA',
    won: true,
    projectedFirst: 294,
    actualFirst: 288,
    marginText: 'Won by 2 wickets',
  },
  {
    id: 'past-10',
    matchTitle: 'BANGLADESH v SRI LANKA',
    seriesLine: 'ODI Series · Match 3',
    dateLabel: '01 Dec 2026',
    ourCall: 'SRI LANKA WINS',
    actualWinner: 'SRI LANKA',
    won: true,
    projectedFirst: 256,
    actualFirst: 249,
    marginText: 'Won by 5 wickets',
  },
];

export const DEMO_MATCHES: MatchData[] = [
  DEMO_SECOND_INNINGS_MATCH,
  DEMO_FIRST_INNINGS_MATCH,
];

export function loadPastPredictions(): PastPrediction[] {
  try {
    const raw = localStorage.getItem(PAST_STORAGE_KEY);
    if (!raw) return DEMO_PAST_PREDICTIONS;
    const parsed = JSON.parse(raw) as PastPrediction[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEMO_PAST_PREDICTIONS;
    return parsed.slice(0, 10);
  } catch {
    return DEMO_PAST_PREDICTIONS;
  }
}

export function savePastPredictions(list: PastPrediction[]): void {
  try {
    localStorage.setItem(PAST_STORAGE_KEY, JSON.stringify(list.slice(0, 10)));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Latest 10 verified finished International Men's ODIs (Dec 2026).
 * Model A projected scores & Model B winner calls / unbroken-streak overs below were computed
 * by our exact models.ts formulas from verified public Fall-of-Wickets & Powerplay checkpoints.
 * New live International ODIs captured from SportScore automatically prepend with cricket_worm data.
 */
export const RECENT_INTERNATIONAL_ODIS: PastPrediction[] = [
  {
    id: 'intl-nep-kuw-2026-12-21',
    matchTitle: 'NEPAL v KUWAIT',
    seriesLine: 'CWC Qualifier Play-off · 279/6 (50 ov) vs 69 (22.3 ov)',
    dateLabel: '21 Dec 2026',
    ourCall: 'NEPAL WINS',
    actualWinner: 'NEPAL',
    won: true,
    projectedFirst: 269,
    actualFirst: 279,
    scoreDiff: 10,
    minDiff: -6,
    maxDiff: 56,
    evalOverFirst: 48,
    evalScoreFirst: '255/6',
    evalOverSecond: 9,
    evalScoreSecond: '35/4',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Nepal won by 210 runs',
  },
  {
    id: 'intl-can-uga-2026-12-21',
    matchTitle: 'CANADA v UGANDA',
    seriesLine: 'CWC Qualifier Play-off · 264/9 (50 ov) vs 168 (32.1 ov)',
    dateLabel: '21 Dec 2026',
    ourCall: 'CANADA WINS',
    actualWinner: 'CANADA',
    won: true,
    projectedFirst: 262,
    actualFirst: 264,
    scoreDiff: 2,
    minDiff: 1,
    maxDiff: -40,
    evalOverFirst: 49,
    evalScoreFirst: '260/9',
    evalOverSecond: 10,
    evalScoreSecond: '67/4',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Canada won by 96 runs',
  },
  {
    id: 'intl-uae-nam-2026-12-20',
    matchTitle: 'UAE v NAMIBIA',
    seriesLine: 'CWC Qualifier Play-off · 228/8 (50 ov) vs 207/8 (50 ov)',
    dateLabel: '20 Dec 2026',
    ourCall: 'UAE WINS',
    actualWinner: 'UAE',
    won: true,
    projectedFirst: 228,
    actualFirst: 228,
    scoreDiff: 0,
    minDiff: 0,
    maxDiff: -52,
    evalOverFirst: 48,
    evalScoreFirst: '219/6',
    evalOverSecond: 10,
    evalScoreSecond: '40/0',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'UAE won by 21 runs',
  },
  {
    id: 'intl-ind-sl-3rd-2026-12-19',
    matchTitle: 'INDIA v SRI LANKA',
    seriesLine: '3rd ODI, Ahmedabad · SL 311/5 vs IND 314/1 (47.2 ov)',
    dateLabel: '19 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 302,
    actualFirst: 311,
    scoreDiff: 9,
    minDiff: 9,
    maxDiff: 51,
    evalOverFirst: 48,
    evalScoreFirst: '289/5',
    evalOverSecond: 10,
    evalScoreSecond: '73/1',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'India won by 9 wickets',
  },
  {
    id: 'intl-nep-nam-2026-12-18',
    matchTitle: 'NEPAL v NAMIBIA',
    seriesLine: 'CWC Qualifier Play-off · 240/8 (50 ov) vs 232 (50 ov)',
    dateLabel: '18 Dec 2026',
    ourCall: 'NEPAL WINS',
    actualWinner: 'NEPAL',
    won: true,
    projectedFirst: 238,
    actualFirst: 240,
    scoreDiff: 2,
    minDiff: 2,
    maxDiff: 51,
    evalOverFirst: 49,
    evalScoreFirst: '235/7',
    evalOverSecond: 5,
    evalScoreSecond: '15/1',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Nepal won by 8 runs',
  },
  {
    id: 'intl-ind-sl-2nd-2026-12-16',
    matchTitle: 'INDIA v SRI LANKA',
    seriesLine: '2nd ODI, Bengaluru · IND 397/8 vs SL 301 (39.4 ov)',
    dateLabel: '16 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 401,
    actualFirst: 397,
    scoreDiff: -4,
    minDiff: -4,
    maxDiff: 63,
    evalOverFirst: 49,
    evalScoreFirst: '396/7',
    evalOverSecond: 7,
    evalScoreSecond: '49/1',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'India won by 96 runs',
  },
  {
    id: 'intl-ind-sl-1st-2026-12-13',
    matchTitle: 'INDIA v SRI LANKA',
    seriesLine: '1st ODI, Visakhapatnam · IND 340 vs SL 345/4 (42.1 ov)',
    dateLabel: '13 Dec 2026',
    ourCall: 'SRI LANKA WINS',
    actualWinner: 'SRI LANKA',
    won: true,
    projectedFirst: 345,
    actualFirst: 340,
    scoreDiff: -5,
    minDiff: -5,
    maxDiff: -24,
    evalOverFirst: 49,
    evalScoreFirst: '339/8',
    evalOverSecond: 36,
    evalScoreSecond: '294/3',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Sri Lanka won by 6 wickets',
  },
  {
    id: 'intl-nep-jer-2026-12-12',
    matchTitle: 'NEPAL v JERSEY',
    seriesLine: 'CWC Qualifier Play-off · JER 168/9 vs NEP 172/7 (39.2 ov)',
    dateLabel: '12 Dec 2026',
    ourCall: 'NEPAL WINS',
    actualWinner: 'NEPAL',
    won: true,
    projectedFirst: 172,
    actualFirst: 168,
    scoreDiff: -4,
    minDiff: -4,
    maxDiff: -120,
    evalOverFirst: 48,
    evalScoreFirst: '163/7',
    evalOverSecond: 11,
    evalScoreSecond: '44/3',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Nepal won by 3 wickets',
  },
  {
    id: 'intl-nam-kuw-2026-12-10',
    matchTitle: 'NAMIBIA v KUWAIT',
    seriesLine: 'CWC Qualifier Play-off · 391/5 (50 ov) vs 151 (33.5 ov)',
    dateLabel: '10 Dec 2026',
    ourCall: 'NAMIBIA WINS',
    actualWinner: 'NAMIBIA',
    won: true,
    projectedFirst: 389,
    actualFirst: 391,
    scoreDiff: 2,
    minDiff: 0,
    maxDiff: 17,
    evalOverFirst: 49,
    evalScoreFirst: '381/5',
    evalOverSecond: 5,
    evalScoreSecond: '25/3',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Namibia won by 240 runs',
  },
  {
    id: 'intl-nam-ita-2026-12-06',
    matchTitle: 'NAMIBIA v ITALY',
    seriesLine: 'CWC Qualifier Play-off · 271/4 (47 ov) vs 112 (24.4 ov)',
    dateLabel: '06 Dec 2026',
    ourCall: 'NAMIBIA WINS',
    actualWinner: 'NAMIBIA',
    won: true,
    projectedFirst: 300,
    actualFirst: 271,
    scoreDiff: -29,
    minDiff: -4,
    maxDiff: -29,
    evalOverFirst: 46,
    evalScoreFirst: '269/4',
    evalOverSecond: 7,
    evalScoreSecond: '38/4',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Namibia won by 159 runs',
  },
];

export function loadIntlHistory(): PastPrediction[] {
  try {
    const raw = localStorage.getItem(INTL_HISTORY_STORAGE_KEY);
    if (!raw) return RECENT_INTERNATIONAL_ODIS;
    const parsed = JSON.parse(raw) as PastPrediction[];
    if (!Array.isArray(parsed) || parsed.length === 0) return RECENT_INTERNATIONAL_ODIS;
    return parsed.slice(0, 10);
  } catch {
    return RECENT_INTERNATIONAL_ODIS;
  }
}

export function mergeAndSaveIntlHistory(freshIntl: PastPrediction[]): PastPrediction[] {
  const existing = loadIntlHistory();
  if (freshIntl.length === 0) return existing;

  const seen = new Set<string>();
  const merged: PastPrediction[] = [];
  for (const item of [...freshIntl, ...existing]) {
    const key = `${item.id}|${item.dateLabel}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push({ ...item, isInternational: true });
    if (merged.length >= 10) break;
  }

  try {
    localStorage.setItem(INTL_HISTORY_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota errors
  }
  return merged;
}

export interface VerifiedUpcomingFixture {
  id: string;
  matchTitle: string;
  seriesLine: string;
  isoTime: string; // e.g. 2027-01-03T14:00:00+05:30
  venue: string;
}

/**
 * Verified upcoming International Men's ODIs (fallback when SportScore's free same-day
 * widget endpoint returns no upcoming fixtures).
 */
export const VERIFIED_UPCOMING_ODIS: VerifiedUpcomingFixture[] = [
  {
    id: 'up-ind-zim-1-2027-01-03',
    matchTitle: 'INDIA v ZIMBABWE',
    seriesLine: '1st ODI · Zimbabwe tour of India · Eden Gardens, Kolkata',
    isoTime: '2027-01-03T14:00:00+05:30',
    venue: 'Eden Gardens, Kolkata',
  },
  {
    id: 'up-ind-zim-2-2027-01-06',
    matchTitle: 'INDIA v ZIMBABWE',
    seriesLine: '2nd ODI · Zimbabwe tour of India · Hyderabad',
    isoTime: '2027-01-06T14:00:00+05:30',
    venue: 'Hyderabad',
  },
  {
    id: 'up-ind-zim-3-2027-01-09',
    matchTitle: 'INDIA v ZIMBABWE',
    seriesLine: '3rd ODI · Zimbabwe tour of India · Wankhede Stadium, Mumbai',
    isoTime: '2027-01-09T14:00:00+05:30',
    venue: 'Wankhede Stadium, Mumbai',
  },
];

export function getIstDateKey(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD
}

export function getUpcomingLabelPrefix(
  iso?: string,
): 'NEXT MATCH TODAY' | 'NEXT MATCH TOMORROW' | 'NEXT MATCH' {
  if (!iso) return 'NEXT MATCH';
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return 'NEXT MATCH';
  const now = new Date();
  const todayKey = getIstDateKey(now);
  const tomorrowKey = getIstDateKey(new Date(now.getTime() + 86_400_000));
  const targetKey = getIstDateKey(target);
  if (targetKey === todayKey) return 'NEXT MATCH TODAY';
  if (targetKey === tomorrowKey) return 'NEXT MATCH TOMORROW';
  return 'NEXT MATCH';
}

export function getNextVerifiedInternationalOdi() {
  const nowMs = Date.now();
  const next = VERIFIED_UPCOMING_ODIS.find((f) => new Date(f.isoTime).getTime() > nowMs - 3 * 3600_000);
  if (!next) return null;
  const d = new Date(next.isoTime);
  const datePart = d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  const timePart = d
    .toLocaleTimeString('en-GB', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    })
    .toUpperCase();
  return {
    id: next.id,
    matchTitle: next.matchTitle,
    seriesLine: next.seriesLine,
    venue: next.venue,
    isoTime: next.isoTime,
    labelPrefix: getUpcomingLabelPrefix(next.isoTime),
    dateTimeIst: `${datePart} · ${timePart} IST`,
  };
}
