"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/shell/session";
import { Button, Details, Field, Input, PageHeader, Panel, PanelBody, PanelHeader } from "@/components/ui";
import { api } from "@/lib/client";
import type { Actor } from "@/lib/permissions";

const ROLE_LABEL: Record<Actor["role"], string> = {
  super_admin: "President",
  administrator: "Administrator",
  teacher: "Teacher",
  hostel_staff: "Hostel staff",
  student: "Student",
};

const message = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Try again.");

const NameForm = () => {
  const { actor, refresh } = useSession();
  const [name, setName] = useState(actor.fullName);
  const [busy, setBusy] = useState(false);
  const trimmed = name.trim().replace(/\s+/g, " ");
  const dirty = trimmed !== actor.fullName;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api("/api/account", { method: "PATCH", body: { fullName: trimmed } });
      await refresh();
      toast.success("Name updated");
    } catch (err) {
      toast.error(message(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <PanelHeader
        title="Your name"
        description={actor.role === "student" ? "This is the name printed on your student ID." : "Shown across IMASA wherever your work is recorded."}
      />
      <PanelBody>
        <form onSubmit={save} className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <Field label="Full name" className="flex-1">
            {(props) => <Input {...props} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required />}
          </Field>
          <Button type="submit" busy={busy} disabled={!dirty || trimmed.length < 2}>Save name</Button>
        </form>
      </PanelBody>
    </Panel>
  );
};

const PasswordForm = () => {
  const { actor, refresh } = useSession();
  const temporary = Boolean(actor.mustChangePassword);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const mismatch = confirm.length > 0 && confirm !== next;
  const tooShort = next.length > 0 && next.length < 8;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (mismatch || tooShort) return;
    setBusy(true);
    try {
      await api("/api/account/password", { method: "POST", body: { currentPassword: current, newPassword: next } });
      setCurrent("");
      setNext("");
      setConfirm("");
      toast.success("Password changed");
      if (temporary) await refresh();
    } catch (err) {
      toast.error(message(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <PanelHeader
        title={temporary ? "Choose your own password" : "Password"}
        description={temporary ? "You signed in with a temporary password from IMASA administration. Replace it now so only you can sign in." : "Change the password you sign in with."}
      />
      <PanelBody>
        <form onSubmit={save} className="grid gap-4 sm:max-w-md">
          <input type="email" autoComplete="username" value={actor.email} readOnly hidden />
          <Field label={temporary ? "Temporary password" : "Current password"}>
            {(props) => <Input {...props} type="password" autoComplete="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} required />}
          </Field>
          <Field label="New password" hint="At least 8 characters." error={tooShort ? "Use at least 8 characters." : null}>
            {(props) => <Input {...props} type="password" autoComplete="new-password" value={next} onChange={(event) => setNext(event.target.value)} required />}
          </Field>
          <Field label="Repeat new password" error={mismatch ? "The passwords don't match." : null}>
            {(props) => <Input {...props} type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required />}
          </Field>
          <div>
            <Button type="submit" busy={busy} disabled={!current || !next || !confirm || mismatch || tooShort}>Change password</Button>
          </div>
        </form>
      </PanelBody>
    </Panel>
  );
};

export const AccountSettings = () => {
  const { actor } = useSession();
  const details = [
    { label: "Email", value: actor.email },
    { label: "Role", value: ROLE_LABEL[actor.role] },
    ...(actor.registrationNumber ? [{ label: "Registration no.", value: actor.registrationNumber }] : []),
  ];

  return (
    <>
      <PageHeader title="My account" description="Change the name on your account and your password." />
      <div className="space-y-6">
        <NameForm />
        <PasswordForm />
        <Panel>
          <PanelHeader title="Account details" description="Ask IMASA administration if any of these are wrong." />
          <PanelBody className="py-1"><Details items={details} /></PanelBody>
        </Panel>
      </div>
    </>
  );
};
