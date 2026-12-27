interface WhatsAppBannerProps {
  phone?: string;
}

export function WhatsAppBanner({ phone = '+91 9946263676' }: WhatsAppBannerProps) {
  return (
    <div className="w-full flex items-center justify-center gap-5 py-0.5 leading-none">
      <svg
        width="58"
        height="58"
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
      <span className="whatsapp-bright font-bold tracking-wider tabular-nums text-[62px] leading-none whitespace-nowrap">
        {phone}
      </span>
    </div>
  );
}
