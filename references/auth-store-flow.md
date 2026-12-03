# Flujo de autenticación de la tienda

Este archivo describe cómo encajan Astro DB, Server Actions y Auth.js en el código actual. Para detalle por pieza: `astro-db.md`, `astro-actions.md`, `auth-js-astro.md`, `astro-middleware.md`.

## Camino corto

| Camino | Dónde empieza | Persistencia / sesión | Destino habitual |
| --- | --- | --- | --- |
| Registro | `register.astro` | `actions.registerUser` → insert en `User`; luego `signIn("credentials")` | Inicio (sesión abierta) |
| Login correo | `login.astro` | `signIn("credentials")` → `authorize` en `auth.config.ts` | Inicio |
| Login Google | `login.astro` | `signIn("google")` → callback `signIn` crea usuario si no existe | Inicio |
| Salir | Navbar / action logout | `signOut` (Auth.js) | `/` |

## Orden de un request autenticado

1. Middleware: `getSession` → `locals.isLoggedIn`, `locals.isAdmin`, `locals.user`.
2. Redirects: dashboard solo admin; login/register bloqueados si ya hay sesión.
3. Página o action: puede leer `Astro.locals` o volver a `getSession` si necesita el objeto completo de sesión.

## Datos de prueba (seed)

| Usuario | Correo | Contraseña | Rol |
| --- | --- | --- | --- |
| John Doe | john.doe@google.com | 123456 | admin |
| Jane Doe | jane.doe@google.com | 123456 | user |

John debería ver enlace a admin en la navbar; Jane no. `/dashboard` (o rutas admin) redirigen a `/` si `role !== "admin"`.

## Cookie `email` vs sesión

- **Sesión Auth.js:** identidad y rol para el servidor.
- **Cookie `email`:** conveniencia en formularios; se escribe solo en el action de registro (y el mismo patrón puede repetirse en login si se añade).

No confundirlas: tener `email` guardado no implica `isLoggedIn`.

## Siguiente evolución del curso

Alinear README y middleware si cambia el comportamiento de sesión; completar rutas bajo `/admin/dashboard`; quitar `console.log` de depuración en `auth.config.ts` e `index.astro` antes de producción.

## Referencias cruzadas

- Esquema y consultas: `references/astro-db.md`
- Seed del catálogo (batch): `references/astro-db-batch-transactions.md`
- Registro y validación: `references/astro-actions.md`
- Config Auth.js: `references/auth-js-astro.md`