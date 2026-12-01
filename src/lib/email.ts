import "server-only";

/**
 * Sends a plain-text email through Resend (https://resend.com) when RESEND_API_KEY
 * is set. Without a key the message is written to the server log so password
 * reset links still work during development.
 */
export async function sendEmail({ to, subject, text }: { to: string; subject: string; text: string }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Flat Feet Running Shoes <noreply@flatfeetrunningshoes.com>";
  if (!key) {
    console.info(`[email] RESEND_API_KEY not set. Would send to ${to}: ${subject}\n${text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text }),
  });
  if (!res.ok) console.error(`[email] Resend returned ${res.status}: ${await res.text()}`);
}
