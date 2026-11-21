import { NextRequest } from "next/server";
import { handleApiRoute } from "@/lib/api-helper";
import { requireActor } from "@/lib/auth";
import { updateOwnName } from "@/lib/services/users";

export async function PATCH(req: NextRequest) {
  return handleApiRoute(async () => {
    const actor = await requireActor();
    const body = await req.json().catch(() => ({}));
    return { success: true, ...(await updateOwnName(String(body.fullName ?? ""), actor)) };
  });
}
