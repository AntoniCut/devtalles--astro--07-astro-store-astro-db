/*
    *  ---------------------------------------------------------------------------  *
    *  -----  ProductList.tsx  --  /src/components/products/ProductList.tsx  -----  *
    *  ---------------------------------------------------------------------------  *
 */

import type { ReactNode } from "react";


import type { ProductWithImages } from "@/src/interfaces";


import { ProductCard } from "@/src/components/products/ProductCard";



/**
 * ----------------------------------------------
 * -----  interface  -  `ProductListProps`  -----
 * ----------------------------------------------
 * - `propiedades del listado de productos`
 */
interface ProductListProps {

    /** - `productos de la página actual` */
    products: ProductWithImages[];
}



/**
 * -------------------------------------
 * -----  `ProductList(products)`  -----
 * -------------------------------------
 * - Muestra la grilla de productos de la página.
 */
export const ProductList = ({ products }: ProductListProps): ReactNode => {

    //  -----  devolver la grilla del catálogo  -----
    return (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {products.map((product) => (
                <li key={product.id}>
                    <ProductCard product={product} />
                </li>
            ))}
        </ul>
    );

};
