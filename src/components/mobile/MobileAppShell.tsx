import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  List,
  MessageCircle,
  Pause,
  Play,
  Radio,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PREVIEW_META_TEXT } from '../../data/demoData';
import {
  calculateChaseSuccessPercent,
  calculateModelA,
  calculateModelB,
  formatOrdinal,
  formatOversDisplay,
} from '../../lib/models';
import {
  getFirstInningsProjectionHistory,
  getLockedFirstInningsMeta,
  getLockedFirstInningsScore,
  getLockedWinnerCall,
  getLockedWinnerMeta,
  isFirstInningsFinished,
  isMatchFinished,
  recordMatchPredictions,
} from '../../lib/predictionLock';
import {
  InningsData,
  MatchData,
  PastPrediction,
  ProjectedScoreCheckpoint,
  UpcomingMatch,
} from '../../types/cricket';
import { AdSlotPlaceholder } from '../AdSlotPlaceholder';
import { PastSubPage } from '../views/PastPredictionsView';

export type MobileTab = 'live' | 'matches' | 'scorecard' | 'history';

export type MobilePreviewMode =
  | null
  | 'first_innings'
  | 'second_innings'
  | 'innings_break'
  | 'projected_history'
  | 'scoreboard_0'
  | 'scoreboard_1'
  | 'past_predictions';

interface MobileAppShellProps {
  istTime: string;
  apiFresh: boolean;
  isTablet: boolean;
  audioMuted: boolean;
  onToggleAudio: () => void;
  hasLiveMatches: boolean;
  displayMatches: MatchData[];
  activeMatch: MatchData;
  safeMatchIndex: number;
  autoRotatePaused: boolean;
  onToggleAutoRotate: () => void;
  onSelectMatchIndex: (idx: number) => void;
  activeTab: MobileTab;
  onChangeTab: (tab: MobileTab, pushHistory?: boolean) => void;
  pastPredictions: PastPrediction[];
  intlHistory: PastPrediction[];
  pastSubPage: PastSubPage;
  onSelectPastSubPage: (sub: PastSubPage) => void;
  nextMatch: UpcomingMatch | null;
  manualOverride: MobilePreviewMode;
  onSetManualOverride: (mode: MobilePreviewMode) => void;
}

const LEFT_OVERS = [5, 10, 15, 20, 25, 30, 35, 40];
const RIGHT_OVERS = [41, 42, 43, 44, 45, 46, 47, 48, 49];

function formatSigned(val?: number): string {
  if (val === undefined) return '—';
  return val > 0 ? `+${val}` : String(val);
}

function getDiffColor(diff: number): string {
  const abs = Math.abs(diff);
  if (abs <= 10) return 'text-[#39FF14]';
  if (abs <= 25) return 'text-[#00F5FF]';
  return 'text-[#ff7847]';
}

function getMatchPhaseLabel(match: MatchData): string {
  if (match.isDemo) return 'Preview';
  if (isMatchFinished(match)) return 'Finished';
  if (match.phase === 'innings_break') return 'Innings Break';
  if (match.phase === 'second_innings') return '2nd Inn Live';
  return '1st Inn Live';
}

function MobileInningsScorecard({ innings }: { innings: InningsData }) {
  return (
    <div className="space-y-4 font-sans">
      <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#FFD700]/25">
        <span className="text-[#FFD700] font-bold text-lg truncate">{innings.teamName}</span>
        <span className="tabular-nums whitespace-nowrap">
          <span className="text-[#00F5FF] font-bold text-xl">
            {innings.runs}/{innings.wickets}
          </span>
          <span className="text-[#FFD700]/80 text-sm ml-1.5">
            ({formatOversDisplay(innings.overs)} ov)
          </span>
        </span>
      </div>

      {/* Batting Table */}
      <div className="bg-[#0d0d0d] border border-[#FFD700]/20 rounded-xl overflow-hidden">
        <div className="grid grid-cols-12 px-3 py-2 bg-[#FFD700]/10 text-[11px] font-bold uppercase tracking-wider text-[#FFD700]">
          <div className="col-span-5 text-left">Batter</div>
          <div className="col-span-2 text-right">R</div>
          <div className="col-span-1 text-right">B</div>
          <div className="col-span-1 text-right">4s</div>
          <div className="col-span-1 text-right">6s</div>
          <div className="col-span-2 text-right">SR</div>
        </div>
        <div className="divide-y divide-[#FFD700]/12">
          {innings.batters.length > 0 ? (
            innings.batters.map((b) => (
              <div
                key={b.name}
                className="grid grid-cols-12 px-3 py-2.5 text-[13px] items-center tabular-nums"
              >
                <div className="col-span-5 text-left min-w-0 pr-1">
                  <div className="text-[#FFD700] font-medium truncate">
                    {b.name}
                    {b.isBatting && !b.isOut ? '*' : ''}
                  </div>
                  {b.dismissal && b.isOut && (
                    <div className="text-[11px] text-[#FFD700]/55 truncate">{b.dismissal}</div>
                  )}
                </div>
                <div className="col-span-2 text-right font-bold text-[#00F5FF]">{b.runs}</div>
                <div className="col-span-1 text-right text-[#FFD700]/85">{b.balls}</div>
                <div className="col-span-1 text-right text-[#FFD700]/85">{b.fours}</div>
                <div className="col-span-1 text-right text-[#FFD700]/85">{b.sixes}</div>
                <div className="col-span-2 text-right text-[#FFD700]/80">
                  {b.strikeRate.toFixed(1)}
                </div>
              </div>
            ))
          ) : (
            <div className="px-3 py-6 text-center text-sm text-[#FFD700]/70">
              Scorecard data loading...
            </div>
          )}
        </div>
      </div>

      {/* Bowling Table */}
      <div className="bg-[#0d0d0d] border border-[#FFD700]/20 rounded-xl overflow-hidden">
        <div className="grid grid-cols-12 px-3 py-2 bg-[#FFD700]/10 text-[11px] font-bold uppercase tracking-wider text-[#FFD700]">
          <div className="col-span-5 text-left">Bowler</div>
          <div className="col-span-2 text-right">O</div>
          <div className="col-span-1 text-right">R</div>
          <div className="col-span-2 text-right">W</div>
          <div className="col-span-2 text-right">Econ</div>
        </div>
        <div className="divide-y divide-[#FFD700]/12">
          {innings.bowlers.length > 0 ? (
            innings.bowlers.map((bw) => (
              <div
                key={bw.name}
                className="grid grid-cols-12 px-3 py-2.5 text-[13px] items-center tabular-nums"
              >
                <div className="col-span-5 text-left text-[#FFD700] font-medium truncate pr-1">
                  {bw.name}
                  {bw.isCurrent ? '*' : ''}
                </div>
                <div className="col-span-2 text-right text-[#FFD700]/85">
                  {formatOversDisplay(bw.overs)}
                </div>
                <div className="col-span-1 text-right text-[#FFD700]/85">{bw.runs}</div>
                <div className="col-span-2 text-right font-bold text-[#39FF14]">{bw.wickets}</div>
                <div className="col-span-2 text-right text-[#FFD700]/80">
                  {bw.economy.toFixed(2)}
                </div>
              </div>
            ))
          ) : (
            <div className="px-3 py-6 text-center text-sm text-[#FFD700]/70">
              Bowling figures loading...
            </div>
          )}
        </div>
      </div>

      {/* Fall of Wickets */}
      <div className="bg-[#0d0d0d] border border-[#FFD700]/20 rounded-xl px-3.5 py-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFD700]/70 mb-1">
          Fall of Wickets
        </div>
        <div className="text-[13px] text-[#FFD700] leading-relaxed">
          {innings.fallOfWickets.length > 0
            ? innings.fallOfWickets.join(', ')
            : innings.wickets > 0
              ? `${innings.wickets} wicket${innings.wickets > 1 ? 's' : ''} down`
              : 'None yet'}
        </div>
      </div>
    </div>
  );
}

