/*
    *  ---------------------------------------------------------------------------  *
    *  -----  catalog-page.ts  --  /src/components/products/catalog-page.ts  -----  *
    *  ---------------------------------------------------------------------------  *
 */

import type { ProductWithImages } from "@/src/interfaces/product-with-images.interface";


/** - `nombre del evento que publica una página del catálogo` */
export const catalogPageEventName = "catalog-page";



/**
 * -----------------------------------------------
 * -----  interface  -  `CatalogPageDetail`  -----
 * -----------------------------------------------
 * - `página del catálogo que entrega la action`
 */
export interface CatalogPageDetail {

    /** - `productos de esa página` */
    products: ProductWithImages[];

    /** - `número de página` */
    page: number;
}
