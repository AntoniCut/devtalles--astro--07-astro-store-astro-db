# Astro Store

Tienda en Astro con render en el servidor. Hoy tiene la interfaz de acceso, la base de usuarios y Auth.js instalado. La sesión todavía no se abre.

## Arranque

1. Clonar el repositorio.
2. Instalar con `pnpm install`.
3. Copiar `.env.template` a `.env` y poner un `AUTH_SECRET` de al menos 32 caracteres. `AUTH_TRUST_HOST=true` ya viene en la plantilla.
4. Levantar el servidor con `pnpm dev`. Queda en `http://localhost:4321/`.

## Estado

| Pieza | Qué hace ahora |
| ----- | -------------- |
| Páginas | `/`, `/login` y `/register`. El inicio muestra la cabecera y el título. Login y registro comparten el layout de la tarjeta. |
| Base | Astro DB con `Role` y `User`. El seed carga un admin y un usuario, con la contraseña hasheada. |
| Formularios | Validan email y contraseña. Si el login es válido, vuelve a `/`. No consultan la base ni crean sesión. |
| Middleware | Deja `isLoggedIn` y `isAdmin` en falso. La cabecera muestra "Ingresar". `/dashboard` vuelve al inicio. |
| Auth.js | Proveedor de credenciales en `auth.config.ts`. Compara el correo y el hash en Astro DB y deja fuera la contraseña. El formulario de la página todavía no llama a `signIn`. |

## Siguiente paso

Conectar el proveedor de credenciales de Auth.js con los usuarios de Astro DB.
