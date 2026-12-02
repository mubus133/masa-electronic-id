"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import { PasswordInput } from "@/components/auth/password-input";
import { Button, ButtonLink, Field, Notice, Panel, PanelBody } from "@/components/ui";

export const ResetForm = () => {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirm.length > 0 && confirm !== password;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (tooShort || mismatch) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Couldn't change the password. Try again.");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't change the password. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <Notice tone="bad" className="mt-8" title="This link is incomplete">
        Open the link from your email again, or <Link href="/forgot-password" className="font-medium underline">request a new one</Link>.
      </Notice>
    );
  }

  if (done) {
    return (
      <Panel className="mt-8">
        <PanelBody className="flex flex-col items-center gap-3 py-10 text-center sm:p-10">
          <CircleCheck className="size-10 text-ok" aria-hidden />
          <p className="text-lg font-semibold text-ink">Password changed</p>
          <p className="text-[15px] text-ink-2">Sign in with your new password.</p>
          <ButtonLink href="/login" className="mt-2">Sign in</ButtonLink>
        </PanelBody>
      </Panel>
    );
  }

  return (
    <Panel className="mt-8">
      <PanelBody className="sm:p-6">
        <form onSubmit={submit} className="space-y-5">
          {error && (
            <Notice tone="bad">
              {error} {error.includes("expired") && <Link href="/forgot-password" className="font-medium underline">Request a new link</Link>}
            </Notice>
          )}
          <Field label="New password" hint="At least 8 characters." error={tooShort ? "Use at least 8 characters." : null}>
            {(props) => <PasswordInput {...props} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required />}
          </Field>
          <Field label="Repeat new password" error={mismatch ? "The passwords don't match." : null}>
            {(props) => <PasswordInput {...props} value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" required />}
          </Field>
          <Button type="submit" busy={busy} className="w-full" size="lg" disabled={tooShort || mismatch}>Save new password</Button>
        </form>
      </PanelBody>
    </Panel>
  );
};
