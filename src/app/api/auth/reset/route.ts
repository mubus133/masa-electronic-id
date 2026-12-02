import { NextRequest } from "next/server";
import { handleApiRoute } from "@/lib/api-helper";
import { resetPasswordWithToken } from "@/lib/services/password-reset";

export async function POST(req: NextRequest) {
  return handleApiRoute(async () => {
    const body = await req.json().catch(() => ({}));
    return { success: true, ...(await resetPasswordWithToken(String(body.token ?? ""), String(body.password ?? ""))) };
  });
}
