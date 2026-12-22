// Contexto de render que comparten el build (build.mjs) y el generador de perfil (build-profile.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fullYears, monthOf, buildDate } from './dates.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fromRoot = (...p) => path.join(ROOT, ...p);
export const readJSON = (p) => JSON.parse(fs.readFileSync(fromRoot(p), 'utf8'));

// Página de privacidad y cookies: una URL por idioma (no es una sección de la portada ni entra en el sitemap).
export const PRIVACY_PATHS = { es: '/es/privacidad/', en: '/en/privacy/' };

export const now = buildDate();
export const facts = readJSON('content/facts.json');
export const site = facts.site;

export const years = fullYears(facts.career.start, now);
const today = monthOf(now); // 'AAAA-MM' (UTC): fin del tramo en curso de la cota
const headJs = fromRoot('src/scripts/head.js');
// Escapado aquí una sola vez: '</' dentro de un <script> inline cerraría la etiqueta antes de tiempo.
const headScript = fs.existsSync(headJs) ? fs.readFileSync(headJs, 'utf8').trim().replace(/<\//g, '<\\/') : '';

/** Hash corto del contenido de cada fichero versionado (lo rellena main() al generarlos, antes de las páginas). */
export const versions = {};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Contexto de render (forma en src/templates/README.md). Igual para todos los partials de una página. */
export function makeCtx(locale, home, alternatesOverride) {
  const dict = readJSON(`content/${locale}.json`);
  const words = (dict['num.words'] ?? '').split(',');
  const yearsText = years >= 1 && years <= words.length ? words[years - 1] : String(years);
  const t = (key) => {
    if (!Object.hasOwn(dict, key)) throw new Error(`clave "${key}" no existe en content/${locale}.json`);
    return dict[key].replaceAll('{years}', yearsText);
  };
  const tr = (item) => (typeof item === 'string' ? esc(item) : t(item.i18n));
  const alternates = alternatesOverride ?? Object.fromEntries(site.locales.map((l) => [l.code, l.path]));
  // Ruta absoluta desde la raíz de dist/; styles.css y main.js llevan ?v=<hash> para la caché de 1 año (nginx.conf).
  const asset = (p) => { const rel = String(p).replace(/^\/+/, ''); return '/' + rel + (versions[rel] ? `?v=${versions[rel]}` : ''); };
  return { locale, t, facts, esc, tr, years, today, headScript, paths: { home, alternates, asset, privacy: PRIVACY_PATHS[locale] } };
}
