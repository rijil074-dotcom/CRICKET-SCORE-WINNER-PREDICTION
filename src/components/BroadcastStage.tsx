import { ReactNode, useEffect, useState } from 'react';

interface BroadcastStageProps {
  children: ReactNode;
}

const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;

export function BroadcastStage({ children }: BroadcastStageProps) {
  const [scale, setScale] = useState(() => {
    if (typeof window === 'undefined') return 1;
    return Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
  });

  useEffect(() => {
    const updateScale = () => {
      const next = Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
      setScale(next);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden select-none">
      <div
        className="relative bg-black overflow-hidden shrink-0 font-georgia"
        style={{
          width: `${STAGE_WIDTH}px`,
          height: `${STAGE_HEIGHT}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </div>
    </div>
  );
}
