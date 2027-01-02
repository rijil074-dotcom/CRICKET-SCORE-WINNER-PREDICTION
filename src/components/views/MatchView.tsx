import { calculateModelA, calculateModelB, formatOrdinal, formatOversDisplay } from '../../lib/models';
import {
  getLockedFirstInningsMeta,
  getLockedFirstInningsScore,
  getLockedWinnerCall,
  getLockedWinnerMeta,
  isFirstInningsFinished,
  isMatchFinished,
  recordMatchPredictions,
} from '../../lib/predictionLock';
import { MatchData } from '../../types/cricket';

interface MatchViewProps {
  match: MatchData;
}

export function MatchView({ match }: MatchViewProps) {
  const isChase =
    (match.phase === 'second_innings' || match.phase === 'completed') && Boolean(match.secondInnings);
  const firstDone = isFirstInningsFinished(match);
  const matchDone = isMatchFinished(match);
  const activeInnings = isChase && match.secondInnings ? match.secondInnings : match.firstInnings;

  // Record ongoing predictions and permanently lock them once an innings or match ends
  recordMatchPredictions(match);

  const lockedFirstScore = firstDone ? getLockedFirstInningsScore(match) : null;
  const lockedFirstMeta = firstDone ? getLockedFirstInningsMeta(match) : null;

  const modelA =
    !isChase && !firstDone
      ? calculateModelA({
          overs: match.firstInnings.overs,
          runs: match.firstInnings.runs,
          wickets: match.firstInnings.wickets,
          scoreAt10: match.firstInnings.scoreAt10,
          venue: match.venue,
          battingIndex: match.firstInnings.battingIndex,
          bowlingIndex: match.firstInnings.bowlingIndex,
          runsLast3Overs: match.firstInnings.runsLast3Overs,
        })
      : null;

  const target = match.target ?? match.firstInnings.runs + 1;

  const lockedWinner = matchDone ? getLockedWinnerCall(match) : null;
  const lockedWinnerMeta = isChase ? getLockedWinnerMeta(match) : null;

  const modelB =
    isChase && match.secondInnings
      ? lockedWinner ??
        calculateModelB({
          overs: match.secondInnings.overs,
          runs: match.secondInnings.runs,
          wickets: match.secondInnings.wickets,
          target,
          battingFirstTeam: match.firstInnings.teamName,
          chasingTeam: match.secondInnings.teamName,
        })
      : null;

  const activeBatters = activeInnings.batters.filter((b) => b.isBatting && !b.isOut).slice(0, 2);
  const displayBatters =
    activeBatters.length > 0 ? activeBatters : activeInnings.batters.slice(-2);

  const currentBowler =
    activeInnings.bowlers.find((b) => b.isCurrent) ??
    activeInnings.bowlers[activeInnings.bowlers.length - 1];

  // After the first innings finishes, always keep the frozen projected score from the previous completed over.
  // Never show the actual final score as if it were a projected score when no live projection was captured.
  const firstInningsNumber = firstDone
    ? lockedFirstScore ?? match.firstInnings.lockedProjectedScore ?? null
    : modelA
      ? modelA.projectedScore
      : null;

  const crrDisplay =
    activeInnings.overs > 0
      ? (
          activeInnings.runs /
          Math.max(0.1667, Math.floor(activeInnings.overs) + ((activeInnings.overs % 1) * 10) / 6)
        ).toFixed(2)
      : '0.00';

  const rrrDisplay = modelB ? modelB.rrr.toFixed(2) : null;

  const winnerDisplay =
    match.finalWinner ??
    (modelB
      ? modelB.winnerText
      : match.secondInnings
        ? `${match.secondInnings.teamName} WON`
        : `${match.firstInnings.teamName} WON`);

  return (
    <div className="w-full h-full flex items-stretch text-center overflow-hidden">
      {/* LEFT HALF — 960px — PREDICTION */}
      <div className="w-[960px] px-10 py-3 flex flex-col items-center justify-center border-r-[2px] border-[#FFD700]/75 overflow-hidden">
        {/* FIRST INNINGS BLOCK */}
        <div className={`w-full flex flex-col items-center ${isChase ? 'pb-2.5 border-b border-[#FFD700]/45' : ''}`}>
          <div className={`gold-3d-sm tracking-[0.22em] uppercase leading-tight ${isChase ? 'text-[21px]' : 'text-[26px]'}`}>
            FIRST INNINGS
          </div>
          <div className={`gold-3d font-bold leading-tight ${isChase ? 'text-[34px]' : 'text-[42px] mt-1'}`}>
            {match.firstInnings.teamName}
          </div>
          <div className={`gold-3d font-bold leading-tight tracking-wide ${isChase ? 'text-[38px]' : 'text-[48px] mt-1'}`}>
            PROJECTED SCORE
          </div>

          <div className={`flex items-center justify-center ${isChase ? 'my-1 min-h-[82px]' : 'my-3 min-h-[156px]'}`}>
            {firstInningsNumber !== null ? (
              <span
                className={`cyan-bright font-bold tabular-nums leading-none ${
                  isChase || firstDone ? 'text-[80px]' : 'text-[148px] animate-predict-zoom'
                }`}
              >
                {firstInningsNumber}
              </span>
            ) : firstDone ? (
              <span className="cyan-bright text-[38px] font-bold leading-tight">
                Not recorded live
              </span>
            ) : (
              <span className="cyan-bright text-[44px] font-bold leading-tight">
                Available from Over 5
              </span>
            )}
          </div>

          <div className="leading-tight tabular-nums gold-3d font-bold text-[30px]">
            {isChase || firstDone
              ? `Final: ${match.firstInnings.runs}/${match.firstInnings.wickets} (${formatOversDisplay(match.firstInnings.overs)} ov)`
              : `Updated at over ${formatOversDisplay(match.firstInnings.overs)} · ${match.firstInnings.runs}/${match.firstInnings.wickets}`}
          </div>
          {(isChase || firstDone) && lockedFirstMeta && lockedFirstMeta.over < 50 && (
            <div className="cyan-bright font-bold text-[22px] leading-tight mt-0.5 tabular-nums">
              Predicted on {formatOrdinal(lockedFirstMeta.over)} over ({lockedFirstMeta.score})
            </div>
          )}
        </div>

        {/* SECOND INNINGS BLOCK (ONLY IN CHASE) */}
        {isChase && modelB && match.secondInnings && (
          <div className="w-full pt-2.5 flex flex-col items-center">
            <div className="gold-3d-sm text-[21px] tracking-[0.22em] uppercase leading-tight">
              SECOND INNINGS
            </div>
            <div className="gold-3d text-[40px] font-bold leading-[1.06] mt-0.5 tracking-wide">
              <div>MATCH WIN</div>
              <div>PREDICTION</div>
            </div>

            <div className="my-2 flex items-center justify-center min-h-[82px] px-6">
              <span
                className={`neon-bright font-bold text-[62px] leading-[1.05] tracking-wide whitespace-nowrap ${
                  matchDone ? '' : 'animate-predict-zoom'
                }`}
              >
                {modelB.winnerText}
              </span>
            </div>

            {matchDone ? (
              <div className="flex items-center justify-center gap-3 mt-0.5">
                <span className="safe-bright text-[30px] font-bold tracking-wider uppercase leading-none">
                  MATCH FINISHED
                </span>
              </div>
            ) : (
              <div className="animate-predict-zoom mt-0.5">
                <div className="flex items-center justify-center gap-3.5">
                  <span
                    className="w-5 h-5 rounded-full shrink-0"
                    style={{
                      backgroundColor: modelB.zoneColor,
                      boxShadow: `0 0 16px ${modelB.zoneColor}`,
                    }}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-[32px] font-bold tracking-wider leading-none ${
                      modelB.zone === 'DANGER ZONE' ? 'danger-bright' : 'safe-bright'
                    }`}
                  >
                    {modelB.zone}
                  </span>
                </div>
              </div>
            )}

            <div className="gold-3d font-bold text-[26px] mt-1.5 leading-tight tabular-nums whitespace-nowrap">
              {matchDone
                ? lockedWinnerMeta && lockedWinnerMeta.over < 50
                  ? `Last flip: ${formatOrdinal(lockedWinnerMeta.over)} over (${lockedWinnerMeta.score}) · Target ${target}`
                  : `Match Finished · Target ${target}`
                : lockedWinnerMeta && lockedWinnerMeta.over < 50
                  ? `Updated on ${formatOrdinal(lockedWinnerMeta.over)} over (${lockedWinnerMeta.score}) · Target ${target}`
                  : `Updated on ${formatOrdinal(Math.min(49, Math.max(5, Math.floor(match.secondInnings.overs))))} over · Target ${target}`}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT HALF — 960px — LIVE SCORE & MATCH DETAILS */}
      <div className="w-[960px] px-10 py-3 flex flex-col items-center justify-center overflow-hidden">
        <div className="gold-3d text-[56px] font-bold tracking-wider leading-tight">
          {matchDone ? 'FINAL SCORE' : 'LIVE SCORE'}
        </div>

        <div className="flex items-baseline justify-center gap-5 mt-1 leading-none">
          <span className="gold-3d text-[46px] font-bold">{activeInnings.teamName}</span>
          <span className="gold-3d text-[86px] font-bold tabular-nums">
            {activeInnings.runs}/{activeInnings.wickets}
          </span>
        </div>

        <div className="gold-3d-sm text-[34px] font-bold mt-2 tabular-nums leading-tight">
          {formatOversDisplay(activeInnings.overs)} overs · CRR {crrDisplay}
          {isChase && rrrDisplay ? ` · RRR ${rrrDisplay}` : ''}
        </div>

        <div className="w-full mt-3.5 space-y-1.5 text-[30px] leading-[1.22] gold-3d-sm tabular-nums">
          {displayBatters.length > 0 && (
            <div className="truncate">
              Batting:{' '}
              {displayBatters.map((b, idx) => (
                <span key={b.name}>
                  {idx > 0 ? ' · ' : ''}
                  {b.name} {b.runs} ({b.balls})
                </span>
              ))}
            </div>
          )}

          {activeInnings.topScorer && (
            <div className="truncate">Top scorer: {activeInnings.topScorer}</div>
          )}

          {activeInnings.lastOut && (
            <div className="truncate">Last out: {activeInnings.lastOut}</div>
          )}

          {activeInnings.partnership && (
            <div className="truncate">Partnership: {activeInnings.partnership}</div>
          )}

          {currentBowler && (
            <div className="truncate">
              Current bowler: {currentBowler.name} {currentBowler.wickets}/{currentBowler.runs} ({formatOversDisplay(currentBowler.overs)})
            </div>
          )}

          {activeInnings.runsLast5Overs !== undefined && (
            <div className="truncate">Last 5 overs: {activeInnings.runsLast5Overs} runs</div>
          )}

          {matchDone ? (
            <div className="neon-bright font-bold text-[38px] pt-2 leading-tight">
              {winnerDisplay}
            </div>
          ) : (
            isChase &&
            modelB && (
              <>
                <div className="cyan-bright font-bold text-[34px] pt-1 leading-tight">
                  {modelB.runsNeeded > 0
                    ? `Need ${modelB.runsNeeded} runs from ${modelB.ballsRemaining} balls`
                    : `${match.secondInnings?.teamName} won`}
                </div>
                {modelB.winningOver && (
                  <div className="pt-0.5 leading-tight">
                    <span className="neon-bright animate-predict-zoom font-bold text-[34px] leading-tight tabular-nums whitespace-nowrap">
                      Game will over in {modelB.winningOver} overs
                    </span>
                  </div>
                )}
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
