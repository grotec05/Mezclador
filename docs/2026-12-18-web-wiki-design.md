# Web pública / wiki del Mezclador — diseño corto

Fecha: 2026-12-18. Decisiones confirmadas por el usuario.

## Qué es
Una web gratis y de libre acceso donde cualquiera ve todas las mezclas del Mezclador de Almas
(tropa A + tropa B → tropas posibles con su %), y donde los jugadores con cuenta aportan mezclas nuevas.
Arranca con las 266 mezclas y 194 tropas de `app/catalogo/catalogo-completo.mezclador`.

## Decisiones
- **Mirar:** sin cuenta.
- **Aportar:** con cuenta de **Discord** (único login).
- **Subir:** en la web, el usuario sube el `.mezclador` que exporta la app (la app sigue sin login).
- **Moderación:**
  - Mezcla que no existía → se publica al instante.
  - Mezcla que ya existe con los mismos % → no cambia nada.
  - Mezcla que ya existe con % distintos → queda en **pendientes** hasta que el admin (el dueño) apruebe o rechace.
  - El admin puede borrar aportes, deshacer y bloquear usuarios.
  - Motivo: el juego muestra los mismos % a todos; dos datos distintos para la misma mezcla son un error.
- **App de escritorio:** botón "Bajar de la web", sin login. Muestra cuántas tropas y mezclas nuevas hay
  y las combina con `mergeImport`, guardando copia antes (como "Combinar").
- **Código:** en un repositorio de GitHub.

## Páginas de la wiki
- Inicio con buscador de tropas.
- Ficha de tropa: imagen, de qué mezclas sale (con %), y con qué tropas se mezcla.
- Ficha de mezcla A + B: resultados con %.
- Subir (con login): elegir archivo `.mezclador`, ver resumen (nuevas / iguales / distintas) y confirmar.
- Admin (solo el dueño): pendientes, historial de aportes, usuarios bloqueados.

## Hosting (gratis)
- Página e imágenes del catálogo base: GitHub Pages o Cloudflare Pages.
- Datos, cuentas e imágenes subidas: Supabase, plan gratis
  (500 MB de base, 1 GB de archivos, 5 GB de tráfico por mes; se pausa tras una semana sin uso y se reactiva gratis).
- Las cuentas (GitHub, Supabase, app de desarrollador de Discord) las crea el dueño; Claude guía paso a paso.
- Publicar la web es una acción pública: pedir el OK del dueño antes.

## Riesgos ya avisados
- Las imágenes son del juego; el dueño del juego podría pedir que se saquen.

## Fuera de alcance por ahora
- Login con Google. Edición de % directamente en la web (se aporta subiendo el `.mezclador`).

## Próximo paso
Escribir el plan de construcción en `docs/plans/`, y después construir.
