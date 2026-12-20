# Enciclopedia (558 unidades con poder) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Load the game's 558 encyclopedia units (name, power, group, image) into the wiki and the desktop app, and let troops carry `poder`.

**Architecture:** `generar_semilla.py` turns `enciclopedia.tsv` + the page captures into an upserting `semilla.sql`, `web/img/*` and `web/datos/base.json`. `tropas` gains `poder`, `grupo`, `orden`, `gris`; `aportar` fills a missing power and replaces gray images. The web shows power and a new "Unidades" page; the app edits, downloads and merges `poder`.

**Tech Stack:** PostgreSQL/Supabase (plpgsql), Python 3 + Pillow, static JS (no build), Electron, `node:test`, Playwright.

**Spec:** `docs/2026-12-20-enciclopedia-design.md`

## Global Constraints

- UI copy in Spanish with "tú" (like the rest of the app and web). SQL error messages too.
- `poder`: integer 0..10000000, optional. `grupo`: 1–80 chars, optional. `orden`: integer, optional. `gris`: boolean, default false.
- Gray rule, same in Python and JS: a pixel is "colored" when V > 60/255 and S = (max−min)/max > 25/255. An image is gray when ≤ 5 % of its pixels (the area below the power badge: rows 22..h−3, cols 3..w−3 of the 90 px card; for an 81 px image use rows 20..78, cols 3..78) are colored. On the 558 cards this gives exactly 89 in color.
- Name matching is always `norm` (no accents, trimmed, lowercase).
- `schema.sql` and `semilla.sql` must stay re-runnable on the live database without losing data.
- New base troop ids: `'r' + sha1(norm(nombre)).hexdigest()[:10]`; new images: `web/img/e<same 10 hex>.png`, 81×81 PNG, cropped from the card interior `(x+1, y+1, x+89, y+89)` and resized with LANCZOS.
- The mythological scorpion is "Escorpión (mitológico)"; the siege "Escorpión" keeps id `rab3e38a414`.

## Review Focus

- A user uploads a `.mezclador` whose troop image is itself a gray copy downloaded from the web: it must not replace the web's gray image nor clear `gris` (web checks pixels before uploading).
- Re-pasting `semilla.sql` after users contributed troops/images: existing ids, images and contributed `w…` troops stay; only `poder/grupo/orden` are set.
- "Deshacer" of an aporte that filled a power and replaced a gray image restores `poder = null`, the old `img` and `gris = true`.
- App "Bajar de la web" when the only news is power for existing troops: the dialog must offer it ("N tropas con poder") instead of "Ya tienes todo".
- Editing a troop in the app (rename, new image) must keep its `poder`; an empty power field clears it; a non-number shows an error.

---

### Task 1: Base data generator

**Files:**
- Modify: `supabase/generar_semilla.py`
- Modify (generated): `supabase/semilla.sql`, `web/datos/base.json`, `web/img/e*.png`
- Uses: `app/catalogo/enciclopedia.tsv`, `.capturas/enciclopedia/pNN.png` (local only)

**Interfaces:**
- Produces: CLI `python3 -I supabase/generar_semilla.py app/catalogo/catalogo-completo.mezclador app/catalogo/enciclopedia.tsv .capturas/enciclopedia`
- Produces: `base.json` troops `{nombre, img, poder?, grupo?, orden?, gris?}` (keys omitted when null/false); `semilla.sql` inserting columns `(id, nombre, img, poder, grupo, orden, gris)` with
  `on conflict (nombre_norm) do update set poder = coalesce(excluded.poder, tropas.poder), grupo = excluded.grupo, orden = excluded.orden, img = coalesce(tropas.img, excluded.img), gris = case when tropas.img is null then excluded.gris else tropas.gris end`. Mixes unchanged (`on conflict (clave) do nothing`).

- [ ] **Step 1:** Port the card detector (vertical-edge pairs 86–94 px apart, runs 84–96 px, 104 px column grid, rows clustered within 10 px, columns filled from 0 to the last found) into the generator as `cajas(path) -> list[(x, y, w, h)]` in reading order, plus `es_gris(img: PIL.Image) -> bool` per the Global Constraints.
- [ ] **Step 2:** Generator asserts, before writing anything: TSV rows = 558; per page, rows = `len(cajas(page))`; colored cards = 89; no two TSV names share a `norm`; every catalog troop not in the TSV is one of {"Gólem invocado", "Esbirro de Lythos"}. Catalog troops keep their id/img and get `poder/grupo/orden` from the TSV by `norm`; TSV units missing from the catalog get the new id, cropped image and `gris`. `orden` = TSV line order (1..558).
- [ ] **Step 3:** Run it. Expected stdout: `560 tropas (364 nuevas, N grises), 266 mezclas` (N = new units not among the 89 in color). Check `ls web/img/e*.png | wc -l` = 364 and open 3 of them (one color, one gray, one dark dragon) to confirm the crop matches the existing 81×81 style.
- [ ] **Step 4:** Commit generator + generated files: `git commit -m "Semilla con las 558 unidades de la enciclopedia"` (tests updated in Task 2 run against this seed).

