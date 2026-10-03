'use server';

import { redirect } from 'next/navigation';
import { parseIntent, intentToProblemsHref } from '@sevapremi/ai';
import { track } from '@sevapremi/analytics';

// Homepage "Quick search" — Stage A.
// Stage A is pure pattern matching in packages/ai/src/surfaces/intent-parse.ts.
// Stage B will swap that file for a Claude Haiku 4.5 call without changing
// this action's signature or call-site.

export async function quickSearch(formData: FormData): Promise<void> {
  const rawQuery = String(formData.get('q') ?? '').slice(0, 200);
  const locale = String(formData.get('locale') ?? 'en').slice(0, 8);

  const parsed = parseIntent({ query: rawQuery });

  await track({
    event: 'home_hero_ask_submitted',
    locale,
    entity_type: 'home_hero',
    entity_id: 'quick_search',
    stage: 'discovery',
    viewer_personas: [],
    query_len: rawQuery.length,
    matched_category: parsed.category,
    matched_locality: parsed.locality,
  });

  const href = intentToProblemsHref(parsed, locale);
  redirect(href);
}
