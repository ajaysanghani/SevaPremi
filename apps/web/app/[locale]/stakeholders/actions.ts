'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { canModerate } from '@/lib/auth/roles';
import {
  createStakeholderSchema,
  updateStakeholderSchema,
  linkStakeholderSchema,
  unlinkStakeholderSchema,
  notifyStakeholderSchema,
  verifyStakeholderSchema,
} from '@sevapremi/validators';

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

export type ActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string; field?: string };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
  const suffix = Math.random().toString(36).slice(2, 8);
  return base ? `${base}-${suffix}` : suffix;
}

function fieldError(err: { errors: { message: string; path: (string | number)[] }[] }) {
  const first = err.errors[0];
  return {
    ok: false as const,
    error: first?.message ?? 'Invalid input.',
    field: String(first?.path[0] ?? ''),
  };
}

// ---------------------------------------------------------------------------
// createStakeholder — authenticated; always unverified; created_by = self
// ---------------------------------------------------------------------------

export async function createStakeholder(
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const parsed = createStakeholderSchema.safeParse(input);
  if (!parsed.success) return fieldError(parsed.error);
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) {
    return { ok: false, error: 'You must be signed in to add a stakeholder.' };
  }

  const slug = data.slug ?? slugify(data.name);

  const insert = async (s: string) =>
    supabase
      .from('stakeholders')
      .insert({
        slug: s,
        name: data.name,
        role: data.role,
        jurisdiction_scope: data.jurisdiction_scope,
        locality_id: data.locality_id ?? null,
        pincode: data.pincode ?? null,
        district: data.district ?? null,
        state: data.state ?? null,
        contact_email: data.contact_email ?? null,
        contact_phone: data.contact_phone ?? null,
        website: data.website ?? null,
        description: data.description ?? null,
        verified: false,
        created_by: user.id,
      })
      .select('id, slug')
      .single();

  let { data: row, error } = await insert(slug);

  if (error?.code === '23505') {
    ({ data: row, error } = await insert(slugify(data.name)));
  }

  if (error || !row) {
    return { ok: false, error: 'Could not create stakeholder. Please try again.' };
  }

  revalidatePath(`/solvers`);
  revalidateTag('stakeholders');

  return { ok: true, data: { id: row.id, slug: row.slug } };
}

// ---------------------------------------------------------------------------
// updateStakeholder — creator (while unverified) or admin/editorial (any time)
// ---------------------------------------------------------------------------

export async function updateStakeholder(input: unknown): Promise<ActionResult> {
  const parsed = updateStakeholderSchema.safeParse(input);
  if (!parsed.success) return fieldError(parsed.error);
  const { id, ...fields } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) return { ok: false, error: 'Sign in required.' };

  const patch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined) patch[k] = v;
  }
  if (Object.keys(patch).length === 0) return { ok: true };

  const { error } = await supabase.from('stakeholders').update(patch).eq('id', id);
  if (error) return { ok: false, error: 'Update failed or not permitted.' };

  revalidatePath(`/solvers`);
  revalidateTag('stakeholders');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// linkStakeholder — attach a stakeholder to a problem with a relevance
// ---------------------------------------------------------------------------

