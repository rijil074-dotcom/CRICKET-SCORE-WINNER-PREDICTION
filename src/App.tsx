/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdSlotPlaceholder } from './components/AdSlotPlaceholder';
import { BroadcastStage } from './components/BroadcastStage';
import { MobileAppShell, MobileTab } from './components/mobile/MobileAppShell';
import { PopupAdBar, PopupAdMedia } from './components/PopupAdBar';
import { WhatsAppBanner } from './components/WhatsAppBanner';
import { MatchView } from './components/views/MatchView';
import { PastPredictionsView, PastSubPage } from './components/views/PastPredictionsView';
import { ProjectedScoreHistoryView } from './components/views/ProjectedScoreHistoryView';
import { ScoreboardView } from './components/views/ScoreboardView';
import { useAdaptiveLayout } from './hooks/useAdaptiveLayout';
import {
  DEMO_FIRST_INNINGS_MATCH,
  DEMO_INNINGS_BREAK_MATCH,
  DEMO_MATCHES,
  DEMO_SECOND_INNINGS_MATCH,
  getNextVerifiedInternationalOdi,
  loadIntlHistory,
  loadPastPredictions,
  mergeAndSaveIntlHistory,
  PREVIEW_META_TEXT,
  savePastPredictions,
} from './data/demoData';
import {
  calculateChaseSuccessPercent,
  calculateModelB,
  formatOversDisplay,
} from './lib/models';
import {
  getLockedWinnerCall,
  isMatchFinished,
  mergeServerHistory,
  recordMatchPredictions,
  ServerMatchLock,
} from './lib/predictionLock';
import {
  fetchSportScoreLiveMatches,
  fetchSportScoreMatchDetail,
} from './lib/sportscore';
import { MatchData, PastPrediction, UpcomingMatch } from './types/cricket';

type ManualOverride =
  | null
  | 'second_innings'
  | 'first_innings'
  | 'innings_break'
  | 'projected_history'
  | 'scoreboard_0'
  | 'scoreboard_1'
  | 'past_predictions';

const ROTATION_INTERVAL_MS = 60_000; // 1 minute per match page
const API_POLL_INTERVAL_MS = 15_000; // 15 seconds live score + list polling
const SCOREBOARD_EVERY_MS = 5 * 60_000; // every 5 minutes
const SCOREBOARD_DURATION_MS = 60_000; // 60s total (30s per team)
const BREAK_SUBPAGE_MS = 30_000; // rotate Innings Break Scoreboard <-> Projected Score History every 30s
const PAST_ROTATE_MS = 30_000; // 30s per past prediction spotlight
const PAST_SUBPAGE_MS = 20_000; // rotate Local Score -> Local Winner -> Intl Score -> Intl Winner every 20s
const AD_FIRST_DELAY_MS = 60_000; // First ad after 1 minute open
const AD_REPEAT_INTERVAL_MS = 5 * 60_000; // Repeat every 5 minutes thereafter
const AD_DISPLAY_DURATION_MS = 30_000; // Run ad for 30 seconds

type SponsorMedia = { type: 'video' | 'image'; src: string } | null;

