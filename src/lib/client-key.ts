import type { NextRequest } from "next/server";

// Best-effort identity of the caller for rate limits on public forms.
export const clientKey = (req: NextRequest) =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
