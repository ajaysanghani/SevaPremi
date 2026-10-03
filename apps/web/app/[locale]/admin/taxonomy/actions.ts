// Re-export barrel. The actions are defined (and flagged `'use server'`) in
// `@/lib/taxonomy/actions`; a `'use server'` directive here is illegal because
// Next forbids `export … from` re-exports in a server-action module.
export {
  adminEditTag,
  adminMergeTag,
  adminEditCategory,
  adminEditLocality,
  adminDeleteTaxonomy,
} from '@/lib/taxonomy/actions';
