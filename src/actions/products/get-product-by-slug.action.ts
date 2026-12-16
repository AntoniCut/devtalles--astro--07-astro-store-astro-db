/*
    *  ----------------------------------------------------------------------------------------------------  *
    *  -----  get-product-by-slug.action.ts  --  /src/actions/products/get-product-by-slug.action.ts  -----  *
    *  ----------------------------------------------------------------------------------------------------  *
 */

import { createLogger } from "@antonydevtech/dev-logger";
import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";
import { db, eq, Product, ProductImage } from "astro:db";


/** - `logger de la acción` */
const log = createLogger({
    scope: "getProductBySlug",
});

/**
 * ------------------------------------------
 * -----  `getProductBySlug {}`  -----
 * ------------------------------------------
 * - Devuelve un producto y sus imágenes a partir de su slug.
 */
export const getProductBySlug = defineAction({

    accept: "json",

    //  -----  validar el slug recibido  -----
    input: z.string(),

    //  -----  buscar el producto y sus imágenes  -----
    handler: async (slug) => {

        //  -----  el slug new abre la ficha vacía para crear  -----
        if (slug === "new") {
            
            //log  -----  registrar la ficha de alta  -----
            log.info("ficha nueva");
            //log  ---------------------------------------

            /**
             * -----------------------------
             * -----  `newProduct {}`  -----
             * -----------------------------
             * - `producto vacío para el formulario de alta`
             */
            const newProduct = {
                /** - `sin id: el action lo crea al guardar` */
                id: "",

                /** - `descripción de prueba` */
                description: "Nueva descripción",

                /** - `género por defecto` */
                gender: "men",

                /** - `precio de prueba` */
                price: 100,

                /** - `tallas de prueba, separadas por coma` */
                sizes: "XS, S, M",

                /** - `slug de prueba` */
                slug: "nuevo-producto",

                /** - `inventario de prueba` */
                stock: 5,

                /** - `etiquetas de prueba` */
                tags: "shirt, men",

                /** - `título de prueba` */
                title: "Nuevo Producto",

                /** - `tipo por defecto` */
                type: "shirts",

                /** - `el usuario lo pone la sesión al guardar` */
                user: "",
            };

            //  -----  devolver el borrador sin imágenes  -----
            return {
                product: newProduct,
                images: [],
            };
        }

        //  -----  buscar el producto por su slug  -----
        const [product] = await db
            .select()
            .from(Product)
            .where(eq(Product.slug, slug));

        //  -----  avisar si el producto no existe  -----
        if (!product) {
            //  -----  lanzar el error de producto no encontrado  -----
            throw new ActionError({
                code: "NOT_FOUND",
                message: `Producto no encontrado: ${slug}`,
            });
        }

        /** - `imágenes del producto obtenidas de la base de datos` */
        const images = await db
            .select()
            .from(ProductImage)
            .where(eq(ProductImage.productId, product.id));

        //  -----  devolver el producto con sus imágenes  -----
        return {
            product,
            images,
        };

    },

});
