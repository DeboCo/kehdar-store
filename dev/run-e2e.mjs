// Runs the Playwright suite for one site, or both one after the other:  node dev/run-e2e.mjs en|ar|all [playwright args]
// Why separate processes: during one long run that held both Playground sites the Arabic site once began
// returning HTTP 500 on archive pages; a fresh process per site was clean every time. Each process here starts
// only its own site (KDAR_SITE tells playwright.config.ts), so en and ar can also run side by side.
// Disk guard: each Playground site is written to the temp folder (a few GB); refuses to start below 4 GB free.
import { spawnSync, execSync } from 'node:child_process';
import os from 'node:os';

const [, , which = 'all', ...rest] = process.argv;
if (!['en', 'ar', 'scent', 'all'].includes(which)) {
  console.error('usage: node dev/run-e2e.mjs en|ar|scent|all [playwright args]');
  process.exit(2);
}

function freeGB() {
  const drive = os.tmpdir().slice(0, 2);
  if (process.platform === 'win32') {
    const out = execSync(`powershell -NoProfile -Command "(Get-PSDrive ${drive[0]}).Free"`).toString().trim();
    return Number(out) / 1e9;
  }
  return Number(execSync(`df -Pk "${os.tmpdir()}" | tail -1 | awk '{print $4}'`).toString()) / 1e6;
}
const free = freeGB();
if (free < 4) {
  console.error(`Only ${free.toFixed(1)} GB free where Playground writes its sites; need 4 GB. Free some space and rerun.`);
  process.exit(1);
}

let code = 0;
for (const site of which === 'all' ? ['en', 'ar', 'scent'] : [which]) {
  const r = spawnSync('npx', ['playwright', 'test', `--project=${site}`, ...rest], {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, KDAR_SITE: site },
  });
  code = code || (r.status ?? 1);
}
process.exit(code);
