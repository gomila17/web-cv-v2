# CONTRACTS: fase 4 (implementación)

Lo que varios subagentes comparten y nadie cambia por su cuenta. Generador: **propio** (`scripts/build.mjs`, sin dependencias), elegido frente a Eleventy tras una prueba en paralelo (`ARCHITECTURE.md` decisión 3, `drafts/generador-propio.md` y `drafts/generador-eleventy.md`).
Comandos: `npm run build` (genera `dist/` y pasa el validador sobre la salida), `npm run dev` (build + servidor local con recarga), `npm run check`, `npm test`.
Referencia visual: `drafts/diseno/versiones/v6-aprobada/hibrido-v6.html` (`DESIGN.md`).

## 1. Estructura

```
content/        es.json, en.json, facts.json: todo el texto y los datos
src/templates/  un partial .mjs por sección (render(ctx) → HTML)
src/styles/     tokens.css + capas CSS (orden en §4)
src/scripts/    head.js (inline) y main.js
src/static/     copiado tal cual a la raíz de dist/ (robots.txt, favicon, tarjeta)
assets/         foto recortada (foto-recorte.webp) y logo; foto.jpg y foto-recorte.png se mantienen como fuente o metadatos (se mantiene: PRODUCT y DESIGN ya fijan esas rutas)
scripts/        herramientas de Node: build, validador (check-content), fechas (dates.mjs) y servidor de desarrollo (dev.mjs)
tests/          node:test, sin dependencias
deploy/         Nginx, timer de usuario y script de releases (+ .github/workflows/)
dist/           salida del build (ignorada)
```

Por qué así: una carpeta por tipo de trabajo, así cada subagente edita ficheros disjuntos (§6). Contenido fuera del código para que la paridad y la privacidad se comprueben sin build. Cada carpeta tiene un README con qué va ahí y quién la toca.

## 2. Contenido

**`es.json` / `en.json`**: objeto plano `{ "clave": "texto" }`, mismas claves en el mismo orden. 235 claves por idioma, idénticas en ES y EN (contadas con `node` el 2026-10-18): las de la v6 sin renombrar, más las nuevas (`th.*`, `a.newtab`, `num.words`, `st.c3t`, `st.c3`, `st.verify`, `n.hm`, `n.stack`, `nf.*` de la 404).
- HTML en línea permitido: `em`, `strong`, `b`, `code`, `br`, y las mismas etiquetas en los dos idiomas. Se inserta sin escapar.
- Hueco permitido: `{years}` (años completos desde `facts.career.start`; el build lo sustituye por la palabra de `num.words`, o por cifras si pasa de diez).
- `t.title` y `t.desc` son el `<title>` y la meta descripción de cada idioma.

**Claves**: `prefijo.elemento[.sub]`, minúsculas y dígitos (`^[a-z][a-z0-9]*(\.[a-z0-9]+)*$`). Prefijos (heredados de la v6):

| Prefijo | Sección / uso | Prefijo | Sección / uso |
|---|---|---|---|
| `skip`, `a.home/nav/lang/tech/totop/newtab` | accesibilidad y UI común | `pr.*` | proyecto homepanel |
| `th.*` | conmutador de tema | `hm.*`, `dt.*`, `d1.*`–`d7.*`, `s.*` | homelab: texto, etiquetas de decisión, decisiones (`.t .p .d .w .l`), anécdota |
| `n.*` | navegación y títulos de sección | `g.*` | diagrama (`g.t.*`: disposición vertical) |
| `h.*` | hero | `st.*` | stack y certificaciones |
| `a.p1`, `a.p2`, `a.lt`, `a.ltp` | sobre mí (colisión de prefijo heredada) | `ed.*` | formación e idiomas |
| `p.b.*`, `p.s.*`, `p.i.*`, `p.lead` | pilares | `f.*` | pie / contacto |
| `e.*`, `k.*` | experiencia (`e.s/d/i` puesto, `.w` fechas, `.1…` viñetas) y fechas de la cota | `t.*`, `num.*` | título/descripción; utilidades |
| `pv.*` | página de privacidad y cookies (§8) | | |

**`facts.json`**: lo único y no traducible. Campos que el validador exige:
`person{name, fullName, role, city, email}` · `site{url, defaultLocale, locales[{code,label,name,path}]}` · `links{linkedin, github, homepanelRepo}` (los tres son obligatorios y deben ser `https://`; `homepanelRepo` lo exige `check-content.mjs`) · `career{start: AAAA-MM, stages[{id, key, company, title, short, start, end|null, tech[]}]}` (`key` da las claves `e.<key>.w` y `e.<key>.1…`; las viñetas y `tech` pueden faltar) · `certifications[{id, name, issuer, date: AAAA-MM-DD, verifyUrl}]` · `stack{daily[], known[], exploring[]}` · `languages[{code, level}]`. También `projects.homepanel` y `education[]`. `stack.trainingOnly` ya no existe.
Un elemento de lista es un literal (`"Java 8"`) o una referencia `{ "i18n": "st.tune" }`; los objetos con `"i18n": {…}` apuntan a claves de los diccionarios, y deben existir.

