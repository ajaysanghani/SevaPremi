import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { FormatDetailBody } from '@/components/circle-formats/format-detail';
import {
  getFormatBySlug,
  getAllFormatSlugs,
  type CircleFormat,
} from '@/lib/circle-formats/get-formats';

export const personas = ['citizen', 'beneficiary', 'connector', 'activist'] as const;
export const revalidate = 120;

export async function generateStaticParams() {
  const slugs = await getAllFormatSlugs();
  return slugs.filter((s) => s.unit === 'swavikas').map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const format = await getFormatBySlug(slug);
  if (!format || format.unit !== 'swavikas') return {};
  const canonical = `/${locale}/samaj-vikas/circles/${slug}`;
  return {
    title: `${format.name} near you · Samaj Vikas · SevaPremi`,
    description:
      format.tagline ??
      format.description_md?.slice(0, 160) ??
      `Find a ${format.name} group near you and join the next session.`,
    alternates: { canonical, languages: { 'en-IN': `/en/samaj-vikas/circles/${slug}` } },
    openGraph: { title: `${format.name} · Samaj Vikas`, url: canonical, type: 'website' },
  };
}

export default async function SamajVikasFormatDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const format = (await getFormatBySlug(slug)) as CircleFormat | null;
  if (!format || format.unit !== 'swavikas') notFound();

  return (
    <FormatDetailBody
      format={format}
      locale={locale}
      basePath="/samaj-vikas/circles"
      indexHref="/samaj-vikas/circles"
      indexLabel="All practices"
      searchParams={await searchParams}
    />
  );
}
