import Link from "next/link";
import { BellRing, Database, GitCompare, HardDrive } from "lucide-react";
import { PulseLogo } from "./PulseLogo";

interface NavbarProps {
  storageBackend?: "prisma" | "local";
}

export function Navbar({ storageBackend = "local" }: NavbarProps) {
  return (
    <header className="print:hidden sticky top-0 z-40 border-b border-white/[0.08] bg-black/75 backdrop-blur-2xl backdrop-saturate-150">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:h-14 sm:flex-row sm:items-center sm:justify-between sm:gap-0 sm:py-0 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center transition-opacity hover:opacity-85"
        >
          <PulseLogo />
        </Link>

        <nav aria-label="Main navigation" className="flex w-full items-center justify-between gap-1 rounded-full border border-white/[0.08] bg-[#1c1c1e]/90 p-1 sm:w-auto sm:justify-start sm:gap-1.5">
          <Link
            href="/"
            className="whitespace-nowrap rounded-full px-2 py-1 text-xs sm:px-3 font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            Audit
          </Link>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs sm:gap-1.5 sm:px-3 font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <GitCompare className="h-3.5 w-3.5 text-[#64d2ff]" />
            <span>Compare</span>
          </Link>
          <Link
            href="/monitors"
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs sm:gap-1.5 sm:px-3 font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <BellRing className="h-3.5 w-3.5 text-[#ff9f0a]" />
            <span>Monitors</span>
          </Link>
          <Link
            href="/#history"
            className="whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white sm:px-3"
          >
            History
          </Link>
        </nav>

        <div
          className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#1c1c1e] px-2.5 py-1 text-[11px] font-medium text-zinc-400 sm:flex"
          title={
            storageBackend === "prisma"
              ? "Connected to PostgreSQL via Prisma"
              : "Using local JSON fallback (.pulsemetrics-data/)"
          }
        >
          {storageBackend === "prisma" ? (
            <>
              <Database className="h-3 w-3 text-[#30d158]" />
              <span>Postgres</span>
            </>
          ) : (
            <>
              <HardDrive className="h-3 w-3 text-[#ff9f0a]" />
              <span>Local Store</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
