// Downloads the files the local sites boot from into dev/cache/ (git-ignored), with retries.
// Run once (or after bumping versions): node dev/fetch-cache.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cache');
// The sites boot WordPress from this URL (see package.json). Playground caches a URL download as
// ~/.wordpress-playground/custom-<first 8 hex of sha1(url)>.zip and then never contacts wordpress.org.
const wpUrl = 'https://wordpress.org/wordpress-7.1.5.zip';
const wpCache = path.join(os.homedir(), '.wordpress-playground', 'custom-' + crypto.createHash('sha1').update(wpUrl).digest('hex').slice(0, 8) + '.zip');

const files = [
  [wpCache, wpUrl],
  ['woocommerce.11.3.1.zip', 'https://downloads.wordpress.org/plugin/woocommerce.11.3.1.zip'],
  ['wp-core-ar-7.1.5.zip', 'https://downloads.wordpress.org/translation/core/7.1.5/ar.zip'],
  ['woocommerce-ar-11.3.1.zip', 'https://downloads.wordpress.org/translation/plugin/woocommerce/11.3.1/ar.zip'],
];

fs.mkdirSync(dir, { recursive: true });
for (const [name, url] of files) {
  const dest = path.isAbsolute(name) ? name : path.join(dir, name);
  if (path.isAbsolute(name)) fs.mkdirSync(path.dirname(dest), { recursive: true });
  let ok = false;
  for (let attempt = 1; attempt <= 8 && !ok; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000 || buf.subarray(0, 2).toString() !== 'PK') throw new Error('not a zip');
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
