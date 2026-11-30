// Starts a local Playground site. The port comes from KDAR_PORT_EN / KDAR_PORT_AR (defaults 9400 / 9401),
// so two checkouts can run their sites side by side. Usage: node dev/serve.mjs en|ar [--login]
import { spawn } from 'node:child_process';

const lang = process.argv[2];
if (lang !== 'en' && lang !== 'ar') {
  console.error('Usage: node dev/serve.mjs en|ar [--login]');
  process.exit(1);
}
const port = lang === 'en' ? process.env.KDAR_PORT_EN || '9400' : process.env.KDAR_PORT_AR || '9401';
const args = [
  'wp-playground-cli', 'server',
  '--wp=https://wordpress.org/wordpress-7.1.5.zip',
  `--port=${port}`,
  '--mount=./wp-content/themes/kdar:/wordpress/wp-content/themes/kdar',
  '--mount=./dev:/kehdar-dev',
  `--blueprint=dev/blueprint.${lang}.json`,
  ...process.argv.slice(3),
];
const child = spawn('npx', args, { stdio: 'inherit', shell: true });
child.on('exit', (code) => process.exit(code ?? 0));
