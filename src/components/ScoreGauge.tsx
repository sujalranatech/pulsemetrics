import { getScoreTone } from "@/lib/metrics";

interface ScoreGaugeProps {
  label: string;
  score: number;
  subtitle?: string;
}

export function ScoreGauge({ label, score, subtitle }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const tone = getScoreTone(clamped);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="ios-card flex flex-col items-center justify-center rounded-[22px] p-5 text-center transition-transform hover:scale-[1.01]">
      <div className="relative flex h-24 w-24 items-center justify-center">
        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-white/[0.08]"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={tone.stroke}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-bold tracking-tight ${tone.text}`}>
            {clamped}
          </span>
        </div>
      </div>

      <h3 className="mt-3 text-[13px] font-semibold text-white">{label}</h3>
      {subtitle ? (
        <p className="mt-0.5 text-xs text-zinc-400">{subtitle}</p>
      ) : (
        <span
          className={`mt-1.5 inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${tone.bg} ${tone.border} ${tone.text}`}
        >
          {tone.label}
        </span>
      )}
    </div>
  );
}
