# Mezclador de tropas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Página web con base de datos para registrar tropas (nombre + imagen) y, para cada pareja A + B, las tropas que pueden salir con su probabilidad.

**Architecture:** Artifact publicado desde archivos: `index.html` (interfaz) + `logic.js` (funciones puras, también cargadas por Node para los tests). Datos en la capacidad `db`; imágenes en `assets`.

**Tech Stack:** HTML/CSS/JS sin librerías. Node (`node:assert`) solo para los tests de `logic.js`.

**Spec:** `docs/2026-12-13-mezclador-design.md`

## Global Constraints

- Todo el texto de la interfaz en español; números con coma decimal (`15,03 %`).
- Diseño propio, no el aspecto del juego.
- Sin datos sembrados: la base empieza vacía con un estado vacío diseñado.
- A + B = B + A (una sola mezcla por pareja).
- Valores de la base siempre como texto (`textContent` o escapados).
- `alert/confirm/prompt` no funcionan en el marco: diálogos propios (`<dialog>`).
- No es repo git: sin pasos de commit.

## Review Focus

1. Porcentaje escrito con coma ("15,03") → se guarda 15.03; texto vacío o no numérico → error, no se guarda.
2. Borrar una tropa usada en mezclas → desaparece de esas mezclas (como A/B se borra la mezcla; como resultado se quita de la lista).
3. Agregar como resultado una tropa que ya está en la mezcla → se actualiza su %, no se duplica.
4. Base vacía o sin sesión (`claude.use("db")` da `null`) → mensaje claro, sin errores de script.
5. Falla la subida de imagen → se muestra el error y la tropa no se guarda a medias.

---

### Task 1: Lógica pura

**Files:**
- Create: `mezclador/logic.js`
- Test: `mezclador/logic.test.js`

**Interfaces:**
- Produces (global `L` en el navegador, `module.exports` en Node):
  - `pairKey(a: string, b: string) -> string` — ids ordenados unidos con `+`.
  - `parsePct(s: string) -> number | null` — acepta coma o punto; `null` si no es número entre 0 y 100.
  - `fmtPct(n: number) -> string` — `"15,03 %"` (máx. 2 decimales, locale `es`).
  - `sumPct(res: {t:string,p:number}[]) -> number`.
  - `upsertResult(res, t, p) -> res'` — nueva lista; reemplaza `p` si `t` ya está, si no agrega; ordenada por `p` desc.
  - `stripTropa(mezclas: {id,a,b,res}[], t) -> {del: string[], upd: {id,res}[]}` — mezclas a borrar (t es A o B) y a actualizar (t en res).

- [ ] **Step 1: Write the failing tests** (`node:assert`)
  - `pairKey("b","a") === pairKey("a","b") === "a+b"`; `pairKey("a","a") === "a+a"`.
  - `parsePct("15,03") === 15.03`; `parsePct("0.43") === 0.43`; `parsePct("") === null`; `parsePct("abc") === null`; `parsePct("101") === null`.
  - `fmtPct(15.03) === "15,03 %"`; `fmtPct(14.2) === "14,2 %"`.
  - `sumPct([{t:"x",p:60},{t:"y",p:40}]) === 100`.
  - `upsertResult([{t:"x",p:10}], "x", 20)` → `[{t:"x",p:20}]`; `upsertResult([{t:"x",p:10}], "y", 30)` → `[{t:"y",p:30},{t:"x",p:10}]`.
  - `stripTropa([{id:"a+b",a:"a",b:"b",res:[]},{id:"c+d",a:"c",b:"d",res:[{t:"a",p:5},{t:"e",p:95}]}], "a")` → `{del:["a+b"], upd:[{id:"c+d",res:[{t:"e",p:95}]}]}`.
- [ ] **Step 2:** `node mezclador/logic.test.js` → falla (módulo no existe).
- [ ] **Step 3:** Implementar `mezclador/logic.js` con las firmas de arriba.
- [ ] **Step 4:** `node mezclador/logic.test.js` → imprime `ok`.

### Task 2: Página

**Files:**
- Create: `mezclador/index.html` (carga `logic.js` por ruta relativa)

**Interfaces:**
- Consumes: `L.*` de Task 1; `claude.use("db")`, `claude.use("assets")`.
- Datos:
  - `tropas/{id}` → `{ nombre: string, img: string /* asset id o "" */ }`; imagen en `"/_blob/"+img`.
  - `mezclas/{pairKey}` → `{ a, b, res: [{t, p}] }`.
- Una suscripción a `tropas` y una a `mezclas`; temporizador de 10 s para "no se pudo cargar".

- [ ] **Step 1:** Zona de mezcla: dos ranuras (Tropa A, Tropa B). Tocar una abre un selector con buscador y la cuadrícula del catálogo. Abajo: "Pueden salir N tropas", suma de % (aviso si ≠ 100) y cuadrícula de resultados (imagen, nombre, %) de mayor a menor. Cada resultado: editar % y quitar. Botón "Agregar resultado" (elige tropa + %). Pareja sin datos: "Sin resultados cargados".
- [ ] **Step 2:** Catálogo: cuadrícula de tropas con "Nueva tropa" y edición (nombre, imagen desde archivo con vista previa, borrar con confirmación que avisa en cuántas mezclas se usa). Al borrar: `stripTropa` aplicado y asset borrado.
- [ ] **Step 3:** Estados: base vacía (invita a crear la primera tropa), sin sesión (`db` null), error de subida.
- [ ] **Step 4:** Publicar (`publish_files`: `index.html`, `logic.js`), luego `declare_capabilities` `{db:{}, assets:{}}`.
- [ ] **Step 5:** Abrir en el navegador: crear 3 tropas, mezclar A+B con 2 resultados (uno con coma), invertir A/B y ver la misma mezcla, borrar una tropa usada y comprobar que desaparece de la mezcla. Borrar los datos de prueba al terminar.
