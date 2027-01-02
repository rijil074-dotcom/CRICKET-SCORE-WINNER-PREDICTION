interface AdSlotPlaceholderProps {
  variant: 'mobile-banner' | 'tablet-banner' | 'desktop-banner';
  slotId: string;
}

/**
 * Non-intrusive, network-free ad placement reservation for future AdSense / AdMob integration.
 * Reserves layout-safe container attributes without displaying any ads or disrupting match content.
 */
export function AdSlotPlaceholder({ variant, slotId }: AdSlotPlaceholderProps) {
  if (variant === 'desktop-banner') {
    return (
      <div
        data-ad-slot={slotId}
        data-ad-format="desktop-responsive"
        data-ad-ready="true"
        aria-hidden="true"
        className="hidden"
      />
    );
  }

  return (
    <div
      data-ad-slot={slotId}
      data-ad-format={variant === 'tablet-banner' ? '728x90-fluid' : '320x50-fluid'}
      data-ad-ready="true"
      aria-hidden="true"
      className={`w-full mx-auto transition-none ${
        variant === 'tablet-banner' ? 'max-w-[728px] min-h-[12px]' : 'max-w-[360px] min-h-[8px]'
      }`}
    />
  );
}
