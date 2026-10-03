'use server';

import { consignmentCreateSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export type ConsignmentActionResult =
  | { ok: true; consignmentId: string }
  | { ok: false; error: string; field?: string };

export async function createConsignment(input: unknown): Promise<ConsignmentActionResult> {
  const parsed = consignmentCreateSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in.' };

  const { data: merchantRows } = await supabase
    .from('merchants')
    .select('id, status')
    .eq('owner_profile_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1);
  const merchant = (merchantRows ?? [])[0] as { id: string; status: string } | undefined;
  if (!merchant || merchant.status !== 'approved') {
    return {
      ok: false,
      error: 'Your merchant account must be approved before you can deposit stock.',
    };
  }

  const d = parsed.data;
  const { data: consignment, error } = await supabase
    .from('merchant_consignments')
    .insert({
      merchant_id: merchant.id,
      kendra_id: d.kendraId,
      status: 'planned',
      planned_at: new Date().toISOString(),
      notes: d.notes || null,
      created_by: user.id,
    })
    .select('id')
    .single();
  if (error || !consignment) {
    return { ok: false, error: 'Could not create the deposit. Please try again.' };
  }

  const lineRows = d.lines.map((l) => ({
    consignment_id: consignment.id,
    product_id: l.productId,
    qty_planned: l.qtyPlanned,
    unit_cost_paise: l.unitCostPaise ?? null,
  }));
  const { error: lineError } = await supabase.from('consignment_lines').insert(lineRows);
  if (lineError) {
    return {
      ok: false,
      error: 'The deposit was created but adding products failed. Open it and add them again.',
    };
  }

  revalidatePath('/[locale]/sahayog-bazaar/merchant/consignments', 'page');
  return { ok: true, consignmentId: consignment.id };
}
