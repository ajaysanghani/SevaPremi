'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { z } from 'zod';
import dynamic from 'next/dynamic';
import { MapPin, Map, X, ImagePlus, Link2, Loader2, LocateFixed, Sparkles } from 'lucide-react';
import { PROBLEM_CATEGORIES } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/client';
import { readLocationCookieClient, type SelectedLocation } from '@/lib/location-cookie.client';
import { getEntryById } from '@/lib/problems/common-catalogue';
import { createProblem, type DuplicateHint } from './actions';

// Lazy-load the map to keep initial bundle small
const LocationMap = dynamic(() => import('@/components/location-map').then((m) => m.LocationMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[rgb(var(--muted))]">
      <Loader2 size={24} className="animate-spin text-[rgb(var(--muted-foreground))]" />
    </div>
  ),
});

// ── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  waste: 'Waste',
  water: 'Water',
  sanitation: 'Sanitation',
  health: 'Health',
  education: 'Education',
  public_safety: 'Public Safety',
  transport: 'Transport',
  energy: 'Energy',
  housing: 'Housing',
  livelihood: 'Livelihood',
  environment: 'Environment',
  women_safety: 'Women Safety',
  child_welfare: 'Child Welfare',
  governance: 'Governance',
  other: 'Other',
};

const SEVERITY_LABELS = ['', 'Minor', 'Low', 'Moderate', 'High', 'Critical'];

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE_MB = 50;

// ── Form schema (client) ─────────────────────────────────────────────────────

// Body is optional here; the body-or-photo rule is enforced as a manual
// pre-submit check below so the error can reference live media state.
const problemFormSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(300),
  body: z.string().max(50000).optional().or(z.literal('')),
  category: z.enum(PROBLEM_CATEGORIES, { required_error: 'Please select a category' }),
  severity: z.number().int().min(1).max(5),
  pincode: z
    .string()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode')
    .optional()
    .or(z.literal('')),
  tags_raw: z.string().optional(),
});

type FormValues = z.infer<typeof problemFormSchema>;

// ── Media state types ────────────────────────────────────────────────────────

type UploadedMedia = {
  storage_path: string;
  public_url: string;
  alt_text: string;
  preview: string; // object URL for display
  kind: 'image';
};

// ── Geocode helper ───────────────────────────────────────────────────────────

async function reverseGeocode(lat: number, lng: number) {
  try {
    const res = await fetch('/api/geocode/reverse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng }),
    });
    if (!res.ok) return null;
    return (await res.json()) as { label: string; kind: string; breadcrumb: string };
  } catch {
    return null;
  }
}

// ── Main component ───────────────────────────────────────────────────────────

