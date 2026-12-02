// Outgoing email. Resend is used when RESEND_API_KEY is set; otherwise SMTP
// (for example a Gmail account with an app password) when SMTP_HOST is set.
// With neither, email is off and password resets go through administration.

type Message = { to: string; subject: string; text: string; html: string };

const sender = () => process.env.EMAIL_FROM || (process.env.SMTP_USER ? `IMASA <${process.env.SMTP_USER}>` : "IMASA <onboarding@resend.dev>");

export const emailProvider = (): "resend" | "smtp" | null => {
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) return "smtp";
  return null;
};

export const emailEnabled = () => emailProvider() !== null;

const sendWithResend = async (message: Message) => {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: sender(), to: [message.to], subject: message.subject, text: message.text, html: message.html }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend rejected the email (${response.status}): ${detail.slice(0, 300)}`);
  }
};

const sendWithSmtp = async (message: Message) => {
  const nodemailer = await import("nodemailer");
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transport.sendMail({ from: sender(), ...message });
};

export async function sendEmail(message: Message) {
  const provider = emailProvider();
  if (provider === "resend") return sendWithResend(message);
  if (provider === "smtp") return sendWithSmtp(message);
  throw new Error("Email isn't set up.");
}

// The public address used in links inside emails. Prefer the configured site
// address over request headers so a forged Host header can't redirect a link.
export const siteUrl = (fallbackOrigin: string) => {
  const configured = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  return (configured || fallbackOrigin).replace(/\/$/, "");
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

export const passwordResetEmail = (name: string, link: string, minutes: number): Omit<Message, "to"> => ({
  subject: "Reset your IMASA password",
  text: `Salaam ${name},\n\nSomeone asked to reset the password for your IMASA account. If it was you, open this link within ${minutes} minutes to choose a new password:\n\n${link}\n\nIf you didn't ask for this, ignore this email. Your password stays the same.\n\nIMASA`,
  html: `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:16px;line-height:1.5;color:#16212e;max-width:520px">
<p>Salaam ${escapeHtml(name)},</p>
<p>Someone asked to reset the password for your IMASA account. If it was you, use the button below within ${minutes} minutes to choose a new password.</p>
<p style="margin:28px 0"><a href="${escapeHtml(link)}" style="background:#1f5f4a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;display:inline-block">Choose a new password</a></p>
<p style="color:#5b6675;font-size:14px">Or copy this link into your browser:<br><span style="word-break:break-all">${escapeHtml(link)}</span></p>
<p style="color:#5b6675;font-size:14px">If you didn't ask for this, ignore this email. Your password stays the same.</p>
<p>IMASA</p>
</div>`,
});
