# Astro DB en este proyecto

## Qué es

**Concepto:** base de datos integrada en Astro (`@astrojs/db`). El esquema se define en código TypeScript, las consultas usan el módulo `astro:db` con API tipo SQL (select, insert, `eq`, etc.), y en desarrollo corre sobre LibSQL/SQLite local. La integración está registrada en `astro.config.mjs:26` junto con `auth-astro`.

**Archivos clave:**

| Archivo | Rol |
| --- | --- |
| `db/config.ts` | Tablas `Role` y `User` con `defineTable` / `defineDb` |
| `db/seed.ts` | Datos iniciales: dos roles y usuarios de prueba con contraseña hasheada |
| `auth.config.ts` | Login con credenciales y Google lee/escribe `User` |
| `src/actions/auth/register.action.ts` | Alta de usuarios vía action |

## Esquema (`db/config.ts`)

- **`Role`:** `id` (PK texto), `name`.
- **`User`:** `id` (PK, unique), `name`, `email` (unique), `password` (hash), `createdAt` (default `new Date()`), `role` → FK a `Role.id`.

Las referencias entre tablas se declaran con `column.text({ references: () => Role.columns.id })`.

## Seed (`db/seed.ts`)

1. Inserta roles `admin` y `user`.
2. Crea John Doe (`john.doe@google.com`, rol admin) y Jane Doe (`jane.doe@google.com`, rol user).
3. Las contraseñas se guardan con `bcrypt.hashSync("123456")` — mismo criterio que usará `authorize` en Auth.js.

Comandos habituales (ver docs): `astro db push` para aplicar esquema; el seed se ejecuta según la guía de Astro DB del proyecto.

## Consultas en el código

Patrón usado en todo el repo:

```ts
import { db, eq, User } from "astro:db";

const [user] = await db.select().from(User).where(eq(User.email, email));
await db.insert(User).values({ ... });
```

`eq` viene de `astro:db` (no de Drizzle directo en imports del app, aunque la API sea similar).

## Notas

- Las contraseñas **nunca** deben salir de la capa de persistencia hacia la sesión: `auth.config.ts` hace `const { password: _password, ...rest } = user` antes de devolver el usuario a Auth.js.
- El registro en `register.action.ts` hashea con `bcrypt.hash` (cost 10) y asigna `role: "user"` por defecto.
- Usuarios creados por Google reciben un hash aleatorio en `password` porque el esquema lo exige; el login real para ellos es el proveedor OAuth.

## Referencias

- [Guía Astro DB](https://docs.astro.build/en/guides/astro-db/)
- [Referencia: astro:db](https://docs.astro.build/en/reference/modules/astro-db/)