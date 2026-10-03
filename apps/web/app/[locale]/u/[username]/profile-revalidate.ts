import { revalidatePath } from 'next/cache';
import { SUPPORTED_LOCALES } from '@sevapremi/i18n';
import type { createClient } from '@/lib/supabase/server';

// Shared by the owner-only profile-section server actions (opportunities,
// portfolio). The actions only ever edit the caller's own rows, so the
// profile path to revalidate is derived from the caller's stored username —
// never from a client-supplied argument. locale is validated against the
// supported list.
export async function revalidateOwnProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  locale: string,
  userId: string,
): Promise<void> {
  if (!(SUPPORTED_LOCALES as readonly string[]).includes(locale)) return;
  const { data } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', userId)
    .maybeSingle();
  const username = (data?.username as string | null) ?? null;
  if (!username) return;
  revalidatePath(`/${locale}/u/${username}`, 'page');
}
