'use server';

import { revalidatePath } from 'next/cache';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import {
  AddTagFormSchema,
  AddCategoryFormSchema,
  AddLocalityFormSchema,
  AdminEditTagSchema,
  AdminMergeTagSchema,
  AdminEditCategorySchema,
  AdminEditLocalitySchema,
  AdminDeleteTaxonomySchema,
} from '@sevapremi/validators';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

// IST midnight in UTC — for rate-limit "today" boundary.
function startOfTodayIST(): string {
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const now = new Date();
  const nowIST = new Date(now.getTime() + IST_OFFSET_MS);
  const istMidnight = new Date(nowIST);
  istMidnight.setUTCHours(0, 0, 0, 0);
  return new Date(istMidnight.getTime() - IST_OFFSET_MS).toISOString();
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

async function checkRateLimit(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const since = startOfTodayIST();
  const [tagRes, catRes, locRes] = await Promise.all([
    supabase
      .from('tags')
      .select('id', { count: 'exact', head: true })
      .eq('created_by', userId)
      .eq('source', 'member')
      .gte('created_at', since),
    supabase
      .from('categories')
      .select('id', { count: 'exact', head: true })
      .eq('created_by', userId)
      .eq('source', 'member')
      .gte('created_at', since),
    supabase
      .from('localities')
      .select('id', { count: 'exact', head: true })
      .eq('created_by', userId)
      .eq('source', 'member')
      .gte('created_at', since),
  ]);
  const total = (tagRes.count ?? 0) + (catRes.count ?? 0) + (locRes.count ?? 0);
  return total < 3;
}

async function writeAudit(
  admin: Awaited<ReturnType<typeof createAdminClient>>,
  opts: {
    entityType: string;
    entityId: string;
    event: string;
    actorId: string;
    payload?: Record<string, unknown>;
  },
) {
  await admin.from('audit_log').insert({
    entity_type: opts.entityType,
    entity_id: opts.entityId,
    event: opts.event,
    actor_id: opts.actorId,
    payload_jsonb: opts.payload ?? {},
    created_at: new Date().toISOString(),
  });
}

// ---------------------------------------------------------------------------
// Member add result type
// ---------------------------------------------------------------------------

export type TaxonomyAddResult =
  | { ok: true; id: string; slug: string; hubUrl: string; label: string }
  | { ok: false; error: string; collision?: boolean; existingSlug?: string };

// ---------------------------------------------------------------------------
// createTag
// ---------------------------------------------------------------------------

export async function createTag(input: unknown): Promise<TaxonomyAddResult> {
  const parsed = AddTagFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to add tags.' };

  const allowed = await checkRateLimit(supabase, user.id);
  if (!allowed) {
    return { ok: false, error: 'You can add up to 3 items per day. Try again tomorrow.' };
  }

  const canonical = normalizeSlug(parsed.data.label);
  if (!canonical) {
    return {
      ok: false,
      error: 'Tag label produced an empty slug. Please use letters or numbers.',
    };
  }

  const { data: existing } = await supabase
    .from('tags')
    .select('canonical_tag')
    .eq('canonical_tag', canonical)
    .maybeSingle();

  if (existing) {
    return {
      ok: false,
      error: `The tag #${canonical} already exists.`,
      collision: true,
      existingSlug: canonical,
    };
  }

  const { data: inserted, error } = await supabase
    .from('tags')
    .insert({
      canonical_tag: canonical,
      source: 'member',
      status: 'approved',
      created_by: user.id,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return { ok: false, error: 'Could not add the tag. Please try again.' };
  }

  const admin = await createAdminClient();
  await writeAudit(admin, {
    entityType: 'tag',
    entityId: (inserted as { id: string }).id,
    event: 'member_add',
    actorId: user.id,
    payload: { canonical_tag: canonical, original_label: parsed.data.label },
  });

  revalidatePath('/[locale]/tags', 'page');
  return {
    ok: true,
    id: (inserted as { id: string }).id,
    slug: canonical,
    hubUrl: `/tags/${canonical}`,
    label: canonical,
  };
}

// ---------------------------------------------------------------------------
// createCategory
// ---------------------------------------------------------------------------

export async function createCategory(input: unknown): Promise<TaxonomyAddResult> {
  const parsed = AddCategoryFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to add categories.' };

  const allowed = await checkRateLimit(supabase, user.id);
  if (!allowed) {
    return { ok: false, error: 'You can add up to 3 items per day. Try again tomorrow.' };
  }

  const slug = normalizeSlug(parsed.data.label);
  if (!slug) {
    return {
      ok: false,
      error: 'Category name produced an empty slug. Please use letters or numbers.',
    };
  }

  const { data: parent } = await supabase
    .from('categories')
    .select('id')
    .eq('id', parsed.data.parentId)
    .maybeSingle();

  if (!parent) return { ok: false, error: 'Selected parent category not found.' };

  const { data: existing } = await supabase
    .from('categories')
    .select('id, slug')
    .eq('slug', slug)
    .maybeSingle();

  if (existing) {
    return {
      ok: false,
      error: `A category named "${slug}" already exists.`,
      collision: true,
      existingSlug: slug,
    };
  }

  const { data: inserted, error } = await supabase
    .from('categories')
    .insert({
      label: parsed.data.label,
      slug,
      parent_id: parsed.data.parentId,
      source: 'member',
      created_by: user.id,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return { ok: false, error: 'Could not add the category. Please try again.' };
  }

  const admin = await createAdminClient();
  await writeAudit(admin, {
    entityType: 'category',
    entityId: (inserted as { id: string }).id,
    event: 'member_add',
    actorId: user.id,
    payload: { label: parsed.data.label, slug, parent_id: parsed.data.parentId },
  });

  revalidatePath('/[locale]/problem-categories', 'page');
  return {
    ok: true,
    id: (inserted as { id: string }).id,
    slug,
    hubUrl: `/categories/${slug}`,
    label: parsed.data.label,
  };
}

// ---------------------------------------------------------------------------
// createLocality
// ---------------------------------------------------------------------------

export async function createLocality(input: unknown): Promise<TaxonomyAddResult> {
  const parsed = AddLocalityFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to add localities.' };

  const allowed = await checkRateLimit(supabase, user.id);
  if (!allowed) {
    return { ok: false, error: 'You can add up to 3 items per day. Try again tomorrow.' };
  }

  const slug = normalizeSlug(parsed.data.name);
  if (!slug) {
    return {
      ok: false,
      error: 'Locality name produced an empty slug. Please use letters or numbers.',
    };
  }

  const { data: parent } = await supabase
    .from('localities')
    .select('id, name')
    .eq('id', parsed.data.parentId)
    .maybeSingle();

  if (!parent) return { ok: false, error: 'Selected parent locality not found.' };

  const { data: existing } = await supabase
    .from('localities')
    .select('id, slug')
    .eq('slug', slug)
    .maybeSingle();

  if (existing) {
    return {
      ok: false,
      error: `A locality called "${slug}" already exists.`,
      collision: true,
      existingSlug: slug,
    };
  }

  const { data: inserted, error } = await supabase
    .from('localities')
    .insert({
      name: parsed.data.name,
      slug,
      layer: parsed.data.layer,
      parent_id: parsed.data.parentId,
      is_emergent_site: true,
      source: 'member',
      created_by: user.id,
      path: [],
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return { ok: false, error: 'Could not add the locality. Please try again.' };
  }

  const admin = await createAdminClient();
  await writeAudit(admin, {
    entityType: 'locality',
    entityId: (inserted as { id: string }).id,
    event: 'member_add',
    actorId: user.id,
    payload: {
      name: parsed.data.name,
      slug,
      layer: parsed.data.layer,
      parent_id: parsed.data.parentId,
    },
  });

  revalidatePath('/[locale]/localities', 'page');
  return {
    ok: true,
    id: (inserted as { id: string }).id,
    slug,
    hubUrl: `/localities/${slug}`,
    label: parsed.data.name,
  };
}

// ---------------------------------------------------------------------------
// Admin actions — gate is enforced by the page (role check before render)
// ---------------------------------------------------------------------------

export type AdminActionResult = { ok: true } | { ok: false; error: string };

async function requireAdmin(): Promise<
  | { ok: true; userId: string; admin: Awaited<ReturnType<typeof createAdminClient>> }
  | { ok: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated.' };

  const { data: roles } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', user.id)
    .is('revoked_at', null)
    .in('role', ['super_admin', 'content_admin', 'moderator'])
    .limit(1);

  if (!roles || roles.length === 0) return { ok: false, error: 'Insufficient permissions.' };

  const admin = await createAdminClient();
  return { ok: true, userId: user.id, admin };
}

export async function adminEditTag(input: unknown): Promise<AdminActionResult> {
  const parsed = AdminEditTagSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const auth = await requireAdmin();
  if (!auth.ok) return auth;
  const { userId, admin } = auth;

  const { id, ...updates } = parsed.data;
  const dbUpdates: Record<string, unknown> = {};
  if (updates.canonicalTag !== undefined) dbUpdates.canonical_tag = updates.canonicalTag;
  if (updates.category !== undefined) dbUpdates.category = updates.category;
  if (updates.status !== undefined) dbUpdates.status = updates.status;

  const { error } = await admin.from('tags').update(dbUpdates).eq('id', id);
  if (error) return { ok: false, error: 'Could not update tag.' };

  await writeAudit(admin, {
    entityType: 'tag',
    entityId: id,
    event: 'admin_edit',
    actorId: userId,
    payload: dbUpdates,
  });

  revalidatePath('/[locale]/admin/taxonomy', 'page');
  revalidatePath('/[locale]/tags', 'page');
  return { ok: true };
}

export async function adminMergeTag(input: unknown): Promise<AdminActionResult> {
  const parsed = AdminMergeTagSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const auth = await requireAdmin();
  if (!auth.ok) return auth;
  const { userId, admin } = auth;

  const { error } = await admin
    .from('tags')
    .update({ replaces_with: parsed.data.replacesWith, status: 'deprecated' })
    .eq('id', parsed.data.id);
  if (error) return { ok: false, error: 'Could not merge tag.' };

  await writeAudit(admin, {
    entityType: 'tag',
    entityId: parsed.data.id,
    event: 'admin_merge',
    actorId: userId,
    payload: { replaces_with: parsed.data.replacesWith },
  });

  revalidatePath('/[locale]/admin/taxonomy', 'page');
  return { ok: true };
}

export async function adminEditCategory(input: unknown): Promise<AdminActionResult> {
  const parsed = AdminEditCategorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const auth = await requireAdmin();
  if (!auth.ok) return auth;
  const { userId, admin } = auth;

  const { id, ...updates } = parsed.data;
  const dbUpdates: Record<string, unknown> = {};
  if (updates.label !== undefined) dbUpdates.label = updates.label;
  if (updates.slug !== undefined) dbUpdates.slug = updates.slug;
  if (updates.parentId !== undefined) dbUpdates.parent_id = updates.parentId;

  const { error } = await admin.from('categories').update(dbUpdates).eq('id', id);
  if (error) return { ok: false, error: 'Could not update category.' };

  await writeAudit(admin, {
    entityType: 'category',
    entityId: id,
    event: 'admin_edit',
    actorId: userId,
    payload: dbUpdates,
  });

  revalidatePath('/[locale]/admin/taxonomy', 'page');
  revalidatePath('/[locale]/problem-categories', 'page');
  return { ok: true };
}

export async function adminEditLocality(input: unknown): Promise<AdminActionResult> {
  const parsed = AdminEditLocalitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const auth = await requireAdmin();
  if (!auth.ok) return auth;
  const { userId, admin } = auth;

  const { id, ...updates } = parsed.data;
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.slug !== undefined) dbUpdates.slug = updates.slug;
  if (updates.parentId !== undefined) dbUpdates.parent_id = updates.parentId;
  if (updates.layer !== undefined) dbUpdates.layer = updates.layer;

  const { error } = await admin.from('localities').update(dbUpdates).eq('id', id);
  if (error) return { ok: false, error: 'Could not update locality.' };

  await writeAudit(admin, {
    entityType: 'locality',
    entityId: id,
    event: 'admin_edit',
    actorId: userId,
    payload: dbUpdates,
  });

  revalidatePath('/[locale]/admin/taxonomy', 'page');
  revalidatePath('/[locale]/localities', 'page');
  return { ok: true };
}

export async function adminDeleteTaxonomy(input: unknown): Promise<AdminActionResult> {
  const parsed = AdminDeleteTaxonomySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const auth = await requireAdmin();
  if (!auth.ok) return auth;
  const { userId, admin } = auth;

  const { kind, id } = parsed.data;
  const table = kind === 'tag' ? 'tags' : kind === 'category' ? 'categories' : 'localities';

  const { error } = await admin.from(table).delete().eq('id', id);
  if (error) return { ok: false, error: `Could not delete ${kind}.` };

  await writeAudit(admin, {
    entityType: kind,
    entityId: id,
    event: 'admin_delete',
    actorId: userId,
    payload: { kind },
  });

  revalidatePath('/[locale]/admin/taxonomy', 'page');
  return { ok: true };
}
