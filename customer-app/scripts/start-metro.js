#!/usr/bin/env node
/**
 * `npm start` front door for Metro.
 *
 * Plain `react-native start` just prints "Another process is running on port
 * 8081" and exits when the other DNX app's Metro already holds the port. This
 * wrapper does what `react-native run-android` already does instead: tell you
 * what is on the port, offer the next free one, and only start on Yes.
 *
 *   - port free                      → start normally
 *   - this project's Metro running   → say so and exit (nothing to start)
 *   - another project/process there  → "Use port 8082 instead?"  Yes → start there
 *                                                                No  → don't start
 *
 * Extra args pass straight through (e.g. `npm start -- --port 9000`).
 */
const path = require('path');
const { spawn } = require('child_process');
const { findDevServerPort } = require('@react-native-community/cli-tools');

const args = process.argv.slice(2);
const portFlag = args.indexOf('--port');
const requested =
  portFlag !== -1 ? Number(args[portFlag + 1]) : Number(process.env.RCT_METRO_PORT) || 8081;

(async () => {
  const root = path.resolve(__dirname, '..');
  const { port, startPackager } = await findDevServerPort(requested, root);
  if (!startPackager) process.exit(0);

  // Replace any --port the caller passed with the one we settled on.
  const rest = portFlag === -1 ? args : args.filter((_, i) => i !== portFlag && i !== portFlag + 1);
  const cli = require.resolve('react-native/cli.js', { paths: [root] });
  const child = spawn(process.execPath, [cli, 'start', '--reset-cache', '--port', String(port), ...rest], {
    stdio: 'inherit',
    env: { ...process.env, RCT_METRO_PORT: String(port) },
  });
  child.on('exit', (code) => process.exit(code ?? 0));
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
