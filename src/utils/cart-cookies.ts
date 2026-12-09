/*
    *  -------------------------------------------------------------  *
    *  -----  cart-cookies.ts  --  /src/utils/cart-cookies.ts  -----  *
    *  -------------------------------------------------------------  *
 */

import Cookies from "js-cookie";
import type { CartItem } from "@/src/interfaces/cart-item";


/**
 * ---------------------------------------
 * -----  class `CartCookiesClient`  -----
 * ---------------------------------------
 * `@class`
 *  - `adaptador del carrito de compras para las cookies del navegador` */
export class CartCookiesClient {
    
    /**
     * -------------------------------------
     * -----  `getCart(): CartItem[]`  -----
     * -------------------------------------
     * - Lee y deserializa el carrito almacenado en las cookies.
     */
    static getCart(): CartItem[] {

        //  -----  devolver el carrito o un arreglo vacío si no existe la cookie  -----
        return JSON.parse(Cookies.get("cart") ?? "[]");

    }



    /**
     * -------------------------------------------------------
     * -----  `addItem(cartItem: CartItem): CartItem[]`  -----
     * -------------------------------------------------------
     * - Agrega un producto o acumula su cantidad si ya existe con la misma talla.
     */
    static addItem(cartItem: CartItem): CartItem[] {

        /** - `carrito actual leído desde las cookies` */
        const cart = CartCookiesClient.getCart();

        /** - `entrada existente con el mismo producto y talla` */
        const itemInCart = cart.find(
            (item) =>
                item.productId === cartItem.productId &&
                item.size === cartItem.size,
        );

        //  -----  si el producto y la talla ya existen, acumular la cantidad  -----
        if (itemInCart) {
            //  -----  incrementar la cantidad de la entrada existente  -----
            itemInCart.quantity += cartItem.quantity;
        }
        //  -----  si la combinación no existe, crear una entrada nueva  -----
        else {
            //  -----  agregar el producto al carrito  -----
            cart.push(cartItem);
        }

        //  -----  guardar el carrito serializado en las cookies  -----
        Cookies.set("cart", JSON.stringify(cart));

        //  -----  devolver el carrito actualizado  -----
        return cart;

    }



    /**
     * -----------------------------------------------------------------------
     * -----  `removeItem(productId: string, size: string): CartItem[]`  -----
     * -----------------------------------------------------------------------
     * - Elimina del carrito la combinación de producto y talla indicada.
     */
    static removeItem(productId: string, size: string): CartItem[] {

        /** - `carrito actual leído desde las cookies` */
        const cart = CartCookiesClient.getCart();

        /** - `carrito sin la combinación de producto y talla indicada` */
        const updatedCart = cart.filter(
            (item) => !(item.productId === productId && item.size === size),
        );

        //  -----  guardar el carrito actualizado en las cookies  -----
        Cookies.set("cart", JSON.stringify(updatedCart));

        //  -----  devolver el carrito después de la eliminación  -----
        return updatedCart;

    }
}
