import { Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface PopupAdMedia {
  type: 'video' | 'image';
  src: string;
}

interface PopupAdBarProps {
  visible: boolean;
  media: PopupAdMedia | null;
  position?: 'top' | 'bottom';
  isMobile?: boolean;
  onClose: () => void;
  onMuteChange?: (muted: boolean) => void;
}

/**
 * Top or bottom pop-up ad banner that ALWAYS starts MUTED by default.
 * Sound plays ONLY when the viewer explicitly clicks Unmute.
 */
export function PopupAdBar({
  visible,
  media,
  position = 'bottom',
  isMobile = false,
  onClose,
  onMuteChange,
}: PopupAdBarProps) {
  const [adMuted, setAdMuted] = useState(true);

  // Always reset to muted whenever the pop-up opens
  useEffect(() => {
    if (visible) {
      setAdMuted(true);
      onMuteChange?.(true);
    } else {
      onMuteChange?.(true);
    }
  }, [visible, onMuteChange]);

  if (!visible) return null;

  const toggleAdMute = () => {
    const next = !adMuted;
    setAdMuted(next);
    onMuteChange?.(next);
  };

  const posClass = isMobile
    ? position === 'top'
      ? 'fixed top-[56px] left-2 right-2 z-50'
      : 'fixed bottom-[68px] left-2 right-2 z-50'
    : position === 'top'
      ? 'absolute top-3 left-1/2 -translate-x-1/2 z-50 w-[720px]'
      : 'absolute bottom-[198px] right-8 z-40 w-[440px]';

  return (
    <aside
      aria-label="Advertisement"
      className={`${posClass} bg-black/95 border border-[#FFD700]/70 rounded-xl shadow-[0_6px_28px_rgba(0,0,0,0.85)] overflow-hidden`}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#121212] border-b border-[#FFD700]/25 font-sans">
        <span className="text-[11px] uppercase tracking-[0.16em] text-[#FFD700]/80 font-semibold">
          Sponsored
        </span>
        <div className="flex items-center gap-1.5">
          {media?.type === 'video' && (
            <button
              type="button"
              onClick={toggleAdMute}
              aria-label={adMuted ? 'Unmute advertisement' : 'Mute advertisement'}
              className="min-h-[30px] px-2.5 rounded-md border border-[#00F5FF]/50 text-[#00F5FF] text-[12px] font-semibold flex items-center gap-1 cursor-pointer active:bg-[#00F5FF]/15"
            >
              {adMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {adMuted ? 'Unmute' : 'Mute'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close advertisement"
            className="min-w-[30px] min-h-[30px] rounded-md border border-[#FFD700]/40 text-[#FFD700] flex items-center justify-center cursor-pointer active:bg-[#FFD700]/15"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {media ? (
        media.type === 'video' ? (
          <video
            src={media.src}
            autoPlay
            loop
            muted={adMuted}
            playsInline
            onError={onClose}
            className={`w-full object-contain bg-black ${isMobile ? 'max-h-[140px]' : 'max-h-[180px]'}`}
          />
        ) : (
          <img
            src={media.src}
            alt="Sponsored advertisement"
            referrerPolicy="no-referrer"
            onError={onClose}
            className={`w-full object-contain bg-black ${isMobile ? 'max-h-[120px]' : 'max-h-[160px]'}`}
          />
        )
      ) : (
        <div className="px-4 py-3 text-center font-sans">
          <div className="gold-3d-sm font-bold text-[15px]">Promote Your Brand Here</div>
          <a
            href="https://wa.me/919946263676"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-[#25D366] font-bold text-[14px] tabular-nums mt-0.5"
          >
            WhatsApp: +91 9946263676
          </a>
        </div>
      )}
    </aside>
  );
}
