# Server Actions en Astro (registro en DB)

## Cómo funcionan

**Concepto:** funciones solo en servidor, expuestas como endpoints `/_actions/<nombre>` con tipado extremo a extremo. La definición vive en `src/actions/index.ts` (objeto `server`); este proyecto agrupa auth en `src/actions/auth/`.

**Pieza principal:** `registerUser` en `register.action.ts` — `accept: "form"`, validación Zod (`astro/zod`), handler que escribe en Astro DB.

## Validación (`register.action.ts`)

- `name` ≥ 2 caracteres.
- `email` válido.
- `password` ≥ 6.
- `remember_me` booleano opcional.

Si Zod falla, el handler no corre; el cliente usa `isInputError` para mostrar errores por campo.

## Handler: registro + DB

1. Busca usuario por `email` con `db.select().from(User).where(eq(User.email, email))`.
2. Si existe → `ActionError` con código `CONFLICT`.
3. Genera `id` con `crypto.randomUUID()`, hashea la contraseña con `bcrypt.hash(password, 10)`.
4. `db.insert(User).values({ ..., role: "user", createdAt: new Date() })`.
5. Maneja carrera en inserción: re-lee por email y relanza `CONFLICT` o `INTERNAL_SERVER_ERROR`.
6. Llama a `handleCookies` para la cookie `email` (ver `references/astro-actions-cookies.md`).
7. Devuelve POJO `{ ok, message, id, email, name }` — sin instancias ni funciones (requisito de serialización de actions).

## Cliente

`register.astro` intercepta el submit, llama `actions.registerUser(formData)` y, si el alta fue bien, puede encadenar `signIn("credentials", ...)` desde `auth-astro/client` para abrir sesión sin otro formulario.

## Relación con Auth.js

- **Registro:** Astro Action → Astro DB.
- **Login:** Auth.js `Credentials.authorize` en `auth.config.ts` lee la misma tabla `User` y valida con `bcrypt.compareSync`.

No mezclar: el action no crea sesión de Auth.js por sí solo; el flujo completo termina con `signIn` en el cliente cuando corresponda.

## Referencias

- [Guía de Actions de Astro](https://docs.astro.build/en/guides/actions/)
- [Referencia: astro:actions](https://docs.astro.build/en/reference/modules/astro-actions/)