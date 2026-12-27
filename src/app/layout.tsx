import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PulseMetrics — Web Performance & SEO Audit Dashboard",
    template: "%s | PulseMetrics",
  },
  description:
    "Web Performance, Core Web Vitals, and SEO metadata auditing powered by Google PageSpeed Insights.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-black font-sans text-[#f5f5f7] selection:bg-[#0a84ff]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