function MobileProjectionTable({
  heading,
  overs,
  byOver,
  actualTotal,
}: {
  heading: string;
  overs: number[];
  byOver: Map<number, ProjectedScoreCheckpoint>;
  actualTotal: number;
}) {
  return (
    <div className="bg-[#0d0d0d] border border-[#FFD700]/25 rounded-xl overflow-hidden font-sans">
      <div className="px-3 py-2 bg-[#FFD700]/12 border-b border-[#FFD700]/25 text-center text-[12px] font-bold uppercase tracking-[0.14em] text-[#FFD700]">
        {heading}
      </div>
      <div className="grid grid-cols-12 px-2 py-2 bg-[#FFD700]/5 border-b border-[#FFD700]/20 text-[11px] font-bold uppercase tracking-wide text-[#FFD700]/85 text-center">
        <div className="col-span-2">Ov</div>
        <div className="col-span-3">Score</div>
        <div className="col-span-2">Proj</div>
        <div className="col-span-2">Actual</div>
        <div className="col-span-3">Diff +/-</div>
      </div>
      <div className="divide-y divide-[#FFD700]/12 tabular-nums">
        {overs.map((ov) => {
          const cp = byOver.get(ov);
          const diff = cp ? actualTotal - cp.projected : null;
          return (
            <div key={ov} className="grid grid-cols-12 px-2 py-2 text-[14px] text-center items-center">
              <div className="col-span-2 font-bold text-[#FFD700]">{ov}</div>
              <div className="col-span-3 text-[#FFD700]/90">
                {cp ? `${cp.runs}/${cp.wickets}` : '—'}
              </div>
              <div className="col-span-2 font-bold text-[#00F5FF]">
                {cp ? cp.projected : '—'}
              </div>
              <div className="col-span-2 font-bold text-[#FFD700]">
                {cp ? actualTotal : '—'}
              </div>
              <div
                className={`col-span-3 font-bold ${
                  diff !== null ? getDiffColor(diff) : 'text-[#FFD700]/50'
                }`}
              >
                {diff !== null ? formatSigned(diff) : '—'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MobileAppShell({
  istTime,
  apiFresh,
  isTablet,
  audioMuted,
  onToggleAudio,
  hasLiveMatches,
  displayMatches,
  activeMatch,
  safeMatchIndex,
  autoRotatePaused,
  onToggleAutoRotate,
  onSelectMatchIndex,
  activeTab,
  onChangeTab,
  pastPredictions,
  intlHistory,
  pastSubPage,
  onSelectPastSubPage,
  nextMatch,
  manualOverride,
  onSetManualOverride,
}: MobileAppShellProps) {
  const [scorecardSegment, setScorecardSegment] = useState<'first' | 'second' | 'proj'>('first');
  const [showLogo, setShowLogo] = useState(true);
  const [showPreviewDrawer, setShowPreviewDrawer] = useState(false);

  // Sync default scorecard segment when switching matches or during a chase
  useEffect(() => {
    if (activeMatch.phase === 'innings_break') {
      setScorecardSegment('proj');
    } else if (activeMatch.phase === 'second_innings' && activeMatch.secondInnings) {
      setScorecardSegment('second');
    } else {
      setScorecardSegment('first');
    }
  }, [activeMatch.id, activeMatch.phase, activeMatch.secondInnings]);

  // Compute exact same Model A / Model B predictions as desktop MatchView
  const isChase =
    (activeMatch.phase === 'second_innings' || activeMatch.phase === 'completed') &&
    Boolean(activeMatch.secondInnings);
  const firstDone = isFirstInningsFinished(activeMatch);
  const matchDone = isMatchFinished(activeMatch);
  const activeInnings =
    isChase && activeMatch.secondInnings ? activeMatch.secondInnings : activeMatch.firstInnings;

  recordMatchPredictions(activeMatch);

  const lockedFirstScore = firstDone ? getLockedFirstInningsScore(activeMatch) : null;
  const lockedFirstMeta = firstDone ? getLockedFirstInningsMeta(activeMatch) : null;

  const modelA =
    !isChase && !firstDone
      ? calculateModelA({
          overs: activeMatch.firstInnings.overs,
          runs: activeMatch.firstInnings.runs,
          wickets: activeMatch.firstInnings.wickets,
          scoreAt10: activeMatch.firstInnings.scoreAt10,
          venue: activeMatch.venue,
          battingIndex: activeMatch.firstInnings.battingIndex,
          bowlingIndex: activeMatch.firstInnings.bowlingIndex,
          runsLast3Overs: activeMatch.firstInnings.runsLast3Overs,
        })
      : null;

  const target = activeMatch.target ?? activeMatch.firstInnings.runs + 1;
  const lockedWinner = matchDone ? getLockedWinnerCall(activeMatch) : null;
  const lockedWinnerMeta = isChase ? getLockedWinnerMeta(activeMatch) : null;

  const modelB =
    isChase && activeMatch.secondInnings
      ? lockedWinner ??
        calculateModelB({
          overs: activeMatch.secondInnings.overs,
          runs: activeMatch.secondInnings.runs,
          wickets: activeMatch.secondInnings.wickets,
          target,
          battingFirstTeam: activeMatch.firstInnings.teamName,
          chasingTeam: activeMatch.secondInnings.teamName,
        })
      : null;

  const firstInningsNumber = firstDone
    ? lockedFirstScore ?? activeMatch.firstInnings.lockedProjectedScore ?? null
    : modelA
      ? modelA.projectedScore
      : null;

  const scoringCapacity = modelB ? Math.round(modelB.projectedTotal) : null;
  const successPercent = modelB
    ? calculateChaseSuccessPercent(modelB, target, matchDone)
    : null;

  const crrDisplay =
    activeInnings.overs > 0
      ? (
          activeInnings.runs /
          Math.max(0.1667, Math.floor(activeInnings.overs) + ((activeInnings.overs % 1) * 10) / 6)
        ).toFixed(2)
      : '0.00';

  const activeBatters = activeInnings.batters.filter((b) => b.isBatting && !b.isOut).slice(0, 2);
  const displayBatters =
    activeBatters.length > 0 ? activeBatters : activeInnings.batters.slice(-2);

  const currentBowler =
    activeInnings.bowlers.find((b) => b.isCurrent) ??
    activeInnings.bowlers[activeInnings.bowlers.length - 1];

  const checkpoints = getFirstInningsProjectionHistory(activeMatch);
  const byOver = new Map<number, ProjectedScoreCheckpoint>();
  for (const cp of checkpoints) {
    byOver.set(cp.over, cp);
  }

  const isIntlPast = pastSubPage === 'intl_score' || pastSubPage === 'intl_winner';
  const isScorePast = pastSubPage === 'local_score' || pastSubPage === 'intl_score';
  const activePastList = (isIntlPast ? intlHistory : pastPredictions).slice(0, 10);
  const pastWonCount = activePastList.filter((p) => p.hasPrediction !== false && p.won).length;
  const spotlightPast = activePastList[0];

  const fowText =
    activeInnings.fallOfWickets.length > 0
      ? activeInnings.fallOfWickets.join(', ')
      : activeInnings.wickets > 0
        ? `${activeInnings.wickets} wicket${activeInnings.wickets > 1 ? 's' : ''} down`
        : 'None yet';

  const tickerItems = [
    ...activeInnings.batters.map(
      (b) => `${b.name} ${b.runs} (${b.balls})${b.isBatting && !b.isOut ? '*' : ''}`,
    ),
    ...activeInnings.bowlers.map(
      (bw) => `${bw.name} ${bw.wickets}/${bw.runs} (${formatOversDisplay(bw.overs)})`,
    ),
  ];
  const tickerText =
    tickerItems.length > 0
      ? tickerItems.join('   •   ')
      : `${activeMatch.teamA} v ${activeMatch.teamB}   •   ${activeMatch.seriesLine}`;

  const handleOpenMatch = (idx: number) => {
    onSetManualOverride(null);
    onSelectMatchIndex(idx);
    onChangeTab('live', true);
  };

  const containerWidthClass = isTablet ? 'max-w-3xl mx-auto px-5' : 'w-full px-4';

  return (
    <div className="fixed inset-0 h-[100dvh] w-full flex flex-col bg-black text-[#FFD700] overflow-hidden font-georgia">
      {/* Compact Sticky Top App Bar (<= 54px, Android-native feel) */}
      <header className="mobile-safe-top shrink-0 z-30 bg-black/95 backdrop-blur-md border-b border-[#FFD700]/30">
        <div className={`${containerWidthClass} h-[52px] flex items-center justify-between gap-2`}>
          <div className="flex items-center gap-2.5 min-w-0">
            {activeTab === 'live' && hasLiveMatches && displayMatches.length > 1 ? (
              <button
                type="button"
                onClick={() => onChangeTab('matches', true)}
                aria-label="Back to matches"
                className="min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center text-[#FFD700] active:scale-95 transition-transform cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-8 h-8 rounded-full border-2 border-[#FFD700] overflow-hidden shrink-0 bg-black">
                <img
                  src="./assets/aistudio/photo_2fa41c2a.jpg"
                  alt="Rijil Madhavan"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            )}
            <span className="gold-3d-sm font-bold text-[17px] tracking-wide whitespace-nowrap truncate">
              RMPS Cricket Live
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[12px] font-sans font-semibold text-[#FFD700]/90 tabular-nums whitespace-nowrap flex items-center gap-1.5 mr-1">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: apiFresh ? '#2ecc40' : '#ff2d2d',
                  boxShadow: apiFresh ? '0 0 6px #2ecc40' : '0 0 6px #ff2d2d',
                }}
                aria-label={apiFresh ? 'Live data connected' : 'Using cached data'}
              />
              {istTime.slice(0, 5)} IST
            </span>
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioMuted ? 'Unmute background audio' : 'Mute background audio'}
              className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-[#00F5FF] active:scale-95 transition-transform cursor-pointer"
            >
              {audioMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Vertically Scrollable Content */}
      <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden mobile-scroll-y">
        <div className={`${containerWidthClass} py-3 space-y-3.5 pb-6`}>
          {/* LIVE TAB */}
          {activeTab === 'live' && (
            <>
              {/* Multi-match horizontal quick switcher (keeps isolated data per match) */}
              {displayMatches.length > 1 && hasLiveMatches && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {displayMatches.map((m, idx) => {
                    const isSelected = idx === safeMatchIndex && manualOverride === null;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleOpenMatch(idx)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-lg border font-sans text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#FFD700] text-black border-[#FFD700]'
                            : 'bg-[#0e0e0e] text-[#FFD700]/85 border-[#FFD700]/30 active:bg-[#FFD700]/15'
                        }`}
                      >
                        {m.teamA.split(' ')[0]} v {m.teamB.split(' ')[0]}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={onToggleAutoRotate}
                    aria-label={autoRotatePaused ? 'Resume auto rotation' : 'Pause auto rotation'}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#00F5FF]/40 bg-[#0e0e0e] text-[#00F5FF] font-sans text-[12px] font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
                  >
                    {autoRotatePaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {autoRotatePaused ? 'Auto' : 'Live 60s'}
                  </button>
                </div>
              )}

              {/* When NO live ODI matches and user hasn't picked a manual preview, show friendly live notice + Past Predictions preview */}
              {!hasLiveMatches && manualOverride === null ? (
                <div className="space-y-3.5">
                  <div className="bg-[#0d0d0d] border border-[#FFD700]/30 rounded-2xl p-4 text-center">
                    <div className="cyan-bright text-[16px] font-bold tracking-wider uppercase">
                      No Live ODI Matches Right Now
                    </div>
                    {nextMatch ? (
                      <div className="mt-2 font-sans">
                        <div className="text-[12px] uppercase tracking-wider text-[#FFD700]/65">
                          {nextMatch.labelPrefix ?? 'Next Match'}
                        </div>
                        <div className="text-[#FFD700] font-bold text-[19px] mt-0.5">
                          {nextMatch.matchTitle}
                        </div>
                        <div className="text-[13px] text-[#FFD700]/80 mt-0.5">
                          {nextMatch.dateTimeIst}
                        </div>
                        <div className="text-[12px] text-[#FFD700]/65 mt-0.5">
                          {nextMatch.seriesLine}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[13px] font-sans text-[#FFD700]/80 mt-1.5">
                        Live scores and predictions update automatically every 15 seconds from SportScore.
                      </p>
                    )}

                    <div className="mt-4 flex flex-col sm:flex-row gap-2.5 justify-center">
                      <button
                        type="button"
                        onClick={() => onChangeTab('history', true)}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FFD700] text-black font-sans font-bold text-[14px] cursor-pointer active:scale-[0.98]"
                      >
                        View Past 10 Predictions
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPreviewDrawer((v) => !v)}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-[#FFD700]/45 text-[#FFD700] font-sans font-semibold text-[14px] cursor-pointer active:bg-[#FFD700]/15"
                      >
                        {showPreviewDrawer ? 'Hide Demo Previews' : 'Preview Match Layouts'}
                      </button>
                    </div>
                  </div>

                  {/* Optional preview controls */}
                  {showPreviewDrawer && (
                    <div className="grid grid-cols-2 gap-2 font-sans">
                      {[
                        { id: 'first_innings' as MobilePreviewMode, label: '1st Inn Preview' },
                        { id: 'second_innings' as MobilePreviewMode, label: '2nd Inn Preview' },
                        { id: 'innings_break' as MobilePreviewMode, label: 'Innings Break' },
                        { id: 'projected_history' as MobilePreviewMode, label: 'Proj History' },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            onSetManualOverride(item.id);
                            if (item.id === 'projected_history') {
                              setScorecardSegment('proj');
                              onChangeTab('scorecard', true);
                            } else if (item.id === 'innings_break') {
                              setScorecardSegment('first');
                              onChangeTab('scorecard', true);
                            }
                          }}
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-[#FFD700]/35 bg-[#111] text-[#FFD700] text-[13px] font-semibold cursor-pointer active:bg-[#FFD700]/20"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Spotlight latest past result */}
                  {spotlightPast && (
                    <div className="bg-[#0d0d0d] border border-[#FFD700]/20 rounded-2xl p-4 font-sans">
                      <div className="text-[11px] uppercase tracking-wider text-[#FFD700]/65">
                        Latest Finished Prediction
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <div className="text-[16px] font-bold text-[#FFD700] truncate">
                          {spotlightPast.matchTitle}
                        </div>
                        <span
                          className={`text-[13px] font-bold shrink-0 ${
                            spotlightPast.won ? 'text-[#39FF14]' : 'text-[#ff2d2d]'
                          }`}
                        >
                          {spotlightPast.won ? 'WON' : 'FAILED'}
                        </span>
                      </div>
                      <div className="text-[13px] text-[#FFD700]/75 mt-0.5">
                        {spotlightPast.seriesLine}
                      </div>
                      <div className="text-[14px] text-[#00F5FF] font-bold mt-2">
                        Call: {spotlightPast.ourCall}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* ACTIVE LIVE MATCH / PREVIEW FULL EXPERIENCE */
                <div className="space-y-3.5">
                  {/* Match Header Card */}
                  <section className="bg-[#0d0d0d] border border-[#FFD700]/30 rounded-2xl p-4 text-center">
                    <div className="text-[11px] font-sans uppercase tracking-[0.16em] text-[#FFD700]/75">
                      {getMatchPhaseLabel(activeMatch)}
                      {hasLiveMatches && displayMatches.length > 0
                        ? ` · Match ${safeMatchIndex + 1} of ${displayMatches.length}`
                        : ''}
                    </div>
                    <h1 className="gold-3d font-bold text-[22px] sm:text-[26px] leading-tight mt-1 uppercase tracking-wide">
                      {activeMatch.teamA} v {activeMatch.teamB}
                    </h1>
                    <div className="text-[12px] font-sans text-[#FFD700]/80 mt-1">
                      {activeMatch.seriesLine}
                    </div>
                    <div className="text-[12px] font-sans text-[#FFD700]/65 mt-0.5">
                      {activeMatch.venue} · {activeMatch.dateLabel}
                    </div>
                    <div className="text-[12px] font-sans text-[#00F5FF]/90 mt-1 font-medium">
                      {activeMatch.tossLine}
                    </div>
                    {activeMatch.isDemo && (
                      <div className="text-[11px] font-sans text-[#FFD700]/90 mt-1.5 pt-1.5 border-t border-[#FFD700]/15 leading-snug">
                        {PREVIEW_META_TEXT}
                      </div>
                    )}
                    {manualOverride !== null && (
                      <button
                        type="button"
                        onClick={() => onSetManualOverride(null)}
                        className="mt-2.5 min-h-[36px] px-3 py-1 rounded-lg border border-[#FFD700]/50 text-[#FFD700] font-sans text-[12px] font-semibold cursor-pointer"
                      >
                        Back to Auto Live
                      </button>
                    )}
                  </section>

                  {/* PRIMARY LIVE SCORE CARD */}
                  <section className="bg-[#0d0d0d] border border-[#FFD700]/35 rounded-2xl p-4 text-center">
                    <div className="text-[12px] font-sans font-bold uppercase tracking-[0.18em] text-[#FFD700]/80">
                      {matchDone ? 'Final Score' : 'Live Score'}
                    </div>
                    <div className="mt-1 flex items-baseline justify-center gap-3 flex-wrap">
                      <span className="gold-3d font-bold text-[22px] uppercase">
                        {activeInnings.teamName}
                      </span>
                      <span className="gold-3d font-bold text-[44px] sm:text-[50px] leading-none tabular-nums">
                        {activeInnings.runs}/{activeInnings.wickets}
                      </span>
                    </div>
                    <div className="text-[14px] font-sans font-semibold text-[#FFD700]/90 mt-2 tabular-nums">
                      {formatOversDisplay(activeInnings.overs)} overs · CRR {crrDisplay}
                      {isChase && modelB ? ` · RRR ${modelB.rrr.toFixed(2)}` : ''}
                    </div>

                    {isChase && modelB && !matchDone && (
                      <div className="mt-3 pt-3 border-t border-[#FFD700]/20 space-y-1.5">
                        <div className="cyan-bright font-bold text-[18px] leading-snug tabular-nums">
                          {modelB.runsNeeded > 0
                            ? `Need ${modelB.runsNeeded} runs from ${modelB.ballsRemaining} balls`
                            : `${activeMatch.secondInnings?.teamName} won`}
                        </div>
                        {modelB.winningOver && (
                          <div className="pt-0.5">
                            <span className="neon-bright animate-predict-zoom font-bold text-[18px] leading-snug tabular-nums whitespace-nowrap">
                              Game will over in {modelB.winningOver} overs
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                    {matchDone && (
                      <div className="mt-3 pt-3 border-t border-[#FFD700]/20 neon-bright font-bold text-[19px]">
                        {activeMatch.finalWinner ?? modelB?.winnerText ?? `${activeInnings.teamName} WON`}
                      </div>
                    )}
                  </section>

                  {/* PREDICTIONS GRID (1st Inn Model A + 2nd Inn Model B) */}
                  <div className={`grid gap-3 ${isChase && isTablet ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                    {/* First Innings Projected Score */}
                    <section className="bg-[#0d0d0d] border border-[#00F5FF]/35 rounded-2xl p-4 text-center flex flex-col justify-center">
                      <div className="text-[11px] font-sans uppercase tracking-[0.18em] text-[#FFD700]/80">
                        First Innings · {activeMatch.firstInnings.teamName}
                      </div>
                      <div className="gold-3d-sm font-bold text-[17px] tracking-wide mt-0.5">
                        PROJECTED SCORE
                      </div>
                      <div className="my-2 min-h-[56px] flex items-center justify-center">
                        {firstInningsNumber !== null ? (
                          <span
                            className={`cyan-bright font-bold tabular-nums leading-none ${
                              isChase || firstDone ? 'text-[46px]' : 'text-[58px] animate-predict-zoom'
                            }`}
                          >
                            {firstInningsNumber}
                          </span>
                        ) : firstDone ? (
                          <span className="cyan-bright text-[20px] font-bold">
                            Not recorded live
                          </span>
                        ) : (
                          <span className="cyan-bright text-[20px] font-bold">
                            Available from Over 5
                          </span>
                        )}
                      </div>
                      <div className="text-[13px] font-sans font-semibold text-[#FFD700] tabular-nums">
                        {isChase || firstDone
                          ? `Final: ${activeMatch.firstInnings.runs}/${activeMatch.firstInnings.wickets} (${formatOversDisplay(activeMatch.firstInnings.overs)} ov)`
                          : `Updated at over ${formatOversDisplay(activeMatch.firstInnings.overs)} · ${activeMatch.firstInnings.runs}/${activeMatch.firstInnings.wickets}`}
                      </div>
                      {(isChase || firstDone) && lockedFirstMeta && lockedFirstMeta.over < 50 && (
                        <div className="text-[12px] font-sans font-semibold text-[#00F5FF] mt-0.5 tabular-nums">
                          Predicted on {formatOrdinal(lockedFirstMeta.over)} over ({lockedFirstMeta.score})
                        </div>
                      )}
                    </section>

                    {/* Second Innings Match Win Prediction */}
                    {isChase && modelB && activeMatch.secondInnings && (
                      <section className="bg-[#0d0d0d] border border-[#39FF14]/35 rounded-2xl p-4 text-center flex flex-col justify-center">
                        <div className="text-[11px] font-sans uppercase tracking-[0.18em] text-[#FFD700]/80">
                          Second Innings
                        </div>
                        <div className="gold-3d-sm font-bold text-[17px] tracking-wide mt-0.5">
                          MATCH WIN PREDICTION
                        </div>
                        <div className="my-2 min-h-[52px] flex items-center justify-center px-2">
                          <span
                            className={`neon-bright font-bold text-[26px] sm:text-[28px] leading-tight tracking-wide ${
                              matchDone ? '' : 'animate-predict-zoom'
                            }`}
                          >
                            {modelB.winnerText}
                          </span>
                        </div>
                        {matchDone ? (
                          <div className="safe-bright text-[16px] font-bold tracking-wider uppercase">
                            MATCH FINISHED
                          </div>
                        ) : (
                          <div className="animate-predict-zoom my-0.5">
                            <div className="flex items-center justify-center gap-2">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: modelB.zoneColor,
                                  boxShadow: `0 0 12px ${modelB.zoneColor}`,
                                }}
                                aria-hidden="true"
                              />
                              <span
                                className={`text-[17px] font-bold tracking-wider ${
                                  modelB.zone === 'DANGER ZONE' ? 'danger-bright' : 'safe-bright'
                                }`}
                              >
                                {modelB.zone}
                              </span>
                            </div>
                          </div>
                        )}
                        <div className="text-[12px] font-sans font-semibold text-[#FFD700]/90 mt-1.5 tabular-nums">
                          {matchDone
                            ? lockedWinnerMeta && lockedWinnerMeta.over < 50
                              ? `Last flip: ${formatOrdinal(lockedWinnerMeta.over)} over (${lockedWinnerMeta.score}) · Target ${target}`
                              : `Match Finished · Target ${target}`
                            : lockedWinnerMeta && lockedWinnerMeta.over < 50
                              ? `Updated on ${formatOrdinal(lockedWinnerMeta.over)} over (${lockedWinnerMeta.score}) · Target ${target}`
                              : `Updated on ${formatOrdinal(Math.min(49, Math.max(5, Math.floor(activeMatch.secondInnings.overs))))} over · Target ${target}`}
                        </div>
                      </section>
                    )}
                  </div>

                  {/* SCORING CAPACITY & SUCCESS PERCENTAGE */}
                  <section className="grid grid-cols-2 gap-3">
                    <div className="bg-[#0d0d0d] border border-[#FFD700]/25 rounded-2xl p-3.5 text-center">
                      <div className="gold-3d-sm font-bold text-[12px] uppercase tracking-wider leading-tight">
                        SCORING CAPACITY
                      </div>
                      <div className="mt-1.5">
                        {scoringCapacity !== null ? (
                          <span className="cyan-bright font-bold text-[34px] leading-none tabular-nums">
                            {scoringCapacity}
                          </span>
                        ) : (
                          <span className="cyan-bright animate-blink-q font-bold text-[34px] leading-none">
                            ?
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="bg-[#0d0d0d] border border-[#FFD700]/25 rounded-2xl p-3.5 text-center">
                      <div className="gold-3d-sm font-bold text-[12px] uppercase tracking-wider leading-tight">
                        SUCCESS PERCENTAGE
                      </div>
                      <div className="mt-1.5">
                        {successPercent !== null ? (
                          <span className="neon-bright font-bold text-[34px] leading-none tabular-nums">
                            {successPercent}%
                          </span>
                        ) : (
                          <span className="neon-bright animate-blink-q font-bold text-[34px] leading-none">
                            ?
                          </span>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* MATCH DETAILS — Batters, Top Scorer, Last Out, Partnership, Bowler, Last 5 overs */}
                  <section className="bg-[#0d0d0d] border border-[#FFD700]/25 rounded-2xl p-4 font-sans space-y-2.5">
                    <div className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#FFD700]/75 pb-1.5 border-b border-[#FFD700]/15">
                      Match Details
                    </div>

                    {displayBatters.length > 0 && (
                      <div className="text-[14px] text-[#FFD700]">
                        <span className="text-[#FFD700]/65 font-medium">Batting: </span>
                        <span className="font-semibold tabular-nums">
                          {displayBatters.map((b, i) => (
                            <span key={b.name}>
                              {i > 0 ? ' · ' : ''}
                              {b.name} {b.runs} ({b.balls})
                            </span>
                          ))}
                        </span>
                      </div>
                    )}

                    {activeInnings.topScorer && (
                      <div className="text-[14px] text-[#FFD700] tabular-nums">
                        <span className="text-[#FFD700]/65 font-medium">Top scorer: </span>
                        <span className="font-semibold">{activeInnings.topScorer}</span>
                      </div>
                    )}

                    {activeInnings.lastOut && (
                      <div className="text-[14px] text-[#FFD700] tabular-nums">
                        <span className="text-[#FFD700]/65 font-medium">Last out: </span>
                        <span className="font-semibold">{activeInnings.lastOut}</span>
                      </div>
                    )}

                    {activeInnings.partnership && (
                      <div className="text-[14px] text-[#FFD700] tabular-nums">
                        <span className="text-[#FFD700]/65 font-medium">Partnership: </span>
                        <span className="font-semibold">{activeInnings.partnership}</span>
                      </div>
                    )}

                    {currentBowler && (
                      <div className="text-[14px] text-[#FFD700] tabular-nums">
                        <span className="text-[#FFD700]/65 font-medium">Current bowler: </span>
                        <span className="font-semibold">
                          {currentBowler.name} {currentBowler.wickets}/{currentBowler.runs} (
                          {formatOversDisplay(currentBowler.overs)})
                        </span>
                      </div>
                    )}

                    {activeInnings.runsLast5Overs !== undefined && (
                      <div className="text-[14px] text-[#FFD700] tabular-nums">
                        <span className="text-[#FFD700]/65 font-medium">Last 5 overs: </span>
                        <span className="font-semibold">{activeInnings.runsLast5Overs} runs</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#FFD700]/15 text-[13px] text-[#FFD700] leading-relaxed">
                      <span className="text-[#FFD700]/65 font-medium">Fall of wickets: </span>
                      <span>{fowText}</span>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setScorecardSegment(isChase ? 'second' : 'first');
                          onChangeTab('scorecard', true);
                        }}
                        className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#FFD700]/40 text-[#FFD700] text-[13px] font-semibold cursor-pointer active:bg-[#FFD700]/15"
                      >
                        Full Scorecard
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setScorecardSegment('proj');
                          onChangeTab('scorecard', true);
                        }}
                        className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#00F5FF]/40 text-[#00F5FF] text-[13px] font-semibold cursor-pointer active:bg-[#00F5FF]/15"
                      >
                        Projected History
                      </button>
                    </div>
                  </section>

                  {/* Continuous Batters & Bowlers Ticker */}
                  <div className="w-full overflow-hidden border-y border-[#FFD700]/25 py-2 bg-[#080808]">
                    <div className="animate-ticker text-[13px] font-sans text-[#FFD700]/90 tracking-wide">
                      <span className="pr-10">{tickerText}</span>
                      <span className="pr-10">{tickerText}</span>
                    </div>
                  </div>

                  {/* WhatsApp Contact Action */}
                  <a
                    href="https://wa.me/919946263676"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] w-full flex items-center justify-center gap-2.5 rounded-xl bg-[#0d0d0d] border border-[#25D366]/45 text-[#25D366] font-sans font-bold text-[16px] tabular-nums active:scale-[0.99] transition-transform"
                  >
                    <MessageCircle className="w-5 h-5" />
                    +91 9946263676
                  </a>
                </div>
              )}
            </>
          )}

          {/* MATCHES TAB */}
          {activeTab === 'matches' && (
            <div className="space-y-3.5 font-sans">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h1 className="gold-3d font-georgia font-bold text-[22px]">Matches</h1>
                  <div className="text-[12px] text-[#FFD700]/70">
                    {hasLiveMatches
                      ? `${displayMatches.length} live 50-over match${displayMatches.length > 1 ? 'es' : ''}`
                      : 'No live matches right now'}
                  </div>
                </div>
                {hasLiveMatches && displayMatches.length > 1 && (
                  <button
                    type="button"
                    onClick={onToggleAutoRotate}
                    className="min-h-[44px] px-3.5 rounded-xl border border-[#FFD700]/40 bg-[#0d0d0d] text-[#FFD700] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {autoRotatePaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    {autoRotatePaused ? 'Auto Rotate Off' : 'Auto Rotate 60s'}
                  </button>
                )}
              </div>

              {hasLiveMatches ? (
                <div className={`grid gap-3 ${isTablet ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                  {displayMatches.map((m, idx) => {
                    const mChase =
                      (m.phase === 'second_innings' || m.phase === 'completed') && Boolean(m.secondInnings);
                    const mTarget = m.target ?? m.firstInnings.runs + 1;
                    const mModelB =
                      mChase && m.secondInnings
                        ? calculateModelB({
                            overs: m.secondInnings.overs,
                            runs: m.secondInnings.runs,
                            wickets: m.secondInnings.wickets,
                            target: mTarget,
                            battingFirstTeam: m.firstInnings.teamName,
                            chasingTeam: m.secondInnings.teamName,
                          })
                        : null;
                    const mModelA =
                      !mChase && m.phase === 'first_innings'
                        ? calculateModelA({
                            overs: m.firstInnings.overs,
                            runs: m.firstInnings.runs,
                            wickets: m.firstInnings.wickets,
                            scoreAt10: m.firstInnings.scoreAt10,
                            runsLast3Overs: m.firstInnings.runsLast3Overs,
                            venue: m.venue,
                          })
                        : null;
                    const isSelected = idx === safeMatchIndex && activeTab === 'matches';

                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleOpenMatch(idx)}
                        className={`w-full text-left rounded-2xl p-4 bg-[#0d0d0d] border transition-colors cursor-pointer active:scale-[0.99] ${
                          isSelected ? 'border-[#FFD700]/70' : 'border-[#FFD700]/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] uppercase tracking-wider text-[#00F5FF] font-semibold">
                            {getMatchPhaseLabel(m)} · {m.seriesLine}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[#FFD700]/70 shrink-0" />
                        </div>

                        <div className="mt-2.5 space-y-1.5 tabular-nums">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[15px] font-bold text-[#FFD700] truncate">
                              {m.firstInnings.teamName}
                            </span>
                            <span className="text-[15px] font-bold text-[#FFD700] whitespace-nowrap">
                              {m.firstInnings.runs}/{m.firstInnings.wickets}{' '}
                              <span className="text-[12px] font-normal text-[#FFD700]/70">
                                ({formatOversDisplay(m.firstInnings.overs)})
                              </span>
                            </span>
                          </div>
                          {m.secondInnings && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[15px] font-bold text-[#00F5FF] truncate">
                                {m.secondInnings.teamName}
                              </span>
                              <span className="text-[15px] font-bold text-[#00F5FF] whitespace-nowrap">
                                {m.secondInnings.runs}/{m.secondInnings.wickets}{' '}
                                <span className="text-[12px] font-normal text-[#00F5FF]/75">
                                  ({formatOversDisplay(m.secondInnings.overs)})
                                </span>
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-[#FFD700]/15 flex items-center justify-between gap-2 text-[12px]">
                          {mModelB ? (
                            <>
                              <span className="text-[#39FF14] font-bold truncate">
                                {mModelB.winnerText}
                              </span>
                              <span className="text-[#FFD700]/80 tabular-nums whitespace-nowrap">
                                Cap {Math.round(mModelB.projectedTotal)} ·{' '}
                                {calculateChaseSuccessPercent(mModelB, mTarget, isMatchFinished(m))}%
                              </span>
                            </>
                          ) : mModelA ? (
                            <span className="text-[#00F5FF] font-semibold tabular-nums">
                              Projected: {mModelA.projectedScore}
                            </span>
                          ) : (
                            <span className="text-[#FFD700]/70">Tap for full match details</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-[#0d0d0d] border border-[#FFD700]/25 rounded-2xl p-5 text-center">
                  <div className="text-[#FFD700] font-semibold text-[15px]">
                    No live ODI match right now
                  </div>
                  <p className="text-[13px] text-[#FFD700]/70 mt-1">
                    Automatically updates every 15 seconds when a 50-over match begins.
                  </p>
                </div>
              )}

              {/* Upcoming Next Match */}
              {nextMatch && (
                <div className="bg-[#0d0d0d] border border-[#00F5FF]/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#00F5FF] font-semibold">
                    {nextMatch.labelPrefix ?? 'Next Match'}
                  </div>
                  <div className="text-[17px] font-bold text-[#FFD700] mt-1">
                    {nextMatch.matchTitle}
                  </div>
                  <div className="text-[13px] text-[#FFD700]/80 mt-0.5">{nextMatch.dateTimeIst}</div>
                  <div className="text-[12px] text-[#FFD700]/65 mt-0.5">{nextMatch.seriesLine}</div>
                </div>
              )}

              {/* Quick Demo Layout Preview Switcher */}
              <div className="bg-[#0d0d0d] border border-[#FFD700]/20 rounded-2xl p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-[#FFD700]/65 font-semibold mb-2">
                  Layout Previews
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'first_innings' as MobilePreviewMode, label: '1st Inn Preview' },
                    { id: 'second_innings' as MobilePreviewMode, label: '2nd Inn Preview' },
                    { id: 'innings_break' as MobilePreviewMode, label: 'Innings Break' },
                    { id: 'projected_history' as MobilePreviewMode, label: 'Proj History' },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => {
                        onSetManualOverride(btn.id);
                        if (btn.id === 'projected_history') {
                          setScorecardSegment('proj');
                          onChangeTab('scorecard', true);
                        } else if (btn.id === 'innings_break') {
                          setScorecardSegment('first');
                          onChangeTab('scorecard', true);
                        } else {
                          onChangeTab('live', true);
                        }
                      }}
                      className="min-h-[44px] px-3 rounded-xl border border-[#FFD700]/30 bg-black text-[#FFD700] text-[13px] font-semibold cursor-pointer active:bg-[#FFD700]/15"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SCORECARD & PROJECTED HISTORY TAB */}
          {activeTab === 'scorecard' && (
            <div className="space-y-3.5 font-sans">
              <div>
                <h1 className="gold-3d font-georgia font-bold text-[22px] leading-tight">
                  {activeMatch.teamA} v {activeMatch.teamB}
                </h1>
                <div className="text-[12px] text-[#FFD700]/75 mt-0.5">
                  {activeMatch.seriesLine} · Target {target}
                </div>
              </div>

              {/* Segmented Switcher */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#111] border border-[#FFD700]/25 rounded-xl">
                <button
                  type="button"
                  onClick={() => setScorecardSegment('first')}
                  className={`min-h-[44px] px-2 rounded-lg text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    scorecardSegment === 'first'
                      ? 'bg-[#FFD700] text-black'
                      : 'text-[#FFD700]/80'
                  }`}
                >
                  1st Inn
                </button>
                <button
                  type="button"
                  disabled={!activeMatch.secondInnings}
                  onClick={() => setScorecardSegment('second')}
                  className={`min-h-[44px] px-2 rounded-lg text-[12px] font-bold whitespace-nowrap transition-colors ${
                    scorecardSegment === 'second'
                      ? 'bg-[#FFD700] text-black'
                      : activeMatch.secondInnings
                        ? 'text-[#FFD700]/80 cursor-pointer'
                        : 'text-[#FFD700]/30 cursor-not-allowed'
                  }`}
                >
                  2nd Inn
                </button>
                <button
                  type="button"
                  onClick={() => setScorecardSegment('proj')}
                  className={`min-h-[44px] px-2 rounded-lg text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    scorecardSegment === 'proj'
                      ? 'bg-[#FFD700] text-black'
                      : 'text-[#FFD700]/80'
                  }`}
                >
                  Proj History
                </button>
              </div>

              {scorecardSegment === 'proj' ? (
                <div className="space-y-3">
                  <div className="text-[12px] text-[#FFD700]/80 text-center tabular-nums">
                    {activeMatch.firstInnings.teamName} Final: {activeMatch.firstInnings.runs}/
                    {activeMatch.firstInnings.wickets} (
                    {formatOversDisplay(activeMatch.firstInnings.overs)} ov) · Diff = Actual − Projected
                  </div>
                  <div className={`grid gap-3 ${isTablet ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                    <MobileProjectionTable
                      heading="Overs 5 – 40 (Every 5 Overs)"
                      overs={LEFT_OVERS}
                      byOver={byOver}
                      actualTotal={activeMatch.firstInnings.runs}
                    />
                    <MobileProjectionTable
                      heading="Overs 41 – 49 (Every Over)"
                      overs={RIGHT_OVERS}
                      byOver={byOver}
                      actualTotal={activeMatch.firstInnings.runs}
                    />
                  </div>
                </div>
              ) : scorecardSegment === 'second' && activeMatch.secondInnings ? (
                <MobileInningsScorecard innings={activeMatch.secondInnings} />
              ) : (
                <MobileInningsScorecard innings={activeMatch.firstInnings} />
              )}
            </div>
          )}

          {/* PAST PREDICTIONS HISTORY TAB */}
          {activeTab === 'history' && (
            <div className="space-y-3.5 font-sans">
              <div>
                <h1 className="gold-3d font-georgia font-bold text-[22px]">Past Predictions</h1>
                <div className="text-[12px] text-[#FFD700]/75 mt-0.5">
                  {isIntlPast ? 'International ODIs (10)' : 'Recent 50-Over Matches (10)'}
                  {!isScorePast && (
                    <span className="text-[#39FF14] font-bold ml-2 tabular-nums">
                      · {pastWonCount}/{activePastList.length} right
                    </span>
                  )}
                </div>
              </div>

              {/* 4-Page Touch Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {(
                  [
                    { id: 'local_score' as PastSubPage, label: 'Local Score' },
                    { id: 'local_winner' as PastSubPage, label: 'Local Winner' },
                    { id: 'intl_score' as PastSubPage, label: 'Intl 10 Score' },
                    { id: 'intl_winner' as PastSubPage, label: 'Intl 10 Winner' },
                  ]
                ).map((tab) => {
                  const active = pastSubPage === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onSelectPastSubPage(tab.id)}
                      className={`min-h-[40px] px-3.5 rounded-lg border text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#FFD700] text-black border-[#FFD700]'
                          : 'bg-[#0e0e0e] text-[#FFD700]/80 border-[#FFD700]/30'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {isScorePast ? (
                <div className="bg-[#0d0d0d] border border-[#FFD700]/25 rounded-2xl overflow-hidden">
                  <div className="grid grid-cols-12 px-2.5 py-2 bg-[#FFD700]/10 text-[11px] font-bold uppercase text-[#FFD700]">
                    <div className="col-span-5 text-left">Match</div>
                    <div className="col-span-2 text-right">Pred</div>
                    <div className="col-span-2 text-right">Act</div>
                    <div className="col-span-3 text-right">Min / Max</div>
                  </div>
                  <div className="divide-y divide-[#FFD700]/12 tabular-nums">
                    {activePastList.map((p, idx) => {
                      const hasPred = p.hasPrediction !== false && p.projectedFirst !== undefined;
                      const pred = p.projectedFirst ?? 0;
                      const actual = p.actualFirst ?? 0;
                      const fb = hasPred ? p.scoreDiff ?? actual - pred : undefined;
                      const minD = hasPred ? p.minDiff ?? fb : undefined;
                      const maxD = hasPred ? p.maxDiff ?? fb : undefined;
                      return (
                        <div key={p.id} className="grid grid-cols-12 px-2.5 py-2.5 items-center text-[12px]">
                          <div className="col-span-5 min-w-0 pr-1">
                            <div className="text-[#FFD700] font-semibold truncate">
                              {idx + 1}. {p.matchTitle}
                            </div>
                            {p.evalOverFirst !== undefined && (
                              <div className="text-[11px] text-[#00F5FF]/80 truncate">
                                Over {p.evalOverFirst}
                                {p.evalScoreFirst ? ` (${p.evalScoreFirst})` : ''}
                              </div>
                            )}
                          </div>
                          <div className="col-span-2 text-right font-bold text-[#00F5FF]">
                            {hasPred ? pred : 'N/A'}
                          </div>
                          <div className="col-span-2 text-right font-bold text-[#FFD700]">
                            {actual}
                          </div>
                          <div className="col-span-3 text-right font-bold whitespace-nowrap">
                            <span className="text-[#39FF14]">{hasPred ? formatSigned(minD) : '—'}</span>
                            <span className="text-[#FFD700]/40"> / </span>
                            <span className="text-[#ff7847]">{hasPred ? formatSigned(maxD) : '—'}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activePastList.map((p, idx) => (
                    <div
                      key={p.id}
                      className="bg-[#0d0d0d] border border-[#FFD700]/22 rounded-xl px-3.5 py-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[14px] font-bold text-[#FFD700] leading-snug">
                            {idx + 1}. {p.matchTitle}
                          </div>
                          <div className="text-[12px] text-[#FFD700]/65 mt-0.5 truncate">
                            {p.dateLabel ? `${p.dateLabel} · ` : ''}
                            {p.seriesLine}
                          </div>
                        </div>
                        <span
                          className={`text-[12px] font-bold shrink-0 ${
                            p.won ? 'text-[#39FF14]' : 'text-[#ff2d2d]'
                          }`}
                        >
                          {p.won ? 'WON' : 'FAILED'}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[13px] tabular-nums">
                        <span className="text-[#00F5FF] font-bold truncate">Call: {p.ourCall}</span>
                        {p.evalOverSecond !== undefined && (
                          <span className="text-[11px] text-[#FFD700]/80 whitespace-nowrap">
                            {formatOrdinal(p.evalOverSecond)} ov
                            {p.evalScoreSecond ? ` (${p.evalScoreSecond})` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reserved Ad Slot (non-intrusive, zero active ad networks) */}
          <AdSlotPlaceholder
            variant={isTablet ? 'tablet-banner' : 'mobile-banner'}
            slotId="rmps-mobile-inline-banner"
          />

          {/* Mobile Footer — Admin, Disclaimer, Attribution, Accuracy */}
          <footer className="pt-3 border-t border-[#FFD700]/20 text-center space-y-2.5 font-sans">
            <div className="flex items-center justify-center gap-2.5">
              <div className="w-9 h-9 rounded-full border-2 border-[#FFD700] overflow-hidden bg-black shrink-0">
                <img
                  src="./assets/aistudio/photo_2fa41c2a.jpg"
                  alt="Rijil Madhavan"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="text-left leading-tight">
                <div className="text-[#FFD700] font-bold text-[13px] tracking-wide">
                  RIJIL MADHAVAN
                </div>
                <div className="text-[#FFD700]/70 text-[11px]">Admin · +91 9946263676</div>
              </div>
            </div>

            <p className="text-[11px] text-[#FFD700]/70 leading-relaxed max-w-md mx-auto">
              Disclaimer: The winner prediction is not a single fixed prediction. It is made according to
              the course of the match, and it may change if the course of the match changes.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12px] text-[#FFD700]/80">
              {showLogo && (
                <img
                  src="./ads/logo.png"
                  alt="Sponsor logo"
                  referrerPolicy="no-referrer"
                  className="max-h-[20px] object-contain"
                  onError={() => setShowLogo(false)}
                />
              )}
              <a
                href="https://sportscore.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-[#FFD700]"
              >
                Powered by SportScore
              </a>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Model: 200 of 200 final calls</span>
            </div>
          </footer>
        </div>
      </main>

      {/* Fixed Bottom Navigation Bar (Android native-style thumb zone, 60px) */}
      <nav
        aria-label="Mobile navigation"
        className="mobile-safe-bottom shrink-0 z-40 bg-black/95 backdrop-blur-md border-t border-[#FFD700]/30"
      >
        <div className="grid grid-cols-4 h-[60px] max-w-3xl mx-auto">
          {(
            [
              { id: 'live' as MobileTab, label: 'Live', Icon: Radio },
              { id: 'matches' as MobileTab, label: 'Matches', Icon: List },
              { id: 'scorecard' as MobileTab, label: 'Scorecard', Icon: ClipboardList },
              { id: 'history' as MobileTab, label: 'History', Icon: Trophy },
            ]
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id, true)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  active ? 'text-[#FFD700]' : 'text-[#FFD700]/55 active:text-[#FFD700]/85'
                }`}
              >
                <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.8} />
                <span className="text-[11px] font-sans font-semibold tracking-tight leading-none whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
