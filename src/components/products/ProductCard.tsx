/*
    *  ---------------------------------------------------------------------------  *
    *  -----  ProductCard.tsx  --  /src/components/products/ProductCard.tsx  -----  *
    *  ---------------------------------------------------------------------------  *
 */

import { useState, type ReactNode } from "react";
import type { ProductWithImages } from "@/src/interfaces/product-with-images.interface";



/**
 * ----------------------------------------------
 * -----  interface  -  `ProductCardProps`  -----
 * ----------------------------------------------
 * - `propiedades de la tarjeta de producto`
 */
interface ProductCardProps {

    /** - `producto del catálogo con sus imágenes` */
    product: ProductWithImages;
}



/**
 * ------------------------------------
 * -----  `ProductCard(product)`  -----
 * ------------------------------------
 * - Muestra la tarjeta de un producto y cambia la imagen al pasar el mouse.
 */
export const ProductCard = ({ product }: ProductCardProps): ReactNode => {

    /** - `rutas públicas de las imágenes del producto` */
    const images = product.images.split(",").map((image) => {

        /** - `nombre de archivo de la imagen sin espacios` */
        const fileName = image.trim();

        //  -----  conservar una url absoluta  -----
        if (fileName.startsWith("http"))
            //  -----  devolver la url tal cual  -----
            return fileName;

        //  -----  devolver la ruta local del catálogo  -----
        return `${import.meta.env.PUBLIC_URL}/images/products/${fileName}`;

    });

    /** - `imagen visible al cargar la tarjeta` */
    const cover = images[0] ?? "";

    /** - `imagen que aparece al pasar el mouse` */
    const alternate = images[1] ?? cover;

    /** - `imagen que se está mostrando` */
    const [currentImage, setCurrentImage] = useState(cover);

    /**
     * ----------------------------------
     * -----  `showAlternate = ()`  -----
     * ----------------------------------
     * - Muestra la segunda imagen al pasar el mouse.
     */
    const showAlternate = (): void => {

        //  -----  mostrar la segunda imagen  -----
        setCurrentImage(alternate);

    };

    /**
     * ------------------------------
     * -----  `showCover = ()`  -----
     * ------------------------------
     * - Vuelve a la primera imagen al salir el mouse.
     */
    const showCover = (): void => {

        //  -----  volver a la primera imagen  -----
        setCurrentImage(cover);

    };

    //  -----  devolver la tarjeta del producto  -----
    return (
        <article className="w-full">
            <a
                href={`${import.meta.env.PUBLIC_URL}/products/${product.slug}`}
                className="flex flex-col items-center"
            >
                <img
                    src={currentImage}
                    alt={product.title}
                    className="h-87.5 w-full object-contain"
                    onMouseEnter={showAlternate}
                    onMouseLeave={showCover}
                />
                <h4 className="text-lg font-semibold">{product.title}</h4>
                <p>${product.price}</p>
            </a>
        </article>
    );

};
