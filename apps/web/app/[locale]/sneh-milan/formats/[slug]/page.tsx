import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { FormatDetailBody } from '@/components/circle-formats/format-detail';
import {
  getFormatBySlug,
  getAllFormatSlugs,
  type CircleFormat,
} from '@/lib/circle-formats/get-formats';

export const personas = ['citizen', 'connector', 'activist', 'beneficiary'] as const;
export const revalidate = 120;

export async function generateStaticParams() {
  const slugs = await getAllFormatSlugs();
  return slugs.filter((s) => s.unit === 'sevamilan').map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const format = await getFormatBySlug(slug);
  if (!format || format.unit !== 'sevamilan') return {};
  const canonical = `/${locale}/sneh-milan/formats/${slug}`;
  return {
    title: `${format.name} circles near you · Sneh Milan · SevaPremi`,
    description:
      format.tagline ??
      format.description_md?.slice(0, 160) ??
      `Find a ${format.name} circle near you and join the next session.`,
    alternates: {
      canonical,
      languages: { 'en-IN': `/en/sneh-milan/formats/${slug}` },
    },
    openGraph: { title: `${format.name} · Sneh Milan`, url: canonical, type: 'website' },
  };
}

export default async function MilanFormatDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const format = (await getFormatBySlug(slug)) as CircleFormat | null;
  if (!format || format.unit !== 'sevamilan') notFound();

  return (
    <FormatDetailBody
      format={format}
      locale={locale}
      basePath="/sneh-milan/formats"
      indexHref="/sneh-milan"
      indexLabel="All Sneh Milan circles"
      searchParams={await searchParams}
    />
  );
}
