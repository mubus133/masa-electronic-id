import { AccountSettings } from "@/components/account/account-settings";

// Rendered in the browser after sign-in is confirmed; see the portal layout.
export const instant = false;

export default function Page() {
  return <AccountSettings />;
}
