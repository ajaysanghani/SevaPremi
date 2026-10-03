import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { AuthDoorway } from '@/components/auth-doorway';

// Public auth route — serves all personas.
export const personas = PERSONA_KEYS;

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ locale }, { next }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  return <AuthDoorway mode="login" next={next} />;
}
