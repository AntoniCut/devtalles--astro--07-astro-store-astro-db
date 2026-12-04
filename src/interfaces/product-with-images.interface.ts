/*
    *  ------------------------------------------------------------------------------------------  *
    *  -----  product-with-images.interface.ts  --  /src/interfaces/product-with-images...  -----  *
    *  ------------------------------------------------------------------------------------------  *
 */



/**
 * -----------------------------------------------
 * -----  interface  -  `ProductWithImages`  -----
 * -----------------------------------------------
 * - `producto del catálogo con imágenes agrupadas en un string`
 */
export interface ProductWithImages {

    /** - `identificador del producto` */
    id: string;

    /** - `descripción del producto` */
    description: string;

    /** - `género del producto` */
    gender: string;

    /** - `precio en dólares` */
    price: number;

    /** - `tallas separadas por coma` */
    sizes: string;

    /** - `slug único para la URL` */
    slug: string;

    /** - `unidades en inventario` */
    stock: number;

    /** - `etiquetas separadas por coma` */
    tags: string;

    /** - `nombre del producto` */
    title: string;

    /** - `tipo: shirts, pants, etc.` */
    type: string;

    /** - `usuario creador` */
    user: string;

    /** - `imágenes separadas por coma o placeholder` */
    images: string;
}
