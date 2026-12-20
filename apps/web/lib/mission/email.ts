import 'server-only';
import { CONTACT_EMAIL } from '@/lib/constants';
import { linkOrigin, missionConfig } from './config';
import { KIT_NAME, KIT_PRICE_INR } from './kit';
import { downloadPath } from './token';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Returns false when email is not configured. Throws when the provider rejects it. */
export async function sendKitEmail(args: {
  missionId: string;
  name: string;
  to: string;
  paymentId: string;
  paidAt: string;
}): Promise<boolean> {
  const { resendApiKey, emailFrom } = missionConfig();
  if (!resendApiKey) return false;

  const link = `${linkOrigin()}${downloadPath(args.missionId)}`;
  const paidOn = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(args.paidAt));

  const text = `Namaste ${args.name},

Thank you for buying the ${KIT_NAME}. Download your PDF here:
${link}

The link is yours and works for one year. Please do not share it.

A good way to begin: spend twenty minutes on Part 2, Understanding your WHY, before anything else.

Your purchase
${KIT_NAME}: Rs ${KIT_PRICE_INR}, one-time payment
Paid on: ${paidOn}
Payment reference: ${args.paymentId}

Trouble opening the file? Reply to this email or write to ${CONTACT_EMAIL}.

SevaPremi`;

  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#14181F;max-width:560px">
<p>Namaste ${escapeHtml(args.name)},</p>
<p>Thank you for buying the ${KIT_NAME}.</p>
<p><a href="${link}" style="display:inline-block;background:#176865;color:#ffffff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold">Download your Starter Kit</a></p>
<p>The link is yours and works for one year. Please do not share it.</p>
<p>A good way to begin: spend twenty minutes on Part 2, Understanding your WHY, before anything else.</p>
<p><strong>Your purchase</strong><br>${KIT_NAME}: ₹${KIT_PRICE_INR}, one-time payment<br>Paid on: ${paidOn}<br>Payment reference: ${escapeHtml(args.paymentId)}</p>
<p>Trouble opening the file? Reply to this email or write to ${CONTACT_EMAIL}.</p>
<p>SevaPremi</p></div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
      // The browser and the webhook can both reach this point for one payment.
      'Idempotency-Key': `mission-kit/${args.paymentId}`,
    },
    body: JSON.stringify({
      from: emailFrom,
      to: [args.to],
      reply_to: CONTACT_EMAIL,
      subject: `Your ${KIT_NAME}`,
      text,
      html,
    }),
  });
  // 409: the same email is already being sent by the other path.
  if (!res.ok && res.status !== 409) throw new Error(`Resend failed with ${res.status}`);
  return true;
}
