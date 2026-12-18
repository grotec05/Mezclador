# Cómo poner la web en marcha

Son tres cuentas gratis. Claude te guía en cada paso; esta es la lista completa para tener a mano.
Los nombres de los menús pueden cambiar un poco con el tiempo.

## 1. Supabase (guarda las mezclas y las cuentas)

1. Entra a https://supabase.com y toca **Start your project**. Entra con tu cuenta de GitHub.
2. **New project**:
   - Nombre: `mezclador`.
   - Contraseña de la base de datos: inventa una y guárdala en un lugar seguro. No se la pases a nadie, ni a Claude.
   - Región: la más cercana a los jugadores (por ejemplo, São Paulo).
   - Plan: **Free**.
3. Espera a que termine de crearse (uno o dos minutos).
4. Menú izquierdo → **SQL Editor** → **New query**. Pega y corre (**Run**), en este orden, el contenido de:
   1. `supabase/schema.sql`
   2. `supabase/storage.sql`
   3. `supabase/semilla.sql` (las 194 tropas y 266 mezclas)
5. Menú → **Project Settings** → **API** (o **Data API** / **API Keys**). Copia y pásale a Claude:
   - **Project URL** (algo como `https://abcd.supabase.co`).
   - La clave **anon public** (o **publishable**). Esta clave es pública: va dentro de la página y se puede mostrar.
   - **Nunca** pases la clave **service_role** / **secret**.

## 2. Discord (para entrar con tu cuenta de Discord)

1. Entra a https://discord.com/developers/applications → **New Application** → nombre `Mezclador wiki`.
2. Menú **OAuth2**:
   - Copia el **Client ID**.
   - Toca **Reset Secret** y copia el **Client Secret**. Es secreto: pégalo solo en Supabase, no en el chat.
   - En **Redirects** agrega: `https://TU-PROYECTO.supabase.co/auth/v1/callback` (con tu Project URL) y guarda.
3. En Supabase: **Authentication** → **Sign In / Providers** → **Discord** → actívalo, pega el Client ID y el Client Secret, y guarda.

## 3. Publicar la página

GitHub Pages es gratis, pero en cuentas gratis solo funciona con repositorios **públicos**.
Todo lo que hay en el repositorio (código, catálogo e imágenes) igual termina visible en la web.

- **Opción A (más simple):** hacer público el repositorio `mezclador` y publicar con GitHub Pages
  (Settings → Pages → Source: **GitHub Actions**; después Actions → **Publicar web** → **Run workflow**).
- **Opción B:** dejar el repositorio privado y publicar con Cloudflare Pages (otra cuenta gratis).

Claude te pide el OK antes de publicar.

Cuando sepas la dirección de la web:
- En Supabase: **Authentication** → **URL Configuration** → **Site URL** = la dirección de la web,
  y agrégala también en **Redirect URLs**.

## 4. Darte de alta como admin

1. Entra a la web, toca **Entrar con Discord** y después **Admin**.
2. Copia el id que te muestra.
3. En Supabase → **SQL Editor** corre: `insert into public.admins(uid) values ('TU-ID');`
4. Recarga la página: ya ves los pendientes y el historial.

## 5. La app

Claude pone la dirección de la web y de Supabase en `app/web.json` y arma el exe nuevo con el botón **Bajar de la web**.

## Si la web dice "No se pudo cargar"

En el plan gratis, Supabase pausa el proyecto después de una semana sin visitas.
Entra a https://supabase.com, abre el proyecto y toca **Restore**. Vuelve a andar en unos minutos.
