# Geniacare — Gestión y Matriz de Reclamos

Aplicación web interna (Single Page Application, 100% gratuita y sin servidores pagos) diseñada para **Damalys Briceño** en **Geniacare**, lista para alojarse en **GitHub Pages** y conectarse a **Supabase** (plan gratuito).

## Prueba inmediata (Modo Demo Local)

Mientras no se configuren las credenciales de Supabase en `config.js`, la aplicación inicia automáticamente en **Modo Demo Local** usando `localStorage`:
1. Abre `index.html` directamente en tu navegador (o usando cualquier servidor estático).
2. Haz clic en **"Entrar en Modo Demo (Damalys Briceño)"**.

---

## Guía Paso a Paso: Conectar Supabase (Gratis) y Publicar en GitHub Pages

### Parte 1: Crear tu base de datos gratis en Supabase
1. Entra a [https://supabase.com](https://supabase.com) y haz clic en **"Start your project"** (puedes iniciar sesión con tu cuenta de Google o GitHub).
2. Haz clic en **"New project"**:
   - **Name**: `geniacare-reclamos`
   - **Database Password**: escribe una contraseña segura y guárdala.
   - **Region**: elige la más cercana (por ejemplo, *East US (North Virginia)*).
   - Haz clic en **"Create new project"** y espera ~1 minuto a que termine de crearse.
3. **Crear las tablas y seguridad**:
   - En el menú izquierdo de Supabase, haz clic en **"SQL Editor"** > **"New query"**.
   - Abre el archivo `supabase_schema.sql` de este proyecto, copia todo su contenido, pégalo en el editor de Supabase y haz clic en **"Run"** (abajo a la derecha).
   - Debe aparecer un mensaje verde de éxito (`Success`).
4. **Crear el usuario de Damalys Briceño**:
   - En el menú izquierdo, ve a **"Authentication"** > **"Users"**.
   - Haz clic en **"Add user"** > **"Create new user"**.
   - Escribe el correo y la contraseña que usará Damalys para iniciar sesión y haz clic en **"Create user"**.
5. **Copiar las 2 claves**:
   - En el menú izquierdo, ve a **"Project Settings"** (icono de engranaje) > **"API"**.
   - Copia el **Project URL** y la clave **anon public**.
   - Abre el archivo `config.js`, pega ambos valores dentro de las comillas de `SUPABASE_URL` y `SUPABASE_ANON_KEY`, y guarda el archivo.

### Parte 2: Publicar gratis en GitHub Pages
1. Crea una cuenta en [https://github.com](https://github.com) (si no tienes) y crea un **New repository** (por ejemplo: `geniacare-reclamos`). Puedes dejarlo privado o público según tu plan de GitHub (en cuentas gratuitas de GitHub, GitHub Pages funciona en repositorios públicos; los datos siguen protegidos por el Login y RLS de Supabase).
2. Sube todos los archivos de esta carpeta al repositorio (`index.html`, `config.js`, `.nojekyll`, `css/`, `js/`).
3. En el repositorio, ve a **Settings** > **Pages**.
4. En **Source**, selecciona **Deploy from a branch**, elige la rama `main` y carpeta `/ (root)`, y haz clic en **Save**.
5. En 1 o 2 minutos GitHub te mostrará el enlace web (`https://tu-usuario.github.io/geniacare-reclamos/`) listo para usar desde computadora o teléfono.
