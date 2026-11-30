/*
    *  ----------------------------------------------------------------------  *
    *  -----  logout.action.ts  --  /src/actions/auth/logout.action.ts  -----  *
    *  ----------------------------------------------------------------------  *
 */

import { defineAction } from "astro:actions";


/**
 * -------------------------
 * -----  `logout {}`  -----
 * -------------------------
 * - Cierra la sesión cuando Auth.js esté conectado.
 */
export const logout = defineAction({

    accept: "json",

    //  -----  aceptar el cierre sin borrar sesión todavía  -----
    handler: async () => {

        //  -----  devolver que la acción llegó  -----
        return {
            ok: true,
        };

    },

});
