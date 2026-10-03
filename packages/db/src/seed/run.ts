import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function runSeed(name: string) {
  const seedPath = path.join(__dirname, `${name}.ts`);
  console.info(`[run] starting ${name}`);
  execSync(`npx tsx ${seedPath}`, {
    stdio: 'inherit',
    env: process.env,
    cwd: process.cwd(),
  });
  console.info(`[run] finished ${name}`);
}

async function main() {
  runSeed('stakeholder-logos');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
