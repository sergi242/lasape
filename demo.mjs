// Lance la démo complète : node demo.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error('Node.js 22 ou plus récent requis : https://nodejs.org');
  process.exit(1);
}

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const options = (cwd) => ({ cwd: dir(cwd), stdio: 'inherit', shell: process.platform === 'win32' });

for (const folder of ['server', 'app']) {
  if (existsSync(dir(`${folder}/node_modules`))) continue;
  console.log(`Installation de ${folder}…`);
  if (spawnSync(npm, ['install'], options(folder)).status !== 0) process.exit(1);
}

const api = spawn(npm, ['run', 'demo'], options('server'));
const web = spawn(npm, ['run', 'web'], options('app'));
for (const child of [api, web])
  child.on('exit', (code) => {
    api.kill();
    web.kill();
    process.exitCode = code ?? 0;
  });
