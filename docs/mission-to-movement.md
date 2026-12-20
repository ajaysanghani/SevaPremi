# Mission to Movement: setup and admin guide

`/mission-to-movement` saves mission forms to Notion and sells one PDF, the ₹99 Starter Kit, through Razorpay. This is the only part of the site with server secrets (CLAUDE.md, hard rules 1 and 2).

## How it works

1. A visitor fills in the form. `POST /api/mission/submit` saves a row in the Notion database **Mission submissions**.
2. They choose to buy. `/api/mission/order` creates a ₹99 Razorpay order, or reuses the open one.
3. After payment, `/api/mission/verify` checks Razorpay's signature, then asks Razorpay for the order, amount and status. A success message from the browser alone never unlocks the PDF.
4. Razorpay also calls `/api/mission/webhook`, so a buyer who closes the tab still gets the kit.
5. The Notion row becomes **Paid** and the buyer is emailed a signed link, valid for one year.
6. `/api/mission/download` checks that the row is still **Paid**, then sends the PDF stored in Notion.

Code: `apps/web/lib/mission/`, `apps/web/app/api/mission/`, `apps/web/app/[locale]/mission-to-movement/`. Tests: `apps/web/lib/mission/journey.test.ts`.

## Setup

Until `NOTION_TOKEN` is set, the form offers WhatsApp and email instead. Until Notion and all three Razorpay values are set, the kit cannot be bought.

| Variable                  | Where to get it                                                                                                                                                                                                                               |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NOTION_TOKEN`            | Create an internal integration at [notion.so/my-integrations](https://www.notion.so/my-integrations) that can read, insert and update content. Then open the Notion page **Mission to Movement (website)** and connect the integration to it. |
| `RAZORPAY_KEY_ID`         | Razorpay dashboard, Account & Settings, API keys.                                                                                                                                                                                             |
| `RAZORPAY_KEY_SECRET`     | Shown once, with the key ID.                                                                                                                                                                                                                  |
| `RAZORPAY_WEBHOOK_SECRET` | A long random password you make up. Use the same one in the webhook form below.                                                                                                                                                               |
| `RESEND_API_KEY`          | [resend.com](https://resend.com), after verifying the sevapremi.com domain there.                                                                                                                                                             |

Paste them in Vercel under Settings, Environment Variables. Never put them in the repo or in a chat. **Redeploy afterwards**, because the page reads them when it is built.

Razorpay webhook (Account & Settings, Webhooks):

- URL: `https://www.sevapremi.com/api/mission/webhook`. Keep the `www`, because the bare domain redirects.
- Events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`.

Optional variables:

- `MISSION_LINK_SECRET`: signs download links. Without it the Notion token is used, so changing the token breaks links already sent.
- `MISSION_EMAIL_FROM`: defaults to `SevaPremi <team@sevapremi.com>`.
- `NOTION_MISSION_DATA_SOURCE_ID`, `NOTION_KIT_PAGE_ID`: only if the Notion pages are replaced.

## Try it before going live

1. Set Razorpay **test mode** keys for the Preview environment only, with the other values.
2. Open the preview, submit the form and pay with a [Razorpay test card or UPI ID](https://razorpay.com/docs/payments/payments/test-card-details/).
3. Check that the PDF downloads, the email arrives, and the Notion row says Paid and Emailed.
4. A webhook needs its own test-mode entry pointing at the preview, and previews behind Vercel's login block it. The steps above work without it.
5. Put live keys in Production, add the live webhook, redeploy, buy one kit yourself and refund it.

## Daily work in Notion

| Payment status | Meaning                                                |
| -------------- | ------------------------------------------------------ |
| Not started    | Form saved, checkout not opened.                       |
| Order created  | Checkout opened, no confirmed payment.                 |
| Paid           | Razorpay confirmed ₹99. The download link works.       |
| Failed         | The last attempt failed. The visitor can try again.    |
| Refunded       | Fully refunded. The download link has stopped working. |

| PDF delivery | Meaning                                                 |
| ------------ | ------------------------------------------------------- |
| Not sent     | No payment yet.                                         |
| Link ready   | Paid and available on the page. No email was sent.      |
| Emailed      | The email service accepted the message.                 |
| Email failed | Paid, but the email was rejected. Send the PDF by hand. |

Do not rename columns or options: the site looks them up by name. Adding your own columns and views is fine. Message people about opportunities only where **Agreed to updates** is ticked.

- **Refund:** refund in full in Razorpay. The row changes to Refunded by itself.
- **Paid twice:** the row's notes name the second payment. Refund that one in Razorpay.
- **Buyer cannot find the email:** confirm the payment in Razorpay, then email them the PDF.
- **Deletion request:** delete the row in Notion, and empty it from the trash.
- **Update the PDF:** on the Notion page **Starter Kit PDF**, delete the old file and drop in the new one. No redeploy is needed, and earlier buyers get the new version.

## If something goes wrong

| Symptom                           | Check                                                                                                 |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- |
| "The online form opens soon"      | `NOTION_TOKEN` is missing, or the site was not redeployed.                                            |
| "Your mission was not saved"      | The integration is not connected to the Notion page, or a column was renamed.                         |
| "Online payment is not open yet"  | One of the three Razorpay values is missing.                                                          |
| Payment in Razorpay, row not Paid | Razorpay's webhook log. A 401 means the two webhook secrets differ. Resend the event after fixing it. |
| Download fails after payment      | The **Starter Kit PDF** page has no file, or the integration cannot see it.                           |

Server errors are in Vercel's logs, marked `[mission]`. They never contain what visitors typed.

## The PDF source

This repository is public, so the PDF and its source stay out of it. They are in `private/starter-kit/` on Ajay's computer, which git ignores. Keep a backup.
