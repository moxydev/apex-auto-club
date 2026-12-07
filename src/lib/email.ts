import "server-only";
import { siteUrl } from "./config";
import { money } from "./format";

interface Mail {
  to: string;
  subject: string;
  html: string;
}

/** Sends via Resend when RESEND_API_KEY is set, otherwise logs to the server console. */
export async function sendEmail({ to, subject, html }: Mail) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:not-sent] to=${to} subject="${subject}" (set RESEND_API_KEY to send)`);
    return { ok: true, logged: true };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || "APEX AUTO CLUB <onboarding@resend.dev>", to, subject, html }),
  });
  if (!res.ok) console.error("[email] send failed", res.status, await res.text());
  return { ok: res.ok };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#080808;font-family:Helvetica,Arial,sans-serif;color:#fff">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
  <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#171717;border:1px solid #2a2a2a">
  <tr><td style="padding:28px 32px;border-bottom:1px solid #C9A45C;letter-spacing:4px;font-weight:700;color:#C9A45C">APEX AUTO CLUB</td></tr>
  <tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-size:22px">${esc(title)}</h1>${body}</td></tr>
  <tr><td style="padding:20px 32px;font-size:12px;color:#888;border-top:1px solid #2a2a2a">You are receiving this because of activity on your APEX AUTO CLUB account. <a href="${siteUrl}/account" style="color:#C9A45C">Manage your account</a>.</td></tr>
  </table></td></tr></table></body></html>`;
}

export function orderConfirmationEmail(o: {
  orderNumber: string;
  total: number;
  isTest: boolean;
  lines: { title: string; quantity: number; entryNumbers: number[]; eligible: boolean }[];
}) {
  const rows = o.lines
    .map(
      (l) => `<p style="margin:0 0 12px"><strong>${esc(l.title)}</strong> × ${l.quantity}<br>
      <span style="color:#C9A45C">Entry numbers: ${l.entryNumbers.join(", ")}</span>
      ${l.eligible ? "" : '<br><span style="color:#f87171">Your answer to the qualifying question was incorrect, so these entries are not eligible for the draw.</span>'}</p>`,
    )
    .join("");
  return layout(
    `Order ${o.orderNumber} confirmed`,
    `${o.isTest ? '<p style="background:#3b2f13;padding:8px 12px;color:#E2C68C">TEST MODE — no real payment was taken.</p>' : ""}
     <p style="color:#ccc">Thank you. Your entries are confirmed.</p>${rows}
     <p style="margin-top:20px">Total paid: <strong>${money(o.total)}</strong></p>
     <p><a href="${siteUrl}/account" style="display:inline-block;background:#C9A45C;color:#080808;padding:12px 22px;text-decoration:none;font-weight:700">VIEW MY ENTRIES</a></p>`,
  );
}

export function basketReminderEmail(items: { title: string; quantity: number }[]) {
  const list = items.map((i) => `<li>${esc(i.title)} × ${i.quantity}</li>`).join("");
  return layout(
    "You left something in your basket",
    `<p style="color:#ccc">You saved these competitions but didn't complete checkout:</p><ul>${list}</ul>
     <p><a href="${siteUrl}/basket" style="display:inline-block;background:#C9A45C;color:#080808;padding:12px 22px;text-decoration:none;font-weight:700">RETURN TO BASKET</a></p>
     <p style="font-size:12px;color:#888">You received this because you opted in to marketing emails. Turn this off any time in Account → Settings.</p>`,
  );
}

export function welcomeEmail(firstName: string) {
  return layout(`Welcome, ${firstName}`, `<p style="color:#ccc">Your APEX AUTO CLUB account is ready. Browse live competitions and track every entry from your dashboard.</p>`);
}
