import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { getProblemRefById } from '@/lib/problems/get-problem-ref';
import { ActionCircleForm } from './action-circle-form';

// Any SevaPremi member can start a circle (and becomes a SevaLeader on creation).
export const personas = ['sevapremi', 'leader', 'expert', 'connector'] as const;

export const metadata: Metadata = {
  title: 'Start an Action Circle | SevaPremi',
  robots: { index: false, follow: false },
};

export default async function NewActionCirclePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ from?: string; problem?: string; mission?: string }>;
}) {
  const { locale } = await params;
  const { from, problem, mission } = await searchParams;
  setRequestLocale(locale);

  // Auth gate — redirect to login preserving the return path
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/action-circles/new`);
  }

  const publicSupabase = createPublicClient();

  // Localities for the dropdown
  const { data: localities } = await publicSupabase
    .from('localities')
    .select('id, name, slug')
    .order('name');

  // Pre-fill anchor solution when arriving via ?from=<template-slug>
  let anchorSolution: { id: string; slug: string; title: string } | null = null;
  if (from) {
    const { data: tpl } = await publicSupabase
      .from('content')
      .select('id, slug, content_i18n(locale, title)')
      .eq('slug', from)
      .eq('type', 'solution_blueprint')
      .maybeSingle();
    if (tpl) {
      const i18n = (tpl.content_i18n as { locale: string; title: string }[]) ?? [];
      const title = (i18n.find((x) => x.locale === 'en') ?? i18n[0])?.title ?? (tpl.slug as string);
      anchorSolution = { id: tpl.id as string, slug: tpl.slug as string, title };
    }
  }

  // Pre-link the originating problem when arriving via ?problem=<id> (from the
  // /action-circles?problem= funnel). On create we write an action_circle_problems
  // row so the new circle shows up under that problem.
  const primaryProblem = problem ? await getProblemRefById(problem, locale) : null;

  // Pre-fill the mission link when arriving via ?mission=<id> (e.g. "Start an Action
  // Circle" from a blueprint that anchors a mission). Only accept a public, non-draft
  // mission; the new circle then links straight to it via action_circles.mission_id.
  let anchorMission: { id: string; name: string } | null = null;
  if (mission) {
    const { data: m } = await publicSupabase
      .from('missions')
      .select('id, name, visibility, status')
      .eq('id', mission)
      .is('deleted_at', null)
      .maybeSingle();
    if (m && m.visibility === 'public' && m.status !== 'draft') {
      anchorMission = { id: m.id as string, name: m.name as string };
    }
  }

  return (
    <ActionCircleForm
      localities={(localities ?? []) as { id: string; name: string; slug: string }[]}
      anchorSolution={anchorSolution}
      primaryProblem={primaryProblem}
      anchorMission={anchorMission}
    />
  );
}
