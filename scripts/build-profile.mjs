#!/usr/bin/env node
// Genera, a partir de content/, lo que no es la web: el README del perfil de GitHub y los textos de LinkedIn.
//   node scripts/build-profile.mjs             → out/perfil/ (github/ y linkedin/), y dice qué ha cambiado en LinkedIn
//   node scripts/build-profile.mjs --pegado    guarda los textos actuales como "lo que ya está pegado en LinkedIn"
// No publica nada: el README se publica con scripts/publish-github.mjs y LinkedIn se pega a mano.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, facts, makeCtx } from './context.mjs';
import diagram from '../src/templates/homelab-diagram.mjs';

const fromRoot = (...p) => path.join(ROOT, ...p);
const OUT = fromRoot('out/perfil');
// Copia local (fuera de git) de lo último pegado en LinkedIn.
const PASTED = fromRoot('drafts/privado/linkedin-pegado');
const README_LOCALE = 'es';

const { person, links, site, career } = facts;
const current = career.stages.find((s) => s.end === null) ?? career.stages.at(-1);
const previous = career.stages.at(-2);
const bare = (url) => url.replace(/^https?:\/\//, '').replace(/\/+$/, '');
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (html) => unescape(String(html).replace(/<br\s*\/?>/g, '\n').replace(/<[^>]*>/g, ''));
const md = (html) => unescape(String(html).replace(/<\/?code>/g, '`').replace(/<\/?(em|strong|b)>/g, '**').replace(/<br\s*\/?>/g, ' '));
const numbered = (t, prefix) => {
  const out = [];
  for (let i = 1; ; i++) {
    try { out.push(t(`${prefix}${i}`)); } catch { return out; }
  }
};

function write(rel, content) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content.endsWith('\n') ? content : `${content}\n`);
}