export function ProblemForm() {
  const router = useRouter();
  const params = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const locale = params.locale ?? 'en';
  const fromTemplateId = searchParams.get('fromTemplate');

  // Location state
  const [pickedLocation, setPickedLocation] = useState<SelectedLocation | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapCenter, setMapCenter] = useState({ lat: 20.5937, lng: 78.9629 }); // India centre
  const [mapMarker, setMapMarker] = useState<{ lat: number; lng: number } | null>(null);
  const [mapBusy, setMapBusy] = useState(false);

  // Media upload state
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMedia[]>([]);
  const [uploading, setUploading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Links state
  const [links, setLinks] = useState<string[]>(['']);

  // Form state
  const [serverError, setServerError] = useState<string | null>(null);
  const [bodyOrPhotoError, setBodyOrPhotoError] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateHint[] | null>(null);
  const [pendingValues, setPendingValues] = useState<FormValues | null>(null);
  const [templateBannerOpen, setTemplateBannerOpen] = useState(Boolean(fromTemplateId));

  // Resolve common-problem template (if linked from /problems catalogue card)
  const template = fromTemplateId ? getEntryById(fromTemplateId) : undefined;
  const templateLocaleKey = (locale.split('-')[0] ?? 'en') as 'en' | 'ta';
  const templateTitle = template?.title_i18n[templateLocaleKey] ?? template?.title_i18n.en ?? '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(problemFormSchema),
    defaultValues: {
      severity: template?.severity_hint ?? 3,
      title: templateTitle,
      category: template?.category,
      tags_raw: template?.default_tags?.join(', ') ?? '',
    },
  });

  // Pre-populate from nav location cookie
  useEffect(() => {
    const stored = readLocationCookieClient();
    if (stored) {
      setPickedLocation(stored);
      setMapCenter({ lat: stored.lat, lng: stored.lng });
      setMapMarker({ lat: stored.lat, lng: stored.lng });
    }
  }, []);

  // ── Map pick handler ───────────────────────────────────────────────────────
  const handleMapPick = useCallback(async (point: { lat: number; lng: number }) => {
    setMapMarker(point);
    setMapBusy(true);
    const geo = await reverseGeocode(point.lat, point.lng);
    setMapBusy(false);
    setPickedLocation({
      label: geo?.label ?? `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`,
      kind: geo?.kind ?? 'unknown',
      breadcrumb: geo?.breadcrumb,
      lat: point.lat,
      lng: point.lng,
      source: 'map_click',
    });
  }, []);

  // ── Image upload ───────────────────────────────────────────────────────────
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setMediaError(null);
    setBodyOrPhotoError(false);

    const oversized = files.find((f) => f.size > MAX_FILE_SIZE_MB * 1024 * 1024);
    if (oversized) {
      setMediaError(`Files must be under ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    const badType = files.find((f) => !ACCEPTED_IMAGE_TYPES.includes(f.type));
    if (badType) {
      setMediaError('Only JPEG, PNG, WebP, and GIF images are supported.');
      return;
    }

    if (uploadedMedia.length + files.length > 10) {
      setMediaError('You can attach up to 10 images.');
      return;
    }

    setUploading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMediaError('You must be signed in to upload images.');
      setUploading(false);
      return;
    }

    const uploaded: UploadedMedia[] = [];
    for (const file of files) {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const uuid = crypto.randomUUID();
      const path = `${user.id}/${uuid}.${ext}`;

      const { error: upErr } = await supabase.storage.from('post-media').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (upErr) {
        setMediaError(`Upload failed: ${upErr.message}`);
        setUploading(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('post-media').getPublicUrl(path);
      uploaded.push({
        storage_path: path,
        public_url: publicUrl,
        alt_text: '',
        preview: URL.createObjectURL(file),
        kind: 'image',
      });
    }

    setUploadedMedia((prev) => [...prev, ...uploaded]);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function removeMedia(index: number) {
    setUploadedMedia((prev) => {
      const next = [...prev];
      URL.revokeObjectURL(next[index]!.preview);
      next.splice(index, 1);
      return next;
    });
  }

  function updateAltText(index: number, value: string) {
    setUploadedMedia((prev) => prev.map((m, i) => (i === index ? { ...m, alt_text: value } : m)));
  }

  // ── Links helpers ──────────────────────────────────────────────────────────
  function addLink() {
    if (links.length < 5) setLinks((p) => [...p, '']);
  }
  function updateLink(i: number, v: string) {
    setLinks((p) => p.map((l, idx) => (idx === i ? v : l)));
  }
  function removeLink(i: number) {
    setLinks((p) => p.filter((_, idx) => idx !== i));
  }

  // ── Submit ─────────────────────────────────────────────────────────────────
  async function submit(values: FormValues, skipDuplicateCheck: boolean) {
    setServerError(null);
    setBodyOrPhotoError(false);

    // Cross-field rule: body OR at least one photo is required. Server
    // validates this too, but checking here gives a clearer, inline error.
    const hasBody = Boolean(values.body && values.body.trim().length > 0);
    const hasMedia = uploadedMedia.length > 0;
    if (!hasBody && !hasMedia) {
      setBodyOrPhotoError(true);
      return;
    }

    const tags =
      values.tags_raw
        ?.split(',')
        .map((t) => t.trim())
        .filter(Boolean) ?? [];

    const validLinks = links.filter((l) => l.trim().startsWith('http'));

    const result = await createProblem(
      {
        ...values,
        tags,
        source_lang: locale,
        source_modality: 'text',
        visibility: 'public',
        pincode: values.pincode || undefined,
        lat: pickedLocation?.lat,
        lng: pickedLocation?.lng,
        media: uploadedMedia.map(({ storage_path, public_url, alt_text, kind }) => ({
          kind,
          storage_path,
          public_url,
          alt_text: alt_text || undefined,
        })),
        links: validLinks,
      },
      { skipDuplicateCheck },
    );

    if (result.ok) {
      router.push(`/${locale}/problems/${result.slug}`);
      return;
    }
    if ('rateLimited' in result && result.rateLimited) {
      setServerError(
        `You've reached your daily posting limit. Try again in ${result.retryAfterHours} hour${result.retryAfterHours === 1 ? '' : 's'}.`,
      );
      return;
    }
    if ('duplicates' in result) {
      setDuplicates(result.duplicates);
      setPendingValues(values);
      return;
    }
    setServerError(
      ('error' in result ? result.error : undefined) ?? 'Something went wrong. Please try again.',
    );
  }

  function onSubmit(values: FormValues) {
    return submit(values, false);
  }
  function postAnyway() {
    if (pendingValues) submit(pendingValues, true);
  }

  // ── Duplicate overlay ──────────────────────────────────────────────────────
  if (duplicates) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-800 dark:bg-amber-900/20">
          <h2 className="text-base font-semibold text-amber-900 dark:text-amber-100">
            Similar problems already exist
          </h2>
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">
            We found {duplicates.length} problem{duplicates.length > 1 ? 's' : ''} that look
            similar. Check if one already covers your issue:
          </p>
          <ul className="mt-4 space-y-3">
            {duplicates.map((d) => (
              <li
                key={d.post_id}
                className="rounded-xl border border-amber-200 bg-white p-4 dark:border-amber-700 dark:bg-amber-950/40"
              >
                <a
                  href={`/${locale}/problems/${d.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-700 dark:text-brand-300 font-medium hover:underline"
                >
                  {d.title}
                </a>
                <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">
                  {Math.round(d.score * 100)}% match
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => {
                setDuplicates(null);
                setPendingValues(null);
              }}
              className="rounded-full border border-[rgb(var(--border))] px-5 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))]"
            >
              ← Edit my report
            </button>
            <button
              onClick={postAnyway}
              disabled={isSubmitting}
              className="bg-brand-600 hover:bg-brand-700 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {isSubmitting ? 'Posting…' : 'No, mine is different — post anyway'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Main form ──────────────────────────────────────────────────────────────
  return (
    <>
      <div className="mx-auto max-w-2xl px-6 py-12">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Report a Problem</h1>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
          Describe the civic or social issue in your community. Be specific — good reports get
          adopted faster.
        </p>

        {templateBannerOpen && template && (
          <div className="border-brand-200 bg-brand-50 dark:border-brand-800 dark:bg-brand-950/30 mt-6 flex items-start gap-3 rounded-2xl border px-4 py-3">
            <Sparkles
              size={18}
              className="text-brand-600 dark:text-brand-300 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 text-sm">
              <p className="text-brand-900 dark:text-brand-100 font-medium">
                Starting from a common-problem template
              </p>
              <p className="text-brand-700 dark:text-brand-300 mt-0.5 text-xs">
                Edit anything below before submitting — you&apos;re reporting this for your
                locality, not the template author&apos;s.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTemplateBannerOpen(false)}
              aria-label="Dismiss template banner"
              className="text-brand-500 hover:text-brand-700 dark:hover:text-brand-200 shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
          {/* ── Location ── */}
          <div>
            <label className="mb-1.5 block text-sm font-medium">Location</label>
            <div className="flex flex-wrap items-center gap-2">
              {pickedLocation ? (
                <span className="border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium">
                  <MapPin size={13} />
                  <span
                    className="max-w-[200px] truncate"
                    title={pickedLocation.breadcrumb ?? pickedLocation.label}
                  >
                    {pickedLocation.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickedLocation(null)}
                    className="text-brand-500 hover:text-brand-800 dark:hover:text-brand-200 ml-1"
                  >
                    <X size={12} />
                  </button>
                </span>
              ) : (
                <span className="text-sm text-[rgb(var(--muted-foreground))]">
                  No location selected
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowMapModal(true)}
                className="flex items-center gap-1.5 rounded-full border border-[rgb(var(--border))] px-3 py-1.5 text-sm hover:bg-[rgb(var(--muted))]"
              >
                <Map size={14} />
                {pickedLocation ? 'Change on map' : 'Pick on map'}
              </button>
            </div>
            {pickedLocation?.breadcrumb && (
              <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
                {pickedLocation.breadcrumb}
              </p>
            )}
          </div>

          {/* ── Title ── */}
          <Field label="Title" error={errors.title?.message}>
            <input
              {...register('title')}
              type="text"
              placeholder="e.g. Broken street lights on MG Road, Ward 14"
              className={inputCls(!!errors.title)}
            />
          </Field>

          {/* ── Description ── */}
          <Field
            label="Description"
            hint="optional — a photo can speak for itself"
            error={
              errors.body?.message ??
              (bodyOrPhotoError ? 'Add a description or at least one photo' : undefined)
            }
          >
            <textarea
              {...register('body')}
              rows={6}
              placeholder="Describe the problem. Include when it started, who is affected, and any previous attempts to resolve it."
              className={inputCls(!!errors.body || bodyOrPhotoError)}
            />
          </Field>

          {/* ── Category + Severity ── */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Field label="Category" error={errors.category?.message}>
              <select {...register('category')} className={inputCls(!!errors.category)}>
                <option value="">Select a category</option>
                {PROBLEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat] ?? cat}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={`Severity (${SEVERITY_LABELS[3]} is default)`}
              error={errors.severity?.message}
            >
              <select
                {...register('severity', { valueAsNumber: true })}
                className={inputCls(!!errors.severity)}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} — {SEVERITY_LABELS[n]}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {/* ── Pincode ── */}
          <Field label="Pincode" hint="optional" error={errors.pincode?.message}>
            <input
              {...register('pincode')}
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit pincode"
              className={inputCls(!!errors.pincode)}
            />
          </Field>

          {/* ── Photos ── */}
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Photos
              <span className="ml-2 font-normal text-[rgb(var(--muted-foreground))]">
                (optional, up to 10)
              </span>
            </label>

            {uploadedMedia.length > 0 && (
              <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {uploadedMedia.map((m, i) => (
                  <div
                    key={m.storage_path}
                    className="relative overflow-hidden rounded-xl border border-[rgb(var(--border))]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={m.preview}
                      alt={m.alt_text || 'upload preview'}
                      className="aspect-video w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeMedia(i)}
                      className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                    >
                      <X size={12} />
                    </button>
                    <input
                      type="text"
                      value={m.alt_text}
                      onChange={(e) => updateAltText(i, e.target.value)}
                      placeholder="Describe this photo…"
                      className="focus:border-brand-500 w-full border-t border-[rgb(var(--border))] bg-[rgb(var(--background))] px-2 py-1.5 text-xs outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(',')}
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || uploadedMedia.length >= 10}
              className="hover:border-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center gap-2 rounded-xl border border-dashed border-[rgb(var(--border))] px-4 py-3 text-sm text-[rgb(var(--muted-foreground))] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
              {uploading ? 'Uploading…' : 'Add photos'}
            </button>
            {mediaError && (
              <p className="mt-1.5 text-xs text-red-600" role="alert">
                {mediaError}
              </p>
            )}
          </div>

          {/* ── Reference Links ── */}
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Reference Links
              <span className="ml-2 font-normal text-[rgb(var(--muted-foreground))]">
                (optional, up to 5)
              </span>
            </label>
            <div className="space-y-2">
              {links.map((link, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Link2
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--muted-foreground))]"
                    />
                    <input
                      type="url"
                      value={link}
                      onChange={(e) => updateLink(i, e.target.value)}
                      placeholder="https://example.com/news-article"
                      className="focus:border-brand-500 w-full rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] py-2.5 pl-8 pr-4 text-sm outline-none focus:bg-[rgb(var(--background))]"
                    />
                  </div>
                  {links.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLink(i)}
                      className="rounded-lg p-1.5 text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
              {links.length < 5 && (
                <button
                  type="button"
                  onClick={addLink}
                  className="text-brand-700 dark:text-brand-300 text-xs hover:underline"
                >
                  + Add another link
                </button>
              )}
            </div>
          </div>

          {/* ── Tags ── */}
          <Field
            label="Tags"
            hint="comma-separated, e.g. urban, water, infra"
            error={errors.tags_raw?.message}
          >
            <input
              {...register('tags_raw')}
              type="text"
              placeholder="urban, water, infra"
              className={inputCls(!!errors.tags_raw)}
            />
          </Field>

          {/* ── Error banner ── */}
          {serverError && (
            <p
              className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
              role="alert"
            >
              {serverError}
            </p>
          )}

          {/* ── Actions ── */}
          <div className="flex items-center justify-end gap-4 pt-2">
            <button
              type="button"
              onClick={() => window.history.back()}
              className="rounded-full border border-[rgb(var(--border))] px-5 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || uploading}
              className="bg-brand-600 hover:bg-brand-700 rounded-full px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {isSubmitting ? 'Checking…' : 'Submit Problem'}
            </button>
          </div>
        </form>
      </div>

      {/* ── Map picker modal ── */}
      {showMapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-[rgb(var(--background))] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[rgb(var(--border))] px-5 py-3">
              <div>
                <h2 className="text-base font-semibold">Select problem location</h2>
                <p className="mt-0.5 text-xs text-[rgb(var(--muted-foreground))]">
                  Click the map to drop a pin where the problem is.
                </p>
              </div>
              <button
                onClick={() => setShowMapModal(false)}
                className="rounded-lg p-1.5 hover:bg-[rgb(var(--muted))]"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[380px] w-full">
              <LocationMap center={mapCenter} marker={mapMarker} zoom={12} onPick={handleMapPick} />
            </div>

            <div className="flex items-center justify-between border-t border-[rgb(var(--border))] px-5 py-3">
              <div className="min-w-0 text-sm">
                {mapBusy ? (
                  <span className="flex items-center gap-1.5 text-[rgb(var(--muted-foreground))]">
                    <Loader2 size={14} className="animate-spin" /> Resolving…
                  </span>
                ) : pickedLocation ? (
                  <>
                    <div className="font-medium">{pickedLocation.label}</div>
                    {pickedLocation.breadcrumb && (
                      <div className="truncate text-xs text-[rgb(var(--muted-foreground))]">
                        {pickedLocation.breadcrumb}
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-[rgb(var(--muted-foreground))]">
                    Click the map to select a location
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (!('geolocation' in navigator)) return;
                    navigator.geolocation.getCurrentPosition(async (pos) => {
                      const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                      setMapCenter(pt);
                      await handleMapPick(pt);
                    });
                  }}
                  className="flex items-center gap-1.5 rounded-full border border-[rgb(var(--border))] px-3 py-1.5 text-sm hover:bg-[rgb(var(--muted))]"
                >
                  <LocateFixed size={14} />
                  My location
                </button>
                <button
                  type="button"
                  onClick={() => setShowMapModal(false)}
                  className="bg-brand-700 hover:bg-brand-800 rounded-full px-4 py-1.5 text-sm font-medium text-white"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── Shared sub-components ──────────────────────────────────────────────────

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">
        {label}
        {hint && (
          <span className="ml-2 font-normal text-[rgb(var(--muted-foreground))]">({hint})</span>
        )}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function inputCls(hasError: boolean) {
  return [
    'w-full rounded-2xl border bg-[rgb(var(--muted))] px-4 py-3 text-sm outline-none',
    'focus:bg-[rgb(var(--background))] focus:border-brand-500',
    hasError ? 'border-red-500' : 'border-[rgb(var(--border))]',
  ].join(' ');
}
