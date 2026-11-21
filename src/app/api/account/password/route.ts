import { NextRequest } from "next/server";
import { handleApiRoute } from "@/lib/api-helper";
import { requireActor } from "@/lib/auth";
import { changeOwnPassword } from "@/lib/services/users";

export async function POST(req: NextRequest) {
  return handleApiRoute(async () => {
    const actor = await requireActor();
    const body = await req.json().catch(() => ({}));
    return { success: true, ...(await changeOwnPassword(String(body.currentPassword ?? ""), String(body.newPassword ?? ""), actor)) };
  });
}