**¿facts o es/en?** Si cambia con el idioma → es/en. Nombres propios, URLs, fechas ISO, tecnologías y notas → facts. Las fechas *mostradas* ("mar 2026") son texto de cada idioma y deben coincidir con las ISO de facts (lo vigila la revisión).

**Añadir una clave**: usa un prefijo de la tabla, añádela en **todos** los idiomas en la misma posición, con texto de `drafts/contenido-final.md` (no se inventa), y pasa `npm run check`. Renombrar o borrar claves: solo el integrador.

**Fuera del contenido a propósito**: lo que la v6 aprobada no muestra (anécdota del crash-loop, `.hosting`, caso de estudio de esta web) y lo que está abierto (`[FALTA]` PDF del CV y su botón "Descargar CV", Spring Boot `[REVISAR]`). Nunca: teléfono, IPs, nombres internos.

## 3. Tokens (`src/styles/tokens.css`)

- Colores, foto, fondos, sombra y curvas: **valores exactos de la v6**. Claro por defecto en `:root`; oscuro en `@media (prefers-color-scheme:dark){:root:not([data-theme="light"])}` y en `:root[data-theme="dark"]` (bloque duplicado a propósito: si cambias uno, cambia el otro).
- Grupos: superficies (`--bg --bg-2 --plane --card --card-2 --line --rule --edge`), texto y acento (`--text --muted --accent --accent-ink --wash --on-accent --primary-bg --violet --focus`), estados (`--ok --warn --orange`), fondos (`--grid --dot --ghost --hero-bg --orb-1 --orb-2 --plane-wash --net-op --sweep`), banda (`--band-*`), foto (`--disc --cut-filter --photo-tint`), `--head-bg`, `--shadow`.
- Independientes del tema: `--sans --mono`, `--fs-body --lh-body --fs-hero --fs-h2 --fs-sub`, `--wrap --gutter --measure --hh` (≥ 720px: `--gutter:32px --hh:76px --fs-body:1.125rem`), radios `--r-xs/sm/btn/aside/card/fig/pill`, movimiento `--ease --pop --dur-fast/micro/fade/state/slow/enter`.
- Reglas: fuera de `tokens.css` no hay colores literales; se usa `var(--…)`. Un valor que no tenga token se queda literal y se copia de la v6. Token nuevo o cambiado → integrador + script de contraste (`v5-contraste.js`, hoy 0 fallos).
- Ojo: en la v6, `--pop` es la curva con rebote, pero `.photo--cutout` lo redefine localmente como número (`.14`, cuánto sobresale la cabeza). En el CSS nuevo, esa variable local se llama `--head-pop`.

## 4. CSS y JS

- **Orden** (concatenado en un `styles.css`, sin `@layer`, porque la v6 depende del orden y de `!important` en movimiento reducido): `tokens` → `base` → `layout` → `components` → `sections/<sección>` → `motion` → `print`.
- **Clases**: las de la v6, sin renombrar (`.sec`, `.plane`, `.card`, `.rv rv-fade/rv-settle/rv-left`, `.photo--cutout`…). Las nuevas, en kebab-case y con el nombre de la sección si son específicas. Estados del documento en `<html>`: `js`, `anim`, `sd-css`/`sd-js`, `tt`, `data-theme`.
- **Ids de sección** (anclas y JS): `top`, `main`, `sobre-mi`, `que-hago`, `experiencia`, `proyectos`, `homelab`, `stack`, `formacion`, `cota`, `fig`, `totop`.
- **Móvil primero**; breakpoints de la v6: 720, 820, 900, 1000px.
- **JS**: sin textos fijos (los lee de `data-*` que pone la plantilla); sin diccionario de idiomas (cada idioma es su URL); `localStorage` solo `tg-theme`, con `try/catch`. Sin JS, sin animaciones o sin la foto recortada, la página está completa.

## 5. Partials (`src/templates/*.mjs`)

