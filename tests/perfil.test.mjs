// Fuente única: los PDF están al día y lo que se genera para GitHub y LinkedIn sale de content/.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, facts } from '../scripts/context.mjs';
import { cvHash, HASH_FILE } from '../scripts/cv-hash.mjs';

const env = { ...process.env, PRIVACY_TERMS: '', PRIVACY_TERMS_FILE: path.join(ROOT, 'no-existe') };
const run = (script) => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', script)], { encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
};
const out = (p) => fs.readFileSync(path.join(ROOT, 'out/perfil', p), 'utf8');

before(() => { run('build.mjs'); run('build-profile.mjs'); });

test('los PDF del CV están al día (si falla: npm run perfil)', () => {
  assert.equal(fs.readFileSync(HASH_FILE, 'utf8').trim(), cvHash());
});

test('README y LinkedIn salen de content/, con el titular y el puesto actual', () => {
  const current = facts.career.stages.find((s) => s.end === null);
  const readme = out('github/README.md');
  assert.ok(readme.includes(facts.person.tagline));
  assert.ok(readme.includes(current.company));
  for (const code of ['es', 'en']) {
    const text = out(`linkedin/linkedin.${code}.md`);
    for (const s of facts.career.stages) assert.ok(text.includes(`${s.title} (${s.company})`), `${code}: falta ${s.id}`);
  }
  for (const f of ['header.svg', 'whoami.svg', 'homelab.svg']) assert.ok(!out(`github/assets/${f}`).includes('{{'), f);
});
