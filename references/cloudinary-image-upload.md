# Cloudinary — carga de imágenes

## Qué resuelve

Las imágenes de producto no viven en el repositorio: se suben a un servicio externo y en la base solo se guarda su URL. En este proyecto el servicio es **Cloudinary**, pero el código lo trata como un detalle reemplazable.

**Pieza principal:** `src/utils/image-upload.ts` — clase `ImageUpload` con el método estático `upload(file: File): Promise<string>`.

## Patrón adaptador

El archivo se llama `image-upload.ts`, no `cloudinary.ts`. La clase expone una sola operación —subir un archivo y devolver su URL— para que cambiar de servicio (Firebase, S3, un bucket propio) sea reescribir ese archivo y no tocar las actions.

```ts
static async upload(file: File): Promise<string> {
    // ...
    return response.secure_url;
}
```

## SDK

```bash
pnpm add cloudinary
```

El paquete está escrito en TypeScript, así que no necesita `@types/cloudinary`. Se importa como `v2`:

```ts
import { v2 as cloudinary } from "cloudinary";
```

## Configuración

`cloudinary.config()` se ejecuta una vez al importar el módulo, con las tres variables del servidor:

| Variable | Para qué |
| -------- | -------- |
| `CLOUDINARY_CLOUD_NAME` | Nombre de la nube |
| `CLOUDINARY_API_KEY` | Llave pública de la cuenta |
| `CLOUDINARY_API_SECRET` | Secreto de la cuenta |

Ninguna lleva el prefijo `PUBLIC_`, así que **no llegan al cliente**. Si `ImageUpload` se importara desde un `<script>` del navegador, las tres variables llegarían como `undefined` y la carga fallaría: es un módulo de servidor y solo debe usarse desde una action o desde el frontmatter de una página.

`secure: true` hace que las URLs devueltas sean `https`.

## De `File` a data URI

`cloudinary.uploader.upload()` no acepta un `File`: pide una ruta, una URL remota, un stream o un data URI. La conversión es de tres pasos:

1. `await file.arrayBuffer()` → contenido binario.
2. `Buffer.from(buffer).toString("base64")` → texto base64.
3. `` `data:image/${imageType};base64,${base64Image}` `` → data URI, con `imageType` tomado de `file.type.split("/")[1]` (`image/png` deja `png`).

## Respuesta

`uploader.upload()` devuelve un objeto con `public_id`, `secure_url`, `width`, `height`, `format` y `bytes`. Lo que se guarda en la base es **`secure_url`**; `public_id` es lo que se necesitaría para borrar o transformar el asset más adelante.

## Uso en la action

`createUpdateProduct` sube las imágenes en paralelo y graba producto e imágenes en un solo `db.batch`.

1. Se descartan los archivos de 0 bytes (el input vacío manda un `File` vacío).
2. `Promise.all` sobre un `map` lanza todas las subidas a la vez: con 3 imágenes, las 3 empiezan juntas en vez de esperarse una detrás de otra.
3. Las `secure_url` resueltas se encolan como filas de `ProductImage`.
4. `db.batch` graba producto + imágenes en una transacción: o entra todo, o no entra nada.

```ts
const urls = await Promise.all(files.map((file) => ImageUpload.upload(file)));

const queries: ProductBatchQuery[] = [];
queries.push(db.insert(Product).values(product));
secureUrls.forEach((imageUrl) => {
    queries.push(db.insert(ProductImage).values(imageObj));
});
await db.batch([queries[0], ...queries.slice(1)]);
```

## Tipado del lote

El curso usa `any[]` porque no encontraba el tipo. Acá se deriva del propio `db.batch`, sin `any`:

```ts
type ProductBatchQuery = Parameters<typeof db.batch>[0][number];
```

`db.batch` tipa el argumento como tupla **no vacía** `[BatchItem, ...BatchItem[]]`, no como `BatchItem[]`. Por eso se arma el arreglo y se pasa `[queries[0], ...queries.slice(1)]`: el primer elemento explícito satisface el tipo sin casts. Es el mismo patrón del seed (ver `references/astro-db-batch-transactions.md`).

## Orden de las operaciones

Subir primero y grabar después es deliberado: si una subida falla, `Promise.all` rechaza y el `catch` devuelve el error **antes** de tocar la base. No quedan filas de imagen apuntando a URLs que nunca existieron.

El caso inverso — la base falla después de subir — sí deja las imágenes huérfanas en Cloudinary, porque borrarlas exigiría `public_id` y una llamada extra. Es aceptable: se limpian desde la Media Library.

## Referencias

- [Cloudinary Node.js SDK](https://cloudinary.com/documentation/node_integration)
- [Upload API](https://cloudinary.com/documentation/image_upload_api_reference)
