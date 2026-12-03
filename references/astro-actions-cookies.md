# Cookies con Server Actions en Astro

## Dónde y con qué API

En el handler de un action, `context.cookies` es la misma API que `Astro.cookies` en páginas y middleware (`AstroCookies`).

```ts
cookies.get("email");
cookies.set("email", value, { expires, path: "/" });
cookies.delete("email", { path: "/" });
```

## En este proyecto

`register.action.ts` delega en `handleCookies`:

- Con **recuérdame:** `set("email", email, { expires: +1 año, path: "/" })`.
- Sin recuérdame: `delete("email", { path: "/" })`.

`login.astro` lee `Astro.cookies.get("email")` en el frontmatter y precarga el campo del formulario. Esa cookie **no** autentica: solo UX. No lleva `httpOnly`, así que es visible desde JavaScript.

## Cookies de sesión (Auth.js)

La sesión real la gestiona Auth.js (`auth-astro`): cookie firmada con `AUTH_SECRET`. No se manipula desde el action de registro; se crea al llamar `signIn("credentials" | "google", ...)` en el cliente.

Para auth seria, las cookies de sesión deben ser `httpOnly`, `secure` en producción y `sameSite: "lax"`. Auth.js lo aplica en su configuración por defecto al integrar con Astro.

## Importante

`delete` debe usar el mismo `path` (y `domain` si aplica) que `set`, si no el navegador puede conservar la cookie.

## Referencias

- [Guía de Actions de Astro](https://docs.astro.build/en/guides/actions/)
- [API de cookies en Astro](https://docs.astro.build/en/reference/api-reference/#astrocookies)