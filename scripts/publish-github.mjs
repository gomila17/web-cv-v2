#!/usr/bin/env node
// Abre un PR en el repo del perfil de GitHub con lo generado en out/perfil/github. No fusiona nada.
//   npm run perfil && npm run publicar:github
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, facts } from './context.mjs';

const source = path.join(ROOT, 'out/perfil/github');
if (!fs.existsSync(path.join(source, 'README.md'))) { console.error('publish-github: falta out/perfil (ejecuta npm run perfil antes).'); process.exit(1); }
const user = new URL(facts.links.github).pathname.replace(/\//g, '');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'perfil-github-'));
const branch = `perfil-${new Date().toISOString().slice(0, 19).replace(/\D/g, '')}`;
const run = (cmd, args, cwd = dir) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
try {
  run('gh', ['repo', 'clone', `${user}/${user}`, dir, '--', '--depth', '1'], ROOT);
  fs.cpSync(source, dir, { recursive: true });
  if (!run('git', ['status', '--porcelain']).trim()) console.log('publish-github: el perfil ya está al día.');
  else {
    run('git', ['switch', '-c', branch]);
    run('git', ['add', '-A']);
    run('git', ['commit', '-m', 'Perfil generado desde WEB_CV_V2']);
    run('git', ['push', '-u', 'origin', branch]);
    console.log(run('gh', ['pr', 'create', '--head', branch, '--title', 'Perfil generado desde WEB_CV_V2', '--body', 'README e imágenes generados desde la fuente única de gomila.dev.']).trim());
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
