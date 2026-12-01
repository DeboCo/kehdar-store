// Starts a local Playground site. The port comes from KDAR_PORT_EN / KDAR_PORT_AR (defaults 9400 / 9401),
// so two checkouts can run their sites side by side. Usage: node dev/serve.mjs en|ar|scent [--login]
// "scent" (KDAR_PORT_SCENT, default 9402) is the English site with the 150 K. Scent products and their matching
// profiles, for the Find Your Scent specs (tests/e2e/scent-*.spec.ts).
import { spawn } from 'node:child_process';

const lang = process.argv[2];
if (!['en', 'ar', 'scent'].includes(lang)) {
  console.error('Usage: node dev/serve.mjs en|ar|scent [--login]');
  process.exit(1);
}
const port = { en: process.env.KDAR_PORT_EN || '9400', ar: process.env.KDAR_PORT_AR || '9401', scent: process.env.KDAR_PORT_SCENT || '9402' }[lang];
const blueprint = lang === 'scent' ? 'dev/blueprint.kscent-local.json' : `dev/blueprint.${lang}.json`;
const args = [
  'wp-playground-cli', 'server',
  '--wp=https://wordpress.org/wordpress-7.1.5.zip',
  `--port=${port}`,
  '--mount=./wp-content/themes/kdar:/wordpress/wp-content/themes/kdar',
  '--mount=./dev:/kehdar-dev',
  `--blueprint=${blueprint}`,
  ...process.argv.slice(3),
];
const child = spawn('npx', args, { stdio: 'inherit', shell: true });
child.on('exit', (code) => process.exit(code ?? 0));
