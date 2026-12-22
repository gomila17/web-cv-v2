// Huella del texto del currículum (dist/<idioma>/cv.html) con la que se generaron los PDF.
// Si cambia el contenido y no se regeneran, tests/perfil.test.mjs falla.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, readJSON, facts } from './context.mjs';

export const HASH_FILE = path.join(ROOT, 'scripts/cv-pdf.sha256');

export function cvHash() {
  const hash = createHash('sha256');
  for (const { code, path: home } of facts.site.locales) {
    const html = fs.readFileSync(path.join(ROOT, 'dist', home.replace(/^\/+/, ''), 'cv.html'), 'utf8');
    // Sin la versión del CSS ni los años de trayectoria, que cambian solos con la fecha.
    const years = readJSON(`content/${code}.json`)['num.words'].split(',').join('|');
    hash.update(html.replace(/\?v=[0-9a-f]+/g, '').replace(new RegExp(`\\b(${years})\\b(?= (años|years))`, 'g'), 'N'));
  }
  return hash.digest('hex');
}

export const writeCvHash = () => fs.writeFileSync(HASH_FILE, `${cvHash()}\n`);
