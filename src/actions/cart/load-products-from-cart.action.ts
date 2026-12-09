/*
    *  ------------------------------------------------------------------------------------------  *
    *  -----  load-products-from-cart.action.ts  --  /src/actions/cart/load-products-from-cart.action.ts  -----  *
    *  ------------------------------------------------------------------------------------------  *
 */

import { createLogger } from "@antonydevtech/dev-logger";
import { defineAction } from "astro:actions";
import type { CartItem } from "@/src/interfaces/cart-item";


/** - `logger de la acción` */
const log = createLogger({
    scope: "loadProductsFromCart",
});

/**
 * ------------------------------------------------
 * -----  `loadProductsFromCart {}`  -----
 * ------------------------------------------------
 * - Devuelve el carrito guardado en la cookie `cart`.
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
        } catch {
            //  -----  tratar una cookie corrupta como carrito vacío  -----
            cart = [];
        }

        //log  -----  registrar cuántos productos trae la cookie  -----
        //log.info("productos en la cookie => ", cart.length);
        //log  --------------------------------------------------------

        //  -----  sin productos no hace falta consultar la base de datos  -----
        if (cart.length === 0)
            //  -----  devolver el carrito vacío  -----
            return cart;

        //  TODO  -----  la clase 15-08 carga aquí el producto, el precio y las imágenes desde la base de datos  -----

        //  -----  devolver el carrito leído de la cookie  -----
        return cart;

    },

});
