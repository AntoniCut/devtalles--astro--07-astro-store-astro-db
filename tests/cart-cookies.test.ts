/*
    *  -------------------------------------------------------------------  *
    *  -----  cart-cookies.test.ts  --  /tests/cart-cookies.test.ts  -----  *
    *  -------------------------------------------------------------------  *
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { CartItem } from "../src/interfaces/cart-item.ts";
import { CartCookiesClient } from "../src/utils/cart-cookies.ts";


/** - `cookies almacenadas por nombre para simular el navegador` */
const cookieStore = new Map<string, string>();

//  -----  simular la API de cookies del navegador  -----
Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
        get cookie(): string {
            //  -----  serializar las cookies guardadas  -----
            return Array.from(cookieStore.entries())
                .map(([name, value]) => `${name}=${value}`)
                .join("; ");
        },
        set cookie(cookie: string) {
            /** - `par nombre=valor sin los atributos de la cookie` */
            const [pair] = cookie.split(";");

            /** - `posición del separador entre nombre y valor` */
            const separatorIndex = pair.indexOf("=");

            /** - `nombre de la cookie` */
            const name = pair.slice(0, separatorIndex);

            /** - `valor serializado de la cookie` */
            const value = pair.slice(separatorIndex + 1);

            //  -----  guardar la cookie en el almacén simulado  -----
            cookieStore.set(name, value);
        },
    },
});

//  -----  limpiar las cookies antes de cada prueba  -----
beforeEach(() => {

    //  -----  restablecer el almacén simulado  -----
    cookieStore.clear();

});

//  -----  comprobar la lectura sin una cookie previa  -----
test("getCart returns an empty cart when the cookie is missing", () => {

    /** - `carrito leído sin datos almacenados` */
    const cart = CartCookiesClient.getCart();

    //  -----  comprobar que el carrito está vacío  -----
    assert.deepEqual(cart, []);

});

//  -----  comprobar el alta y la persistencia de un producto  -----
test("addItem stores and returns a new cart item", () => {

    /** - `producto que se agrega al carrito` */
    const cartItem: CartItem = {
        productId: "product-1",
        quantity: 2,
        size: "M",
    };

    /** - `carrito devuelto por el alta` */
    const cart = CartCookiesClient.addItem(cartItem);

    //  -----  comprobar el contenido devuelto  -----
    assert.deepEqual(cart, [cartItem]);

    //  -----  comprobar que se usa la cookie del carrito  -----
    assert.equal(cookieStore.has("cart"), true);

    //  -----  comprobar que el contenido quedó persistido  -----
    assert.deepEqual(CartCookiesClient.getCart(), [cartItem]);

});

//  -----  comprobar el incremento de un producto con la misma talla  -----
test("addItem increments quantity for the same product and size", () => {

    //  -----  agregar la primera cantidad del producto  -----
    CartCookiesClient.addItem({
        productId: "product-1",
        quantity: 2,
        size: "M",
    });

    /** - `carrito con la segunda cantidad acumulada` */
    const cart = CartCookiesClient.addItem({
        productId: "product-1",
        quantity: 3,
        size: "M",
    });

    //  -----  comprobar que existe una única entrada con la suma  -----
    assert.deepEqual(cart, [
        { productId: "product-1", quantity: 5, size: "M" },
    ]);

});

//  -----  comprobar que cada talla tiene su propia entrada  -----
test("addItem keeps different sizes as separate cart items", () => {

    //  -----  agregar la talla mediana  -----
    CartCookiesClient.addItem({
        productId: "product-1",
        quantity: 2,
        size: "M",
    });

    /** - `carrito con otra talla del mismo producto` */
    const cart = CartCookiesClient.addItem({
        productId: "product-1",
        quantity: 1,
        size: "L",
    });

    //  -----  comprobar que ambas tallas permanecen separadas  -----
    assert.deepEqual(cart, [
        { productId: "product-1", quantity: 2, size: "M" },
        { productId: "product-1", quantity: 1, size: "L" },
    ]);

});

//  -----  comprobar la eliminación por producto y talla  -----
test("removeItem deletes only the matching product and size", () => {

    //  -----  agregar la talla que se eliminará  -----
    CartCookiesClient.addItem({
        productId: "product-1",
        quantity: 2,
        size: "M",
    });

    //  -----  agregar otra talla del mismo producto  -----
    CartCookiesClient.addItem({
        productId: "product-1",
        quantity: 1,
        size: "L",
    });

    //  -----  agregar otro producto con la talla eliminada  -----
    CartCookiesClient.addItem({
        productId: "product-2",
        quantity: 4,
        size: "M",
    });

    /** - `carrito después de eliminar una combinación concreta` */
    const cart = CartCookiesClient.removeItem("product-1", "M");

    /** - `entradas que deben permanecer en el carrito` */
    const expectedCart: CartItem[] = [
        { productId: "product-1", quantity: 1, size: "L" },
        { productId: "product-2", quantity: 4, size: "M" },
    ];

    //  -----  comprobar el carrito devuelto  -----
    assert.deepEqual(cart, expectedCart);

    //  -----  comprobar que la eliminación quedó persistida  -----
    assert.deepEqual(CartCookiesClient.getCart(), expectedCart);

});
