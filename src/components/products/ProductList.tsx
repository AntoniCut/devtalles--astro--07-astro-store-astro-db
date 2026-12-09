/*
    *  ---------------------------------------------------------------------------  *
    *  -----  ProductList.tsx  --  /src/components/products/ProductList.tsx  -----  *
    *  ---------------------------------------------------------------------------  *
 */

import { useEffect, useState, type ReactNode } from "react";
import type { ProductWithImages } from "@/src/interfaces/product-with-images.interface";
import { ProductCard } from "@/src/components/products/ProductCard";
import { catalogPageEventName } from "@/src/components/products/catalog-page";
import type { CatalogPageDetail } from "@/src/components/products/catalog-page";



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
 * - Muestra la grilla y la reemplaza cuando la paginación publica una página.
 */
export const ProductList = ({ products }: ProductListProps): ReactNode => {

    /** - `productos que se están mostrando` */
    const [productsList, setProductsList] = useState(products);

    //  -----  escuchar las páginas que publica la paginación  -----
    useEffect(() => {

        //  -----  avisar que el listado ya puede recibir páginas  -----
        document.documentElement.dataset.catalogReady = "true";

        /** - `reemplaza el listado con la página anunciada` */
        const onCatalogPage = (event: Event): void => {

            /** - `página publicada por la paginación` */
            const detail = (event as CustomEvent<CatalogPageDetail>).detail;

            //  -----  ignorar un evento sin productos  -----
            if (!detail)
                //  -----  salir  -----
                return;

            //  -----  mostrar los productos nuevos  -----
            setProductsList(detail.products);

        };

        //  -----  escuchar el evento de la barra  -----
        document.addEventListener(catalogPageEventName, onCatalogPage);

        //  -----  dejar de escuchar al desmontar  -----
        return () => {

            //  -----  quitar la marca de listado listo  -----
            delete document.documentElement.dataset.catalogReady;

            //  -----  quitar el listener  -----
            document.removeEventListener(catalogPageEventName, onCatalogPage);

        };

    }, []);

    //  -----  devolver la grilla del catálogo  -----
    return (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {productsList.map((product) => (
                <li key={product.id}>
                    <ProductCard product={product} />
                </li>
            ))}
        </ul>
    );

};
