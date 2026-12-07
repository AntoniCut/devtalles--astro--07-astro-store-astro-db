/*
    *  ---------------------------------------------------------------------------------------------------  *
    *  -----  product-slideshow-swiper.ts  --  /src/components/products/product-slideshow-swiper.ts  -----  *
    *  ---------------------------------------------------------------------------------------------------  *
 */

import Swiper from "swiper";
import { Navigation, Pagination } from "swiper/modules";


/**
 * --------------------------------
 * -----  `prepareSwipers()`  -----
 * --------------------------------
 * - Engancha Swiper en cada galería de la página.
 */
export const prepareSwipers = (): void => {

    /** - `galerías Swiper presentes en la página` */
    const hosts = document.querySelectorAll<HTMLElement>(
        "[data-product-swiper]",
    );

    //  -----  recorrer cada galería  -----
    hosts.forEach((host) => {

        /** - `pista de slides de esta galería` */
        const root = host.querySelector<HTMLElement>(".swiper");

        //  -----  sin pista no hay carrusel  -----
        if (!root)
            //  -----  salir de esta galería  -----
            return;

        /** - `instancia anterior de Swiper, si la hay` */
        const existing = (root as HTMLElement & { swiper?: Swiper }).swiper;

        //  -----  si ya había un Swiper, destruirlo  -----
        if (existing)
            //  -----  liberar la instancia anterior  -----
            existing.destroy(true, true);

        /** - `contenedor de los puntos de paginación` */
        const pagination =
            host.querySelector<HTMLElement>(".swiper-pagination");

        /** - `flecha de la imagen anterior` */
        const prev = host.querySelector<HTMLElement>(".swiper-button-prev");

        /** - `flecha de la imagen siguiente` */
        const next = host.querySelector<HTMLElement>(".swiper-button-next");

        //  -----  crear el carrusel de esta galería  -----
        new Swiper(root, {
            slidesPerView: 1,
            modules: [Navigation, Pagination],
            pagination: pagination
                ? {
                      el: pagination,
                      clickable: true,
                  }
                : undefined,
            navigation:
                prev && next
                    ? {
                          prevEl: prev,
                          nextEl: next,
                      }
                    : undefined,
        });

    });

};
