import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { BlueprintPayoutAccountSafe, PersonaKey } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { PayoutKycForm } from './PayoutKycForm';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Blueprint payouts — verify your account',
  robots: { index: false, follow: false },
};

const ACCOUNT_COLUMNS =
  'id, owner_kind, owner_id, razorpay_account_id, account_holder_name, pan_last4, bank_account_last4, bank_ifsc, kyc_status, status, kyc_submitted_at, kyc_reviewed_at, kyc_rejection_reason';

type NgoRow = { id: string; name: string };

export default async function BlueprintPayoutsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=/solution-blueprints/payouts`);

  // The designer's own payout account (owner_id = the caller).
  const { data: designerRows } = await supabase
    .from('razorpay_linked_accounts_safe')
    .select(ACCOUNT_COLUMNS)
    .eq('owner_kind', 'designer')
    .eq('owner_id', user.id)
    .limit(1);
  const designerAccount = (designerRows?.[0] ?? null) as BlueprintPayoutAccountSafe | null;

  // Verified NGOs this user registered — each can hold its own payout account.
  const { data: ngoData } = await supabase
    .from('stakeholders')
    .select('id, name')
    .eq('created_by', user.id)
    .eq('kind', 'ngo')
    .eq('verified', true)
    .is('deleted_at', null)
    .order('name');
  const ngos = (ngoData ?? []) as NgoRow[];

  const ngoAccountByOwner = new Map<string, BlueprintPayoutAccountSafe>();
  if (ngos.length > 0) {
    const { data: ngoAccounts } = await supabase
      .from('razorpay_linked_accounts_safe')
      .select(ACCOUNT_COLUMNS)
      .eq('owner_kind', 'ngo')
      .in(
        'owner_id',
        ngos.map((n) => n.id),
      );
    for (const a of (ngoAccounts ?? []) as BlueprintPayoutAccountSafe[]) {
      ngoAccountByOwner.set(a.owner_id, a);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Blueprint payouts
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        To sell a paid Blueprint, your payout account must be verified. Buyers pay once and Razorpay
        splits the payment directly to you and your chosen NGO — SevaPremi never holds the money.
      </p>

      <div className="mt-6">
        <PayoutKycForm
          ownerKind="designer"
          ownerId={user.id}
          title="Your designer payout account"
          subtitle="Where your share of Blueprint sales is paid."
          locale={locale}
          account={designerAccount}
        />
      </div>

      {ngos.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
            NGO payout accounts
          </h2>
          {ngos.map((ngo) => (
            <PayoutKycForm
              key={ngo.id}
              ownerKind="ngo"
              ownerId={ngo.id}
              title={ngo.name}
              subtitle="Where this NGO’s share of Blueprint sales is paid."
              locale={locale}
              account={ngoAccountByOwner.get(ngo.id) ?? null}
            />
          ))}
        </div>
      )}
    </main>
  );
}
