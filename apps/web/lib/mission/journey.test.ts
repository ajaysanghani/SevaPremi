import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as download } from '@/app/api/mission/download/route';
import { POST as order } from '@/app/api/mission/order/route';
import { POST as submit } from '@/app/api/mission/submit/route';
import { POST as verify } from '@/app/api/mission/verify/route';
import { POST as webhook } from '@/app/api/mission/webhook/route';
import type { RazorpayOrder, RazorpayPayment } from './razorpay';
import { createToken, readToken } from './token';

// The real route handlers against in-memory stand-ins for Notion, Razorpay and Resend.

const KEY_SECRET = 'test-key-secret';
const HOOK_SECRET = 'test-hook-secret';
const MISSION_ID = '11111111-2222-3333-4444-555555555555';

type Props = Record<string, Record<string, unknown>>;
let rows: Map<string, Props>;
let orders: Map<string, RazorpayOrder>;
let payments: Map<string, RazorpayPayment>;
let emails: { key: string; body: { to: string[]; text: string } }[];
let emailStatus: number;
let notionDown: boolean;

const reply = (body: unknown, status = 200) => Response.json(body, { status });

/** Notion answers with `plain_text`, which it derives from what was written. */
function asNotionReads(props: Props): Props {
  return JSON.parse(
    JSON.stringify(props).replace(
      /\{"type":"text","text":\{"content":("(?:[^"\\]|\\.)*")\}\}/g,
      '{"plain_text":$1}',
    ),
  ) as Props;
}

async function fakeFetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  const url = new URL(String(input));
  const body = init.body ? JSON.parse(String(init.body)) : undefined;
  const last = url.pathname.split('/').pop() ?? '';

  if (url.host === 'api.notion.com') {
    if (notionDown) return reply({}, 500);
    if (url.pathname.startsWith('/v1/blocks/'))
      return reply({
        results: [
          { type: 'paragraph' },
          { type: 'file', file: { name: 'kit.pdf', file: { url: 'https://files.test/kit.pdf' } } },
        ],
      });
    if (init.method === 'POST') {
      rows.set(MISSION_ID, body.properties);
      return reply({ id: MISSION_ID });
    }
    const row = rows.get(last);
    if (!row) return reply({}, 404);
    if (init.method === 'PATCH') Object.assign(row, body.properties);
    return reply({ id: last, properties: asNotionReads(row) });
  }

  if (url.host === 'api.razorpay.com') {
    if (url.pathname === '/v1/orders') {
      const id = `order_${orders.size + 1}`;
      const created: RazorpayOrder = { id, status: 'created', ...body };
      orders.set(id, created);
      return reply(created);
    }
    const [, , kind, id = '', action] = url.pathname.split('/');
    if (kind === 'orders') {
      if (action === 'payments')
        return reply({ items: [...payments.values()].filter((p) => p.order_id === id) });
      return orders.has(id) ? reply(orders.get(id)) : reply({}, 400);
    }
    const payment = payments.get(id);
    if (!payment) return reply({}, 400);
    if (action === 'capture') payment.status = 'captured';
    return reply(payment);
  }

  if (url.host === 'api.resend.com') {
    if (emailStatus === 200)
      emails.push({ key: new Headers(init.headers).get('idempotency-key') ?? '', body });
    return reply({}, emailStatus);
  }

  if (url.host === 'files.test') return new Response('%PDF-1.7 kit');
  throw new Error(`Unexpected request to ${url.host}`);
}

const valid = {
  fullName: 'Asha <b>Rao</b>',
  email: 'asha@example.com',
  mobile: '+91 98765 43210',
  category: 'Environment / Nature',
  missionSentence: 'Bring our lake back to life',
  support: ['Volunteers', 'Research'],
  // What the form sends for radio groups the visitor skipped.
  stage: null,
  working: null,
  agreePrivacy: true,
};

let visitor = 0;
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://site.test/api/mission/${path}`, {
    method: 'POST',
    headers: {
      host: 'site.test',
      origin: 'https://site.test',
      'x-forwarded-for': `10.0.0.${visitor}`,
      ...headers,
    },
    body: JSON.stringify(body),
  });

const hmac = (secret: string, text: string) =>
  createHmac('sha256', secret).update(text).digest('hex');

function hook(event: string, payment: RazorpayPayment, secret = HOOK_SECRET) {
  const body = { event, payload: { payment: { entity: payment } } };
  return webhook(
    post('webhook', body, { 'x-razorpay-signature': hmac(secret, JSON.stringify(body)) }),
  );
}

