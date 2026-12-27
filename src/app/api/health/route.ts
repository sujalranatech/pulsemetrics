import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  const apiKey = process.env.PAGESPEED_API_KEY?.trim();
  const hasPsiKey = Boolean(
    apiKey && apiKey !== "your_google_pagespeed_api_key"
  );

  return NextResponse.json({
    ok: true,
    storage: isDatabaseConfigured() ? "prisma" : "local-json-fallback",
    pagespeedApiKeyConfigured: hasPsiKey,
    timestamp: new Date().toISOString(),
  });
}
