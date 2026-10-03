#!/usr/bin/env node
// PreToolUse(Bash) hook — blocks dangerous commands before Claude executes them.
// Exit code 2 = block + show error to Claude. Exit code 0 = allow.

import { createRequire } from 'module';
const require = createRequire(import.meta.url);

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  let cmd = '';
  try {
    const payload = JSON.parse(raw);
    cmd = payload?.tool_input?.command || payload?.command || '';
  } catch {
    process.exit(0);
  }

  const rules = [
    {
      pattern: /\bnpm\s+(install|i|add|ci)\b/i,
      msg: 'Use pnpm instead of npm. SevaPremi uses pnpm exclusively (CLAUDE.md).',
    },
    {
      pattern: /\byarn\s+(install|add|remove)\b/i,
      msg: 'Use pnpm instead of yarn. SevaPremi uses pnpm exclusively (CLAUDE.md).',
    },
    {
      pattern: /git\s+push\s+(--force|-f)\b(?!.*--force-with-lease)/,
      msg: 'Force push is banned. Use --force-with-lease or ask first.',
    },
    {
      pattern: /supabase\s+(db\s+push|link).*twdjiobfandbrvhshkwb/,
      msg: 'Direct live DB push from a laptop is banned. Use the GitHub Actions db-deploy workflow (workflow_dispatch, env=live).',
    },
    {
      pattern: /supabase\s+db\s+push.*--linked.*live/i,
      msg: 'Direct live DB push from a laptop is banned. Use the GitHub Actions db-deploy workflow.',
    },
    {
      pattern: /vercel\s+deploy\b/i,
      msg: 'Deploy via git push only — never the Vercel CLI (CLAUDE.md / memory).',
    },
  ];

  for (const { pattern, msg } of rules) {
    if (pattern.test(cmd)) {
      process.stderr.write(`[SevaPremi guard] BLOCKED: ${msg}\n`);
      process.exit(2);
    }
  }

  process.exit(0);
});
