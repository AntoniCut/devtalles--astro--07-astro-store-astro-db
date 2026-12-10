/*
    *  -------------------------------------------------------------  *
    *  -----  cart-store.test.ts  --  /tests/cart-store.test.ts  -----  *
    *  -------------------------------------------------------------  *
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { itemsInCart } from "../src/store/cart.store.ts";


//  -----  probar que el atom publica las altas y las bajas del carrito  -----
test("itemsInCart publishes added and remaining cart lengths", () => {

    //  -----  comprobar el estado inicial vacío  -----
    assert.equal(itemsInCart.get(), 0);

    /** - `valores publicados a los suscriptores` */
    const observed: number[] = [];

    //  -----  suscribirse a los cambios del contador  -----
    const unbind = itemsInCart.subscribe((value) => observed.push(value));

    //  -----  publicar altas y bajas hasta volver a cero  -----
    itemsInCart.set(2);
    itemsInCart.set(1);
    itemsInCart.set(0);
    unbind();

    //  -----  comprobar la secuencia compartida  -----
    assert.deepEqual(observed, [0, 2, 1, 0]);

});
