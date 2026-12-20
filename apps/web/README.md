# SevaPremi website

## Shared SaSarjan ecosystem

The ecosystem footer and the `/ecosystem` page come from
[`@sasarjan/web-core`](https://www.npmjs.com/package/@sasarjan/web-core), pinned to an exact version
in `package.json` (currently **0.3.1**). Dependabot opens a weekly PR for new versions: read the
package's CHANGELOG and check the Vercel preview before merging. Don't copy or patch package
components or copy in this repo.

## Mission to Movement

`/mission-to-movement` needs server environment variables to save forms and take payments. Without them it falls back to WhatsApp and email. See [the setup guide](../../docs/mission-to-movement.md).
