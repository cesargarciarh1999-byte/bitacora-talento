# Bitácora de Talento

Proyecto React (Vite + Tailwind + recharts + lucide-react) listo para abrir en **Cursor**, con el esquema de base de datos listo para **Supabase**, y preparado para desplegarse en **Vercel**.

Ahora mismo la app funciona con **datos simulados** (los mismos arreglos que usamos durante el diseño). Conectarla a Supabase de verdad es el siguiente paso de ingeniería, no algo que ya esté hecho.

## 1. Abrir el proyecto en Cursor

1. Descomprime esta carpeta y ábrela en Cursor (`Archivo → Abrir carpeta`).
2. En la terminal integrada de Cursor:
   ```bash
   npm install
   npm run dev
   ```
3. Abre `http://localhost:5173` — deberías ver la app funcionando igual que en el prototipo.

Si tienes el plugin de Supabase instalado en Cursor (o el MCP server), la IA del editor podrá leer el esquema de la base de datos directamente mientras te ayuda a conectar los datos reales.

## 2. Crear el proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com), crea una cuenta y un proyecto nuevo.
2. Entra a **SQL Editor** y pega el contenido completo de `supabase/schema.sql` (está en esta misma carpeta). Ejecútalo — esto crea las 12 tablas, los índices y las políticas de seguridad (RLS) que ya diseñamos.
3. Ve a **Project Settings → API** y copia:
   - `Project URL`
   - `anon public key`
4. Copia `.env.example` a `.env` y pega ahí esos dos valores.

## 3. Conectar el frontend a Supabase (siguiente paso de código)

El archivo `src/supabaseClient.js` ya está listo para usarse. Lo que falta es, componente por componente, reemplazar los arreglos simulados (`EMPLOYEES`, `initialEvaluations`, `DIMENSIONES_CLIMA`, etc., todos al inicio de `src/BitacoraTalento.jsx`) por llamadas a `supabase.from('tabla').select(...)`. Es el trabajo natural para hacer en Cursor o en Claude Code, tabla por tabla, sin tocar el diseño ni las interacciones ya construidas.

## 4. Desplegar en Vercel

1. Sube esta carpeta a un repositorio de GitHub.
2. En [vercel.com](https://vercel.com), importa el repositorio (Vercel detecta Vite automáticamente).
3. En **Project Settings → Environment Variables**, agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los mismos valores de tu `.env`.
   - Tip: si instalas la integración oficial de Supabase desde el marketplace de Vercel, estas variables se sincronizan solas.
4. Despliega. Cada push a tu rama principal vuelve a desplegar automáticamente.

## Estructura del proyecto

```
├── src/
│   ├── BitacoraTalento.jsx   ← el componente completo (todo el diseño y la lógica)
│   ├── App.jsx                ← solo lo monta
│   ├── main.jsx                ← punto de entrada de React
│   ├── supabaseClient.js      ← cliente de Supabase, listo para usarse
│   └── index.css
├── supabase/
│   └── schema.sql             ← pégalo en el SQL Editor de Supabase
├── .env.example
└── package.json
```
