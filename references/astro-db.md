# Astro DB en este proyecto

## Qué es

**Concepto:** base de datos integrada en Astro (`@astrojs/db`). El esquema se define en código TypeScript, las consultas usan el módulo `astro:db` con API tipo SQL (select, insert, `eq`, etc.), y en desarrollo corre sobre LibSQL/SQLite local. La integración está registrada en `astro.config.mjs:26` junto con `auth-astro`.

**Archivos clave:**

| Archivo | Rol |
| --- | --- |
| `db/config.ts` | Tablas `Role`, `User`, `Product`, `ProductImage` |
| `db/seed.ts` | Roles, usuarios y catálogo (batch) |
| `db/seed-data.ts` | Material del curso: productos Tesla shop para el seed |
| `auth.config.ts` | Login con credenciales y Google lee/escribe `User` |
| `src/actions/auth/register.action.ts` | Alta de usuarios vía action |
| `src/actions/products/get-products-by-page.action.ts` | Listado paginado con **raw SQL** (`sql` + `db.run`) |

## Esquema (`db/config.ts`)

- **`Role`:** `id` (PK texto), `name`.
- **`User`:** `id` (PK, unique), `name`, `email` (unique), `password` (hash), `createdAt` (default `new Date()`), `role` → FK a `Role.id`.
- **`Product`:** catálogo (precio, `slug` unique, `sizes`/`tags` como texto, `user` → FK `User.id`).
- **`ProductImage`:** `productId` → FK `Product.id`, campo `image` (nombre de archivo en `public/images/products/`).

Las referencias entre tablas se declaran con `column.text({ references: () => Role.columns.id })` (o la tabla correspondiente).

## Seed (`db/seed.ts`)

1. Inserta roles `admin` y `user`.
2. Crea John Doe (`john.doe@google.com`, rol admin) y Jane Doe (`jane.doe@google.com`, rol user).
3. Las contraseñas se guardan con `bcrypt.hashSync("123456")` — mismo criterio que usará `authorize` en Auth.js.
4. Carga productos e imágenes con **`db.batch`** desde `seed-data.ts` (clase 14-05). Ver `references/astro-db-batch-transactions.md`.

Comandos habituales (ver docs): `astro db push` para aplicar esquema; el seed se ejecuta según la guía de Astro DB del proyecto.

## Consultas en el código

### Query builder (`select` / `insert`)

Patrón habitual en auth, seed (fuera del batch de productos) y escrituras:

```ts
import { db, eq, User } from "astro:db";

const [user] = await db.select().from(User).where(eq(User.email, email));
await db.insert(User).values({ ... });
```

`eq` viene de `astro:db` (no de Drizzle directo en imports del app, aunque la API sea similar).

### Batch (`db.batch`)

Muchos `insert` relacionados en una transacción. Ver `references/astro-db-batch-transactions.md` y `db/seed.ts` (catálogo).

### Raw queries (`sql` + `db.run`)

**Raw SQL:** cuando el query builder no alcanza (agregaciones, subconsultas, dialecto SQLite como `GROUP_CONCAT`, etc.). En este repo solo está en **`get-products-by-page.action.ts`** (clase *Actions: obtener productos por página* / *Astro DB — Raw Queries*).

1. Importar `sql` y las tablas del esquema: `import { db, sql, Product, ProductImage } from "astro:db"`.
2. Armar la consulta con el **tagged template** `` sql`...` ``. Los placeholders `${Product}` y `${ProductImage}` son referencias a tablas definidas en `db/config.ts`, no strings concatenados a mano.
3. Ejecutar con `await db.run(productsQuery)` y leer filas en `{ rows }`.

```ts
const productsQuery = sql`
    select a.*,
    ( select GROUP_CONCAT(image,',') from
        ( select * from ${ProductImage} where productId = a.id limit 2 )
    ) as images
    from ${Product} a
    LIMIT ${limit} OFFSET ${offset};
`;

const { rows } = await db.run(productsQuery);
```

