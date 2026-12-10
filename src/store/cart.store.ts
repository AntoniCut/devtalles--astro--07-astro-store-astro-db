/*
    *  ---------------------------------------------------------  *
    *  -----  cart.store.ts  --  /src/store/cart.store.ts  -----  *
    *  ---------------------------------------------------------  *
 */

import { atom } from "nanostores";


/**
 * ---------------------------
 * -----  `itemsInCart`  -----
 * ---------------------------
 * - Átomo compartido con la cantidad de productos del carrito.
 */
export const itemsInCart = atom(0);
