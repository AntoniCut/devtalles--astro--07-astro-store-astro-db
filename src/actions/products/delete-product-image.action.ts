/*
    *  ------------------------------------------------------------------------------------------------------  *
    *  -----  delete-product-image.action.ts  --  /src/actions/products/delete-product-image.action.ts  -----  *
    *  ------------------------------------------------------------------------------------------------------  *
 */

import { createLogger } from "@antonydevtech/dev-logger";
import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import { db, eq, ProductImage } from "astro:db";
import { getSession } from "auth-astro/server";
import { ImageUpload } from "@/src/utils/image-upload";


/** - `logger de la acción` */
const log = createLogger({
    scope: "deleteProductImage",
});

/**
 * ---------------------------------------
 * -----  `deleteProductImage {}`  -----
 * ---------------------------------------
 * - Elimina una imagen del producto en la base y, si es remota, también en Cloudinary.
 */
export const deleteProductImage = defineAction({

    accept: "json",

    //  -----  validar el id de la fila ProductImage  -----
    input: z.string(),

    //  -----  autorizar, borrar en la base y en cloudinary si aplica  -----
    handler: async (imageId, { request }) => {

        /** - `sesión de auth.js en esta request` */
        const session = await getSession(request);

        /** - `usuario de la sesión, si existe` */
        const user = session?.user;

        //  -----  sin usuario no hay quién autorice el borrado  -----
        if (!user) {
            //  -----  cortar la acción  -----
            throw new Error("Unauthorized");
        }

        //log  -----  ver el usuario que borra la imagen  -----
        log.info("usuario => ", user);
        //log  ---------------------------------------------

        /** - `fila ProductImage buscada por id` */
        const [productImage] = await db
            .select()
            .from(ProductImage)
            .where(eq(ProductImage.id, imageId));

        //  -----  avisar si la imagen no existe  -----
        if (!productImage) {
            //  -----  lanzar el error de imagen no encontrada  -----
            throw new Error(`image with id ${imageId} not found`);
        }

        //log  -----  ver la imagen que se va a borrar  -----
        log.info("productImage => ", productImage);
        //log  -------------------------------------------

        //  -----  si la url es remota, borrar también en cloudinary  -----
        if (productImage.image.includes("http")) {
            //  -----  eliminar el asset remoto con la url de cloudinary  -----
            await ImageUpload.delete(productImage.image);
        }

        /** - `resultado del delete en la base` */
        const deleted = await db
            .delete(ProductImage)
            .where(eq(ProductImage.id, productImage.id));

        //log  -----  ver cuántas filas se afectaron  -----
        log.info("deleted => ", deleted);
        //log  -----------------------------------------

        //  -----  confirmar que la eliminación terminó  -----
        return {
            ok: true,
        };

    },

});
