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

## Leer la cookie dentro de un action (clase 15-07)

Un action recibe `context: ActionAPIContext`, que incluye `cookies`. Si la acción solo necesita leer una cookie,
no necesita `input`: es autosuficiente.

```ts
import { defineAction } from "astro:actions";

export const loadProductsFromCart = defineAction({
    accept: "json",
    //  -----  sin input: la cookie viaja en el contexto  -----
    handler: async (_input, context) => {
        //  -----  .get() devuelve AstroCookie | undefined, nunca el string  -----
        const rawCart = context.cookies.get("cart")?.value ?? "";

        //  -----  una cookie corrupta no debe romper el action  -----
        try {
            return rawCart ? JSON.parse(rawCart) : [];
        } catch {
            return [];
        }
    },
});
```

En este proyecto está en `src/actions/cart/load-products-from-cart.action.ts`, registrado en
`src/actions/index.ts`, y `src/pages/cart/index.astro` lo invoca con `Astro.callAction(actions.loadProductsFromCart, undefined)`
(SSR llama con `Astro.callAction`; el input va como `undefined` porque la acción no lo declara).

**Verificado en Astro 6.4.8:** `context.cookies` funciona dentro del action.

### Nota histórica: el bug de Astro 4.16

El curso implementa un rodeo porque en Astro 4.16 el `context` de las acciones llegaba vacío y
`context.cookies` no tenía `get`/`find`/`has`. El rodeo consistía en leer la cookie en la página con
`Astro.cookies` y pasarla como `input` (`z.array(...)`). **Eso ya no hace falta:** en esta versión no lo apliques,
porque duplica la lectura y permite que el cliente mande un carrito arbitrario al servidor. Si algún día aparece
un contexto vacío, primero comprobar la versión de Astro antes de mover la lectura a `input`.

## Importante

`delete` debe usar el mismo `path` (y `domain` si aplica) que `set`, si no el navegador puede conservar la cookie.

## Referencias

- [Guía de Actions de Astro](https://docs.astro.build/en/guides/actions/)
- [API de cookies en Astro](https://docs.astro.build/en/reference/api-reference/#astrocookies)