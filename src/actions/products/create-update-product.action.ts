/*
    *  --------------------------------------------------------------------------------------------------------  *
    *  -----  create-update-product.action.ts  --  /src/actions/products/create-update-product.action.ts  -----  *
    *  --------------------------------------------------------------------------------------------------------  *
 */

import { createLogger } from "@antonydevtech/dev-logger";
import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";
import { db, eq, Product, ProductImage } from "astro:db";
import { getSession } from "auth-astro/server";
import { v4 as UUID } from "uuid";
import { ImageUpload } from "@/src/utils/image-upload";


/** - `logger de la acción` */
const log = createLogger({
    scope: "createUpdateProduct",
});

/** - `peso máximo de cada imagen: 5 MB` */
const MAX_FILE_SIZE = 5_000_000;

/** - `tipos mime que acepta la carga` */
const ACCEPTED_IMAGE_TYPES = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/avif",
    "image/gif",
    "image/svg+xml",
];

/**
 * --------------------------------------
 * -----  `createUpdateProduct {}`  -----
 * --------------------------------------
 * - Crea un producto si el formulario no trae id, y si lo trae lo actualiza.
 */
export const createUpdateProduct = defineAction({

    accept: "form",

    //  -----  validar el formulario y las imágenes que vengan en imageFiles  -----
    input: z.object({
        /** - `identificador del producto, ausente al crear` */
        id: z.string().optional(),

        /** - `descripción del producto` */
        description: z.string(),

        /** - `género: men, women, kid, unisex` */
        gender: z.string(),

        /** - `precio en dólares` */
        price: z.number(),

        /** - `tallas separadas por coma` */
        sizes: z.string(),

        /** - `slug de la URL` */
        slug: z.string(),

        /** - `unidades en inventario` */
        stock: z.number(),

        /** - `etiquetas separadas por coma` */
        tags: z.string(),

        /** - `nombre del producto` */
        title: z.string(),

        /** - `tipo: shirts, pants, hoodies, hats` */
        type: z.string(),

        /** - `imágenes del input imageFiles; el input vacío manda un archivo de 0 bytes` */
        imageFiles: z
            .array(
                z
                    .instanceof(File)
                    .refine(
                        (file) => file.size <= MAX_FILE_SIZE,
                        "La imagen no puede superar 5 MB",
                    )
                    .refine(
                        (file) => {

                            //  -----  un input vacío manda un archivo de 0 bytes  -----
                            if (file.size === 0)
                                //  -----  dejarlo pasar para no romper el guardado sin imágenes  -----
                                return true;

                            //  -----  aceptar solo los tipos de la lista  -----
                            return ACCEPTED_IMAGE_TYPES.includes(file.type);

                        },
                        `Solo se aceptan: ${ACCEPTED_IMAGE_TYPES.join(", ")}`,
                    ),
            )
            .optional(),
    }),

    //  -----  identificar al usuario y actualizar el producto  -----
    handler: async (form, context) => {

        /** - `sesión de auth.js en esta request` */
        const session = await getSession(context.request);

        /** - `usuario de la sesión, si existe` */
        const user = session?.user;

        //  -----  sin usuario no hay quién autorice el cambio  -----
        if (!user) {
            //  -----  cortar la acción  -----
            throw new Error("Unauthorized");
        }

        //log  -----  ver el usuario que toca el producto  -----
        log.info("usuario => ", user);
        //log  -------------------------------------------------

        /** - `id del formulario, imágenes aparte, y el resto de campos` */
        const { id: formId, imageFiles, ...rest } = form;

        /** - `id del producto: el del formulario o uno nuevo cuando el campo viene vacío` */
        const id = formId || UUID();

        //log  -----  ver las imágenes que llegaron, sin meterlas en la fila  -----
        log.info("imageFiles => ", imageFiles);
        //log  ---------------------------------------------------------------

        //  -----  dejar el slug en minúsculas, sin espacios  -----
        rest.slug = rest.slug.toLowerCase().replaceAll(" ", "-").trim();

        /** - `producto listo para la base, con el usuario de la sesión` */
        const product = {
            id,
            user: user.id!,
            ...rest,
        };

        //log  -----  ver el producto antes de grabarlo  -----
        log.info("producto => ", product);
        //log  ----------------------------------------------

        //*  -----  crear o actualizar el producto  -----

        //  -----  intentar subir las imágenes y grabar la fila  -----
        try {

            /** - `urls seguras de las imágenes ya subidas` */
            const secureUrls: string[] = [];

            /** - `archivos reales del formulario, sin el archivo vacío del input` */
            const files = (imageFiles ?? []).filter((file) => file.size > 0);

            //  -----  subir todas las imágenes a la vez, no una detrás de otra  -----
            if (files.length > 0) {
                //log  -----  registrar cuántas imágenes se van a subir  -----
                log.info("imágenes a subir => ", files.length);
                //log  ---------------------------------------------------

                /** - `urls que resuelven todas las subidas de las imágenes en paralelo` */
                const urls = await Promise.all(
                    files.map((file) => ImageUpload.upload(file)),
                );

                //  -----  acumular las urls para encolarlas en el lote  -----
                secureUrls.push(...urls);
            }

            /** - `una operación encolada; db.batch exige al menos una` */
            type ProductBatchQuery = Parameters<typeof db.batch>[0][number];

            /** - `operaciones del lote: el producto y sus imágenes` */
            const queries: ProductBatchQuery[] = [];

            //  -----  sin id en el formulario, el producto es nuevo  -----
            if (!formId) {
                //log  -----  registrar el alta  -----
                log.info("crear producto => ", product.slug);
                //log  --------------------------------

                //  -----  encolar la inserción del producto  -----
                queries.push(db.insert(Product).values(product));
            }
            //  -----  con id, actualizar la fila que ya existe  -----
            else {
                //log  -----  registrar la actualización  -----
                log.info("actualizar producto => ", product.slug);
                //log  ----------------------------------------

                //  -----  encolar la actualización del producto  -----
                queries.push(
                    db.update(Product).set(product).where(eq(Product.id, id)),
                );
            }

            //  -----  encolar una fila de imagen por cada url subida  -----
            secureUrls.forEach((imageUrl) => {

                /** - `fila ProductImage enlazada al producto` */
                const imageObj = {
                    id: UUID(),
                    image: imageUrl,
                    productId: product.id,
                };

                //  -----  añadir la inserción de la imagen al lote  -----
                queries.push(db.insert(ProductImage).values(imageObj));

            });

            //log  -----  registrar cuántas operaciones van en el lote  -----
            log.info("operaciones en el lote => ", queries.length);
            //log  -----------------------------------------------------

            //  -----  grabar producto e imágenes en una sola transacción  -----
            await db.batch([queries[0], ...queries.slice(1)]);
        }

        catch (error) {

            //  -----  si falló la subida o la base, avisar  -----
            //  -----  si la subida o la base fallan, devolver el error  -----
            /** - `mensaje que verá el formulario` */
            const message =
                error instanceof Error
                    ? error.message
                    : "No se pudo grabar el producto";

            //  -----  avisar que no se pudo grabar  -----
            throw new ActionError({
                code: "BAD_REQUEST",
                message,
            });
        }

        //  -----  devolver el producto actualizado  -----
        return product;

    },

});
