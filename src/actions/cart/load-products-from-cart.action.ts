/*
    *  ------------------------------------------------------------------------------------------  *
    *  -----  load-products-from-cart.action.ts  --  /src/actions/cart/load-products-from-cart.action.ts  -----  *
    *  ------------------------------------------------------------------------------------------  *
 */

import { createLogger } from "@antonydevtech/dev-logger";
import { defineAction } from "astro:actions";
import { db, eq, inArray, Product, ProductImage } from "astro:db";
import type { CartItem } from "@/src/interfaces/cart-item";


/** - `logger de la acción` */
const log = createLogger({
    scope: "loadProductsFromCart",
});

/**
 * --------------------------------------------------------
 * -----  `loadProductsFromCart = defineAction({ {}`  -----
 * --------------------------------------------------------
 * - Devuelve los productos del carrito con su título, precio e imagen.
 * - No recibe argumentos: la cookie viaja en el contexto del action.
 */
export const loadProductsFromCart = defineAction({

    accept: "json",

    //  -----  leer el carrito desde las cookies del contexto  -----
    handler: async (_input, context) => {

        //  -----  obtener las cookies del contexto  -----
        const { cookies } = context;

        //log  -----  ver contexto y cookies  -----
        //log.info("contexto => ", context);
        //log.info("cookies => ", cookies);
        //log  ------------------------------------

        /** - `valor crudo de la cookie del carrito` */
        const rawCart = context.cookies.get("cart")?.value ?? "";

        /** - `productos guardados en el carrito` */
        let cart: CartItem[] = [];

        //  -----  deserializar la cookie sin romper el action si está corrupta  -----
        try {

            //  -----  convertir el texto de la cookie en productos  -----
            cart = rawCart ? JSON.parse(rawCart) : [];
        }

        catch {

            //  -----  si falló la deserialización, avisar  -----
            //  -----  tratar una cookie corrupta como carrito vacío  -----
            cart = [];
        }

        //log  -----  registrar cuántos productos trae la cookie  -----
        //log.info("productos en la cookie => ", cart.length);
        //log  --------------------------------------------------------

        //  -----  sin productos no hace falta consultar la base de datos  -----
        if (cart.length === 0)
            //  -----  devolver un carrito vacío  -----
            return [];

        /** - `identificadores de los productos pedidos` */
        const productIds = cart.map((item) => item.productId);

        /** - `productos de la base de datos con su primera imagen` */
        const dbProducts = await db
            .select()
            .from(Product)
            .innerJoin(ProductImage, eq(Product.id, ProductImage.productId))
            .where(inArray(Product.id, productIds));

        //  -----  armar el carrito que consume la pantalla  -----
        const products = cart.map((item) => {

            /** - `fila de la base de datos que corresponde al ítem` */
            const dbProduct = dbProducts.find(
                (product) => product.Product.id === item.productId,
            );

            //  -----  cortar el carrito si pide un producto inexistente  -----
            if (!dbProduct)
                //  -----  avisar que el producto no existe  -----
                throw new Error(`Product with id ${item.productId} not found`);

            /** - `título, precio y slug del producto` */
            const { title, price, slug } = dbProduct.Product;

            /** - `nombre de archivo de la primera imagen` */
            const image = dbProduct.ProductImage.image;

            //  -----  devolver el ítem con los datos que pinta la pantalla  -----
            return {
                productId: item.productId,
                title,
                size: item.size,
                quantity: item.quantity,
                image: image.startsWith("http")
                    ? image
                    : `${import.meta.env.PUBLIC_URL}/images/products/${image}`,
                price,
                slug,
            };

        });

        //  -----  devolver los productos del carrito  -----
        return products;

    },

});