export async function linkStakeholder(input: unknown): Promise<ActionResult> {
  const parsed = linkStakeholderSchema.safeParse(input);
  if (!parsed.success) return fieldError(parsed.error);
  const { post_id, stakeholder_id, relevance } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) return { ok: false, error: 'Sign in required.' };

  const { error } = await supabase.from('problem_stakeholders').insert({
    post_id,
    stakeholder_id,
    relevance,
    added_by: user.id,
  });

  if (error) {
    if (error.code === '23505') return { ok: false, error: 'Already linked with this relevance.' };
    return { ok: false, error: 'Could not link stakeholder.' };
  }

  const { data: post } = await supabase.from('content').select('slug').eq('id', post_id).single();
  if (post?.slug) revalidatePath(`/problems/${post.slug}`);
  revalidateTag(`problem:${post_id}:stakeholders`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// unlinkStakeholder — remove a problem↔stakeholder row
// ---------------------------------------------------------------------------

export async function unlinkStakeholder(input: unknown): Promise<ActionResult> {
  const parsed = unlinkStakeholderSchema.safeParse(input);
  if (!parsed.success) return fieldError(parsed.error);
  const { post_id, stakeholder_id, relevance } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) return { ok: false, error: 'Sign in required.' };

  const { error } = await supabase
    .from('problem_stakeholders')
    .delete()
    .eq('post_id', post_id)
    .eq('stakeholder_id', stakeholder_id)
    .eq('relevance', relevance);

  if (error) return { ok: false, error: 'Could not unlink stakeholder.' };

  const { data: post } = await supabase.from('content').select('slug').eq('id', post_id).single();
  if (post?.slug) revalidatePath(`/problems/${post.slug}`);
  revalidateTag(`problem:${post_id}:stakeholders`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// notifyStakeholder — stamp notified_at for the (post, stakeholder, 'notified')
// row. Delivery channel is deferred (see p1.5 plan). This records intent.
// ---------------------------------------------------------------------------

export async function notifyStakeholder(input: unknown): Promise<ActionResult> {
  const parsed = notifyStakeholderSchema.safeParse(input);
  if (!parsed.success) return fieldError(parsed.error);
  const { post_id, stakeholder_id } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) return { ok: false, error: 'Sign in required.' };

  const { data: existing } = await supabase
    .from('problem_stakeholders')
    .select('post_id')
    .eq('post_id', post_id)
    .eq('stakeholder_id', stakeholder_id)
    .eq('relevance', 'notified')
    .maybeSingle();

  if (!existing) {
    const { error: linkErr } = await supabase.from('problem_stakeholders').insert({
      post_id,
      stakeholder_id,
      relevance: 'notified',
      added_by: user.id,
      notified_at: new Date().toISOString(),
    });
    if (linkErr) return { ok: false, error: 'Could not record notification.' };
  } else {
    const { error: updErr } = await supabase
      .from('problem_stakeholders')
      .update({ notified_at: new Date().toISOString() })
      .eq('post_id', post_id)
      .eq('stakeholder_id', stakeholder_id)
      .eq('relevance', 'notified');
    if (updErr) return { ok: false, error: 'Could not update notification timestamp.' };
  }

  const { data: post } = await supabase.from('content').select('slug').eq('id', post_id).single();
  if (post?.slug) revalidatePath(`/problems/${post.slug}`);
  revalidateTag(`problem:${post_id}:stakeholders`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// verifyStakeholder — editorial only. The guard_stakeholders_verification
// trigger is the enforcing gate and stamps verified_by / verified_at from
// auth.uid(); the check here fails closed before the write and returns a
// legible error instead of a raised exception.
// ---------------------------------------------------------------------------

export async function verifyStakeholder(input: unknown): Promise<ActionResult> {
  const parsed = verifyStakeholderSchema.safeParse(input);
  if (!parsed.success) return fieldError(parsed.error);
  const { id } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) return { ok: false, error: 'Sign in required.' };

  if (!(await canModerate(supabase, user.id))) {
    return { ok: false, error: 'Not permitted.' };
  }

  const { error } = await supabase.from('stakeholders').update({ verified: true }).eq('id', id);

  if (error) return { ok: false, error: 'Verification failed or not permitted.' };

  revalidatePath(`/solvers`);
  revalidatePath(`/admin/stakeholders`);
  revalidateTag('stakeholders');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// searchStakeholders — returns up to 10 matches by name (ILIKE); used by
// the client-side picker on problem detail pages.
// ---------------------------------------------------------------------------

export async function searchStakeholders(
  query: string,
): Promise<Array<{ id: string; slug: string; name: string; role: string; verified: boolean }>> {
  if (!query.trim()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from('stakeholders')
    .select('id, slug, name, role, verified')
    .ilike('name', `%${query.trim()}%`)
    .order('verified', { ascending: false })
    .order('name')
    .limit(10);
  return data ?? [];
}

// ---------------------------------------------------------------------------
// unverifyStakeholder — editorial only; the trigger clears verified_by/at.
// Unverifying is as privileged as verifying: it strips a public trust signal.
// ---------------------------------------------------------------------------

export async function unverifyStakeholder(input: unknown): Promise<ActionResult> {
  const parsed = verifyStakeholderSchema.safeParse(input);
  if (!parsed.success) return fieldError(parsed.error);
  const { id } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) return { ok: false, error: 'Sign in required.' };

  if (!(await canModerate(supabase, user.id))) {
    return { ok: false, error: 'Not permitted.' };
  }

  const { error } = await supabase.from('stakeholders').update({ verified: false }).eq('id', id);

  if (error) return { ok: false, error: 'Unverify failed or not permitted.' };

  revalidatePath(`/solvers`);
  revalidatePath(`/admin/stakeholders`);
  revalidateTag('stakeholders');
  return { ok: true };
}
