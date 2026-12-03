# Auth.js con auth-astro y Astro DB

## Integración

- Paquete: `auth-astro` + `@auth/core`.
- Config: `auth.config.ts` en la raíz (export `defineConfig` de `auth-astro`).
- Astro: `integrations: [db(), auth()]` en `astro.config.mjs`.
- Variables: `AUTH_SECRET` (≥ 32 caracteres), `AUTH_TRUST_HOST=true` en `.env`; Google usa `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.

## Proveedores

1. **Google** — OAuth; en `signIn` callback se exige `profile.email_verified === true`, se busca o crea fila en `User` con `role: "user"`.
2. **Credentials** — `email` + `password` del formulario; `authorize` consulta Astro DB, compara hash con `bcrypt`, devuelve usuario **sin** campo `password`.

## Callbacks

| Callback | Qué hace aquí |
| --- | --- |
| `signIn` | Solo lógica extra para Google (alta en DB, carrera en insert) |
| `jwt` | Tras login, copia `user` al token; en requests siguientes refresca `id` y `role` desde DB por email |
| `session` | Expone `token.user` como `session.user` (incluye `role` para middleware) |

El rol en sesión viene de la base, no solo del proveedor OAuth — importante para `locals.isAdmin` en middleware.

## Cliente vs servidor

- **Servidor:** `getSession(request)` en middleware y páginas (`auth-astro/server`).
- **Cliente:** `signIn("credentials" | "google", options)` y `signOut` en scripts de `login.astro` / `register.astro` (`auth-astro/client`).

Los tipos de `signIn` a veces no incluyen todas las opciones de credentials; el proyecto usa un cast `as Parameters<typeof signIn>[1]` donde hace falta.

## Errores de login

Si `authorize` lanza o las credenciales fallan, el cliente muestra el mensaje acordado (p. ej. usuario/contraseña incorrectos). Los mensajes internos `"User not found"` / `"Invalid password"` no deben filtrarse al usuario final en producción.

## Referencias

- [auth-astro en npm / repo del integrador](https://www.npmjs.com/package/auth-astro)
- [Auth.js Credentials provider](https://authjs.dev/getting-started/providers/credentials)
- [Guía de autenticación de Astro](https://docs.astro.build/en/guides/authentication/)