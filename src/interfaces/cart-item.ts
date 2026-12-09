/*
    *  ------------------------------------------------------------  *
    *  -----  cart-item.ts  --  /src/interfaces/cart-item.ts  -----  *
    *  ------------------------------------------------------------  *
 */



/**
 * --------------------------------------
 * -----  interface  -  `CartItem`  -----
 * --------------------------------------
 * - `producto y cantidad seleccionados para el carrito`
 */
export interface CartItem {

    /** - `identificador del producto` */
    productId: string;

    /** - `cantidad seleccionada` */
    quantity: number;

    /** - `talla seleccionada` */
    size: string;
}
