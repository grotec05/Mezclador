# Contador de visitas (aprobado por el dueño el 2026-12-25)

**Para qué:** que el dueño sepa cuánta gente entra a la wiki. Lo ve solo el admin, en la página Admin.

**Qué se ve:** personas distintas hoy, en 7 días, en 30 días y en total, y una tabla de los últimos 7 días (personas y entradas).

**Reglas**
- Una "entrada" es abrir la página (no cada pantalla). Una "persona" es un navegador: un número al azar guardado en él.
- No se guarda nombre, Discord, ubicación ni qué se miró.
- Las entradas del admin con su cuenta no suman, y si ese navegador ya había contado, se borra.
- Si el contador falla, la web anda igual. El día corta a medianoche de Argentina.
- Tope de 2000 personas nuevas por día, para que nadie llene la base a propósito.

**Fuera de alcance:** visitas anteriores, países, páginas más vistas, total público.

**Caminos:** (1) contarlo en la base que ya usa la web, elegido: sin cuentas nuevas y con el permiso de admin que ya existe.
(2) Un servicio de estadísticas: otra cuenta, manda datos de la gente a un tercero y hay que abrir la CSP.
(3) Las estadísticas de GitHub: solo del repositorio, no de la página.

**Partes:** tabla `visitas(dia, visitante, entradas)` cerrada; `registrar_visita(uuid)` para cualquiera; `admin_visitas()` solo admin;
`D.contarVisita` / `D.visitas` en datos.js; llamada al arrancar en app.js; bloque "Visitas" en pantallas.js.
Orden para publicar: primero el SQL en Supabase, después la web.
