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

`createUpdateProduct` recorre `imageFiles` dentro del `try` que envuelve la escritura en la base. Un input de archivo vacío manda un `File` de 0 bytes, así que se salta con `if (imageFile.size <= 0) continue`.

```ts
for (const imageFile of imageFiles ?? []) {
    if (imageFile.size <= 0) continue;

    const url = await ImageUpload.upload(imageFile);
}
```

## Pendiente (clase 16-12)

- Las URLs se registran en el log pero todavía no se insertan como filas de `ProductImage`.
- Las subidas son secuenciales: con varias imágenes conviene `Promise.all` sobre un `map` y encolar las inserciones en un `db.batch` para que producto e imágenes se graben juntos (ver `references/astro-db-batch-transactions.md`).

## Referencias

- [Cloudinary Node.js SDK](https://cloudinary.com/documentation/node_integration)
- [Upload API](https://cloudinary.com/documentation/image_upload_api_reference)
