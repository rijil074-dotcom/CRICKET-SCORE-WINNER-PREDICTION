interface WhatsAppBannerProps {
  phone?: string;
  showPredictionPrompts?: boolean;
  winningScore?: number | null;
  successPercent?: number | null;
}

export function WhatsAppBanner({
  phone = '+91 9946263676',
  showPredictionPrompts = true,
  winningScore = null,
  successPercent = null,
}: WhatsAppBannerProps) {
  const hasWinningScore = winningScore !== null && Number.isFinite(winningScore);
  const hasSuccessPercent = successPercent !== null && Number.isFinite(successPercent);

  return (
    <div
      className={`w-full max-w-[1856px] mx-auto px-4 flex items-center py-0.5 leading-none ${
        showPredictionPrompts ? 'justify-between gap-4' : 'justify-center gap-5'
      }`}
    >
      {/* Left: WINNING SCORE + Model B 2nd-innings projected score (or blinking ?) */}
      {showPredictionPrompts && (
        <div className="flex items-center justify-start whitespace-nowrap shrink-0">
          <span className="gold-3d font-bold uppercase tracking-wide text-[40px] leading-none">
            SCORING CAPACITY
          </span>
          {hasWinningScore ? (
            <span className="cyan-bright font-bold tabular-nums text-[50px] leading-none ml-3">
              {Math.round(winningScore)}
            </span>
          ) : (
            <span
              className="cyan-bright animate-blink-q font-bold text-[56px] leading-none ml-2.5"
              aria-hidden="true"
            >
              ?
            </span>
          )}
        </div>
      )}

      {/* Center: WhatsApp icon + phone number */}
      <div className="flex items-center justify-center gap-3.5 shrink-0">
        <svg
          width={showPredictionPrompts ? '48' : '58'}
          height={showPredictionPrompts ? '48' : '58'}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="shrink-0 drop-shadow-[0_0_16px_rgba(37,211,102,0.65)]"
        >
          <circle cx="16" cy="16" r="15" fill="#25D366" />
          <path
            d="M22.4 18.8c-.3-.2-2-.9-2.3-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-2-1.8-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.5.1-.2.1-.4 0-.5-.1-.2-.7-1.7-1-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.2.2 2.1 3.2 5 4.4.7.3 1.2.5 1.7.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4z"
            fill="#000000"
          />
        </svg>
        <span
          className={`whatsapp-bright font-bold tracking-wider tabular-nums leading-none whitespace-nowrap ${
            showPredictionPrompts ? 'text-[48px]' : 'text-[62px]'
          }`}
        >
          {phone}
        </span>
      </div>

      {/* Right: SUCCESS PERCENTAGE + chase win probability % (or blinking ?) */}
      {showPredictionPrompts && (
        <div className="flex items-center justify-end whitespace-nowrap shrink-0">
          <span className="gold-3d font-bold uppercase tracking-wide text-[40px] leading-none">
            SUCCESS PERCENTAGE
          </span>
          {hasSuccessPercent ? (
            <span className="neon-bright font-bold tabular-nums text-[50px] leading-none ml-3">
              {Math.round(successPercent)}%
            </span>
          ) : (
            <span
              className="neon-bright animate-blink-q font-bold text-[56px] leading-none ml-2.5"
              aria-hidden="true"
            >
              ?
            </span>
          )}
        </div>
      )}
    </div>
  );
}
