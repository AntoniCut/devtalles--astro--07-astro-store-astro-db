/*
    *  ---------------------------------------------------  *
    *  -----  middleware.ts  --  /src/middleware.ts  -----  *
    *  ---------------------------------------------------  *
 */

import { defineMiddleware } from "astro:middleware";


//  -----  cargar la sesión del servidor  -----
import { getSession } from "auth-astro/server";


/** - `rutas que solo ve quien no inició sesión` */
const notAuthenticatedRoutes = ["/login", "/register"];

/**
 * ----------------------------
 * -----  `onRequest {}`  -----
 * ----------------------------
 * - Publica la sesión de Auth.js y protege las rutas.
 */
export const onRequest = defineMiddleware(
    async ({ url, request, locals, redirect }, next) => {

        /** - `sesión de auth.js en esta request` */
        const session = await getSession(request);

        /** - `true cuando la sesión existe` */
        const isLoggedIn = !!session;

        /** - `usuario de la sesión, si existe` */
        const user = session?.user;

        //  -----  publicar el estado de la sesión  -----
        locals.isLoggedIn = isLoggedIn;

        //  -----  nadie es admin hasta leer el rol  -----
        locals.isAdmin = false;

        //  -----  no hay usuario cargado  -----
        locals.user = null;

        //  -----  si hay usuario, publicar nombre, correo y rol  -----
        if (user) {
            //  -----  guardar el nombre y el correo de la sesión  -----
            locals.user = {
                name: user.name!,
                email: user.email!,
            };

            //  -----  el admin es quien tiene el rol admin  -----
            locals.isAdmin = user.role === "admin";

            // TODO: completar avatar y emailVerified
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