El handler mapea cada fila a `ProductWithImages` (campo `images` como string separado por comas). En el mismo archivo hay **referencias comentadas**: `innerJoin` con query builder y variante SQL con `INNER JOIN` en la subconsulta (comparar con la subconsulta correlacionada activa).

Documentación oficial: [Astro DB — Raw SQL queries](https://docs.astro.build/en/guides/astro-db/#raw-sql-queries).

## Cargar el carrito con `innerJoin` e `inArray`

El carrito guarda solo `productId`, `size` y `quantity`, así que el action `loadProductsFromCart`
completa los datos con una sola consulta:

```ts
const productIds = cart.map((item) => item.productId);

const dbProducts = await db
    .select()
    .from(Product)
    .innerJoin(ProductImage, eq(Product.id, ProductImage.productId))
    .where(inArray(Product.id, productIds));
```

- `inArray` genera `WHERE id IN (...)`: una consulta para todo el carrito, nunca una por producto.
- `innerJoin` trae la **primera** imagen de cada producto; por eso un producto sin fila en `ProductImage`
  desaparece del resultado. Con `leftJoin` sobreviviría sin imagen.
- El resultado es una fila por producto (`{ Product, ProductImage }`), **no** una por ítem del carrito.

Por eso el mapeo final itera `cart` y busca la fila con `find`, y no al revés:

```ts
const products = cart.map((item) => {
    const dbProduct = dbProducts.find((p) => p.Product.id === item.productId);
    if (!dbProduct) throw new Error(`Product with id ${item.productId} not found`);
    //  título, precio, slug, talla, cantidad e imagen con PUBLIC_URL
});
```

El mismo producto puede estar tres veces en el carrito (tallas distintas) y en la base de datos hay
**una** fila; iterar `dbProducts` colapsaría esos ítems y perdería la talla.

## Turso (remoto, clase 16-17)

Astro recomienda hospedar Astro DB en [Turso](https://turso.tech/). En este proyecto:

1. CLI: `turso db create astro-store`
2. URL: `turso db show astro-store --url` → `ASTRO_DB_REMOTE_URL`
3. Token: `turso db tokens create astro-store` → `ASTRO_DB_APP_TOKEN`
4. Esquema: `pnpm astro db push --remote`

Las variables van en `.env` **sin** prefijo `PUBLIC_`. El desarrollo local sigue usando SQLite emulado; Turso entra con `--remote` (push, build, seed remoto en 16-18).

Panel: [astro-store en Turso](https://app.turso.tech/antonicut/databases/astro-store).

## Dump inicial (clase 16-18)

El dump del curso vive en `db/export.sql`. En la exportación original `User` iba antes que `Role` y fallaba el FK; el archivo del repo ya tiene **Role → User → Product → ProductImage**.

Carga (desde la raíz del proyecto, una sola vez):

```bash
turso db shell astro-store < db/export.sql
```

Equivalente al `.read export.sql` del shell interactivo de la clase. Conteos esperados: 2 roles, 2 usuarios, 52 productos, 104 imágenes. No uses el seed de Astro en cada deploy remoto: pisaría o chocaría con datos ya cargados.

## Notas

- Las contraseñas **nunca** deben salir de la capa de persistencia hacia la sesión: `auth.config.ts` hace `const { password: _password, ...rest } = user` antes de devolver el usuario a Auth.js.
- El registro en `register.action.ts` hashea con `bcrypt.hash` (cost 10) y asigna `role: "user"` por defecto.
- Usuarios creados por Google reciben un hash aleatorio en `password` porque el esquema lo exige; el login real para ellos es el proveedor OAuth.

## Referencias

- [Guía Astro DB](https://docs.astro.build/en/guides/astro-db/)
- [Referencia: astro:db](https://docs.astro.build/en/reference/modules/astro-db/)
- Batch transactions en este repo: `references/astro-db-batch-transactions.md`
- Raw SQL en este repo: `src/actions/products/get-products-by-page.action.ts`