import 'server-only';
import type { MissionSubmission } from '@sevapremi/validators';
import { missionConfig } from './config';

const API = 'https://api.notion.com/v1';
const VERSION = '2026-03-11';

export type PaymentStatus = 'Not started' | 'Order created' | 'Paid' | 'Failed' | 'Refunded';
export type DeliveryStatus = 'Not sent' | 'Link ready' | 'Emailed' | 'Email failed';

export type MissionRecord = {
  id: string;
  name: string;
  email: string;
  paymentStatus: PaymentStatus;
  delivery: DeliveryStatus;
  orderId: string;
  paymentId: string;
};

export type MissionPatch = Partial<
  Pick<MissionRecord, 'paymentStatus' | 'delivery' | 'orderId' | 'paymentId'>
> & { paidAt?: string; notes?: string };

async function call<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
    headers: {
      Authorization: `Bearer ${missionConfig().notionToken}`,
      'Notion-Version': VERSION,
      'Content-Type': 'application/json',
    },
  });
  // 429 and 529 mean the request was not processed, so one retry cannot duplicate a row.
  if ((res.status === 429 || res.status === 529) && !retried) {
    const seconds = Math.min(Number(res.headers.get('retry-after')) || 1, 5);
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    return call<T>(path, init, true);
  }
  // The response body can echo what the visitor typed, so only the status is reported.
  if (!res.ok) throw new Error(`Notion ${init.method ?? 'GET'} failed with ${res.status}`);
  return (await res.json()) as T;
}

const text = (value: string) => ({
  rich_text: value ? [{ type: 'text', text: { content: value.slice(0, 2000) } }] : [],
});
const select = (value: string) => ({ select: value ? { name: value } : null });
const date = (iso: string) => ({ date: { start: iso } });

export async function createMission(input: MissionSubmission): Promise<string> {
  const page = await call<{ id: string }>('/pages', {
    method: 'POST',
    body: JSON.stringify({
      parent: { type: 'data_source_id', data_source_id: missionConfig().dataSourceId },
      properties: {
        Name: { title: [{ type: 'text', text: { content: input.fullName } }] },
        Email: { email: input.email },
        Mobile: { phone_number: input.mobile },
        City: text(input.city),
        State: text(input.state),
        'Age group': select(input.ageGroup),
        Role: text(input.role),
        Initiative: text(input.initiativeName),
        Category: select(input.category),
        'Mission in one sentence': text(input.missionSentence),
        Problem: text(input.problem),
        'Who benefits': text(input.beneficiaries),
        'Why it matters': text(input.importance),
        'Three-year change': text(input.threeYearChange),
        Stage: select(input.stage),
        Working: select(input.working),
        Capabilities: text(input.capabilities),
        'Support needed': { multi_select: input.support.map((name) => ({ name })) },
        '90-day milestone': text(input.ninetyDayGoal),
        'Biggest challenge': text(input.challenge),
        'Wants to connect': { checkbox: input.wantsToConnect },
        'Agreed to updates': { checkbox: input.agreeUpdates },
        'Agreed to privacy policy': { checkbox: input.agreePrivacy },
        'Submitted at': date(new Date().toISOString()),
        'Payment status': select('Not started'),
        'PDF delivery': select('Not sent'),
      },
    }),
  });
  return page.id;
}

type Property = {
  title?: { plain_text: string }[];
  rich_text?: { plain_text: string }[];
  email?: string | null;
  select?: { name: string } | null;
};

export async function getMission(id: string): Promise<MissionRecord> {
  const page = await call<{ id: string; properties: Record<string, Property> }>(
    `/pages/${encodeURIComponent(id)}`,
  );
  const p = page.properties;
  const plain = (name: string) =>
    (p[name]?.title ?? p[name]?.rich_text ?? []).map((t) => t.plain_text).join('');
  return {
    id: page.id,
    name: plain('Name'),
    email: p.Email?.email ?? '',
    paymentStatus: (p['Payment status']?.select?.name ?? 'Not started') as PaymentStatus,
    delivery: (p['PDF delivery']?.select?.name ?? 'Not sent') as DeliveryStatus,
    orderId: plain('Razorpay order ID'),
    paymentId: plain('Razorpay payment ID'),
  };
}

export async function updateMission(id: string, patch: MissionPatch): Promise<void> {
  const properties: Record<string, unknown> = {};
  if (patch.paymentStatus) properties['Payment status'] = select(patch.paymentStatus);
  if (patch.delivery) properties['PDF delivery'] = select(patch.delivery);
  if (patch.orderId) properties['Razorpay order ID'] = text(patch.orderId);
  if (patch.paymentId) properties['Razorpay payment ID'] = text(patch.paymentId);
  if (patch.paidAt) properties['Paid at'] = date(patch.paidAt);
  if (patch.notes) properties['Payment notes'] = text(patch.notes);
  await call(`/pages/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ properties }),
  });
}

type FileBlock = { name?: string; file?: { url: string }; external?: { url: string } };
type Block = { type: string; pdf?: FileBlock; file?: FileBlock };

/** A short-lived URL for the first PDF on the Starter Kit page. */
export async function getKitFileUrl(): Promise<string> {
  const { results } = await call<{ results: Block[] }>(
    `/blocks/${missionConfig().kitPageId}/children?page_size=50`,
  );
  for (const block of results) {
    const file = block.type === 'pdf' ? block.pdf : block.type === 'file' ? block.file : undefined;
    const url = file?.file?.url ?? file?.external?.url;
    if (url && (block.type === 'pdf' || /\.pdf$/i.test(file?.name || new URL(url).pathname)))
      return url;
  }
  throw new Error('No PDF found on the Starter Kit page');
}