Un partial por sección: `export default function render(ctx) → string`, función pura. `ctx = { locale, t(key), facts, esc(s), tr(item), years, today, headScript, paths }` (`paths = { home, alternates, asset, privacy }`; `privacy` es la URL de la página de privacidad de ese idioma) (lo construye `makeCtx` en `scripts/build.mjs`; detalle en `src/templates/README.md`). `today` es el mes del build (`AAAA-MM`, UTC) y `headScript` ya viene escapado (`</` pasa a `<\/`).
Fechas (`scripts/dates.mjs`): todo se calcula en UTC, así el resultado no depende de la zona horaria de la máquina. `buildDate()` usa `SOURCE_DATE_EPOCH` si existe; `fullYears` da los años completos (`{years}`); `monthOf` da el mes del tramo en curso de la cota. `t()` devuelve HTML de confianza; cualquier valor de `facts` pasa por `esc()`. Cada cabecera de partial lista sus claves y datos.
Partials: `layout`, `head`, `header`, `hero`, `about`, `pillars`, `experience`, `project`, `homelab`, `homelab-diagram` (única fuente del diagrama), `stack`, `education`, `footer`, `totop`, `language-picker` (página `/`: respaldo de la redirección automática de idioma), `cv` (currículum imprimible, fuente del PDF), `not-found` (`src/templates/not-found.mjs`: 404 de cada idioma, que el build escribe en `es/404.html` y `en/404.html`), `privacy` (página de privacidad y cookies, `es/privacidad/` y `en/privacy/`; ver §8).

**Decisiones de la integración del generador:** las rutas de recursos son absolutas desde la raíz del sitio (`paths.asset`), así que se revisa con `npm run dev`, no abriendo el HTML con `file://`. El selector de idioma son **enlaces** (`<a aria-current>` a la página equivalente), no botones: el CSS usa `.lang a`. El conmutador de tema sale con `hidden` hasta que `main.js` lo active (sin JS no hace nada).

## 6. Quién toca qué

| Subagente | Ficheros |
|---|---|
| Plantillas | `src/templates/*` salvo `head`, `layout`, `language-picker` |
| Estilos | `src/styles/*` salvo `tokens.css` |
| Interacción | `src/scripts/*` |
| SEO | `src/templates/head.mjs`, `src/static/*`, `t.title`/`t.desc` (propuesta al integrador) |
| Despliegue | `deploy/*`, `.github/workflows/*` |
| Integrador | `CONTRACTS.md`, `tokens.css`, `content/*` (estructura y claves), `facts.json`, `layout.mjs`, `language-picker.mjs`, build, `scripts/check-content.mjs`, `package.json`, `tests/` de `dist/` |

**Sin pasar por el integrador no se cambia**: nombres o borrado de claves, esquema de `facts.json`, forma de `ctx`, tokens, orden de ficheros CSS, ids de sección y clases de la v6, el validador, y `package.json` (sigue sin dependencias de producción; Node ≥ 21 sin APIs de Node 22).

## 7. Comprobaciones

`npm run check` (contenido) y `npm test` (prueba que el validador falla cuando debe). El build terminará con `node scripts/check-content.mjs --scan dist`. Los términos privados concretos van en `.privacy-terms` (local, ignorado) o en el secreto de CI `PRIVACY_TERMS`; el validador nunca los imprime.

## 8. Privacidad y cookies

Hoy la web **no necesita aviso de cookies**: no hay analítica, publicidad ni recursos de terceros, y solo guarda dos cosas de personalización que provoca el propio visitante (cookie `tg_lang`, 1 año, al elegir ES/EN; `localStorage` `tg-theme` al cambiar el tema), exentas de consentimiento (LSSI art. 22.2). La página `privacy` lo explica (claves `pv.*`, enlazada desde el pie con `paths.privacy`; `noindex`, fuera del sitemap). Un test de `tests/dist.test.mjs` lo vigila: falla si la salida carga recursos externos o si el JS guarda algo distinto de esas dos claves.

**Si se añade analítica, un embed o cualquier otro almacenamiento o recurso de terceros**: antes, banner de consentimiento (rechazar tan fácil como aceptar y sin cargar nada hasta aceptar), actualizar `pv.*` en los dos idiomas, la CSP de Nginx y ese test.

La página declara logs de Nginx con 30 días como máximo. La rotación por defecto de Debian (14 días) lo cumple; se verifica en el despliegue (`deploy/README.md`, Mantenimiento).

## 9. Perfil profesional desde una sola fuente

`content/` alimenta la web, el PDF, el README del perfil de GitHub y los textos de LinkedIn.

1. Editar `content/facts.json`, `es.json` y `en.json`.
2. `npm run perfil` (los PDF nuevos entran en `dist/` en el siguiente build): web en `dist/`, PDF en `src/static/cv/`, README e imágenes en `out/perfil/github/`, LinkedIn en `out/perfil/linkedin/` (dice qué bloques han cambiado).
3. `npm test` y revisar (`npm run dev`, los PDF, el README y los textos).
4. Publicar, con aprobación: la web y el PDF al fusionar en `main`; `npm run publicar:github` abre un PR en el repo del perfil; LinkedIn se pega a mano y después `node scripts/build-profile.mjs --pegado`.

El repo es público: en `content/` solo entra lo que se publicaría. El diagrama es el de la web (`homelab-diagram.mjs`); las cabeceras del README salen de `perfil/`.
