import { z } from 'zod';

export const TAG_HUB_SCOPES = ['cluster', 'district', 'pan-india'] as const;
export type TagHubScope = (typeof TAG_HUB_SCOPES)[number];
export const tagHubScope = z.enum(TAG_HUB_SCOPES);

export const TAG_HUB_VIEWS = ['my-area', 'locality', 'region', 'city', 'state', 'zone'] as const;
export type TagHubView = (typeof TAG_HUB_VIEWS)[number];
export const tagHubView = z.enum(TAG_HUB_VIEWS);

export const VIEWS_BY_SCOPE: Readonly<Record<TagHubScope, readonly TagHubView[]>> = {
  cluster: ['my-area', 'locality'],
  district: ['region', 'city'],
  'pan-india': ['state', 'zone'],
};

export const DEFAULT_VIEW_BY_SCOPE: Readonly<Record<TagHubScope, TagHubView>> = {
  cluster: 'my-area',
  district: 'city',
  'pan-india': 'state',
};

export const tagSlug = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/, 'Lowercase letters, digits, hyphens only');
export type TagSlug = z.infer<typeof tagSlug>;

export const tagHubQuery = z.object({
  tab: tagHubScope.optional(),
  view: tagHubView.optional(),
});
export type TagHubQuery = z.infer<typeof tagHubQuery>;

export function resolveDefaultView(scope: TagHubScope, view: TagHubView | undefined): TagHubView {
  if (view && (VIEWS_BY_SCOPE[scope] as readonly TagHubView[]).includes(view)) return view;
  return DEFAULT_VIEW_BY_SCOPE[scope];
}
