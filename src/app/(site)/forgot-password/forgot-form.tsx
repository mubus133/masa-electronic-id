"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { useAuthOptions } from "@/components/auth/use-auth-options";
import { SupportForm } from "@/components/support-form";
import { Button, Field, Input, LoadingBlock, Notice, Panel, PanelBody } from "@/components/ui";

const AskAdministration = ({ intro }: { intro: string }) => (
  <>
    <p className="mt-3 text-[17px] text-ink-2">{intro}</p>
    <Panel className="mt-6">
      <PanelBody className="sm:p-6">
        <SupportForm askForContact defaultCategory="account" />
      </PanelBody>
    </Panel>
  </>
);

export const ForgotForm = () => {
  const { options, failed } = useAuthOptions();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Couldn't send the email. Try again.");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send the email. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!options && !failed) return <Panel className="mt-8"><LoadingBlock rows={2} /></Panel>;

  if (!options?.emailReset) {
    return (
      <AskAdministration intro="IMASA administration resets passwords after confirming it's you. Send a request below, or ask at the hostel office or the next session. You'll get a temporary password and choose your own when you sign in." />
    );
  }

  if (sent) {
    return (
      <Panel className="mt-8">
        <PanelBody className="flex flex-col items-center gap-3 py-10 text-center sm:p-10">
          <MailCheck className="size-10 text-brand" aria-hidden />
          <p className="text-lg font-semibold text-ink">Check your email</p>
          <p className="max-w-sm text-[15px] text-ink-2">
            If <span className="font-medium text-ink">{email.trim()}</span> has an IMASA account, a reset link is on its
            way. It works for 60 minutes. Check your spam folder too.
          </p>
          <Link href="/login" className="mt-2 text-[15px] font-medium text-brand underline underline-offset-2">Back to sign in</Link>
        </PanelBody>
      </Panel>
    );
  }

  return (
    <>
      <p className="mt-3 text-[17px] text-ink-2">Enter the email you sign in with and we&apos;ll send you a link to choose a new password.</p>
      <Panel className="mt-8">
        <PanelBody className="sm:p-6">
          <form onSubmit={submit} className="space-y-5">
            {error && <Notice tone="bad">{error}</Notice>}
            <Field label="Email">
              {(props) => <Input {...props} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" autoCapitalize="none" spellCheck={false} required />}
            </Field>
            <Button type="submit" busy={busy} className="w-full" size="lg">Send reset link</Button>
          </form>
        </PanelBody>
      </Panel>
      <p className="mt-5 text-[15px] text-ink-2">
        No access to that email? Ask IMASA administration at the hostel office to reset it for you.
      </p>
    </>
  );
};
