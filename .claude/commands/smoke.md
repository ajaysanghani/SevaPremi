# Smoke-test a running SevaPremi Lite server

1. Build and start the production server (use the preview tools, config "Next.js prod build (apps/web)") after `pnpm build`.
2. Run, with the server's base URL:

   ```bash
   node scripts/smoke.mjs http://localhost:3000
   ```

3. Report only failures. Exit code 0 = every path returned its expected status, and every 200 HTML page had a canonical link and the security headers.
