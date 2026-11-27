// Removes stale Playground temp sites left behind by earlier runs.
// Only touches `node-playground-cli-site-<pid>-*` directories in the OS temp dir whose PID is not running.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = os.tmpdir();
const re = /^node-playground-cli-site-(\d+)-/;

function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code !== 'ESRCH'; // EPERM means it exists
  }
}

let removed = 0;
for (const ent of fs.readdirSync(tmp, { withFileTypes: true })) {
  const m = ent.isDirectory() && re.exec(ent.name);
  if (!m || isRunning(Number(m[1]))) continue;
  try {
    fs.rmSync(path.join(tmp, ent.name), { recursive: true, force: true, maxRetries: 3 });
    removed++;
  } catch (e) {
    console.warn(`could not remove ${ent.name}: ${e.message}`);
  }
}
console.log(`clean-playground-tmp: removed ${removed} stale Playground temp dir(s)`);
