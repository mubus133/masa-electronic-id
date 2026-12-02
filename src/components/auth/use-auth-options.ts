"use client";

import { useEffect, useState } from "react";

export type AuthOptions = { selfRegistration: boolean; emailReset: boolean; hostels: { id: string; name: string }[] };

// What the public sign-in pages can offer (sign-up open, email reset set up).
export const useAuthOptions = () => {
  const [options, setOptions] = useState<AuthOptions | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/auth/options", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("unavailable"))))
      .then((data: AuthOptions) => active && setOptions(data))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);
  return { options, failed };
};
