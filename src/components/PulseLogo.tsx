export function PulseLogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="pm-bg"
          x1="4"
          y1="2"
          x2="36"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0A84FF" />
          <stop offset="55%" stopColor="#32ADE6" />
          <stop offset="100%" stopColor="#30D158" />
        </linearGradient>
        <linearGradient
          id="pm-sheen"
          x1="20"
          y1="0"
          x2="20"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* iOS squircle base */}
      <rect width="40" height="40" rx="11" fill="url(#pm-bg)" />
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="10.5"
        stroke="white"
        strokeOpacity="0.22"
      />
      <rect width="40" height="22" rx="11" fill="url(#pm-sheen)" />

      {/* Speedometer arc */}
      <path
        d="M10.5 26.5A11.5 11.5 0 1 1 29.5 26.5"
        stroke="white"
        strokeOpacity="0.35"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Pulse waveform */}
      <path
        d="M8.5 21.5H13.2L16.4 13.5L20.5 27L24.2 17.5L26.8 21.5H31.5"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PulseLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <PulseLogoMark className="h-8 w-8 shrink-0 drop-shadow-sm" />
      <span className="text-[16px] font-semibold tracking-tight text-white">
        Pulse
        <span className="bg-gradient-to-r from-[#64d2ff] to-[#30d158] bg-clip-text text-transparent">
          Metrics
        </span>
      </span>
    </span>
  );
}
