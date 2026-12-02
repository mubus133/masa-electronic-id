import { handleApiRoute } from "@/lib/api-helper";
import { database } from "@/lib/db";
import { emailEnabled } from "@/lib/email";
import { getSystemSettings } from "@/lib/services/sessions";

// Public: what the sign-in, sign-up and reset pages should offer.
export async function GET() {
  return handleApiRoute(async () => {
    const settings = await getSystemSettings();
    const hostels = settings.self_registration_enabled
      ? await database().query<{ id: string; hostel_name: string }>("SELECT id, hostel_name FROM hostels WHERE hostel_status = 'active' ORDER BY hostel_name")
      : [];
    return {
      selfRegistration: settings.self_registration_enabled,
      emailReset: emailEnabled(),
      hostels: hostels.map((hostel) => ({ id: hostel.id, name: hostel.hostel_name })),
    };
  });
}