function pay(orderId: string, over: Partial<RazorpayPayment> = {}): RazorpayPayment {
  const payment: RazorpayPayment = {
    id: `pay_${payments.size + 1}`,
    order_id: orderId,
    amount: 9900,
    currency: 'INR',
    status: 'captured',
    ...over,
  };
  payments.set(payment.id, payment);
  const o = orders.get(orderId);
  if (o) o.status = payment.status === 'captured' ? 'paid' : 'attempted';
  return payment;
}

const proof = (token: string, p: RazorpayPayment) => ({
  token,
  orderId: p.order_id,
  paymentId: p.id,
  signature: hmac(KEY_SECRET, `${p.order_id}|${p.id}`),
});

const selected = (name: string) =>
  (rows.get(MISSION_ID)?.[name]?.select as { name: string } | undefined)?.name;

async function submitted(): Promise<string> {
  const res = await submit(post('submit', valid));
  expect(res.status).toBe(200);
  return ((await res.json()) as { token: string }).token;
}

async function ordered() {
  const token = await submitted();
  const res = await (await order(post('order', { token }))).json();
  return { token, orderId: res.orderId as string };
}

beforeEach(() => {
  visitor += 1;
  rows = new Map();
  orders = new Map();
  payments = new Map();
  emails = [];
  emailStatus = 200;
  notionDown = false;
  vi.stubEnv('NOTION_TOKEN', 'test-notion');
  vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test_1');
  vi.stubEnv('RAZORPAY_KEY_SECRET', KEY_SECRET);
  vi.stubEnv('RAZORPAY_WEBHOOK_SECRET', HOOK_SECRET);
  vi.stubEnv('RESEND_API_KEY', 'test-resend');
  vi.stubGlobal('fetch', vi.fn(fakeFetch));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('mission submission', () => {
  it('saves the answers with their starting payment status', async () => {
    await submitted();
    expect(rows.get(MISSION_ID)).toMatchObject({
      Mobile: { phone_number: '+919876543210' },
      'Support needed': { multi_select: [{ name: 'Volunteers' }, { name: 'Research' }] },
    });
    expect(selected('Payment status')).toBe('Not started');
  });

  it.each([
    ['no consent', { agreePrivacy: false }],
    ['a bad email', { email: 'nope' }],
    ['a short mobile', { mobile: '123' }],
    ['an unknown category', { category: 'Spam' }],
    ['a filled honeypot', { website: 'http://spam' }],
  ])('rejects %s', async (_, over) => {
    expect((await submit(post('submit', { ...valid, ...over }))).status).toBe(400);
    expect(rows.size).toBe(0);
  });

  it('rejects other sites and repeated posting', async () => {
    const foreign = post('submit', valid, { origin: 'https://evil.test' });
    expect((await submit(foreign)).status).toBe(403);
    const statuses = [];
    for (let i = 0; i < 9; i++) statuses.push((await submit(post('submit', valid))).status);
    expect(statuses.at(-1)).toBe(429);
  });

  it('reports a retryable error when Notion is down, and 503 when not set up', async () => {
    notionDown = true;
    expect((await submit(post('submit', valid))).status).toBe(502);
    vi.stubEnv('NOTION_TOKEN', '');
    expect((await submit(post('submit', valid))).status).toBe(503);
  });
});

describe('payment', () => {
  it('fixes the price on the server and reuses the open order', async () => {
    const { token, orderId } = await ordered();
    const again = await (await order(post('order', { token, amount: 1 }))).json();
    expect(again).toMatchObject({ state: 'order', orderId, amount: 9900, currency: 'INR' });
    expect(orders.size).toBe(1);
  });

  it('releases the download only after a verified payment, and emails it once', async () => {
    const { token, orderId } = await ordered();
    const payment = pay(orderId);
    const res = await verify(post('verify', proof(token, payment)));
    const { state, downloadUrl } = await res.json();
    expect(state).toBe('paid');
    expect(selected('Payment status')).toBe('Paid');
    expect(selected('PDF delivery')).toBe('Emailed');

    expect((await hook('payment.captured', payment)).status).toBe(200);
    expect((await hook('order.paid', payment)).status).toBe(200);
    expect(emails).toHaveLength(1);
    expect(emails[0]?.key).toBe(`mission-kit/${payment.id}`);
    expect(emails[0]?.body.to).toEqual(['asha@example.com']);
    expect(emails[0]?.body.text).toContain(downloadUrl.split('?')[0]);

    const file = await download(new Request(`https://site.test${downloadUrl}`));
    expect(file.headers.get('content-type')).toBe('application/pdf');
    expect(await file.text()).toContain('%PDF');
  });

  it('captures a payment that was only authorised', async () => {
    const { token, orderId } = await ordered();
    const payment = pay(orderId, { status: 'authorized' });
    const res = await (await verify(post('verify', proof(token, payment)))).json();
    expect(res.state).toBe('paid');
    expect(payment.status).toBe('captured');
  });

  it.each([
    ['a forged signature', {}, 'forged'],
    ['a wrong amount', { amount: 100 }, undefined],
    ['a failed payment', { status: 'failed' as const }, undefined],
  ])('refuses %s', async (_, over, signature) => {
    const { token, orderId } = await ordered();
    const body = proof(token, pay(orderId, over));
    const res = await verify(post('verify', signature ? { ...body, signature } : body));
    expect(res.status).toBe(400);
    expect(selected('Payment status')).not.toBe('Paid');
    expect(emails).toHaveLength(0);
  });

  it("refuses another mission's payment", async () => {
    const { orderId } = await ordered();
    const payment = pay(orderId);
    const other = createToken('99999999-0000-0000-0000-000000000000', 'checkout');
    expect((await verify(post('verify', proof(other, payment)))).status).toBe(400);
  });

  it('delivers through the webhook when the browser closed', async () => {
    const { token, orderId } = await ordered();
    await hook('payment.captured', pay(orderId));
    expect(emails).toHaveLength(1);
    const again = await (await order(post('order', { token }))).json();
    expect(again.state).toBe('paid');
  });

  it('finds an existing payment instead of charging again, even without a webhook', async () => {
    const { token, orderId } = await ordered();
    pay(orderId);
    const again = await (await order(post('order', { token }))).json();
    expect(again.state).toBe('paid');
    expect(orders.size).toBe(1);
  });

  it('flags a second payment rather than overwriting the first', async () => {
    const { token, orderId } = await ordered();
    const first = pay(orderId);
    await verify(post('verify', proof(token, first)));
    const second = pay(orderId);
    await hook('payment.captured', second);
    expect(JSON.stringify(rows.get(MISSION_ID)?.['Payment notes'])).toContain(second.id);
    expect(JSON.stringify(rows.get(MISSION_ID)?.['Razorpay payment ID'])).toContain(first.id);
  });

  it('records a failure, allows a retry, and ignores a late failure', async () => {
    const { token, orderId } = await ordered();
    const failed = pay(orderId, { status: 'failed', error_description: 'Declined by bank' });
    await hook('payment.failed', failed);
    expect(selected('Payment status')).toBe('Failed');
    expect((await (await order(post('order', { token }))).json()).orderId).toBe(orderId);
    await verify(post('verify', proof(token, pay(orderId))));
    await hook('payment.failed', failed);
    expect(selected('Payment status')).toBe('Paid');
  });

  it('closes the download after a full refund', async () => {
    const { token, orderId } = await ordered();
    const payment = pay(orderId);
    const { downloadUrl } = await (await verify(post('verify', proof(token, payment)))).json();
    payment.status = 'refunded';
    payment.amount_refunded = 9900;
    await hook('refund.processed', payment);
    await hook('payment.captured', payment);
    expect(selected('Payment status')).toBe('Refunded');
    expect((await download(new Request(`https://site.test${downloadUrl}`))).status).toBe(403);
    expect((await (await order(post('order', { token }))).json()).orderId).not.toBe(orderId);
  });

  it('still releases the download when the email fails', async () => {
    emailStatus = 500;
    const { token, orderId } = await ordered();
    const res = await (await verify(post('verify', proof(token, pay(orderId))))).json();
    expect(res.state).toBe('paid');
    expect(selected('PDF delivery')).toBe('Email failed');
  });

  it('asks Razorpay to resend the webhook when Notion is down', async () => {
    const { orderId } = await ordered();
    const payment = pay(orderId);
    notionDown = true;
    expect((await hook('payment.captured', payment)).status).toBe(502);
  });

  it("ignores forged webhooks and other products' payments", async () => {
    const { orderId } = await ordered();
    expect((await hook('payment.captured', pay(orderId), 'wrong')).status).toBe(401);
    orders.set('order_x', {
      id: 'order_x',
      amount: 9900,
      currency: 'INR',
      status: 'paid',
      notes: [],
    });
    expect((await hook('payment.captured', pay('order_x'))).status).toBe(200);
    expect(selected('Payment status')).toBe('Order created');
  });
});

describe('links', () => {
  it('are bound to their purpose, their content and their expiry', async () => {
    const token = createToken(MISSION_ID, 'checkout', 0);
    expect(readToken(token, 'checkout', 1000)).toBe(MISSION_ID);
    expect(readToken(token, 'download', 1000)).toBeNull();
    expect(readToken(token, 'checkout', 8 * 24 * 60 * 60 * 1000)).toBeNull();
    expect(readToken(`x${token}`, 'checkout', 1000)).toBeNull();
    const unpaid = createToken(await submitted().then(() => MISSION_ID), 'download');
    const res = await download(
      new Request(`https://site.test/api/mission/download?token=${unpaid}`),
    );
    expect(res.status).toBe(403);
  });
});