/** El diagrama horizontal de la web como SVG suelto (tema oscuro, sin animaciones): mismos nodos, mismos textos. */
function diagramSvg(ctx) {
  const svg = diagram(ctx).match(/<svg class="hl-svg hl-wide"[\s\S]*?<\/svg>/)?.[0];
  if (!svg) throw new Error('build-profile: no encuentro el SVG horizontal en homelab-diagram');
  const tokens = fs.readFileSync(fromRoot('src/styles/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const light = tokens.match(/:root\{[\s\S]*?\}/)?.[0];
  const dark = tokens.match(/:root\[data-theme="dark"\]\{([\s\S]*?)\}/)?.[1];
  if (!light || !dark) throw new Error('build-profile: no encuentro los tokens claro y oscuro');
  const rules = fs.readFileSync(fromRoot('src/styles/sections/homelab.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n').filter((l) => /^(\.hl-(?!svg\b|dot\b)|\.s-|\.f-|text\.f-|\.hl-svg text)/.test(l)).join('\n');
  const [w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).slice(1);
  return svg
    .replace(/<g aria-hidden="true">[\s\S]*?<\/g>\s*(?=<\/svg>)/, '') // sin los paquetes animados
    .replace(' class="hl-svg hl-wide"', ` class="hl-svg hl-wide" width="${w}" height="${h}"`)
    .replace('<defs>', `<style>\n${light}\n:root{${dark}}\n${rules}\n</style>\n  <defs>`);
}

/** Cabecera y "whoami": plantillas de perfil/ con huecos {{nombre}}. */
function image(file) {
  const values = { name: person.name, role: person.role, tagline: person.tagline, city: person.city, company: current.company, currentTitle: current.title };
  return fs.readFileSync(fromRoot('perfil', file), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!Object.hasOwn(values, k)) throw new Error(`build-profile: hueco {{${k}}} desconocido en perfil/${file}`);
    return values[k].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  });
}

const BADGES = [
  ['Java', 'ED8B00', 'openjdk'], ['Proxmox', 'E57000', 'proxmox'],
  ['Docker', '2496ED', 'docker'], ['Cloudflare', 'F38020', 'cloudflare'], ['n8n', 'EA4B71', 'n8n'], ['Debian', 'A81D33', 'debian'], ['Git', 'F05032', 'git'],
];
const badge = (label, color, logo) => `![${label}](https://img.shields.io/badge/${encodeURIComponent(label)}-${color}?style=for-the-badge&logo=${logo}&logoColor=white)`;

function readme(ctx) {
  const { t } = ctx;
  const project = facts.projects.homepanel;
  const cv = `${site.url}/cv/Toni-Gomila-CV-${README_LOCALE.toUpperCase()}.pdf`;
  const homelab = [...numbered(t, 'p.s.'), t('p.i.2'), t('p.i.3')].map((x) => `- ${md(x)}`).join('\n');
  return `<!-- Generado por scripts/build-profile.mjs en WEB_CV_V2. No editar aquí: los cambios se pierden. -->
<div align="center">

<img src="assets/header.svg" alt="${person.tagline}" width="100%"/>

<br/>

**${person.tagline}** · ${person.city}

${md(t('h.value'))}

<br/>

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](${links.linkedin})
[![Email](https://img.shields.io/badge/Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:${person.email})
[![Web](https://img.shields.io/badge/${bare(site.url)}-181717?style=for-the-badge&logo=cloudflare&logoColor=white)](${site.url})

**[Currículum en PDF](${cv})** · [Web in English](${site.url}/en/)

</div>

<br/>

<img src="assets/whoami.svg" alt="whoami" width="100%"/>

## 💼 Lo que hago

- ${current.title} en **${current.company}**
${numbered(t, `e.${current.key}.`).map((x) => `- ${md(x)}`).concat(`- Antes: ${previous.title} en ${previous.company}`).join('\n')}

## 🏠 Mi homelab

${md(t('hm.lead').replace(', y las decisiones que hay detrás', ''))}

<img src="assets/homelab.svg" alt="${plain(t('g.dw')).replace(/"/g, '&quot;')}" width="100%"/>

${homelab}

## 🛠️ Stack

<div align="center">

${BADGES.map((b) => badge(...b)).join('\n')}

</div>

## 🚀 Proyectos

| Proyecto | Qué es |
|---|---|
| [**${project.name}**](${project.repo}) | ${md(t('pr.tag'))} |

<br/>

<div align="center">
  <sub><a href="${site.url}">${bare(site.url)}</a></sub>
</div>`;
}

/** Vista local del README, parecida a la de GitHub. Solo entiende lo que usa readme(); las insignias se cargan de shields.io. */
function preview(markdown) {
  const inline = (s) => s
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2">')
    .replace(/\[((?:<img[^>]*>|[^\]])+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const body = markdown.split(/\n{2,}/).map((block) => {
    const text = inline(block.replace(/src="assets\//g, 'src="github/assets/'));
    if (text.startsWith('## ')) return `<h2>${text.slice(3)}</h2>`;
    if (text.startsWith('- ')) return `<ul>${text.split('\n').map((l) => `<li>${l.slice(2)}</li>`).join('')}</ul>`;
    if (text.startsWith('|')) return `<table>${text.split('\n').filter((l) => !/^\|[-|]+$/.test(l)).map((l) => `<tr>${l.split('|').slice(1, -1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
    return /^<[/!]?(div|img|br|sub|!--)/.test(text) ? text : `<p>${text}</p>`;
  }).join('\n');
  return `<!doctype html>
<html lang="${README_LOCALE}"><head><meta charset="utf-8"><title>Vista del README</title>
<style>body{max-width:860px;margin:32px auto;padding:0 16px;background:#0d1117;color:#e6edf3;font:16px/1.5 system-ui,sans-serif}a{color:#58a6ff}img{max-width:100%}h2{border-bottom:1px solid #30363d;padding-bottom:.3em}td{border:1px solid #30363d;padding:6px 13px}</style></head>
<body>
${body}
</body></html>`;
}

/** Un bloque por cada campo de LinkedIn, en el orden en que se rellenan. */
function linkedin(ctx) {
  const { t, tr } = ctx;
  const sections = [
    ['Titular', plain(t('li.headline'))],
    ['Acerca de', plain(t('li.about'))],
  ];
  for (const s of [...career.stages].reverse()) {
    sections.push([`Experiencia: ${s.title} (${s.company})`,
      [plain(t(`e.${s.key}.w`)), numbered(t, `e.${s.key}.`).map((x) => `• ${plain(x)}`).join('\n'), s.tech.length ? `Aptitudes: ${s.tech.join(' · ')}` : ''].filter(Boolean).join('\n\n')]);
  }
  for (const e of facts.education) {
    const grade = e.grade ? `${plain(t('ed.avg'))} ${e.i18n.grade ? plain(t(e.i18n.grade)) : `${e.grade.value}/${e.grade.scale}`}` : '';
    sections.push([`Formación: ${e.title}`, [plain(t(e.i18n.meta)), grade, e.i18n.modules ? plain(t(e.i18n.modules)) : ''].filter(Boolean).join('\n')]);
  }
  for (const c of facts.certifications) {
    sections.push([`Certificación: ${c.i18n.title ? plain(t(c.i18n.title)) : c.name}`, `${plain(t(c.i18n.meta))}\n${c.verifyUrl}`]);
  }
  sections.push(['Aptitudes', facts.stack.daily.map((x) => plain(tr(x))).join(' · ')]);
  sections.push(['Idiomas', facts.languages.map((l) => `${plain(t(l.i18n.name))} ${l.i18n.level ? plain(t(l.i18n.level)) : l.level}`).join('\n')]);
  sections.push(['Enlaces (información de contacto)', [site.url, links.github].join('\n')]);
  return sections.map(([title, body]) => ({ title, body }));
}

const toMarkdown = (sections) => sections.map((s) => `## ${s.title}\n\n\`\`\`text\n${s.body}\n\`\`\`\n`).join('\n');
const blocks = (text) => new Map([...text.matchAll(/^## (.+)\r?\n\r?\n```text\r?\n([\s\S]*?)\r?\n```/gm)].map((m) => [m[1], m[2].replace(/\r/g, '')]));

function report(locale, text) {
  const file = path.join(PASTED, `linkedin.${locale}.md`);
  if (!fs.existsSync(file)) { console.log(`linkedin ${locale}: sin copia de lo pegado; revisa todos los bloques`); return; }
  const before = blocks(fs.readFileSync(file, 'utf8')), after = blocks(text);
  const changed = [...after].filter(([k, v]) => before.get(k) !== v).map(([k]) => k);
  const removed = [...before.keys()].filter((k) => !after.has(k));
  if (!changed.length && !removed.length) { console.log(`linkedin ${locale}: sin cambios`); return; }
  for (const k of changed) console.log(`linkedin ${locale}: pegar "${k}"`);
  for (const k of removed) console.log(`linkedin ${locale}: borrar "${k}"`);
}

fs.rmSync(OUT, { recursive: true, force: true });
const ctx = makeCtx(README_LOCALE, `/${README_LOCALE}/`);
write('github/README.md', readme(ctx));
write('github/assets/header.svg', image('header.svg'));
write('github/assets/whoami.svg', image('whoami.svg'));
write('github/assets/homelab.svg', diagramSvg(ctx));
const texts = site.locales.map(({ code, path: home }) => [code, toMarkdown(linkedin(makeCtx(code, home)))]);
for (const [code, text] of texts) write(`linkedin/linkedin.${code}.md`, text);
write('vista-readme.html', preview(readme(ctx)));
// La misma guardia de privacidad que pasa la web (CONTRACTS.md §7).
execFileSync(process.execPath, [fromRoot('scripts/check-content.mjs'), '--scan', OUT], { stdio: 'inherit' });

if (process.argv.includes('--pegado')) {
  fs.cpSync(path.join(OUT, 'linkedin'), PASTED, { recursive: true });
  console.log('linkedin: guardado como pegado');
} else {
  for (const [code, text] of texts) report(code, text);
}
console.log(`perfil · generado en ${path.relative(ROOT, OUT)}`);
