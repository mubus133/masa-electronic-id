import { NextRequest } from "next/server";
import { handleApiRoute } from "@/lib/api-helper";
import { createSessionCookie } from "@/lib/auth";
import { clientKey } from "@/lib/client-key";
import { selfRegisterStudent } from "@/lib/services/registration";

export async function POST(req: NextRequest) {
  return handleApiRoute(async () => {
    const body = await req.json().catch(() => ({}));
    const result = await selfRegisterStudent(
      {
        fullName: String(body.fullName ?? ""),
        email: String(body.email ?? ""),
        password: String(body.password ?? ""),
        hostelId: body.hostelId ? String(body.hostelId) : null,
        classGroup: body.classGroup ? String(body.classGroup) : null,
        phone: body.phone ? String(body.phone) : null,
        emergencyContact: body.emergencyContact ? String(body.emergencyContact) : null,
        photographUrl: body.photographUrl ? String(body.photographUrl) : null,
      },
      clientKey(req),
    );
    await createSessionCookie(result.userId, "student", result.email);
    return { success: true, registrationNumber: result.student.registration_number };
  });
}