function formatIstClock(date: Date): string {
  return date.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function App() {
  const isStreamMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('stream') === '1';
  }, []);

  const [istTime, setIstTime] = useState(() => formatIstClock(new Date()));
  const [liveMatches, setLiveMatches] = useState<MatchData[]>([]);
  const [nextMatch, setNextMatch] = useState<UpcomingMatch | null>(() =>
    getNextVerifiedInternationalOdi(),
  );
  const [apiFresh, setApiFresh] = useState<boolean>(true);
  const [matchIndex, setMatchIndex] = useState<number>(0);
  const [inScoreboardBlock, setInScoreboardBlock] = useState<boolean>(false);
  const [scoreboardTeamIndex, setScoreboardTeamIndex] = useState<0 | 1>(0);
  const [pastSpotlight, setPastSpotlight] = useState<number>(0);
  const [pastSubPage, setPastSubPage] = useState<PastSubPage>('local_score');
  const [breakSubPage, setBreakSubPage] = useState<'scoreboard' | 'projected_history'>('scoreboard');
  const [pastPredictions, setPastPredictions] = useState<PastPrediction[]>(() => loadPastPredictions());
  const [intlHistory, setIntlHistory] = useState<PastPrediction[]>(() => loadIntlHistory());
  const [manualOverride, setManualOverride] = useState<ManualOverride>(null);
  const [showLogo, setShowLogo] = useState<boolean>(true);
  const [showSponsorOverlay, setShowSponsorOverlay] = useState<boolean>(false);
  const [sponsorMedia, setSponsorMedia] = useState<SponsorMedia>(null);
  const [popupMedia, setPopupMedia] = useState<PopupAdMedia | null>(null);
  const [showVisitorAd, setShowVisitorAd] = useState<boolean>(false);
  const [popupAdMuted, setPopupAdMuted] = useState<boolean>(true);
  const { isMobileLayout, isTablet } = useAdaptiveLayout(isStreamMode);
  const [mobileTab, setMobileTab] = useState<MobileTab>('live');
  const [autoRotatePaused, setAutoRotatePaused] = useState<boolean>(false);
  const [audioMuted, setAudioMuted] = useState<boolean>(false);
  const [controlsVisible, setControlsVisible] = useState<boolean>(false);
  const [, setHistoryVersion] = useState<number>(0);

  // Sync mobile tab & selected match with browser history for Android back button support
  const handleChangeMobileTab = useCallback(
    (nextTab: MobileTab, pushHistory = false) => {
      setMobileTab(nextTab);
      if (pushHistory && typeof window !== 'undefined' && window.history?.pushState) {
        window.history.pushState(
          { rmpsTab: nextTab, rmpsMatchIndex: matchIndexRef.current },
          '',
        );
      }
    },
    [],
  );

  useEffect(() => {
    if (!isMobileLayout || isStreamMode) return;
    const onPopState = (event: PopStateEvent) => {
      const state = event.state as { rmpsTab?: MobileTab; rmpsMatchIndex?: number } | null;
      if (state?.rmpsTab) {
        setMobileTab(state.rmpsTab);
        if (typeof state.rmpsMatchIndex === 'number') {
          setMatchIndex(state.rmpsMatchIndex);
        }
      } else {
        setMobileTab('live');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isMobileLayout, isStreamMode]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userMutedRef = useRef<boolean>(false);
  const liveMatchesRef = useRef<MatchData[]>(liveMatches);
  const matchIndexRef = useRef<number>(matchIndex);
  const rotationCountRef = useRef<number>(0);

  useEffect(() => {
    liveMatchesRef.current = liveMatches;
  }, [liveMatches]);

  useEffect(() => {
    matchIndexRef.current = matchIndex;
  }, [matchIndex]);

  // 1-second IST Clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setIstTime(formatIstClock(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Probe VPS sponsor ad (/ads/sponsor.*) and pop-up ad (/ads/popup.*) files
  useEffect(() => {
    let active = true;
    const probeList = async (
      candidates: Array<{ type: 'video' | 'image'; src: string; mime: string }>,
    ): Promise<SponsorMedia> => {
      for (const item of candidates) {
        try {
          const res = await fetch(item.src, { method: 'HEAD' });
          if (res.ok && res.headers.get('content-type')?.includes(item.mime)) {
            return { type: item.type, src: item.src };
          }
        } catch {
          // optional file missing on server
        }
      }
      return null;
    };

    const run = async () => {
      const [mainAd, popAd] = await Promise.all([
        probeList([
          { type: 'video', src: './ads/sponsor.mp4', mime: 'video' },
          { type: 'image', src: './ads/sponsor.png', mime: 'image' },
          { type: 'image', src: './ads/sponsor.jpg', mime: 'image' },
          { type: 'image', src: './ads/sponsor.webp', mime: 'image' },
        ]),
        probeList([
          { type: 'video', src: './ads/popup.mp4', mime: 'video' },
          { type: 'image', src: './ads/popup.png', mime: 'image' },
          { type: 'image', src: './ads/popup.jpg', mime: 'image' },
          { type: 'image', src: './ads/popup.webp', mime: 'image' },
        ]),
      ]);
      if (!active) return;
      if (mainAd) setSponsorMedia(mainAd);
      if (popAd) setPopupMedia(popAd);
      else if (mainAd) setPopupMedia(mainAd);
    };

    run();
    return () => {
      active = false;
    };
  }, []);

  // Poll server-recorded history (./api/history) and SportScore API every 15s
  const pollSportScore = useCallback(async () => {
    try {
      const histRes = await fetch('./api/history', { cache: 'no-store' });
      if (histRes.ok) {
        const contentType = histRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const histJson = (await histRes.json()) as {
            ok?: boolean;
            records?: Record<string, ServerMatchLock>;
          };
          if (histJson.ok && histJson.records && mergeServerHistory(histJson.records)) {
            setHistoryVersion((v) => v + 1);
          }
        }
      }
    } catch {
      // Static-only hosting (e.g., GitHub Pages) has no /api/history — fall back to localStorage silently
    }

    const listResult = await fetchSportScoreLiveMatches();

    if (listResult.ok) {
      setApiFresh(true);
      setNextMatch(listResult.nextMatch ?? getNextVerifiedInternationalOdi());
      if (listResult.recentFinished.length > 0) {
        setPastPredictions(listResult.recentFinished);
        savePastPredictions(listResult.recentFinished);
      }
      if (listResult.recentInternationalFinished.length > 0) {
        setIntlHistory(mergeAndSaveIntlHistory(listResult.recentInternationalFinished));
      }
      if (listResult.matches.length > 0) {
        const currentIdx = matchIndexRef.current % listResult.matches.length;
        const targetMatch = listResult.matches[currentIdx];
        const detailResult = await fetchSportScoreMatchDetail(targetMatch);

        if (detailResult.ok && detailResult.match) {
          const updated = listResult.matches.map((m, i) =>
            i === currentIdx ? detailResult.match! : m,
          );
          updated.forEach(recordMatchPredictions);
          setLiveMatches(updated);
          setApiFresh(true);
        } else {
          listResult.matches.forEach(recordMatchPredictions);
          setLiveMatches(listResult.matches);
          if (!detailResult.ok) setApiFresh(false);
        }
      } else {
        setLiveMatches([]);
      }
    } else {
      // Keep last good figures on screen; just flip status dot to red
      setApiFresh(false);
    }
  }, []);

  useEffect(() => {
    pollSportScore();
    const id = window.setInterval(pollSportScore, API_POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [pollSportScore]);

  // Multi-match rotation every 1 minute (60s)
  const displayMatches = useMemo(() => {
    if (liveMatches.length > 0) return liveMatches;
    return DEMO_MATCHES;
  }, [liveMatches]);

  const triggerSponsorAd = useCallback(() => {
    if (sponsorMedia) {
      setShowSponsorOverlay(true);
    } else if (!isStreamMode) {
      setShowVisitorAd(true);
    }
  }, [sponsorMedia, isStreamMode]);

  // Rotate live match pages every 1 minute (60s)
  useEffect(() => {
    if (
      manualOverride !== null ||
      showSponsorOverlay ||
      inScoreboardBlock ||
      (isMobileLayout && autoRotatePaused)
    ) {
      return;
    }
    const id = window.setInterval(() => {
      rotationCountRef.current += 1;
      if (displayMatches.length > 1) {
        setMatchIndex((prev) => (prev + 1) % displayMatches.length);
      }
    }, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [
    displayMatches.length,
    manualOverride,
    showSponsorOverlay,
    inScoreboardBlock,
    isMobileLayout,
    autoRotatePaused,
  ]);

  // Ad schedule: first ad after 1 minute open (runs 30s), then repeats every 5 minutes (runs 30s).
  // Runs full-screen sponsor overlay if /ads/sponsor.* exists; in visitor mode also displays default-muted pop-up ad bar.
  useEffect(() => {
    let repeatTimer: number | undefined;
    const fireCycle = () => {
      if (sponsorMedia) {
        setShowSponsorOverlay(true);
      }
      if (!isStreamMode) {
        setShowVisitorAd(true);
      }
    };

    const firstTimer = window.setTimeout(() => {
      fireCycle();
      repeatTimer = window.setInterval(fireCycle, AD_REPEAT_INTERVAL_MS);
    }, AD_FIRST_DELAY_MS);

    return () => {
      window.clearTimeout(firstTimer);
      if (repeatTimer !== undefined) window.clearInterval(repeatTimer);
    };
  }, [sponsorMedia, isStreamMode]);

  // Advance to the next match right after a full-screen VPS sponsor ad finishes
  const finishSponsorAd = useCallback(() => {
    setShowSponsorOverlay(false);
    if (displayMatches.length > 1 && manualOverride === null) {
      setMatchIndex((prev) => (prev + 1) % displayMatches.length);
    }
  }, [displayMatches.length, manualOverride]);

  // Auto-close full-screen sponsor ad after 30s
  useEffect(() => {
    if (!showSponsorOverlay) return;
    const timer = window.setTimeout(finishSponsorAd, AD_DISPLAY_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [showSponsorOverlay, finishSponsorAd]);

  // Auto-close pop-up ad after 30s
  useEffect(() => {
    if (!showVisitorAd) return;
    const timer = window.setTimeout(() => setShowVisitorAd(false), AD_DISPLAY_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [showVisitorAd]);

  // Every 5 minutes: 60s Scoreboard block (30s first team, 30s second team) — paused during ads
  useEffect(() => {
    if (manualOverride !== null || showSponsorOverlay || showVisitorAd) return;
    const triggerScoreboard = () => {
      setInScoreboardBlock(true);
      setScoreboardTeamIndex(0);
      const tTeam2 = window.setTimeout(() => setScoreboardTeamIndex(1), 30_000);
      const tEnd = window.setTimeout(() => setInScoreboardBlock(false), SCOREBOARD_DURATION_MS);
      return () => {
        window.clearTimeout(tTeam2);
        window.clearTimeout(tEnd);
      };
    };

    let cleanupInner: (() => void) | undefined;
    const interval = window.setInterval(() => {
      cleanupInner = triggerScoreboard();
    }, SCOREBOARD_EVERY_MS);

    return () => {
      window.clearInterval(interval);
      if (cleanupInner) cleanupInner();
    };
  }, [manualOverride, showSponsorOverlay, showVisitorAd]);

  // Rotate Past Predictions spotlight every 30s
  useEffect(() => {
    const id = window.setInterval(() => {
      setPastSpotlight((prev) => (prev + 1) % Math.max(1, pastPredictions.length));
    }, PAST_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [pastPredictions.length]);

  // Rotate Past Predictions pages: Local Score -> Local Winner -> Intl 10 Score -> Intl 10 Winner every 20s
  useEffect(() => {
    const id = window.setInterval(() => {
      setPastSubPage((prev) =>
        prev === 'local_score'
          ? 'local_winner'
          : prev === 'local_winner'
            ? 'intl_score'
            : prev === 'intl_score'
              ? 'intl_winner'
              : 'local_score',
      );
    }, PAST_SUBPAGE_MS);
    return () => window.clearInterval(id);
  }, []);

  // Rotate Innings Break pages: Scoreboard <-> Projected Score History every 30s
  useEffect(() => {
    const id = window.setInterval(() => {
      setBreakSubPage((prev) => (prev === 'scoreboard' ? 'projected_history' : 'scoreboard'));
    }, BREAK_SUBPAGE_MS);
    return () => window.clearInterval(id);
  }, []);

  // Keyboard shortcuts for quick previewing (1-7, 0 = auto)
  useEffect(() => {
    if (isStreamMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') setManualOverride('first_innings');
      else if (e.key === '2') setManualOverride('second_innings');
      else if (e.key === '3') setManualOverride('innings_break');
      else if (e.key === '4') setManualOverride('scoreboard_0');
      else if (e.key === '5') setManualOverride('scoreboard_1');
      else if (e.key === '6') setManualOverride('past_predictions');
      else if (e.key === '7') setManualOverride('projected_history');
      else if (e.key === '0') setManualOverride(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isStreamMode]);

  // Continuous looping background flute music (auto-plays softly; unlocks on first interaction if browser blocks autoplay)
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    const tryStart = async () => {
      if (userMutedRef.current) return;
      el.volume = 0.25;
      el.muted = false;
      try {
        await el.play();
        setAudioMuted(false);
      } catch {
        // Browser blocked unmuted autoplay until first user gesture; fall back to muted loop
        el.muted = true;
        setAudioMuted(true);
        el.play().catch(() => {});
      }
    };

    tryStart();

    const unlock = () => {
      if (userMutedRef.current) return;
      el.muted = false;
      el.volume = 0.25;
      el.play()
        .then(() => {
          setAudioMuted(false);
        })
        .catch(() => {});
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Pause background flute music while a main video sponsor ad plays OR while viewer unmutes a pop-up video ad
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const mainVideoPlaying = showSponsorOverlay && sponsorMedia?.type === 'video';
    const popupVideoUnmuted = showVisitorAd && popupMedia?.type === 'video' && !popupAdMuted;
    if (mainVideoPlaying || popupVideoUnmuted) {
      el.pause();
    } else if (!userMutedRef.current) {
      el.volume = 0.25;
      el.play().catch(() => {});
    }
  }, [showSponsorOverlay, sponsorMedia, showVisitorAd, popupMedia, popupAdMuted]);

  const toggleAudio = () => {
    const nextMuted = !audioMuted;
    userMutedRef.current = nextMuted;
    setAudioMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
      if (!nextMuted) {
        audioRef.current.volume = 0.25;
        audioRef.current.play().catch(() => {});
      }
    }
  };

  // Resolve active match & view
  const safeIdx = matchIndex % Math.max(1, displayMatches.length);
  const autoMatch = displayMatches[safeIdx] ?? DEMO_SECOND_INNINGS_MATCH;

  let activeMatch: MatchData = autoMatch;
  let activeMode: 'match' | 'innings_break' | 'projected_history' | 'scoreboard' | 'past_predictions' = 'match';
  let activeScoreboardTeam: 0 | 1 = scoreboardTeamIndex;

  if (manualOverride === 'first_innings') {
    activeMatch = DEMO_FIRST_INNINGS_MATCH;
    activeMode = 'match';
  } else if (manualOverride === 'second_innings') {
    activeMatch = DEMO_SECOND_INNINGS_MATCH;
    activeMode = 'match';
  } else if (manualOverride === 'innings_break') {
    activeMatch = DEMO_INNINGS_BREAK_MATCH;
    activeMode = 'innings_break';
  } else if (manualOverride === 'projected_history') {
    activeMatch = liveMatches.length > 0 ? autoMatch : DEMO_INNINGS_BREAK_MATCH;
    activeMode = 'projected_history';
  } else if (manualOverride === 'scoreboard_0') {
    activeMatch = autoMatch;
    activeMode = 'scoreboard';
    activeScoreboardTeam = 0;
  } else if (manualOverride === 'scoreboard_1') {
    activeMatch = autoMatch;
    activeMode = 'scoreboard';
    activeScoreboardTeam = 1;
  } else if (manualOverride === 'past_predictions') {
    activeMode = 'past_predictions';
  } else if (liveMatches.length === 0) {
    // When no live ODI match is running, always show PAST PREDICTIONS (never the demo match)
    activeMode = 'past_predictions';
  } else if (autoMatch.phase === 'innings_break') {
    activeMode = breakSubPage === 'projected_history' ? 'projected_history' : 'innings_break';
  } else if (inScoreboardBlock) {
    activeMode = 'scoreboard';
  } else {
    activeMode = 'match';
  }

  const activeInnings =
    (activeMatch.phase === 'second_innings' || activeMatch.phase === 'completed') &&
    activeMatch.secondInnings
      ? activeMatch.secondInnings
      : activeMatch.firstInnings;

  const isPastMode = activeMode === 'past_predictions';
  const isIntlPast = pastSubPage === 'intl_score' || pastSubPage === 'intl_winner';
  const activePastSource = isIntlPast ? intlHistory : pastPredictions;
  const spotlightPast = activePastSource[pastSpotlight % Math.max(1, activePastSource.length)];

  const isBannerChase =
    !isPastMode &&
    (activeMatch.phase === 'second_innings' || activeMatch.phase === 'completed') &&
    Boolean(activeMatch.secondInnings);
  const bannerTarget = activeMatch.target ?? activeMatch.firstInnings.runs + 1;
  const bannerMatchDone = isBannerChase && isMatchFinished(activeMatch);
  const bannerModelB =
    isBannerChase && activeMatch.secondInnings
      ? (bannerMatchDone ? getLockedWinnerCall(activeMatch) : null) ??
        calculateModelB({
          overs: activeMatch.secondInnings.overs,
          runs: activeMatch.secondInnings.runs,
          wickets: activeMatch.secondInnings.wickets,
          target: bannerTarget,
          battingFirstTeam: activeMatch.firstInnings.teamName,
          chasingTeam: activeMatch.secondInnings.teamName,
        })
      : null;
  const bannerWinningScore = bannerModelB ? Math.round(bannerModelB.projectedTotal) : null;
  const bannerSuccessPercent = bannerModelB
    ? calculateChaseSuccessPercent(bannerModelB, bannerTarget, bannerMatchDone)
    : null;

  const fowText = isPastMode
    ? spotlightPast?.marginText
      ? `Latest Result: ${spotlightPast.matchTitle} — ${spotlightPast.marginText}`
      : 'No live ODI match right now — Showing Past Predictions'
    : activeInnings.fallOfWickets.length > 0
      ? `Fall of wickets: ${activeInnings.fallOfWickets.join(', ')}`
      : activeInnings.wickets > 0
        ? `Fall of wickets: ${activeInnings.wickets} wicket${activeInnings.wickets > 1 ? 's' : ''} down`
        : 'Fall of wickets: None yet';

  const tickerItems = isPastMode
    ? activePastSource.map(
        (p) => `${p.matchTitle} (${p.seriesLine})${p.marginText ? ` · ${p.marginText}` : ''}`,
      )
    : [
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
      : `${activeMatch.teamA} v ${activeMatch.teamB}   •   ${activeMatch.seriesLine}   •   ${activeMatch.venue}`;

  const matchCounterText =
    activeMode === 'past_predictions'
      ? isIntlPast
        ? `Intl ${Math.min(10, intlHistory.length)} ODIs`
        : `Past ${Math.min(10, pastPredictions.length)} calls`
      : `Match ${safeIdx + 1} of ${displayMatches.length}`;

  return (
    <>
      {/* Shared looping CC0 bamboo flute background music (persists across orientation & layout switches) */}
      <audio
        ref={audioRef}
        src="./assets/aistudio/music_flute_cc0_a0d3d14a.mp3"
        loop
        autoPlay
        preload="auto"
      />

      {/* Reserved desktop ad slot hook (non-visual, zero active ad networks) */}
      <AdSlotPlaceholder variant="desktop-banner" slotId="rmps-desktop-banner" />

      {isMobileLayout ? (
        <>
          <MobileAppShell
            istTime={istTime}
            apiFresh={apiFresh}
            isTablet={isTablet}
            audioMuted={audioMuted}
            onToggleAudio={toggleAudio}
            hasLiveMatches={liveMatches.length > 0}
            displayMatches={displayMatches}
            activeMatch={activeMatch}
            safeMatchIndex={safeIdx}
            autoRotatePaused={autoRotatePaused}
            onToggleAutoRotate={() => setAutoRotatePaused((p) => !p)}
            onSelectMatchIndex={(idx) => {
              matchIndexRef.current = idx;
              setMatchIndex(idx);
            }}
            activeTab={mobileTab}
            onChangeTab={handleChangeMobileTab}
            pastPredictions={pastPredictions}
            intlHistory={intlHistory}
            pastSubPage={pastSubPage}
            onSelectPastSubPage={setPastSubPage}
            nextMatch={nextMatch}
            manualOverride={manualOverride}
            onSetManualOverride={setManualOverride}
          />
          <PopupAdBar
            visible={!isStreamMode && showVisitorAd && !showSponsorOverlay}
            media={popupMedia}
            position="bottom"
            isMobile
            onClose={() => setShowVisitorAd(false)}
            onMuteChange={setPopupAdMuted}
          />
          {showSponsorOverlay && sponsorMedia && (
            <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
              {sponsorMedia.type === 'video' ? (
                <video
                  src={sponsorMedia.src}
                  autoPlay
                  muted={audioMuted}
                  playsInline
                  onEnded={finishSponsorAd}
                  onError={finishSponsorAd}
                  className="w-full h-full object-contain"
                />
              ) : (
                <img
                  src={sponsorMedia.src}
                  alt="Sponsor Advertisement"
                  referrerPolicy="no-referrer"
                  onError={finishSponsorAd}
                  className="w-full h-full object-contain"
                />
              )}
            </div>
          )}
        </>
      ) : (
        <BroadcastStage>
          {/* Subtle hover-only preview switcher in non-stream mode so user can inspect all 5 views */}
      {!isStreamMode && (
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 z-50 h-14 flex items-start justify-center px-6"
          onMouseEnter={() => setControlsVisible(true)}
          onMouseLeave={() => setControlsVisible(false)}
        >
          <div
            className={`mt-2 flex items-center gap-2 px-4 py-1.5 bg-black/90 border border-[#FFD700]/60 transition-opacity duration-200 text-[18px] ${
              controlsVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {[
              { id: null as ManualOverride, label: 'Auto' },
              { id: 'first_innings' as ManualOverride, label: '1st Inn' },
              { id: 'second_innings' as ManualOverride, label: '2nd Inn' },
              { id: 'innings_break' as ManualOverride, label: 'Break' },
              { id: 'projected_history' as ManualOverride, label: 'Proj History' },
              { id: 'scoreboard_0' as ManualOverride, label: 'Scoreboard' },
              { id: 'past_predictions' as ManualOverride, label: 'Past 10' },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => setManualOverride(btn.id)}
                className={`px-3 py-1 whitespace-nowrap cursor-pointer ${
                  manualOverride === btn.id
                    ? 'bg-[#FFD700] text-black font-bold'
                    : 'text-[#FFD700] hover:bg-[#FFD700]/20'
                }`}
              >
                {btn.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setManualOverride('past_predictions');
                setPastSubPage((prev) =>
                  prev === 'local_score'
                    ? 'local_winner'
                    : prev === 'local_winner'
                      ? 'intl_score'
                      : prev === 'intl_score'
                        ? 'intl_winner'
                        : 'local_score',
                );
              }}
              className="px-3 py-1 whitespace-nowrap text-[#FFD700] hover:bg-[#FFD700]/20 cursor-pointer"
            >
              Next History Page
            </button>
            <button
              type="button"
              onClick={triggerSponsorAd}
              className="px-3 py-1 whitespace-nowrap text-[#39FF14] hover:bg-[#39FF14]/20 cursor-pointer"
            >
              Test Ad
            </button>
            <button
              type="button"
              onClick={toggleAudio}
              className="px-3 py-1 whitespace-nowrap text-[#00F5FF] hover:bg-[#00F5FF]/20 cursor-pointer"
            >
              {audioMuted ? 'Unmute' : 'Mute'}
            </button>
          </div>
        </div>
      )}

      {/* MAIN 1920x1080 LOCKED LAYOUT */}
      <div className="w-full h-full flex flex-col justify-between bg-black text-center">
        {/* TOP HEADER — 236px */}
        <header className="relative h-[236px] px-10 pt-1.5 pb-1.5 flex items-center justify-between border-b-[2px] border-[#FFD700]/75 shrink-0">
          {/* TOP-LEFT: IST Clock & Match Counter */}
          <div className="w-[340px] flex flex-col items-center justify-center shrink-0">
            <div className="gold-3d font-bold tabular-nums text-[56px] leading-[1.0]">
              {istTime}
            </div>
            <div className="gold-3d font-bold text-[52px] leading-[1.0] tracking-wider">
              IST
            </div>
            <div className="gold-3d-sm text-[24px] mt-1 leading-none tabular-nums">
              {matchCounterText}
            </div>
          </div>

          {/* TOP-CENTER: Match Headline, Series, Venue, Toss */}
          <div className="flex-1 px-6 flex flex-col items-center justify-center min-w-0">
            <h1
              className={`gold-3d font-bold leading-[1.06] tracking-wide uppercase max-w-full ${
                activeMode === 'past_predictions' ? 'text-[40px] whitespace-nowrap' : 'text-[58px] truncate'
              }`}
            >
              {activeMode === 'past_predictions'
                ? 'RIJILMADHAVAN SCORE - WINNER PREDICTION'
                : `${activeMatch.teamA} v ${activeMatch.teamB}`}
            </h1>
            <div className="gold-3d-sm text-[26px] leading-tight mt-1 truncate max-w-full">
              {isPastMode
                ? 'Verified 50-Over ODI Prediction History'
                : activeMatch.seriesLine}
            </div>
            <div className="gold-3d-sm text-[23px] leading-tight mt-0.5 truncate max-w-full">
              {isPastMode
                ? nextMatch
                  ? `${nextMatch.labelPrefix ?? 'NEXT MATCH'}: ${nextMatch.matchTitle} · ${nextMatch.dateTimeIst}`
                  : 'No Live ODI Matches Now'
                : `${activeMatch.venue} · ${activeMatch.dateLabel}`}
            </div>
            <div className="gold-3d-sm text-[21px] leading-tight mt-0.5 truncate max-w-full">
              {isPastMode
                ? nextMatch
                  ? nextMatch.seriesLine
                  : 'Updates automatically every 15 seconds via SportScore'
                : activeMatch.isDemo
                  ? PREVIEW_META_TEXT
                  : activeMatch.tossLine}
            </div>
          </div>

          {/* TOP-RIGHT: MAX-SIZE Circular Gold-Bordered Photo + RIJIL MADHAVAN / Admin */}
          <div className="w-[330px] flex flex-col items-center justify-center shrink-0">
            <div className="w-[162px] h-[162px] rounded-full border-[4px] border-[#FFD700] overflow-hidden shadow-[0_0_24px_rgba(255,215,0,0.45)] bg-black shrink-0">
              <img
                src="./assets/aistudio/photo_2fa41c2a.jpg"
                alt="Rijil Madhavan"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="gold-3d font-bold text-[30px] leading-tight mt-0.5 tracking-wide whitespace-nowrap">
              RIJIL MADHAVAN
            </div>
            <div className="gold-3d-sm text-[21px] leading-none">
              Admin
            </div>
          </div>
        </header>

        {/* MIDDLE MAIN AREA */}
        <main className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
          {activeMode === 'past_predictions' ? (
            <PastPredictionsView
              predictions={pastPredictions}
              intlMatches={intlHistory}
              spotlightIndex={pastSpotlight}
              subPage={pastSubPage}
              nextMatch={nextMatch}
              onSelectSubPage={setPastSubPage}
              isStreamMode={isStreamMode}
            />
          ) : activeMode === 'innings_break' ? (
            <ScoreboardView
              match={activeMatch}
              teamIndex={0}
              isInningsBreak
              isStreamMode={isStreamMode}
              onShowProjectedHistory={() => {
                setBreakSubPage('projected_history');
                setManualOverride('projected_history');
              }}
            />
          ) : activeMode === 'projected_history' ? (
            <ProjectedScoreHistoryView
              match={activeMatch}
              isStreamMode={isStreamMode}
              onShowScoreboard={() => {
                setBreakSubPage('scoreboard');
                setManualOverride('innings_break');
              }}
            />
          ) : activeMode === 'scoreboard' ? (
            <ScoreboardView match={activeMatch} teamIndex={activeScoreboardTeam} />
          ) : (
            <MatchView match={activeMatch} />
          )}
        </main>

        {/* BOTTOM SECTION — WHATSAPP + FOW + TICKER + DISCLAIMER + FOOTER */}
        <footer className="w-full border-t-[2px] border-[#FFD700]/75 pt-1 pb-1 px-8 flex flex-col items-center justify-end shrink-0 relative bg-black">
          {/* Eye-catching WhatsApp Banner with WINNING SCORE and SUCCESS PERCENTAGE */}
          <WhatsAppBanner
            phone="+91 9946263676"
            showPredictionPrompts
            winningScore={bannerWinningScore}
            successPercent={bannerSuccessPercent}
          />

          {/* Fall of Wickets */}
          <div
            className={`gold-3d font-bold leading-tight tracking-wide truncate max-w-full ${
              fowText.length > 105 ? 'text-[22px]' : fowText.length > 75 ? 'text-[26px]' : 'text-[34px]'
            }`}
          >
            {fowText}
          </div>

          {/* Scrolling Strip — batters and bowlers */}
          <div className="w-full overflow-hidden border-y border-[#FFD700]/30 py-0.5 my-0.5">
            <div className="animate-ticker gold-3d-sm text-[22px] tracking-wide">
              <span className="pr-16">{tickerText}</span>
              <span className="pr-16">{tickerText}</span>
            </div>
          </div>

          {/* Disclaimer (two lines) */}
          <div className="gold-3d-sm text-[20px] leading-[1.15] max-w-[1740px]">
            Disclaimer: The winner prediction is not a single fixed prediction. It is made according to
            <br />
            the course of the match, and it may change if the course of the match changes.
          </div>

          {/* Bottom Attribution Row */}
          <div className="w-full flex items-center justify-between mt-1 pt-0.5 relative">
            {/* Optional Sponsor Logo Bottom-Left (hidden if missing) */}
            <div className="w-[260px] flex items-center justify-start h-[28px]">
              {showLogo && (
                <img
                  src="./ads/logo.png"
                  alt="Sponsor logo"
                  referrerPolicy="no-referrer"
                  className="max-h-[28px] object-contain"
                  onError={() => setShowLogo(false)}
                />
              )}
            </div>

            {/* Required SportScore Attribution + Green/Red Live Freshness Dot */}
            <div className="flex items-center justify-center gap-3 text-[18px] leading-none">
              <a
                href="https://sportscore.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="gold-3d-sm hover:underline"
              >
                Powered by SportScore
              </a>
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{
                  backgroundColor: apiFresh ? '#2ecc40' : '#ff2d2d',
                  boxShadow: apiFresh ? '0 0 8px #2ecc40' : '0 0 8px #ff2d2d',
                }}
                aria-label={apiFresh ? 'Live data connected' : 'Using cached data'}
              />
            </div>

            {/* Model Accuracy Bottom-Right */}
            <div className="w-[340px] text-right gold-3d-sm text-[20px] leading-none tabular-nums">
              Model: 200 of 200 final calls
            </div>
          </div>
        </footer>

        {/* VPS Sponsor Ad Overlay (runs automatically every 2 live match rotations if /ads/sponsor.* exists) */}
        {showSponsorOverlay && sponsorMedia && (
          <div className="absolute inset-0 z-40 bg-black flex items-center justify-center">
            {sponsorMedia.type === 'video' ? (
              <video
                src={sponsorMedia.src}
                autoPlay
                muted={audioMuted}
                playsInline
                onEnded={finishSponsorAd}
                onError={finishSponsorAd}
                className="w-full h-full object-contain"
              />
            ) : (
              <img
                src={sponsorMedia.src}
                alt="Sponsor Advertisement"
                referrerPolicy="no-referrer"
                onError={finishSponsorAd}
                className="w-full h-full object-contain"
              />
            )}
          </div>
        )}

        {/* Pop-up Ad Bar (visitor mode only, ALWAYS default MUTED — plays sound only on explicit Unmute) */}
        <PopupAdBar
          visible={!isStreamMode && showVisitorAd && !showSponsorOverlay}
          media={popupMedia}
          position="bottom"
          isMobile={false}
          onClose={() => setShowVisitorAd(false)}
          onMuteChange={setPopupAdMuted}
        />
      </div>
        </BroadcastStage>
      )}
    </>
  );
}
