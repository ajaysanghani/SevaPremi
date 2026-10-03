# SevaPremi / 10xGrowth brand assets for PDFs

This directory holds the visual brand marks embedded in the offer letter and
the completion certificate.

## Current state — placeholders only

The first version of `OfferLetter.tsx` ships with **text-based** brand and
signature blocks (no PNG / SVG image embeds). This keeps the PR small and
self-contained:

- Brand mark: `SevaPremi` rendered in a heavy weight (top-left header).
- Signature: a typeset `Ajay Sanghani` line + the founder line below.
- 10xGrowth attribution: a single line at the foot of every page.

## To replace before public ship

1. Drop the SevaPremi logo as `logo.png` (PNG, 1024×1024, transparent).
2. Drop a scanned signature as `signature.png` (PNG, 600×200, transparent).
3. Update `templates/OfferLetter.tsx` to import them and replace the text
   placeholders with `<Image src={…} />`.

Both files live in this folder so the templates can reference them with
relative imports — they ship inside the package and never leave the bundle.

## Why text instead of images for v1

`@react-pdf/renderer` Image embedding requires either a buffer, base64, or
file path; embedding binary assets in this PR would expand the diff with
unreviewable bytes. Text placeholders give us a working PDF today and make
the image-swap a one-file change later.
