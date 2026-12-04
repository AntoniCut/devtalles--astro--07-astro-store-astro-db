/*
    *  ----------------------------------------------------------------------------------------------------  *
    *  -----  get-product-by-slug.action.ts  --  /src/actions/products/get-product-by-slug.action.ts  -----  *
    *  ----------------------------------------------------------------------------------------------------  *
 */


import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";
import { db, eq, Product, ProductImage } from "astro:db";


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
