# Middleware en Astro (tienda + Auth.js)

## Cómo funciona

**Concepto:** código que se ejecuta en **cada request en el servidor** antes de renderizar la página. Este proyecto usa `output: "server"` (`astro.config.mjs:22`), así que middleware y sesión aplican a todas las rutas on-demand.

**Registro:** `src/middleware.ts` exporta `onRequest` vía `defineMiddleware` de `astro:middleware` — equivalente al callback clásico `(context, next)`.

**Flujo:**

```
Request → onRequest → getSession(request) → locals + redirects → next() → página
```

## En este proyecto (`src/middleware.ts`)

1. **`getSession(request)`** (`auth-astro/server`) obtiene la sesión de Auth.js para la cookie de sesión del request.
2. **`locals`:** publica `isLoggedIn`, `isAdmin` (compara `user.role === "admin"`) y `user` con `name` y `email` cuando hay sesión.
3. **Protección de rutas:**
   - Quien **no** es admin y visita `/dashboard` → `redirect("/")`.
   - Quien **ya** está logueado y visita `/login` o `/register` → `redirect("/")`.

La navbar (`Navbar.astro`) consume `Astro.locals.isLoggedIn` e `isAdmin` sin volver a llamar a `getSession` en cada componente.

## Diferencia con la página de inicio

`index.astro` llama a `getSession(Astro.request)` en el frontmatter para mostrar el usuario en un `<pre>`. El middleware ya resolvió la sesión una vez; duplicar la llamada es útil para depurar, pero en producción conviene leer solo `Astro.locals`.

## Notas

- Auth.js debe estar en `integrations: [db(), auth()]` para que `getSession` funcione en middleware.
- `AUTH_SECRET` y `AUTH_TRUST_HOST` (`.env`) son obligatorios para firmar cookies de sesión.
- Pendiente en código: avatar y `emailVerified` (comentario TODO en `middleware.ts:55`).

## Referencias

- [Guía de middleware de Astro](https://docs.astro.build/en/guides/middleware/)
- [Referencia: astro:middleware](https://docs.astro.build/en/reference/modules/astro-middleware/)