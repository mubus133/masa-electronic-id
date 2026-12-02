import { NextRequest } from "next/server";
import { handleApiRoute } from "@/lib/api-helper";
import { clientKey } from "@/lib/client-key";
import { siteUrl } from "@/lib/email";
import { requestPasswordReset } from "@/lib/services/password-reset";

export async function POST(req: NextRequest) {
  return handleApiRoute(async () => {
    const body = await req.json().catch(() => ({}));
    await requestPasswordReset(String(body.email ?? ""), siteUrl(req.nextUrl.origin), clientKey(req));
    return { success: true };
  });
}
