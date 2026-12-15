/*
    *  --------------------------------------------------------------------------------------------------------  *
    *  -----  create-update-product.action.ts  --  /src/actions/products/create-update-product.action.ts  -----  *
    *  --------------------------------------------------------------------------------------------------------  *
 */

import { createLogger } from "@antonydevtech/dev-logger";
import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";
import { db, eq, Product } from "astro:db";
import { getSession } from "auth-astro/server";
import { v4 as UUID } from "uuid";


/** - `logger de la acción` */
const log = createLogger({
    scope: "createUpdateProduct",
});

/**
 * --------------------------------------
 * -----  `createUpdateProduct {}`  -----
 * --------------------------------------
 * - Actualiza un producto a partir del formulario de mantenimiento.
 * - El id es opcional porque la creación, en la clase siguiente, todavía no lo tiene.
 */
export const createUpdateProduct = defineAction({

    accept: "form",

    //  -----  validar el formulario; la imagen queda para después  -----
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

        // TODO: Imagen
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

        /** - `id del formulario, o uno nuevo si todavía no existe` */
        const { id = UUID(), ...rest } = form;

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

        //  -----  intentar actualizar la fila  -----
        try {
            
            //  -----  actualizar el producto por su id  -----
            await db.update(Product).set(product).where(eq(Product.id, id));

        } 
        
        //  -----  si la base rechaza el cambio, devolver el error  -----
        catch (error) {
                        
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
