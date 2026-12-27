import type { VitalRating } from "./types";

export function rateLcp(ms: number | null): VitalRating | null {
  if (ms === null) return null;
  if (ms <= 2500) return "good";
  if (ms <= 4000) return "needs-improvement";
  return "poor";
}

export function rateCls(cls: number | null): VitalRating | null {
  if (cls === null) return null;
  if (cls <= 0.1) return "good";
  if (cls <= 0.25) return "needs-improvement";
  return "poor";
}

export function rateFcp(ms: number | null): VitalRating | null {
  if (ms === null) return null;
  if (ms <= 1800) return "good";
  if (ms <= 3000) return "needs-improvement";
  return "poor";
}

export function rateInp(ms: number | null): VitalRating | null {
  if (ms === null) return null;
  if (ms <= 200) return "good";
  if (ms <= 500) return "needs-improvement";
  return "poor";
}

export function rateTtfb(ms: number | null): VitalRating | null {
  if (ms === null) return null;
  if (ms <= 800) return "good";
  if (ms <= 1800) return "needs-improvement";
  return "poor";
}

export function formatMs(ms: number | null): string {
  if (ms === null || Number.isNaN(ms)) return "N/A";
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(2)}s`;
  }
  return `${Math.round(ms)}ms`;
}

export function formatCls(cls: number | null): string {
  if (cls === null || Number.isNaN(cls)) return "N/A";
  return cls.toFixed(3);
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

export function getScoreTone(score: number): {
  stroke: string;
  text: string;
  bg: string;
  border: string;
  label: string;
} {
  if (score >= 90) {
    return {
      stroke: "#10b981",
      text: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/30",
      label: "Good",
    };
  }
  if (score >= 50) {
    return {
      stroke: "#f59e0b",
      text: "text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-amber-500/30",
      label: "Needs Work",
    };
  }
  return {
    stroke: "#ef4444",
    text: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
    label: "Poor",
  };
}

export function getRatingTone(rating: VitalRating | null): {
  text: string;
  bg: string;
  border: string;
  label: string;
} {
  switch (rating) {
    case "good":
      return {
        text: "text-emerald-400",
        bg: "bg-emerald-500/10",
        border: "border-emerald-500/25",
        label: "Good",
      };
    case "needs-improvement":
      return {
        text: "text-amber-400",
        bg: "bg-amber-500/10",
        border: "border-amber-500/25",
        label: "Needs Improvement",
      };
    case "poor":
      return {
        text: "text-rose-400",
        bg: "bg-rose-500/10",
        border: "border-rose-500/25",
        label: "Poor",
      };
    default:
      return {
        text: "text-zinc-400",
        bg: "bg-zinc-800/60",
        border: "border-zinc-700/60",
        label: "No Field Data",
      };
  }
}