### Task 2: Database: columns, aportar, deshacer

**Files:**
- Modify: `supabase/schema.sql`
- Test: `supabase/test/lectura.sql`, `supabase/test/aportar.sql`, `supabase/test/admin.sql`

**Interfaces:**
- Consumes: Task 1 `semilla.sql`.
- Produces: `tropas(poder int, grupo text, orden int, gris boolean not null default false)` readable by anon; `_tropa(p_aporte bigint, p_nombre text, p_img text, p_poder int default null) returns text`; aportar input troops `{nombre, img?, poder?}`; cambios `antes` for troops may hold keys `img`, `gris`, `poder`.

- [ ] **Step 1: Failing tests.**
  - `lectura.sql`: anon sees 560 tropas and 266 mezclas; `(select count(*) from tropas where poder is not null) = 558`; `count(*) where gris` = the gray count the generator prints in Task 1; Lancero has `poder = 32, grupo = 'Espadas', orden = 1`; "Escorpión (mitológico)" has `poder = 1980`.
  - `aportar.sql`: (a) Mishy is gray and has no power in the base: aporte `{"nombre":"Mishy","img":"subidas/m-1.png","poder":5}` → img `subidas/m-1.png`, `gris = false`, `poder = 5`; and `{"nombre":"Lancero","poder":999}` leaves Lancero at 32. (b) `{"nombre":"Lancero","img":"subidas/x-1.png"}` does not change Lancero's color image. (c) `poder` of -1, 10000001 or "abc" → error `El poder de "…" no es válido.` (d) new troop with poder 7 is created with poder 7.
  - `admin.sql`: undoing the aporte from (a) restores Mishy `img` to its `img/e….png`, `gris = true`, `poder = null`; mixes base count still 266.
- [ ] **Step 2:** Run `PGHOST=/home/user/.pg-pruebas PGPORT=5499 bash supabase/test/run.sh` (start the server first if needed: `pg_ctl -D /home/user/.pg-pruebas -o "-p 5499 -k /home/user/.pg-pruebas" start` as postgres). Expected: failures in the three files.
- [ ] **Step 3: Implement in `schema.sql`.** `alter table … add column if not exists` for the four columns with the checks from Global Constraints. `drop function if exists public._tropa(bigint, text, text)` before the new 4-arg version; update the `revoke` line to the new signature. `_tropa`: validate `p_poder` (null ok); on found: if `p_img` and (`img is null` or `gris`) → log `antes {img, gris}` and set `img = p_img, gris = false`; if `p_poder` and `poder is null` → log `antes {poder: null}` and set it (one cambios row each). On create: insert with `poder`. `aportar`: pass `(v_t ->> 'poder')` — reject non-integers with the error above before casting. `deshacer_aporte`: restore each key only when present in `antes` (`case when c.antes ? 'img' then c.antes ->> 'img' else t.img end`, same for `gris` (boolean) and `poder` (int)).
- [ ] **Step 4:** Run the SQL tests. Expected: `ok admin.sql`, `ok aportar.sql`, `ok lectura.sql`.
- [ ] **Step 5:** Commit: `git commit -m "Tropas con poder, grupo y orden; las imágenes grises se pueden reemplazar"`.

### Task 3: Web

**Files:**
- Modify: `web/logic.js`, `web/datos.js`, `web/app.js`, `web/index.html`, `web/estilo.css`
- Test: `web/logic.test.js`, `web/revisar.js`

**Interfaces:**
- Consumes: Task 2 columns; Task 1 `base.json` fields.
- Produces: `W.unidades(datos) -> [{grupo: string, ids: string[]}]` (groups in order of their first `orden`; ids by `orden`; troops without `grupo` last under `'Otras'`, by name). `W.esGris(rgba: Uint8ClampedArray) -> boolean` (Global Constraints rule over all pixels given). `W.fmtPoder(n) -> string` (`32` → `'⚔ 32'`, `16000` → `'⚔ 16.000'`, null → `''`). `W.ruta('#/unidades') -> {pag: 'unidades'}`. `W.aAporte` troops include `poder` when it is a finite number.

