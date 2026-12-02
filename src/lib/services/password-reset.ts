import { database } from "@/lib/db";
import { hashPassword, randomToken, sha256 } from "@/lib/crypto";
import { DomainError } from "@/lib/errors";
import { logAudit } from "@/lib/audit";
import { badRequest } from "@/lib/access";
import { takeAttempt } from "@/lib/rate-limit";
import { emailEnabled, passwordResetEmail, sendEmail } from "@/lib/email";

const LINK_MINUTES = 60;
const HOUR = 60 * 60_000;

// Always answers the same way whether or not the email has an account, so the
// form can't be used to find out who is registered.
export async function requestPasswordReset(rawEmail: string, baseUrl: string, clientKey: string) {
  if (!emailEnabled()) {
    throw new DomainError("Password reset by email isn't set up yet. Ask IMASA administration to reset your password.", 503);
  }
  const email = rawEmail?.trim().toLowerCase() ?? "";
  if (!email.includes("@")) throw badRequest("Enter the email address you sign in with.");
  if (!takeAttempt(`reset-ip:${clientKey}`, 10, HOUR) || !takeAttempt(`reset-email:${email}`, 3, HOUR)) {
    throw new DomainError("Too many reset requests. Wait an hour, or ask IMASA administration.", 429);
  }

  const db = database();
  const users = await db.query<{ id: string; role: string; full_name: string; email: string }>(
    "SELECT id, role, full_name, email FROM users WHERE LOWER(email) = $1 AND account_status = 'active' AND password_hash IS NOT NULL",
    [email],
  );
  const user = users[0];
  if (!user) return;

  const token = randomToken();
  await db.transaction(async (tx) => {
    await tx.query("UPDATE password_reset_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL", [user.id]);
    await tx.query(
      "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)",
      [user.id, sha256(token), new Date(Date.now() + LINK_MINUTES * 60_000).toISOString()],
    );
    await logAudit({
      actorUserId: user.id,
      actorRole: user.role,
      action: "auth.password_reset_requested",
      affectedRecordType: "user",
      affectedRecordId: user.id,
      reason: "Password reset link emailed",
    });
  });

  const link = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;
  try {
    await sendEmail({ to: user.email, ...passwordResetEmail(user.full_name, link, LINK_MINUTES) });
  } catch (err) {
    console.error("Password reset email failed:", err);
    throw new DomainError("We couldn't send the email right now. Try again later, or ask IMASA administration.", 502);
  }
}

export async function resetPasswordWithToken(token: string, newPassword: string) {
  if (!token) throw badRequest("This reset link is incomplete. Request a new one.");
  if ((newPassword ?? "").length < 8) throw badRequest("Use at least 8 characters for the new password.");
  if (newPassword.length > 200) throw badRequest("That password is too long.");

  const passwordHash = await hashPassword(newPassword);
  return database().transaction(async (tx) => {
    const rows = await tx.query<{ id: string; user_id: string; role: string }>(
      `UPDATE password_reset_tokens t SET used_at = now()
       FROM users u
       WHERE t.token_hash = $1 AND t.used_at IS NULL AND t.expires_at > now()
         AND u.id = t.user_id AND u.account_status = 'active'
       RETURNING t.id, t.user_id, u.role`,
      [sha256(token)],
    );
    const match = rows[0];
    if (!match) throw badRequest("This reset link has expired or was already used. Request a new one.");
    await tx.query("UPDATE users SET password_hash = $2, must_change_password = false WHERE id = $1", [match.user_id, passwordHash]);
    await logAudit({
      actorUserId: match.user_id,
      actorRole: match.role,
      action: "auth.password_reset",
      affectedRecordType: "user",
      affectedRecordId: match.user_id,
      reason: "Password changed with an emailed reset link",
    });
    return { reset: true };
  });
}
