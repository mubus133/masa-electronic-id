"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { PhotoInput } from "@/components/admin/photo-input";
import { PasswordInput } from "@/components/auth/password-input";
import { useAuthOptions } from "@/components/auth/use-auth-options";
import { Button, Field, Input, LoadingBlock, Notice, Panel, PanelBody, Select } from "@/components/ui";

export const RegisterForm = () => {
  const { options, failed } = useAuthOptions();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [hostelId, setHostelId] = useState("");
  const [classGroup, setClassGroup] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirm.length > 0 && confirm !== password;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (tooShort || mismatch) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, hostelId, classGroup, emergencyContact, photographUrl: photo, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Sign-up failed. Try again.");
      window.location.href = "/student";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-up failed. Try again.");
      setBusy(false);
    }
  };

  if (failed) return <Notice tone="bad" className="mt-8">Sign-up isn&apos;t available right now. Try again in a moment.</Notice>;
  if (!options) return <Panel className="mt-8"><LoadingBlock rows={4} /></Panel>;
  if (!options.selfRegistration) {
    return (
      <Notice className="mt-8" title="Sign-up is closed">
        IMASA administration registers students at the moment. Ask them at the next session, and they&apos;ll give you
        a temporary password to sign in with.
      </Notice>
    );
  }

  return (
    <>
      <Panel className="mt-8">
        <PanelBody className="sm:p-6">
          <form onSubmit={submit} className="space-y-5">
            {error && <Notice tone="bad">{error}</Notice>}
            <Field label="Photo" optional hint="A clear photo of your face. It goes on your student ID.">
              {() => <PhotoInput value={photo} name={fullName} onChange={setPhoto} />}
            </Field>
            <Field label="Full name" hint="As it should appear on your ID.">
              {(props) => <Input {...props} value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" maxLength={120} required />}
            </Field>
            <Field label="Email">
              {(props) => <Input {...props} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" autoCapitalize="none" spellCheck={false} required />}
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Hostel" optional>
                {(props) => (
                  <Select {...props} value={hostelId} onChange={(event) => setHostelId(event.target.value)}>
                    <option value="">I don&apos;t live in a hostel / not sure</option>
                    {options.hostels.map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name}</option>)}
                  </Select>
                )}
              </Field>
              <Field label="Class" optional>
                {(props) => <Input {...props} value={classGroup} onChange={(event) => setClassGroup(event.target.value)} maxLength={60} placeholder="e.g. Group A" />}
              </Field>
              <Field label="Phone number" optional>
                {(props) => <Input {...props} type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" maxLength={30} />}
              </Field>
              <Field label="Emergency contact" optional>
                {(props) => <Input {...props} value={emergencyContact} onChange={(event) => setEmergencyContact(event.target.value)} maxLength={120} placeholder="Name and phone" />}
              </Field>
            </div>
            <Field label="Password" hint="At least 8 characters." error={tooShort ? "Use at least 8 characters." : null}>
              {(props) => <PasswordInput {...props} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required />}
            </Field>
            <Field label="Repeat password" error={mismatch ? "The passwords don't match." : null}>
              {(props) => <PasswordInput {...props} value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" required />}
            </Field>
            <Button type="submit" busy={busy} className="w-full" size="lg" disabled={tooShort || mismatch}>Create account</Button>
          </form>
        </PanelBody>
      </Panel>
      <p className="mt-5 text-[15px] text-ink-2">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand underline underline-offset-2">Sign in</Link>
      </p>
    </>
  );
};
