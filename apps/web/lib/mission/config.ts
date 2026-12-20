import 'server-only';
import { SITE_URL } from '@/lib/seo/canonical';

// Notion ids are addresses, not secrets: nothing opens without NOTION_TOKEN.
const DEFAULT_DATA_SOURCE_ID = '43c30dcf-2a7e-8188-a7ec-000b600bc5de';
const DEFAULT_KIT_PAGE_ID = '43c30dcf-2a7e-8105-8fdd-e4f14b9c7290';

/** Read at call time so tests and redeploys see current values. */
export function missionConfig() {
  const env = process.env;
  return {
    notionToken: env.NOTION_TOKEN ?? '',
    dataSourceId: env.NOTION_MISSION_DATA_SOURCE_ID || DEFAULT_DATA_SOURCE_ID,
    kitPageId: env.NOTION_KIT_PAGE_ID || DEFAULT_KIT_PAGE_ID,
    razorpayKeyId: env.RAZORPAY_KEY_ID ?? '',
    razorpayKeySecret: env.RAZORPAY_KEY_SECRET ?? '',
    razorpayWebhookSecret: env.RAZORPAY_WEBHOOK_SECRET ?? '',
    resendApiKey: env.RESEND_API_KEY ?? '',
    emailFrom: env.MISSION_EMAIL_FROM || 'SevaPremi <team@sevapremi.com>',
    // Falls back to the Notion token so there is one value fewer to set up.
    linkSecret: env.MISSION_LINK_SECRET || env.NOTION_TOKEN || '',
  };
}

/** Submissions can be saved. */
export function isFormOpen(): boolean {
  return missionConfig().notionToken !== '';
}

/** Payment can be taken, recorded and recovered by webhook: all or nothing. */
export function isCheckoutOpen(): boolean {
  const c = missionConfig();
  return Boolean(
    c.notionToken && c.razorpayKeyId && c.razorpayKeySecret && c.razorpayWebhookSecret,
  );
}

/** Host for links in emails. Previews link to themselves so a test purchase works there. */
export function linkOrigin(): string {
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL)
    return `https://${process.env.VERCEL_URL}`;
  return SITE_URL;
}
