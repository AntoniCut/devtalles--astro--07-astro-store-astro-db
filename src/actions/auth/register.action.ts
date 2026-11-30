/*
    *  --------------------------------------------------------------------------  *
    *  -----  register.action.ts  --  /src/actions/auth/register.action.ts  -----  *
    *  --------------------------------------------------------------------------  *
 */

import { defineAction } from "astro:actions";
import { z } from "astro/zod";


/**
 * -------------------------------
 * -----  `registerUser {}`  -----
 * -------------------------------
 * - Recibe el formulario de registro y confirma que llegó.
 */
export const registerUser = defineAction({

    accept: "form",

    //  -----  validar nombre, correo y contraseña  -----
    input: z.object({
        /** - `nombre del formulario` */
        name: z.string().min(2),

        /** - `correo del formulario` */
        email: z.string().email(),

        /** - `contraseña del formulario` */
        password: z.string().min(6),
    }),

    //  -----  aceptar el registro sin guardar el usuario todavía  -----
    handler: async () => {

        //  -----  devolver que el formulario llegó  -----
        return {
            ok: true,
        };

    },

});
