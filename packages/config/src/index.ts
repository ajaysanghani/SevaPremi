// Shared runtime constants and feature flags.
// Env-driven knobs belong here so the rest of the codebase doesn't
// reach into `process.env` directly.

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const DEFAULT_LOCALE = process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? 'en';
