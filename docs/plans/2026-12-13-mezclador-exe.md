# Mezclador .exe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App de Windows portable (Electron) del mezclador, con datos por persona en archivos, rediseño y nuevas opciones.

**Architecture:** `app/` es un proyecto Electron. `store.js` (Node puro) hace todo el trabajo con archivos; `main.js` lo expone por IPC; `preload.js` lo publica como `window.api`. La interfaz (`ui/`) guarda el estado entero en memoria y lo escribe completo en cada cambio.

**Tech Stack:** electron 45.4.1, electron-builder 26.18.1 (target `portable`), `node:test`, @fontsource/cinzel (fuente incluida).

**Spec:** `docs/2026-12-13-mezclador-exe-design.md`

## Global Constraints

- Carpeta de datos: `Documentos\Mezclador` (`app.getPath('documents')`), o `process.env.MEZCLADOR_DIR` si está definida (tests).
- Archivos: `datos.json`, `imagenes\<id>.<ext>`, `copias\datos-<fecha>.json`.
- Formato de datos: `{ v: 1, tropas: { [id]: { nombre, img } }, mezclas: { [pairKey]: { a, b, res: [{ t, p }] } } }`.
- Exportación `.mezclador`: `{ v: 1, tropas, mezclas, imagenes: { [nombreArchivo]: base64 } }`.
- Extensiones de imagen permitidas: png, jpg, jpeg, webp, gif.
- Sin red en tiempo de ejecución; CSP `default-src 'self'; img-src 'self' file: data: blob:; style-src 'self' 'unsafe-inline'`.
- `contextIsolation: true`, `nodeIntegration: false`.
- Interfaz en español, % con coma.

## Review Focus

1. `datos.json` dañado o vacío al abrir → se renombra a `datos-danado-<fecha>.json`, la app abre vacía y avisa; nunca se pisa en silencio.
2. Importar un archivo que no es `.mezclador` válido → mensaje de error, nada cambia.
3. Combinar un catálogo que tiene una tropa con el mismo nombre (distinta mayúscula/espacios) → se une, sus mezclas apuntan a la tropa existente.
4. Borrar una tropa y deshacer → la imagen sigue estando (las imágenes sin uso solo se limpian al abrir la app).
5. Pegar algo que no es imagen con Ctrl+V → se ignora.

---

### Task 1: Almacenamiento en archivos

**Files:** Create `app/store.js`, Test `app/store.test.js`

**Interfaces — Produces** (CommonJS):
- `load(dir) -> { data, warning: string|null }` — crea carpetas; sin archivo → datos vacíos; JSON inválido → renombra y devuelve vacíos + aviso.
- `save(dir, data) -> void` — escribe `datos.json.tmp` y renombra.
- `saveImage(dir, bytes: Uint8Array, ext) -> string` — nombre de archivo nuevo; ext fuera de la lista → throw.
- `gcImages(dir, data) -> number` — borra imágenes no referenciadas, devuelve cuántas.
- `backup(dir) -> string|null` — copia `datos.json` a `copias\`.
- `exportBundle(dir, data) -> object`, `readBundle(dir, bundle) -> data` — valida `v === 1` y objetos; escribe sus imágenes; throw si es inválido.

- [ ] Tests (`node --test app/store.test.js`, carpeta temporal): round-trip save/load; load sin archivo → vacío; load con `"{roto"` → aviso, archivo renombrado existe, vacío; saveImage con `exe` → throw; gcImages borra solo la no usada; export → readBundle en otra carpeta reproduce datos e imagen byte a byte; readBundle(`{v:2}`) → throw.
- [ ] Ver que fallan; implementar; ver que pasan.

### Task 2: Lógica nueva

**Files:** Modify `ui/logic.js` (copia de `mezclador/logic.js`), Test `ui/logic.test.js`

**Interfaces — Produces** (además de las existentes):
- `whereFrom(mezclas: object, t) -> [{ a, b, p }]` ordenado por p desc.
- `deleteTropa(data, id) -> data'` — usa `stripTropa`; no toca imágenes.
- `mergeImport(cur, inc) -> data'` — une tropas por nombre normalizado (trim + minúsculas + sin tildes); las nuevas entran con su id (id nuevo si choca); remapea mezclas; en pareja existente, `upsertResult` por resultado.

- [ ] Tests: los existentes + whereFrom con dos mezclas; deleteTropa quita la mezcla donde es A y la saca de res en otra; mergeImport: "Gladiador" vs " gladiador " se unen y la mezcla importada usa el id existente; pareja ya existente suma resultados nuevos y actualiza %; tropa nueva aparece.
- [ ] Ver que fallan; implementar; ver que pasan.

### Task 3: Interfaz y app Electron

**Files:** Create `app/main.js`, `app/preload.js`, `app/package.json`, `app/ui/index.html`, `app/ui/app.js`, `app/ui/fonts/`.

**Interfaces — Consumes:** Task 1 y 2. `window.api`: `load()`, `save(data)`, `saveImage(bytes, ext)`, `imgUrl(name)`, `exportTo(data)` (diálogo guardar), `importFrom()` (diálogo abrir → data|null), `backup()`.

- [ ] Pantalla según el diseño (catálogo lateral, ranuras, lista con barras, diálogos de tropa/selector, "¿De dónde sale?", deshacer, exportar/importar con elección combinar/reemplazar, imagen por archivo/arrastrar/pegar).
- [ ] Probar la interfaz en el navegador con un `window.api` simulado: crear tropas, A/B, % con coma, ⇄, deshacer, borrar, ¿de dónde sale?
- [ ] `MEZCLADOR_SELFTEST=1`: al cargar, escribe `selftest.json` (título, cantidad de tropas, api presente) en la carpeta de datos y cierra.

### Task 4: Empaquetar

- [ ] `npm run dist` → `app/dist/Mezclador.exe`.
- [ ] Correr el .exe con `MEZCLADOR_DIR=<temporal>` y `MEZCLADOR_SELFTEST=1` → existe `selftest.json` con `api: true`.
