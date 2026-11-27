/*
    *  ---------------------------------------------------  *
    *  -----  middleware.ts  --  /src/middleware.ts  -----  *
    *  ---------------------------------------------------  *
 */

import { defineMiddleware } from "astro:middleware";


/** - `rutas que solo ve quien no inició sesión` */
const notAuthenticatedRoutes = ["/login", "/register"];

/**
 * ----------------------------
 * -----  `onRequest {}`  -----
 * ----------------------------
 * - Deja la sesión en falso hasta conectar Auth.js.
 */
export const onRequest = defineMiddleware(
    async ({ url, locals, redirect }, next) => {

        /** - `sesión apagada hasta la siguiente clase` */
        const isLoggedIn = false;

        //  -----  publicar el estado de la sesión  -----
        locals.isLoggedIn = isLoggedIn;

        //  -----  nadie es admin todavía  -----
        locals.isAdmin = false;

        //  -----  no hay usuario cargado  -----
        locals.user = null;

        //  -----  si hay usuario, el perfil se completa más adelante  -----
        if (locals.user) {
            // TODO: completar avatar, email y nombre desde la base
        }

        //  -----  si no es admin, sacar del dashboard  -----
        if (!locals.isAdmin && url.pathname.startsWith("/dashboard")) {
            //  -----  volver al inicio  -----
            return redirect("/");
        }

        //  -----  si ya inició sesión, sacar del login y del registro  -----
        if (isLoggedIn && notAuthenticatedRoutes.includes(url.pathname)) {
            //  -----  volver al inicio  -----
            return redirect("/");
        }

        //  -----  seguir con la página  -----
        return next();

    },
);
