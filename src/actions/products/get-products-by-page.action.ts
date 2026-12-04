/*
    *  ------------------------------------------------------------------------------------------------------  *
    *  -----  get-products-by-page.action.ts  --  /src/actions/products/get-products-by-page.action.ts  -----  *
    *  ------------------------------------------------------------------------------------------------------  *
 */

import type { ProductWithImages } from "@/src/interfaces/product-with-images.interface";


import { defineAction } from "astro:actions";


import { z } from "astro/zod";


import { count, db, eq, Product, ProductImage, sql } from "astro:db";


/**
 * ------------------------------------
 * -----  `getProductsByPage {}`  -----
 * ------------------------------------
 * - Devuelve productos paginados con hasta dos imágenes por fila.
 */
export const getProductsByPage = defineAction({

    accept: "json",

    //  -----  validar página y cantidad por página  -----
    input: z.object({
        /** - `número de página (1-based)` */
        page: z.number().optional().default(1),

        /** - `productos por página` */
        limit: z.number().optional().default(12),
    }),

    //  -----  consultar total, aplicar offset y agrupar imágenes  -----
    handler: async ({ page, limit }) => {

        //  -----  normalizar página inválida  -----
        page = page <= 0 ? 1 : page;

        //  -----  contar registros totales  -----
        const [totalRecords] = await db
            .select({ count: count() })
            .from(Product);

        /** - `total de páginas disponibles` */
        const totalPages = Math.ceil(totalRecords.count / limit);

        //  -----  devolver vacío si la página no existe  -----
        if (page > totalPages) {
            return {
                products: [] as ProductWithImages[],
                totalPages: totalPages,
            };
        }

        //  -----  referencia: innerJoin (una fila por imagen; sin GROUP BY duplica productos)  -----
        // const products = await db
        //     .select()
        //     .from(Product)
        //     .innerJoin(ProductImage, eq(Product.id, ProductImage.productId))
        //     .limit(limit)
        //     .offset((page - 1) * limit);

        /** - `SQL con subconsulta que concatena hasta 2 imágenes` */
        const productsQuery = sql`
            select a.*,
            ( select GROUP_CONCAT(image,',') from 
                ( select * from ${ProductImage} where productId = a.id limit 2 )
            ) as images
            from ${Product} a
            LIMIT ${limit} OFFSET ${(page - 1) * limit};
        `;

        //  -----  ejecutar la consulta  -----
        const { rows } = await db.run(productsQuery);

        //*  -----  mapear filas y placeholder de imagen  -----

        /** - `productos con imágenes` */
        const products = rows.map((product) => {

            return {
                ...product,
                images: product.images ? product.images : "no-image.png",
            };

        }) as unknown as ProductWithImages[];

        //  -----  devolver listado y total de páginas  -----
        return {
            products: products,
            totalPages: totalPages,
        };

    },

});
