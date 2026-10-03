Find all JSX files that use novel SevaPremi platform terms without wrapping them in `<HelpAnchor>`.

Novel terms that require a HelpAnchor:

- Mission Circle
- Solution Template
- Inspiration (when used as the platform concept)
- Verify / Verify locally
- Endorse / Endorsement
- Authority Badge
- Subproject
- Changeleader
- Trust Score
- Matching Engine
- CTA Engine

Steps:

1. Search all `.tsx` files in `apps/web/` for these terms appearing in JSX text content (not inside imports, type annotations, or comments).
2. For each match, check if `HelpAnchor` is imported and used in the same file.
3. Report violations grouped by file.

For each violation, output:

```
FILE: apps/web/app/[locale]/...
  Line N: "Mission Circle" used without <HelpAnchor slug="mission-circle">
  Fix: wrap with <HelpAnchor slug="mission-circle">Mission Circle</HelpAnchor>
```

Also list the expected slugs for each term:
| Term | Expected slug |
|------|--------------|
| Mission Circle | `mission-circle` |
| Solution Template | `solution-template` |
| Inspiration | `inspiration` |
| Verify | `verify` |
| Endorse | `endorse` |
| Authority Badge | `authority-badge` |
| Subproject | `subproject` |
| Changeleader | `changeleader` |
| Trust Score | `trust-score` |

If all files are compliant, confirm with a count of files checked.
