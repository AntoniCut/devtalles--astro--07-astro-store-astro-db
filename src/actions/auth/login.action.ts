/*
    *  --------------------------------------------------------------------  *
    *  -----  login.action.ts  --  /src/actions/auth/login.action.ts  -----  *
    *  --------------------------------------------------------------------  *
 */

import { defineAction } from "astro:actions";
import { z } from "astro/zod";


/**
 * ----------------------------
 * -----  `loginUser {}`  -----
 * ----------------------------
 * - Recibe el formulario de ingreso y confirma que llegó.
 */
export const loginUser = defineAction({

    accept: "form",

    //  -----  validar correo y contraseña  -----
    input: z.object({
        /** - `correo del formulario` */
        email: z.string().email(),

        /** - `contraseña del formulario` */
        password: z.string().min(6),
    }),

    //  -----  aceptar el ingreso sin crear sesión todavía  -----
    handler: async () => {

        //  -----  devolver que el formulario llegó  -----
        return {
            ok: true,
        };

    },

});