- [ ] **Step 1: Failing tests in `logic.test.js`:** `unidades` on a 4-troop fixture (two groups out of order by orden, one without grupo) returns the expected order; `esGris` true for a gray 2×2 buffer, false for a red one; `fmtPoder` cases above; `ruta('#/unidades')`; `aAporte` keeps `poder: 32` and drops `poder: 'x'`.
- [ ] **Step 2:** `node --test web/logic.test.js` → new tests fail.
- [ ] **Step 3:** Implement in `logic.js`. In `datos.js`: `cargar` selects `id,nombre,img,poder,grupo,orden,gris` and keeps them on each troop; `aportar` treats a web troop with `gris` as "needs image", and before uploading an image for it decodes it (`createImageBitmap` → canvas 81×81, area rows 20..78 cols 3..78) and skips it when `W.esGris` is true. In `app.js`: ficha shows `fmtPoder` and grupo in the `.sub` line; cards keep working; new page `unidades()` (title "Unidades — Mezclador de tropas", one `<h3>` per group and a `.grid` of cards with `<b class="pct">⚔ N</b>`); register it in `paginas`. `index.html`: nav link `<a href="#/unidades">Unidades</a>` after "Tropas".
- [ ] **Step 4:** `node --test web/logic.test.js` → all pass.
- [ ] **Step 5: `revisar.js`:** home shows 560 cards; `#/unidades` shows `h3` "Espadas" first with Lancero first and "⚔ 32"; Lancero's ficha contains "⚔ 32" and "Espadas"; a gray troop page renders; 390 px no horizontal scroll on `#/unidades`; no console errors. Run `node web/revisar.js` → `ok revisar`.
- [ ] **Step 6:** Commit: `git commit -m "Web: poder en la ficha y página Unidades"`.

### Task 4: Desktop app

**Files:**
- Modify: `app/ui/logic.js`, `app/web.js`, `app/ui/app.js`, `app/ui/index.html`
- Test: `app/ui/logic.test.js`, `app/web.test.js`, `app/ui/revisar.js`

**Interfaces:**
- Consumes: Task 2 REST column `poder`.
- Produces: troop `{nombre, img, poder?}` (poder: integer or absent). `L.mergeImport` copies `poder` to a matched troop that has none and keeps it on new troops. `L.novedades(cur, inc) -> {tropas, mezclas, faltanImagen, poder}` where `poder` = matched troops that would gain a power. `L.parsePoder(s) -> number | null | undefined` ('' → null, '1.500'/'1500' → 1500, invalid → undefined). `traer()` troops include `poder` when it is a number.

- [ ] **Step 1: Failing tests:** `logic.test.js` — mergeImport fills poder only when missing; novedades returns `poder: 1` for a power-only change and the existing cases get `poder: 0`; parsePoder cases. `web.test.js` — `traer` maps `poder: 32` and omits `poder: null`.
- [ ] **Step 2:** `cd app && npm test` → new tests fail.
- [ ] **Step 3:** Implement. `index.html`: in `dlgTropa` after the name, `<label for="tPoder">Poder</label><input type="text" id="tPoder" inputmode="numeric" autocomplete="off" placeholder="Opcional">`. `app.js`: open fills it; submit uses `L.parsePoder`, shows `tErr` "El poder tiene que ser un número entero." on undefined, saves `{nombre, img, ...(poder != null && {poder})}`; list rows show `⚔ N` after the name when present; `doWeb` counts `nv.poder` ("N tropas con poder") and stops saying "Ya tienes todo" when only power is new; `webSi` keeps `poder` from `webInc`.
- [ ] **Step 4:** `npm test` → all pass; `node ui/revisar.js` (add: dialog shows Poder, saving 1500 shows "⚔ 1.500" in the list, "abc" shows the error) → ok.
- [ ] **Step 5:** Commit: `git commit -m "App: poder en las tropas y al bajar de la web"`.

### Task 5: Publish

- [ ] **Step 1:** All suites: SQL run.sh, `node --test web/logic.test.js`, `node web/revisar.js`, `cd app && npm test && node ui/revisar.js`. All green.
- [ ] **Step 2:** Push `main` (Pages deploys `web/`). Wait for the "Publicar web" run to succeed.
- [ ] **Step 3:** Guide the owner to paste `supabase/schema.sql`, then `supabase/semilla.sql` in the Supabase SQL editor. Verify live with the publishable key: 560 tropas, 558 with poder, 266 mezclas; the live site shows "Unidades".
- [ ] **Step 4:** Build the exe (`npx electron-builder --win portable -c.win.signAndEditExecutable=false` in `app/`), zip it with `LEEME.txt`, send the zip. Update `CONTINUAR.md` (state, 17 deduced names, next step "Pegar captura"). Commit and push.
