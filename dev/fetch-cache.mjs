// Downloads the files the local sites boot from into dev/cache/ (git-ignored), with retries.
// Run once (or after bumping versions): node dev/fetch-cache.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cache');
// The sites boot WordPress from this URL (dev/serve.mjs and the blueprints' preferredVersions). Playground caches a URL download as
// ~/.wordpress-playground/custom-<first 8 hex of sha1(url)>.zip and then never contacts wordpress.org.
const wpUrl = 'https://wordpress.org/wordpress-7.1.5.zip';
const wpCache = path.join(os.homedir(), '.wordpress-playground', 'custom-' + crypto.createHash('sha1').update(wpUrl).digest('hex').slice(0, 8) + '.zip');

// NOTE: the first file is written OUTSIDE this repo, to ~/.wordpress-playground/ (Playground's own cache).
// Each file is pinned by sha256 (the hashes of the files that passed the suite). A download whose hash differs is
// rejected, not written. After a deliberate version bump, update the pin here.
const files = [
  [wpCache, wpUrl, 'cd44160a3fcce179fe170331132fcfc05e84e2f9284e2aad38df2aea6edaeab1'],
  ['woocommerce.11.3.1.zip', 'https://downloads.wordpress.org/plugin/woocommerce.11.3.1.zip', '1502600c738840f7f9ebfa2f11e1aaff087221a5fc5a2006c51be2d874ae2a09'],
  ['wp-core-ar-7.1.5.zip', 'https://downloads.wordpress.org/translation/core/7.1.5/ar.zip', '75e1da0669ada0b18080e32be3b926021fa11d8b70ed9177d7273ae82c92628e'],
  ['woocommerce-ar-11.3.1.zip', 'https://downloads.wordpress.org/translation/plugin/woocommerce/11.3.1/ar.zip', 'b397a51b0316b168f8c4b83e61c96d7e306698c532a40786a1d43feee0343a95'],
];
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

fs.mkdirSync(dir, { recursive: true });
for (const [name, url, pin] of files) {
  const dest = path.isAbsolute(name) ? name : path.join(dir, name);
  if (path.isAbsolute(name)) fs.mkdirSync(path.dirname(dest), { recursive: true });
  // A file already here that matches its pin is kept: wordpress.org rebuilds translation zips now and then, and the
  // reviewed copy is the one the suite passed with. Delete a file to fetch it again.
  if (fs.existsSync(dest) && sha256(fs.readFileSync(dest)) === pin) {
    console.log(`${path.basename(name)}: already here, matches its pin`);
    continue;
  }
  let ok = false;
  for (let attempt = 1; attempt <= 8 && !ok; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000 || buf.subarray(0, 2).toString() !== 'PK') throw new Error('not a zip');
      if (sha256(buf) !== pin) throw new Error(`sha256 ${sha256(buf)} does not match the pin ${pin}`);
      fs.writeFileSync(dest, buf);
      console.log(`${path.basename(name)}: ${buf.length} bytes`);
      ok = true;
    } catch (e) {
      console.warn(`${name}: attempt ${attempt} failed (${e.message})`);
      await new Promise((r) => setTimeout(r, attempt * 3000));
    }
  }
  if (!ok) {
    console.error(`${name}: giving up`);
    process.exitCode = 1;
  }
}

// Post-check: every file is present and matches its pin, and the WordPress zip sits exactly where Playground looks
// for the URL the sites boot from (a wrong name or version there means Playground would download WordPress again).
const devDir = path.dirname(dir);
for (const [file, needle] of [
  ['serve.mjs', '--wp=' + wpUrl],
  ['blueprint.en.json', '"' + wpUrl + '"'],
  ['blueprint.ar.json', '"' + wpUrl + '"'],
  ['blueprint.kscent-local.json', '"' + wpUrl + '"'],
]) {
  if (!fs.readFileSync(path.join(devDir, file), 'utf8').includes(needle)) {
    console.error(`dev/${file} does not boot WordPress from ${wpUrl}; the cached zip would not be used`);
    process.exitCode = 1;
  }
}
for (const [name, , pin] of files) {
  const dest = path.isAbsolute(name) ? name : path.join(dir, name);
  if (!fs.existsSync(dest) || sha256(fs.readFileSync(dest)) !== pin) {
    console.error(`POST-CHECK FAILED: ${dest} is missing or does not match its sha256 pin`);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log('post-check ok: all files match their pins; Playground will pick up ' + wpCache);
