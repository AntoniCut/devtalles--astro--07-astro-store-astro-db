/*
    *  -----------------------------------------------------------------------  *
    *  -----  CartCounter.tsx  --  /src/components/cart/CartCounter.tsx  -----  *
    *  -----------------------------------------------------------------------  *
 */

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { itemsInCart } from "@/src/store/cart.store";
import { CartCookiesClient } from "@/src/utils/cart-cookies";



/**
 * ---------------------------------------------
 * -----  interface  -  `CartCounterProps`  -----
 * ---------------------------------------------
 * - `propiedades del contador del carrito`
 */
interface CartCounterProps {

    /** - `cantidad leída de la cookie al renderizar en el servidor` */
    initialCount: number;
}



/**
 * -----------------------------
 * -----  `CartCounter()`  -----
 * -----------------------------
 * - Muestra el icono del carrito y la cantidad, como en la clase 14-15.
 */
export const CartCounter = ({ initialCount }: CartCounterProps): ReactNode => {

    /** - `true cuando el componente ya corre en el navegador` */
    const [hydrated, setHydrated] = useState(false);

    /** - `cantidad de productos compartida por el nanostore` */
    const $itemsInCart = useStore(itemsInCart);

    //  -----  sincronizar el contador con la cookie al montar el componente  -----
    useEffect(() => {

        /** - `leer el carrito guardado en el navegador` */
        const cart = CartCookiesClient.getCart();

        //  -----  sincronizar el contador con la cookie  -----
        itemsInCart.set(cart.length);

        //  -----  marcar que ya se puede leer el nanostore  -----
        setHydrated(true);

    }, []);

    /** - `cantidad mostrada: la del servidor hasta hidratar, luego la del átomo` */
    const count = hydrated ? $itemsInCart : initialCount;

    //  -----  devolver el enlace al carrito  -----
    return (
        <a
            href={`${import.meta.env.PUBLIC_URL}/cart`}
            className="relative inline-block"
            aria-label="Carrito"
        >
            {count > 0 && (
                <span className="absolute -top-2 -right-2 flex justify-center items-center bg-blue-600 text-white text-xs rounded-full w-5 h-5">
                    {count}
                </span>
            )}

            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="1.5em"
                height="1.5em"
                viewBox="0 0 512 512"
                aria-hidden="true"
            >
                <path
                    fill="black"
                    d="M160 96.039v32h304v63.345l-35.5 112.655H149.932L109.932 16H16v32h66.068l40 288.039h329.9L496 196.306V96.039zm16.984 272.305a64.073 64.073 0 0 0-64 64a64 64 0 0 0 128 0a64.072 64.072 0 0 0-64-64m0 96a32 32 0 1 1 32-32a32.038 32.038 0 0 1-32 32m224-96a64.073 64.073 0 0 0-64 64a64 64 0 0 0 128 0a64.072 64.072 0 0 0-64-64m0 96a32 32 0 1 1 32-32a32.038 32.038 0 0 1-32 32"
                ></path>
            </svg>
        </a>
    );

};
