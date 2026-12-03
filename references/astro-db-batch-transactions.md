# Astro DB — Batch Transactions

## Qué es

**Batch transaction (transacción por lote):** varias operaciones de escritura (`insert`, `update`, `delete`) que Astro DB ejecuta en **una sola transacción**. Si **cualquiera** falla, se hace **rollback** de todas; si todas terminan bien, un **commit** único.

En código: `await db.batch([...])`, pasando un arreglo de consultas construidas con la misma API que usás suelto (`db.insert(Table).values(...)`, etc.).

Documentación oficial: [Astro DB — Batch transactions](https://docs.astro.build/en/guides/astro-db/#batch-transactions).

## Cuándo usarlo

| Caso | Motivo |
| --- | --- |
| Seed con tablas relacionadas | Un producto + N imágenes deben persistirse juntos o no persistirse |
| Varias escrituras dependientes | Evitar datos huérfanos si falla el segundo `insert` |
| Muchos `insert` en dev | Menos round-trips que `await` en cadena sin transacción |

## Patrón en este proyecto (`db/seed.ts`, clase 14-05)

1. Roles y usuarios se insertan con `await db.insert(...)` aparte (no van en el batch del catálogo).
2. Se recorre `seedProducts` desde `db/seed-data.ts`.
3. Por cada producto se arma el objeto alineado al esquema (`sizes` / `tags` como texto con `.join(",")`, `user: johnDoe.id`).
4. Se **encolan** operaciones:
   - `queries.push(db.insert(Product).values(product))`
   - Por cada imagen: `queries.push(db.insert(ProductImage).values(image))`
5. Si `queries.length === 0`, se sale sin llamar a `batch`.
6. Se ejecuta: `await db.batch([queries[0], ...queries.slice(1)])`.

Ese último detalle del spread es por **TypeScript**: `db.batch` tipa el argumento como tupla **no vacía** `[BatchItem, ...BatchItem[]]`, no como `BatchItem[]`. Construir el array en un `forEach` deja un `T[]`; el primer elemento explícito + resto satisface el tipo sin casts dudosos.

## Tipado útil

```ts
type SeedBatchQuery = Parameters<typeof db.batch>[0][number];

const queries: SeedBatchQuery[] = [];
// ... push inserts ...

if (queries.length === 0) {
    return;
}

await db.batch([queries[0], ...queries.slice(1)]);
```

En el curso a veces usan `any[]` para el arreglo intermedio; aquí preferimos el tipo del elemento del batch.

## Comportamiento en desarrollo

- Cada reinicio del dev puede **volver a ejecutar el seed**; los UUID de productos cambian (relevante si tenés cookies o ids guardados en el navegador).
- Tras el batch, podés inspeccionar `.astro/content.db` (tablas `Product`, `ProductImage`).

## Relación con otras guías

- Esquema `Product` / `ProductImage`: `references/astro-db.md`
- Seed completo y consultas: misma guía

## Referencias

- [Guía Astro DB](https://docs.astro.build/en/guides/astro-db/)
- [Batch transactions (ancla)](https://docs.astro.build/en/guides/astro-db/#batch-transactions)