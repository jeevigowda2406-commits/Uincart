import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const testFiles = [
  'api-auth',
  'server-port',
  'phase5',
  'phase6',
  'phase7',
  'phase8',
].map((test) => fileURLToPath(new URL(`${test}.integration.test.js`, import.meta.url)));

for (const testFile of testFiles) {
  const result = spawnSync(process.execPath, [testFile], { stdio: 'inherit' });
  if (result.error) {
    console.error(`Unable to run ${testFile}: ${result.error.message}`);
    process.exitCode = 1;
    break;
  }
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
    break;
  }
}
