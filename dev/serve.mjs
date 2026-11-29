// Starts one local Playground site:  node dev/serve.mjs en|ar [--login]
// Ports come from KDAR_PORT_EN / KDAR_PORT_AR (defaults 9400 / 9401) so several worktrees can run side by side.
import { spawn } from 'node:child_process';

const [, , site, ...extra] = process.argv;
if (!['en', 'ar'].includes(site)) {
  console.error('usage: node dev/serve.mjs en|ar [--login]');
  process.exit(2);
}
const port = site === 'en' ? process.env.KDAR_PORT_EN || '9400' : process.env.KDAR_PORT_AR || '9401';
const args = [
  'wp-playground-cli', 'server',
  '--wp=https://wordpress.org/wordpress-7.1.5.zip',
  `--port=${port}`,
  '--mount=./wp-content/themes/kdar:/wordpress/wp-content/themes/kdar',
  '--mount=./dev:/kehdar-dev',
  `--blueprint=dev/blueprint.${site}.json`,
  ...extra,
];
const child = spawn('npx', args, { stdio: 'inherit', shell: true });
child.on('exit', (c) => process.exit(c ?? 1));
